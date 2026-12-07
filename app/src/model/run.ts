import { oceanFromCo2, oceanPaths } from './ocean';
import { seaLevel2100, seaLevelPaths } from './seaLevel';
import {
  ANIMAL_GROUPS,
  FOSSIL_SECTORS,
  GASES,
  type AnimalGroup,
  type BandSeries,
  type Chain as FoodChain,
  type Climate,
  type Ssp,
  type CauseWarming,
  type Gas,
  type GasLeverCause,
  type GasVector,
  type CountedCause,
  type FossilSector,
  type Item,
  type ModelData,
  type ModuleCause,
  type Scope,
  type Series,
} from '../data/types';
import {
  adoptionOf,
  COUNTED_CAUSES,
  DIET_CAUSE,
  FAMILIES,
  FARM_FAMILIES,
  GAS_LEVER_CAUSES,
} from '../levers/registry';
import { MODULES } from '../levers/modules';
import { worldNet, type Uncounted, type WorldNet } from './netZero';
import type {
  CountryContext,
  CountryPart,
  FarmGrid,
  LeverModule,
  RunContext,
  Stage,
  SupplyChain,
  WorldContext,
  WorldPart,
} from '../levers/types';
import {
  GWP100,
  SHIFT_TIMING,
  withBreakdown,
  type Baseline,
  type Breakdown,
  type CountryResult,
  type Options,
  type Scenario,
  type FirstResult,
  type ScenarioResult,
  type Summary,
} from './api';
import { foodParts, shapley, shareOut } from './attribution';

export { shareOut };
import { bandRecord } from './bands';
import {
  BANDS,
  populationAdjustmentEmissions,
  sumOfGases,
  warmingByGas,
  warmingFrom,
  type Band,
} from './climate';
import { foodChange, perCapitaPerDay } from './diet';
import { addBySector, sectorShares, splitBySector, type BySector } from './fossilSectors';
import {
  cakeEmissions,
  cakeEmissionsChange,
  countryCakes,
  nonFoodEmissions,
  countryIntensities,
  cutCakeEmissions,
  cutEmissions,
  emissionsOf,
  worstIntensity,
  type CountryCakes,
  type CountryIntensities,
} from './emissions';
import { primaryTotals } from './crops';
import { animalUse, feedChange, feedSharesOf, groupProductionChange, totalsOf } from './feed';
import { addLand, countryLand, landChangeOf, NO_LAND, type CakeDemand } from './land';
import { clipChange, locateAll } from './location';
import { mammalsOf, NO_MAMMALS } from './mammals';
import { speciesOf } from './species';
import { countryWaterOf } from './water';
import { countryPollinationOf } from './pollination';
import { foodFootprints, type IntensityCut as FootprintCut } from './footprint';
import { countryFoods, type ItemChange } from './foods';
import type { PackedFoods } from './foodEmissions';
import {
  allCauses,
  CHAIN_CAUSES,
  byCause,
  chainBase,
  chainIntensities,
  chainSums,
  type ChainCause,
} from './chain';
import {
  baselineBandsOf,
  ensembleOf,
  fairBaseline,
  scenarioBands,
  warmingBand,
  withChanges,
  type Ensemble,
  type FairBaseline,
} from './fairClimate';
import {
  GROUPS,
  groupIndicesOf,
  groupTotals,
  prepare,
  type Prepared,
  type PreparedCountry,
} from './prepare';
import {
  baselineScale,
  builtUp,
  completeYearOf,
  panelYearOf,
  shareOf,
  tabulate,
  type Scale,
} from './timePath';
import {
  END_YEAR,
  FIRST_YEAR,
  addGas,
  addSeries,
  addVectors,
  clamp,
  gasVector,
  memoLatest,
  memoPer,
  range,
  recordFrom,
  subtractPaths,
  sumRows,
  sum,
  valueAt,
  zeros,
  zerosOn,
  ZERO_GAS,
  type ItemVector,
} from './util';

export { END_YEAR, FIRST_YEAR };

type ByCountry = Readonly<Record<string, ItemVector>>;

const recordOf = (
  countries: readonly PreparedCountry[],
  vectors: readonly ItemVector[],
): ByCountry =>
  Object.fromEntries(countries.map((pc, c) => [pc.country.iso3, vectors[c] as ItemVector]));

/**
 * Clips each country's change (in the order of the countries) so its emitting production
 * (production − processing, plus any change already made) stays at or above zero, which also
 * keeps production at or above zero, and lists where that bit.
 */
const clipAll = (
  countries: readonly PreparedCountry[],
  change: readonly ItemVector[],
  emitting: readonly ItemVector[],
): { change: ItemVector[]; clipped: string[] } => {
  const results = change.map((v, c) => clipChange(emitting[c] as ItemVector, v));
  return {
    change: results.map((r) => r.change),
    clipped: countries.flatMap((pc, c) => (results[c]?.clipped ? [pc.country.iso3] : [])),
  };
};

/** A group's relative change, no more than the whole group. */
const atLeastAll = (change: Record<AnimalGroup, number>): Record<AnimalGroup, number> =>
  recordFrom(ANIMAL_GROUPS, (g) => Math.max(-1, change[g]));

const animalCache = memoPer<readonly Item[], Uint8Array>();
/** 1 for each animal item, 0 for a plant, once per item list. */
const animalMask = (items: readonly Item[]): Uint8Array =>
  animalCache(items, 'animal', () => Uint8Array.from(items, (item) => (item.animal ? 1 : 0)));

/**
 * Change in production at the full shift, tonnes by country and item, and where it was clipped.
 * `chain` changes what is used once the diet has shifted, the supply each tonne of use needs and
 * the losses avoided (less waste, waste.md); `food` is the diet's change in food supply alone,
 * as less waste leaves what is eaten unchanged; `dietFood`, when given, is that change already
 * computed for the same scenario. Countries are held in lists in their prepared order, and
 * vectors are built in loops, as this runs on every move of the diet or less waste.
 */
export const productionChanges = (
  prepared: Prepared,
  scenario: Scenario,
  options: Options,
  chain: SupplyChain = {},
  dietFood?: ByCountry,
): { food: ByCountry; change: ByCountry; supply: ByCountry; clipped: string[] } => {
  const { countries, items, worldEmitting } = prepared;
  const n = items.length;
  const animal = animalMask(items);
  const multipliers = countries.map((pc) => chain.multipliers?.(pc) ?? pc.multipliers);
  const avoided = chain.avoidedLosses ? countries.map(chain.avoidedLosses) : null;
  const use = animalUse(prepared, options.feed);
  const { scale } = use;
  /**
   * Supply change of the animal (`want` 1) or plant (0) items from their change in end use
   * (`endUse` plus `extra`), less the losses no longer incurred.
   */
  const toSupply = (c: number, want: 0 | 1, endUse: ItemVector, extra?: ItemVector) => {
    const m = multipliers[c] as ItemVector;
    const lost = avoided?.[c];
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      if (animal[i] === want) {
        const d = extra ? (endUse[i] as number) + (extra[i] as number) : (endUse[i] as number);
        const supply = lost ? d * (m[i] as number) - (lost[i] as number) : d * (m[i] as number);
        out[i] = supply * (scale[i] as number);
      }
    }
    return out;
  };
  const emitting = countries.map((pc) => pc.emitting);
  const foodList = countries.map(
    (pc) =>
      (dietFood?.[pc.country.iso3] as ItemVector | undefined) ?? foodChange(scenario, pc, prepared),
  );
  const used = chain.used
    ? countries.map((pc, c) =>
        (chain.used as NonNullable<SupplyChain['used']>)(pc, foodList[c] as ItemVector),
      )
    : foodList;
  const located = (demand: readonly ItemVector[]) =>
    locateAll(demand, emitting, worldEmitting, options.location);
  const animals = clipAll(countries, located(used.map((u, c) => toSupply(c, 1, u))), emitting);
  /**
   * Milk and fish are feed items too (fishmeal): their feed use follows, once, the world's change
   * in the groups they feed from the change in food, so that a group removed everywhere takes
   * them all. The fish caught for meal are wild and not fed, so this does not feed back.
   */
  const fedGroups = atLeastAll(
    groupProductionChange(
      use.worldFoodBase,
      addVectors(zeros(n), ...(animals.change as ItemVector[])),
      prepared,
    ),
  );
  const fishDemand = countries.map((pc, c) => {
    const f = feedChange(pc, fedGroups, prepared, options.feed);
    const m = multipliers[c] as ItemVector;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      if (animal[i] === 1) {
        out[i] = (f[i] as number) * (m[i] as number) * (scale[i] as number);
      }
    }
    return out;
  });
  const remaining = emitting.map((e, c) => addVectors(e, animals.change[c] as ItemVector));
  const fish = clipAll(
    countries,
    locateAll(fishDemand, remaining, addVectors(zeros(n), ...remaining), options.location),
    remaining,
  );
  const feed = countries.map((pc, c) =>
    feedChange(
      pc,
      atLeastAll(
        groupProductionChange(
          pc.emitting,
          addVectors(zeros(n), animals.change[c] as ItemVector, fish.change[c] as ItemVector),
          prepared,
        ),
      ),
      prepared,
      options.feed,
    ),
  );
  const plants = clipAll(
    countries,
    located(used.map((u, c) => toSupply(c, 0, u, feed[c]))),
    emitting,
  );
  return {
    food: dietFood ?? recordOf(countries, foodList),
    change: recordOf(
      countries,
      countries.map((_, c) =>
        addVectors(
          animals.change[c] as ItemVector,
          fish.change[c] as ItemVector,
          plants.change[c] as ItemVector,
        ),
      ),
    ),
    supply: recordOf(
      countries,
      used.map((u, c) => eatenSupply(u, multipliers[c] as ItemVector, avoided?.[c])),
    ),
    clipped: [...new Set([...animals.clipped, ...fish.clipped, ...plants.clipped])].sort(),
  };
};

/**
 * The change in a country's supply of food in farm tonnes, where it is eaten: the change in end
 * use times the supply each tonne needs, less the losses no longer incurred.
 */
const eatenSupply = (used: ItemVector, m: ItemVector, lost: ItemVector | undefined): ItemVector =>
  used.map((d, i) => d * (m[i] as number) - (lost?.[i] ?? 0));

const dietCache = memoLatest<Prepared, ReturnType<typeof productionChanges>>();

/** The diet shift's changes alone, kept while only the levers move. */
const dietChanges = (prepared: Prepared, scenario: Scenario, options: Options) => {
  const key = JSON.stringify([{ ...scenario, levers: {} }, options.feed, options.location]);
  return dietCache(prepared, key, () => productionChanges(prepared, scenario, options));
};

type CountryBase = Pick<
  CountryResult,
  'production' | 'emissions' | 'worstTier' | 'worstSource' | 'proteinBefore' | 'kcalBefore'
>;

const baseCache = memoPer<PreparedCountry, CountryBase>();

/** A country's base-year figures, computed once per scope. */
export const countryBase = (pc: PreparedCountry, prepared: Prepared, scope: Scope): CountryBase =>
  baseCache(pc, scope, () => {
    const intensities = countryIntensities(pc, prepared, scope);
    const worst = worstIntensity(pc.emitting, intensities);
    return {
      production: groupTotals(pc.emitting, prepared),
      emissions: addGas(
        addGas(
          emissionsOf(pc.emitting, intensities),
          cakeEmissions(countryCakes(pc, prepared, scope)),
        ),
        nonFoodEmissions(prepared, pc.country.iso3),
      ),
      worstTier: worst.tier,
      worstSource: worst.source,
      proteinBefore: perCapitaPerDay(pc.food, pc, prepared, 'protein'),
      kcalBefore: perCapitaPerDay(pc.food, pc, prepared, 'kcal'),
    };
  });

/**
 * The supply-chain changes of several modules as one: each one's use applied to the last's,
 * the losses they avoid added, the latest module's multipliers.
 */
/** A module's use applied to what the modules before it leave. */
const thenUse = (used: SupplyChain['used'], before: SupplyChain['used']): SupplyChain['used'] =>
  used && before ? (pc, food) => used(pc, before(pc, food)) : (used ?? before);

/** The losses a module avoids added to those the modules before it avoid. */
const plusLosses = (
  lost: SupplyChain['avoidedLosses'],
  before: SupplyChain['avoidedLosses'],
): SupplyChain['avoidedLosses'] =>
  lost && before ? (pc) => addVectors(before(pc), lost(pc)) : (lost ?? before);

const combine = (chains: readonly SupplyChain[]): SupplyChain =>
  chains.reduce<SupplyChain>(
    (a, c) => ({
      used: thenUse(c.used, a.used),
      multipliers: c.multipliers ?? a.multipliers,
      avoidedLosses: plusLosses(c.avoidedLosses, a.avoidedLosses),
    }),
    {},
  );

const familyOf = (m: LeverModule): string => m.family ?? m.id;

type Production = ReturnType<typeof productionChanges>;
type Step = { family: string; run: Production };

const noneCache = memoPer<Prepared, Production>();

/** No change in production: what a run without the diet shift and any supply step starts from. */
const noProduction = (prepared: Prepared): Production =>
  noneCache(prepared, 'none', () => {
    const none = recordOf(
      prepared.countries,
      prepared.countries.map(() => zeros(prepared.items.length)),
    );
    return { food: none, change: none, supply: none, clipped: [] };
  });

interface Chain {
  family: string;
  chain: SupplyChain;
}

/** What a module changes in the supply chain in this run: its use and its chain, or nulls. */
const supplyHooksOf = (m: LeverModule, ctx: RunContext) => ({
  used: m.hooks.demand?.(ctx) ?? null,
  chain: m.hooks.supplyChain?.(ctx) ?? null,
});

/** The modules that change the supply chain in this run, in registry order. */
const chainsOf = (ctx: RunContext): Chain[] =>
  MODULES.flatMap((m) => {
    const { used, chain } = supplyHooksOf(m, ctx);
    return used || chain
      ? [{ family: familyOf(m), chain: { ...chain, ...(used ? { used } : {}) } }]
      : [];
  });

/**
 * The production steps of the families in `has`: the diet shift's change (none when it is left
 * out), then, for each module that changes the supply chain, the change with it and every
 * module before it. Without the diet, the supply steps act on today's diet, kept while only the
 * diet moves.
 */
const productionSteps = (
  ctx: RunContext,
  chains: readonly Chain[],
  has: (family: string) => boolean,
): Step[] => {
  const { prepared, scenario, options } = ctx;
  const withDiet = has('diet');
  const diet = withDiet ? dietChanges(prepared, scenario, options) : noProduction(prepared);
  const own = chains.filter((c) => has(c.family));
  const run = (k: number) => () =>
    productionChanges(
      prepared,
      scenario,
      options,
      combine(own.slice(0, k + 1).map((c) => c.chain)),
      diet.food,
    );
  const keyOf = (k: number) => stepKey(scenario, options, own.slice(0, k + 1), withDiet);
  return own.reduce<Step[]>(
    (steps, { family }, k) => [...steps, { family, run: stepCache(k)(prepared, keyOf(k), run(k)) }],
    withDiet || own.length === 0 ? [{ family: 'diet', run: diet }] : [],
  );
};

const stepCaches: ReturnType<typeof memoLatest<Prepared, Production>>[] = [];

/** The cache of the `k`th supply step, one per step so the steps do not push each other out. */
const stepCache = (k: number) => (stepCaches[k] ??= memoLatest<Prepared, Production>());

/**
 * What a supply step's production depends on: the scenario but for the levers outside the steps'
 * modules, the options, and whether the diet shift is in play.
 */
const stepKey = (
  scenario: Scenario,
  options: Options,
  own: readonly Chain[],
  withDiet: boolean,
): string => {
  const ids = MODULES.filter((m) => own.some((c) => c.family === familyOf(m))).flatMap((m) =>
    m.levers.map((l) => l.id),
  );
  const levers = Object.fromEntries(ids.map((id) => [id, scenario.levers[id]]));
  return JSON.stringify([own.map((c) => c.family), withDiet, { ...scenario, levers }, options]);
};

/**
 * How each country's oilcake land follows the animals: with fixed trade shares, the world's
 * relative change in each group's production and the world's feed shares, as the cake is traded
 * like its oil; with each country supplying itself, its own change and its region's shares.
 */
const cakeDemandOf = (
  prepared: Prepared,
  options: Options,
  change: ByCountry,
): ((pc: PreparedCountry) => CakeDemand) => {
  const { feed } = prepared.data;
  const total = addVectors(zeros(prepared.items.length), ...Object.values(change));
  const world: CakeDemand = {
    relative: groupProductionChange(prepared.worldEmitting, total, prepared),
    sharesOf: (code) => feedSharesOf(feed, options.feed, 'World', code),
  };
  return (pc) =>
    options.location === 'domestic'
      ? {
          relative: groupProductionChange(
            pc.emitting,
            change[pc.country.iso3] as ItemVector,
            prepared,
          ),
          sharesOf: (code) => feedSharesOf(feed, options.feed, pc.country.region, code),
        }
      : world;
};

type ByCause<T> = Record<CountedCause, T>;

const causeRecord = <T>(f: (cause: CountedCause) => T): ByCause<T> => recordFrom(COUNTED_CAUSES, f);

/** A country's full changes, kg a year, by the family that causes them. */
interface CountryParts {
  result: CountryResult;
  /** Farm emissions of each production step, the same in every band. */
  farm: Readonly<Record<string, GasVector>>;
  /**
   * Farm emissions a module's cut in intensity removes, by band: on the base year's production
   * (`own`) and on its change (`joint`).
   */
  cuts: Readonly<Record<string, Partial<Record<Band, Joint<GasVector>>>>>;
  /** CO₂ a year as a constant stream, such as clearing, by the cause it counts in and family. */
  co2: ByCause<Readonly<Record<string, number>>>;
  jointCo2: ByCause<Readonly<Record<string, number>>>;
  /** CH₄ and N₂O a year as constant streams, such as peat's, by the cause and family. */
  ch4: ByCause<Readonly<Record<string, number>>>;
  jointCh4: ByCause<Readonly<Record<string, number>>>;
  n2o: ByCause<Readonly<Record<string, number>>>;
  jointN2o: ByCause<Readonly<Record<string, number>>>;
  /** CO₂ a year that builds up after a change, by the cause it counts in, time constant and family. */
  builtUp: readonly BuiltUp[];
  /** The part of each production step's farm CO₂ that is grid electricity, kg a year. */
  gridFarm: Readonly<Record<string, number>>;
  /** Each production step's emissions after the farm, by the cause they count in. */
  chainFarm: Readonly<Record<string, Partial<Record<ChainCause, GasVector>>>>;
  byItem: () => Readonly<Record<string, ItemChange>>;
  foods: (parts: readonly (ItemChange | undefined)[]) => Float64Array;
}

interface BuiltUp {
  cause: CountedCause;
  years: number;
  co2: Readonly<Record<string, number>>;
}

/**
 * A lever's effect on the base year and on the production change: the change ramps in as the
 * lever does, so the second ramps in by the square of the share.
 */
interface Joint<T> {
  own: T;
  joint: T;
}

/** A family's share reached in a year, and the diet's, which its joint part also follows. */
interface FamilyShare {
  own: (year: number) => number;
  diet: (year: number) => number;
}

/** A share that is the same for the own and joint parts: a stream with no joint part. */
const alone = (share: (year: number) => number): FamilyShare => ({ own: share, diet: share });

interface IntensityCut {
  family: string;
  cut: (pc: PreparedCountry, band: Band) => Record<Gas, ItemVector>;
}

interface CountryHook {
  cause: ModuleCause;
  hook: (c: CountryContext) => CountryPart;
}

type StreamKey = 'co2' | 'jointCo2' | 'ch4' | 'jointCh4' | 'n2o' | 'jointN2o';

/** The constant streams of each gas: its key on the base year and on the production change. */
const STREAMS = [
  ['co2', 'co2', 'jointCo2'],
  ['ch4', 'ch4', 'jointCh4'],
  ['n2o', 'n2o', 'jointN2o'],
] as const;

const STREAM_KEYS = STREAMS.flatMap(([, own, joint]) => [own, joint]);

const NO_STREAM: Readonly<Record<string, number>> = Object.freeze({});
const COUNTED: ReadonlySet<string> = new Set(COUNTED_CAUSES);

/** A stream added into `into`, a record of the caller's own, family by family. */
const addInto = (into: Record<string, number>, stream: Readonly<Record<string, number>>) => {
  for (const f in stream) {
    into[f] = f in into ? (into[f] as number) + (stream[f] as number) : (stream[f] as number);
  }
};

/**
 * Each part's stream of `key` added into its cause's record, the parts in their order; a cause
 * no part has a stream in shares one empty record.
 */
const addRecords = (
  parts: readonly CountryPart[],
  causes: readonly ModuleCause[],
  key: StreamKey,
): ByCause<Readonly<Record<string, number>>> => {
  const out = causeRecord(() => NO_STREAM);
  parts.forEach((p, k) => {
    const cause = causes[k] as CountedCause;
    const stream = p[key];
    if (stream && COUNTED.has(cause)) {
      const into = out[cause] === NO_STREAM ? (out[cause] = {}) : out[cause];
      addInto(into as Record<string, number>, stream);
    }
  });
  return out;
};

/** The modules' constant streams of a country, by key, the cause they count in and family. */
const streamsOf = (
  extra: readonly CountryPart[],
  countryHooks: readonly CountryHook[],
): Record<StreamKey, ByCause<Readonly<Record<string, number>>>> => {
  const causes = countryHooks.map((h) => h.cause);
  return recordFrom(STREAM_KEYS, (key) => addRecords(extra, causes, key));
};

/** What a cut removes from the base year's production, kept while the cut is. */
/** A country's farmed mammals and their change, none without `mammals.json`. */
const countryMammals = (pc: PreparedCountry, change: ItemVector, prepared: Prepared) => {
  const herds = prepared.data.mammals?.byCountry[pc.country.iso3];
  return herds
    ? mammalsOf(herds, atLeastAll(groupProductionChange(pc.emitting, change, prepared)))
    : NO_MAMMALS;
};

const ownCutCache = memoPer<Record<Gas, ItemVector>, GasVector>();

/** Each step's farm emissions: its production's, then each oilcake's change, added in order. */
const stepEmissions = (
  stages: readonly Stage[],
  intensities: CountryIntensities,
  cakeChanges: readonly GasVector[][],
): GasVector[] =>
  stages.map((s, k) => {
    const out = emissionsOf(s.change, intensities);
    for (const v of cakeChanges[k] ?? []) {
      addInPlace(out, v);
    }
    return out;
  });

/** Each step's own farm emissions by its family: its emissions less the step's before it. */
const stepFarm = (stages: readonly Stage[], emitted: readonly GasVector[]) => {
  const out: Record<string, GasVector> = {};
  stages.forEach((s, k) => {
    const own = emitted[k] as GasVector;
    const before = emitted[k - 1];
    out[s.family] = before ? gasVector((g) => own[g] - before[g]) : own;
  });
  return out;
};

/** What the cuts are read on in a country: its intensities, oilcakes and production change. */
interface CutBase {
  pc: PreparedCountry;
  intensities: CountryIntensities;
  oilcakes: CountryCakes;
  change: ItemVector;
  cakeChange: readonly GasVector[];
  /** The key the base year's cut is kept by. */
  ownKey: string;
}

/** What a share of each item's intensity cut removes, on the base year and on the change. */
const cutOf = (b: CutBase, share: Record<Gas, ItemVector>): Joint<GasVector> => ({
  own: ownCutCache(share, b.ownKey, () =>
    addGas(
      cutEmissions(b.pc.emitting, b.intensities, share),
      cutCakeEmissions(b.oilcakes, b.oilcakes.kg, share),
    ),
  ),
  joint: addGas(
    cutEmissions(b.change, b.intensities, share),
    cutCakeEmissions(b.oilcakes, b.cakeChange, share),
  ),
});

/** Each intensity cut's family and band, what it removes. */
const cutsOf = (
  b: CutBase,
  intensityCuts: readonly IntensityCut[],
  bands: readonly Band[],
): CountryParts['cuts'] => {
  const out: Record<string, Partial<Record<Band, Joint<GasVector>>>> = {};
  for (const { family, cut } of intensityCuts) {
    const byBand: Partial<Record<Band, Joint<GasVector>>> = {};
    for (const band of bands) {
      byBand[band] = cutOf(b, cut(b.pc, band));
    }
    out[family] = byBand;
  }
  return out;
};

/** The hooks' CO₂ that builds up, each with the cause its module counts in. */
const builtUpOf = (extra: readonly CountryPart[], countryHooks: readonly CountryHook[]) => {
  const out: BuiltUp[] = [];
  extra.forEach((e, k) => {
    if (e.buildUp) {
      out.push({ cause: countryHooks[k]?.cause ?? DIET_CAUSE, ...e.buildUp });
    }
  });
  return out;
};

/** The hooks' results added onto the country's own, in the hooks' order. */
const withHookResults = (result: object, extra: readonly CountryPart[]): CountryResult => {
  for (const e of extra) {
    if (e.result) {
      Object.assign(result, e.result);
    }
  }
  return result as CountryResult;
};

const countryParts = (
  pc: PreparedCountry,
  /** The diet's change in food, or null where the diet is not read (a pass of the breakdown). */
  food: ItemVector | null,
  stages: readonly Stage[],
  prepared: Prepared,
  options: Options,
  intensityCuts: readonly IntensityCut[],
  countryHooks: readonly CountryHook[],
  bands: readonly Band[],
  /** Each item's share of its CO₂ from grid electricity, or none. */
  gridShare: ItemVector | null,
): CountryParts => {
  const base = countryBase(pc, prepared, options.scope);
  const intensities = countryIntensities(pc, prepared, options.scope);
  const oilcakes = countryCakes(pc, prepared, options.scope);
  const { change, cake } = stages[stages.length - 1] as Stage;
  const cakeChanges = stages.map((s) => cakeEmissionsChange(oilcakes, s.cake));
  const lastCakeChange = cakeChanges[cakeChanges.length - 1] as GasVector[];
  const productionChange = totalsOf(change, prepared);
  const emitted = stepEmissions(stages, intensities, cakeChanges);
  const total = emitted[emitted.length - 1] as GasVector;
  const cuts = cutsOf(
    {
      pc,
      intensities,
      oilcakes,
      change,
      cakeChange: lastCakeChange,
      ownKey: `${pc.country.iso3}|${options.scope}`,
    },
    intensityCuts,
    bands,
  );
  const land = countryLand(pc, prepared).base;
  const landChange = landChangeOf(pc, change, primaryTotals(change, prepared), prepared, cake);
  const extra = countryHooks.map(({ hook }) => hook({ pc, food, stages, land, landChange }));
  const chain = countryChain(pc, prepared, stages);
  const result = {
    iso3: pc.country.iso3,
    ...base,
    productionChange,
    emissionsChange: Object.values(cuts).reduce(
      (a, c) => (c.median ? addGas(addGas(a, c.median.own), c.median.joint) : a),
      total,
    ),
    proteinAfter: food
      ? base.proteinBefore + perCapitaPerDay(food, pc, prepared, 'protein')
      : base.proteinBefore,
    kcalAfter: food
      ? base.kcalBefore + perCapitaPerDay(food, pc, prepared, 'kcal')
      : base.kcalBefore,
    land,
    landChange,
    landArea: prepared.data.land.landArea?.[pc.country.iso3] ?? 0,
  };
  Object.assign(
    result,
    countryMammals(pc, change, prepared),
    speciesOf(prepared.data.species?.byCountry[pc.country.iso3], land, landChange),
    countryWaterOf(pc, change, prepared, cake),
    countryPollinationOf(pc, change, prepared),
    chain.result,
  );
  return {
    result: withHookResults(result, extra),
    byItem: () => Object.assign({}, ...extra.map((e) => e.byItem?.() ?? {})),
    foods: (parts) =>
      countryFoods(prepared, {
        emitting: pc.emitting,
        change,
        intensities,
        cakes: oilcakes,
        cakeChange: lastCakeChange,
        cut: intensityCuts.length ? summedCut(intensityCuts.map((c) => c.cut(pc, 'median'))) : null,
        chain: prepared.data.chain ? chainIntensities(pc, prepared, prepared.data.chain) : null,
        parts,
      }),
    farm: stepFarm(stages, emitted),
    cuts,
    ...streamsOf(extra, countryHooks),
    builtUp: builtUpOf(extra, countryHooks),
    gridFarm: stepGridCo2(stages, intensities.kgPerTonne.co2, gridShare),
    chainFarm: chain.byStep,
  };
};

const NO_CHAIN = { byStep: {}, result: {} };

/**
 * A country's emissions after the farm: each production step's own change by cause, and, for
 * its result, the base year's and their change once every step is taken.
 */
const countryChain = (pc: PreparedCountry, prepared: Prepared, stages: readonly Stage[]) =>
  prepared.data.chain ? chainOf(pc, prepared, prepared.data.chain, stages) : NO_CHAIN;

const chainOf = (
  pc: PreparedCountry,
  prepared: Prepared,
  chain: FoodChain,
  stages: readonly Stage[],
) => {
  const ints = chainIntensities(pc, prepared, chain);
  const totals = stages.map((s) => chainSums(s.change, ints));
  const last = totals[totals.length - 1];
  const byStep: Record<string, Record<ChainCause, GasVector>> = {};
  stages.forEach((s, k) => {
    byStep[s.family] = byCause(k === 0 ? (totals[0] as Float64Array) : stepSums(totals, k));
  });
  return {
    byStep,
    result: { chain: chainBase(pc, ints), chainChange: last ? allCauses(last) : ZERO_GAS },
  };
};

/** `v` added into `into`, a vector of the caller's own. */
const addInPlace = (into: GasVector, v: GasVector) => {
  into.co2 += v.co2;
  into.ch4 += v.ch4;
  into.n2o += v.n2o;
  into.hfc += v.hfc;
};

/** A step's own sums: its totals less the step's before it. */
const stepSums = (totals: readonly Float64Array[], k: number): Float64Array => {
  const now = totals[k] as Float64Array;
  const before = totals[k - 1] as Float64Array;
  const out = new Float64Array(now.length);
  for (let i = 0; i < now.length; i++) {
    out[i] = (now[i] as number) - (before[i] as number);
  }
  return out;
};

/** The grid electricity's part of a vector of production's CO₂, kg. */
const gridCo2 = (change: ItemVector, co2: ItemVector, share: ItemVector): number => {
  let kg = 0;
  for (let i = 0; i < change.length; i++) {
    kg += (change[i] as number) * (co2[i] as number) * (share[i] as number);
  }
  return kg;
};

/** Each step's own change in the grid electricity's CO₂, as `farm` gives each step's emissions. */
const stepGridCo2 = (
  stages: readonly Stage[],
  co2: ItemVector,
  share: ItemVector | null,
): Record<string, number> => {
  const totals = stages.map((s) => (share ? gridCo2(s.change, co2, share) : 0));
  return share
    ? Object.fromEntries(
        stages.map((s, k) => [s.family, (totals[k] as number) - (totals[k - 1] ?? 0)]),
      )
    : {};
};

/** The first module's farm grid, which every pass reads whatever families are in play. */
const farmGridOf = (ctx: RunContext): FarmGrid | null =>
  MODULES.reduce<FarmGrid | null>((found, m) => found ?? m.hooks.grid?.(ctx) ?? null, null);

/**
 * The farm emissions of a family summed over the countries, in their order; accumulated in place
 * as this runs for every family and band of each pass.
 */
const farmTotal = (
  parts: readonly CountryParts[],
  family: string,
  band: Band,
): Joint<GasVector> => {
  const own = { co2: 0, ch4: 0, n2o: 0, hfc: 0 };
  const joint = { co2: 0, ch4: 0, n2o: 0, hfc: 0 };
  for (const p of parts) {
    const cut = p.cuts[family]?.[band];
    const o = cut ? cut.own : (p.farm[family] ?? ZERO_GAS);
    const j = cut ? cut.joint : ZERO_GAS;
    own.co2 += o.co2;
    own.ch4 += o.ch4;
    own.n2o += o.n2o;
    own.hfc += o.hfc;
    joint.co2 += j.co2;
    joint.ch4 += j.ch4;
    joint.n2o += j.n2o;
    joint.hfc += j.hfc;
  }
  return { own, joint };
};

/**
 * The CO₂ streams of a cause summed over the countries, in their order, by family; accumulated in
 * place, once per pass as they do not depend on the band.
 */
const clearingOf = (
  parts: readonly CountryParts[],
  cause: CountedCause,
): Record<string, Joint<GasVector>> => {
  const out: Record<string, Joint<GasVector>> = {};
  const slot = (f: string) => (out[f] ??= { own: { ...ZERO_GAS }, joint: { ...ZERO_GAS } });
  for (const p of parts) {
    for (const [gas, own, joint] of STREAMS) {
      const ownStream = p[own][cause];
      const jointStream = p[joint][cause];
      for (const f in ownStream) {
        slot(f).own[gas] += ownStream[f] as number;
      }
      for (const f in jointStream) {
        slot(f).joint[gas] += jointStream[f] as number;
      }
    }
  }
  return out;
};

/** The CO₂ that builds up of a cause summed over the countries, by time constant and family. */
const builtUpSums = (
  parts: readonly CountryParts[],
  cause: CountedCause,
): { family: string; lag: number; co2: number }[] => {
  const sums = new Map<string, { family: string; lag: number; co2: number }>();
  parts.forEach((p) =>
    p.builtUp
      .filter((b) => b.cause === cause)
      .forEach((b) =>
        Object.entries(b.co2).forEach(([family, v]) => {
          const key = `${b.years}|${family}`;
          const s = sums.get(key) ?? { family, lag: b.years, co2: 0 };
          sums.set(key, { ...s, co2: s.co2 + v });
        }),
      ),
  );
  return [...sums.values()].filter((s) => s.co2 !== 0);
};

/** Two paths added, or the one there is. */
const plusPath = (
  a: GasVector[] | undefined,
  b: GasVector[] | undefined,
): GasVector[] | undefined => (a && b ? sumPaths([a, b]) : (a ?? b));

/**
 * The CO₂ that builds up of a cause as yearly paths by family: each ramps in like its family,
 * behind a lag of its time constant.
 */
const builtUpPaths = (
  parts: readonly CountryParts[],
  cause: CountedCause,
  years: readonly number[],
  scale: Scale,
  shareOf: (family: string) => FamilyShare,
): Record<string, GasVector[]> =>
  builtUpSums(parts, cause).reduce<Record<string, GasVector[]>>((out, s) => {
    const share = builtUp(shareOf(s.family).own, years, s.lag);
    const path = familyPath(
      NO_FARM,
      { own: { ...ZERO_GAS, co2: s.co2 }, joint: ZERO_GAS },
      years,
      scale,
      alone(share),
    );
    return { ...out, [s.family]: plusPath(out[s.family], path) as GasVector[] };
  }, {});

const isZero = (v: GasVector): boolean => GASES.every((g) => v[g] === 0);

const gridTotal = (parts: readonly CountryParts[], family: string): number =>
  parts.reduce((a, p) => a + (p.gridFarm[family] ?? 0), 0);

/**
 * The change to a family's farm CO₂ as the grid its electricity comes from moves from today's:
 * the electricity's CO₂ times the grid's ratio to today's less one, scaled like farm emissions
 * and ramped in like its family. None without electricity.
 */
const gridPath = (
  kg: number,
  ratio: (year: number) => number,
  years: readonly number[],
  scale: Scale,
  share: (year: number) => number,
): GasVector[] | undefined =>
  kg === 0
    ? undefined
    : years.map((y) => ({
        co2: kg * (ratio(y) - 1) * scale('co2', y) * share(y),
        ch4: 0,
        n2o: 0,
        hfc: 0,
      }));

/**
 * Yearly emission changes of one family: farm emissions scale like the baseline, clearing is a
 * constant stream; both ramp in like the family, and the joint part by its share times the diet's.
 */
const familyPath = (
  farm: Joint<GasVector>,
  clearing: Joint<GasVector>,
  years: readonly number[],
  scale: Scale,
  share: FamilyShare,
): GasVector[] =>
  years.map((y) => {
    const r = share.own(y);
    const rr = r * share.diet(y);
    const at = (g: Gas) => {
      const k = scale(g, y);
      return r * (farm.own[g] * k + clearing.own[g]) + rr * (farm.joint[g] * k + clearing.joint[g]);
    };
    return { co2: at('co2'), ch4: at('ch4'), n2o: at('n2o'), hfc: at('hfc') };
  });

const NO_CLEARING: Joint<GasVector> = { own: ZERO_GAS, joint: ZERO_GAS };
const NO_FARM: Joint<GasVector> = { own: ZERO_GAS, joint: ZERO_GAS };

const sumPaths = (paths: readonly GasVector[][]): GasVector[] =>
  (paths[0] ?? []).map((_, i) => {
    const total = { co2: 0, ch4: 0, n2o: 0, hfc: 0 };
    for (const p of paths) {
      addInPlace(total, p[i] as GasVector);
    }
    return total;
  });

const sumBy = <T>(xs: readonly T[], f: (x: T) => GasVector): GasVector =>
  xs.reduce((a, x) => addGas(a, f(x)), ZERO_GAS);

const co2eOf = (v: GasVector) => sum(GASES.map((g: Gas) => v[g] * GWP100[g]));

const seriesOn = (series: { years: number[] }, values: number[], years: readonly number[]) =>
  years.map((y) => valueAt(series.years, values, y));

const observedOn = (series: Series, years: readonly number[]): (number | null)[] => {
  const byYear = new Map(series.years.map((y, i) => [y, series.values[i]]));
  return years.map((y) => byYear.get(y) ?? null);
};

/** The sum of several series, the first itself when alone, zeros when none. */
const sumSeries = (series: readonly number[][], years: readonly number[]): number[] =>
  series.length === 0
    ? zerosOn(years)
    : series.slice(1).reduce((a, s) => addSeries(a, s), series[0] as number[]);

/** shareOut at each year (or horizon): `parts[k][h]`, `feedback[h]`. */
export const shareFeedback = (
  parts: readonly number[][],
  feedback: readonly number[],
): number[][] => {
  const byYear = feedback.map((f, h) =>
    shareOut(
      parts.map((p) => p[h] ?? 0),
      f,
    ),
  );
  return parts.map((p, k) => p.map((v, h) => byYear[h]?.[k] ?? v));
};

/**
 * A cause's avoided warming by gas once it has its share of the feedback: the cause's share
 * (`shared`, its `total` and feedback) split again between its gases and the rest of the cause
 * (forcing that is no gas) by their sizes, as `shareOut` splits it between causes.
 */
export const gasShares = (
  byGas: Readonly<Record<Gas, readonly number[]>>,
  total: readonly number[],
  shared: readonly number[],
): Record<Gas, number[]> => {
  const gasTotal = sumOfGases(byGas);
  const parts = [...GASES.map((g) => [...byGas[g]]), total.map((v, i) => v - (gasTotal[i] ?? 0))];
  const split = shareFeedback(
    parts,
    shared.map((v, i) => v - (total[i] ?? 0)),
  );
  return Object.fromEntries(GASES.map((g, k) => [g, split[k] ?? []])) as Record<Gas, number[]>;
};

interface BaselineBand {
  /** The baseline temperature. */
  temperature: number[];
  /** The population baseline's farm emissions over the SSP's, warming by gas. */
  farm: Record<Gas, number[]>;
  /** The warming the modules add, split by cause where they say. */
  byCause: readonly CauseWarming[];
  /** What each module's baseline hook kept for its feedback. */
  memo: Readonly<Record<string, unknown>>;
}

/** The baseline does not depend on the scenario: once per options. */
const baselineCache = memoPer<Prepared, Record<Band, BaselineBand>>();

/** The options of the modules that change the baseline, which its cache is keyed by. */
const BASELINE_OPTIONS = MODULES.filter((m) => m.hooks.baseline || m.hooks.population).flatMap(
  (m) => m.options.map((o) => o.field),
);

/** World population by year: the first module's projection, or the countries' own. */
const worldPopulationOf = (
  prepared: Prepared,
  options: Options,
  currentYear: number,
): Readonly<Record<number, number>> =>
  MODULES.reduce<Readonly<Record<number, number>> | null>(
    (found, m) => found ?? m.hooks.population?.({ prepared, options, currentYear }) ?? null,
    null,
  ) ?? prepared.worldPopulation;

/** The first module's multiplier on every human emission outside farming, or none. */
const peopleOf = (
  prepared: Prepared,
  options: Options,
  currentYear: number,
): ((year: number) => number) | null =>
  MODULES.reduce<((year: number) => number) | null>(
    (found, m) => found ?? m.hooks.people?.({ prepared, options, currentYear }) ?? null,
    null,
  );

/** With people on Earth set, farm emissions follow the people whatever the baseline option. */
const baselineOf = (options: Options): Baseline =>
  options.people === undefined ? options.baseline : 'population';

/** What the baseline depends on besides the data, which its caches are keyed by. */
const baselineKey = (options: Options, currentYear: number): string =>
  [
    options.baseline,
    options.ssp,
    options.climate,
    ...BASELINE_OPTIONS.map((f) => (options as unknown as Record<string, string>)[f]),
    options.people ?? '',
    options.peopleYear ?? '',
    currentYear,
  ].join('|');

/** The FaIR ensemble the model runs when the build has fair.json and FaIR is the climate method;
 * otherwise the temperature adds up pulse responses. */
const ensembleIn = (prepared: Prepared, options: Options): Ensemble | null =>
  prepared.data.fair && options.climate === 'fair' ? ensembleOf(prepared.data.fair) : null;

/** The farm emissions the population baseline adds to the SSP's, kg a year from the base year. */
const adjustmentOf = (prepared: Prepared, options: Options, currentYear: number): GasVector[] => {
  const { climate } = prepared.data;
  const scale = baselineScale(
    baselineOf(options),
    climate,
    worldPopulationOf(prepared, options, currentYear),
    prepared.baseYear,
  );
  return baselineOf(options) === 'population'
    ? populationAdjustmentEmissions(climate, options.ssp, prepared.baseYear, (y) => scale('co2', y))
    : [];
};

const fairBaselineCache = memoPer<Prepared, FairBaseline>();

/** FaIR on the SSP with the population baseline's farm emissions, once per options. */
const fairBaselineOf = (
  prepared: Prepared,
  options: Options,
  currentYear: number,
  ensemble: Ensemble,
): FairBaseline =>
  fairBaselineCache(prepared, baselineKey(options, currentYear), () =>
    fairBaseline(
      ensemble,
      withChanges(
        ensemble.file.ssp[options.ssp],
        [adjustmentOf(prepared, options, currentYear)],
        prepared.baseYear,
      ),
      currentYear,
    ),
  );

/**
 * The baseline temperature by band: FaIR's on the SSP with the population baseline's farm
 * emissions (or, without FaIR, the SSP's plus their pulse responses), plus what each module adds
 * in registry order (the data centres beyond the SSP, then the permafrost release the warming
 * so far causes).
 */
const baselineTemperature = (
  prepared: Prepared,
  options: Options,
  currentYear: number,
): Record<Band, BaselineBand> =>
  baselineCache(prepared, baselineKey(options, currentYear), () => {
    const { climate } = prepared.data;
    const tYears = range(FIRST_YEAR, END_YEAR);
    const total = climate.scenarioTemperature[options.ssp];
    const adjustmentEmissions = adjustmentOf(prepared, options, currentYear);
    const ensemble = ensembleIn(prepared, options);
    const fair = ensemble
      ? warmingBand(fairBaselineOf(prepared, options, currentYear, ensemble), tYears)
      : null;
    return bandRecord((band) => {
      const farm =
        adjustmentEmissions.length > 0
          ? warmingByGas(
              adjustmentEmissions,
              prepared.baseYear,
              climate,
              options.climate,
              band,
              tYears,
            )
          : gasRecord(() => zerosOn(tYears));
      const start = fair
        ? fair[band]
        : addSeries(seriesOn(total, total[band], tYears), sumOfGases(farm));
      return MODULES.reduce<BaselineBand>(
        (acc, m) => {
          const part = m.hooks.baseline?.({
            prepared,
            options,
            currentYear,
            band,
            tYears,
            temperature: acc.temperature,
          });
          return part
            ? {
                temperature: part.warming
                  ? addSeries(acc.temperature, part.warming)
                  : acc.temperature,
                farm,
                byCause: part.byCause ? [...acc.byCause, part.byCause] : acc.byCause,
                memo: { ...acc.memo, [m.id]: part.memo },
              }
            : acc;
        },
        { temperature: start, farm, byCause: [], memo: {} },
      );
    });
  });

const gasRecord = <T>(f: (g: Gas) => T): Record<Gas, T> => recordFrom(GASES, f);

const subtract = (a: readonly number[], b: readonly number[]): number[] =>
  a.map((v, i) => v - (b[i] ?? 0));

/** Series added up by key, each key's sum. */
const addByKey = <K extends string>(
  records: readonly Partial<Record<K, number[]>>[],
  tYears: readonly number[],
): Partial<Record<K, number[]>> =>
  records.reduce<Partial<Record<K, number[]>>>(
    (acc, r) => ({
      ...acc,
      ...Object.fromEntries(
        (Object.entries(r) as [K, number[]][]).map(([k, v]) => [
          k,
          addSeries(acc[k] ?? zerosOn(tYears), v),
        ]),
      ),
    }),
    {},
  );

/** The modules' warming by cause, added up. */
const modulesByCause = (band: BaselineBand, tYears: readonly number[]): CauseWarming => ({
  byCause: addByKey(
    band.byCause.map((w) => w.byCause),
    tYears,
  ),
  byGas: Object.fromEntries(
    GASES.map((g) => [
      g,
      addByKey(
        band.byCause.map((w) => w.byGas[g] ?? {}),
        tYears,
      ),
    ]),
  ),
  bySector: addBySector(
    band.byCause.map((w) => w.bySector ?? {}),
    tYears,
  ),
});

/** The SSP's attribution added up over its causes, median, on `tYears`. */
const attributionTotal = (climate: Climate, ssp: Ssp, tYears: readonly number[]): number[] =>
  Object.values(climate.attribution[ssp]).reduce<number[]>(
    (acc, b) =>
      addSeries(
        acc,
        tYears.map((y) => valueAt(b.years, b.median, y)),
      ),
    zerosOn(tYears),
  );

/**
 * What the baseline adds to the SSP's attribution in median warming, by cause and each gas's by
 * cause: farming through the population baseline, the rest as the modules split it, and in
 * `other` whatever still parts the attribution from the baseline line, so that the causes add
 * up to it.
 */
const baselineByCause = (
  prepared: Prepared,
  options: Options,
  currentYear: number,
): CauseWarming => {
  const tYears = range(FIRST_YEAR, END_YEAR);
  const band = baselineTemperature(prepared, options, currentYear).median;
  const modules = modulesByCause(band, tYears);
  const byCause = { ...modules.byCause, agriculture: sumOfGases(band.farm) };
  const counted = Object.values(byCause).reduce(
    (acc, v) => addSeries(acc, v),
    attributionTotal(prepared.data.climate, options.ssp, tYears),
  );
  const rest = subtract(band.temperature, counted);
  return {
    byCause: { ...byCause, other: addSeries(byCause.other ?? zerosOn(tYears), rest) },
    byGas: gasRecord((g) => ({
      ...(modules.byGas[g] ?? {}),
      agriculture: [...band.farm[g]],
    })),
    bySector: modules.bySector ?? {},
  };
};

/** Warming avoided each year from the warming change of each band, its range ordered low to high. */
export const avoidedBand = (delta: {
  median: number[];
  p05: number[];
  p95: number[];
}): { median: number[]; p05: number[]; p95: number[] } => {
  const avoided = (v: number | undefined) => 0 - (v ?? 0);
  return {
    median: delta.median.map(avoided),
    p05: delta.p05.map((v, i) => Math.min(avoided(v), avoided(delta.p95[i]))),
    p95: delta.p05.map((v, i) => Math.max(avoided(v), avoided(delta.p95[i]))),
  };
};

const HORIZON_YEARS = [2050, 2100];

/** What a module needs to act: a lever adopted or an option away from its default. */
const acts = (m: LeverModule, ctx: RunContext): boolean =>
  m.levers.some((l) => ctx.adoption(l.id) > 0) ||
  m.options.some(
    (o) => (ctx.options as unknown as Record<string, string>)[o.field] !== o.values[0],
  );

const dietActs = (s: Scenario): boolean =>
  s.shift > 0 || Object.values(s.groupShifts).some((v) => (v ?? 0) > 0);

const causeOfModule = (m: LeverModule): ModuleCause => m.cause ?? DIET_CAUSE;

/** A family's warming from forcing that is no emission, in the cause it mainly acts on. */
const ownWarming = (
  module: LeverModule,
  part: WorldPart,
  cause: CountedCause,
  band: Band,
): number[][] =>
  module.family && part.extraWarming && causeOfModule(module) === cause
    ? [part.extraWarming[band]]
    : [];

/** A family's warming counted in another cause (the energy levers' air pollution). */
const otherWarming = (
  module: LeverModule,
  part: WorldPart,
  cause: CountedCause,
  band: Band,
): number[][] => {
  const own = part.warmingByCause?.[cause];
  return module.family && own ? [own[band]] : [];
};

/**
 * The warming a module's world part adds in a cause, on the temperature years: its own forcing
 * in its own cause, and what it counts in another (the energy levers' air pollution).
 */
const warmingIn = (
  module: LeverModule,
  part: WorldPart,
  cause: CountedCause,
  band: Band,
): number[][] => [
  ...ownWarming(module, part, cause, band),
  ...otherWarming(module, part, cause, band),
];

const zeroPaths = memoPer<readonly number[], GasVector[]>();
const zeroPath = (years: readonly number[]): GasVector[] =>
  zeroPaths(years, 'zero', () => years.map(() => ZERO_GAS));

interface PassFrame {
  ctx: RunContext;
  years: readonly number[];
  tYears: readonly number[];
  /** The scale of the scenario's farm emissions: the baseline's, times a module's scenarioScale. */
  scale: Scale;
  baseScale: Scale;
  shareOf: (family: string) => FamilyShare;
  completeIndex: number;
  /** The multiplier on what the families outside farming change, by year, or none. */
  people: ((year: number) => number) | null;
}

/** The modules that scale the scenario's farm emissions: players every farm family meets. */
const SCALING = MODULES.filter((m) => m.family && m.hooks.scenarioScale);

/** The first module's multiplier on the scenario's farm emissions, or none. */
const scenarioFactorOf = (ctx: RunContext): ((year: number) => number) | null =>
  MODULES.reduce<((year: number) => number) | null>(
    (found, m) => found ?? m.hooks.scenarioScale?.(ctx) ?? null,
    null,
  );

const OUTSIDE_LEVERS = MODULES.filter((m) => m.farm === false).flatMap((m) =>
  m.levers.map((l) => l.id),
);

const outsideCaches = memoPer<Prepared, ReturnType<typeof memoLatest<LeverModule, WorldPart>>>();

const scaledBands = (
  byBand: Record<Band, number[]>,
  years: readonly number[],
  people: (year: number) => number,
): Record<Band, number[]> =>
  bandRecord((b) => byBand[b].map((v, i) => v * people(years[i] as number)));

/** A module's emissions by sector with fewer or more people, worked out when asked for. */
const peopleBySector =
  (
    bySector: NonNullable<WorldPart['bySector']>,
    people: (year: number) => number,
    years: readonly number[],
  ) =>
  () =>
    Object.fromEntries(
      Object.entries(bySector()).map(([s, path]) => [
        s,
        path.map((v, i) => gasVector((g) => v[g] * people(years[i] as number))),
      ]),
    );

/**
 * A world part outside farming with fewer or more people: its emissions scaled by the people
 * each year, its warming from forcing by the people that year (that forcing is short-lived).
 */
const withPeople = (
  part: WorldPart,
  people: ((year: number) => number) | null,
  w: WorldContext,
): WorldPart => {
  const extra = part.extraEmissions;
  const byCause = part.warmingByCause;
  return people
    ? {
        ...part,
        ...(extra && {
          extraEmissions: bandRecord((b) =>
            extra[b].map((v, i) => gasVector((g) => v[g] * people(w.years[i] as number))),
          ),
        }),
        ...(part.extraWarming && {
          extraWarming: scaledBands(part.extraWarming, w.tYears, people),
        }),
        ...(byCause && {
          warmingByCause: Object.fromEntries(
            Object.entries(byCause).map(([c, v]) => [c, scaledBands(v, w.tYears, people)]),
          ),
        }),
        ...(part.bySector && {
          bySector: peopleBySector(part.bySector, people, w.years),
        }),
      }
    : part;
};

/**
 * The world part of a module outside farming with the families in `inPlay` acting, kept per set
 * of them and keyed by what it reads, so a move of farming redoes none.
 */
const outsideWorld = (
  ctx: RunContext,
  module: LeverModule,
  inPlay: string,
  w: WorldContext,
  people: ((year: number) => number) | null,
): WorldPart =>
  outsideCaches(ctx.prepared, inPlay, () => memoLatest<LeverModule, WorldPart>())(
    module,
    JSON.stringify([
      OUTSIDE_LEVERS.map((id) => ctx.adoption(id)),
      ctx.options,
      ctx.scenario.rampEnd,
      ctx.scenario.timing ?? null,
      ctx.currentYear,
    ]),
    () => withPeople(module.hooks.world?.(ctx, w) ?? {}, people, w),
  );

/** One pass of the emission changes: what every family changes, by band and cause. */
interface Pass {
  parts: CountryParts[];
  countries: CountryResult[];
  world: { module: LeverModule; part: WorldPart }[];
  /** Yearly emission changes by band, family and cause. */
  paths: Partial<Record<Band, Record<string, ByCause<GasVector[]>>>>;
}

/**
 * The emission changes of the production `steps` and of `modules`' hooks, in `bands`: each
 * country's parts, then the modules' world parts, then each family's yearly changes by cause.
 */
const emissionsPass = (
  frame: PassFrame,
  steps: readonly Step[],
  modules: readonly LeverModule[],
  bands: readonly Band[],
): Pass => {
  const { ctx, years, tYears, scale, shareOf, completeIndex } = frame;
  const { prepared, options } = ctx;
  const intensityCuts = modules.flatMap((m) => {
    const cut = m.hooks.intensity?.(ctx);
    return cut ? [{ family: familyOf(m), cut }] : [];
  });
  const countryHooks = modules.flatMap((m) => {
    const hook = m.hooks.country?.(ctx);
    return hook ? [{ cause: causeOfModule(m), hook }] : [];
  });
  const cakeOfs = steps.map((s) => cakeDemandOf(prepared, options, s.run.change));
  const grid = farmGridOf(ctx);
  // A pass of the breakdown reads the median alone and none of the countries' diets.
  const food = bands.length > 1 ? (steps[0] as Step).run.food : null;
  const parts = prepared.countries.map((pc) =>
    countryParts(
      pc,
      food ? (food[pc.country.iso3] as ItemVector) : null,
      steps.map((s, k) => ({
        family: s.family,
        change: s.run.change[pc.country.iso3] as ItemVector,
        cake: (cakeOfs[k] as (pc: PreparedCountry) => CakeDemand)(pc),
      })),
      prepared,
      options,
      intensityCuts,
      countryHooks,
      bands,
      grid ? grid.share(pc) : null,
    ),
  );
  const countries = parts.map((p) => p.result);
  const w: WorldContext = {
    countries,
    years,
    tYears,
    completeIndex,
    baselineScale: frame.baseScale,
  };
  const world = modules.map((module) => ({
    module,
    part:
      module.farm === false
        ? outsideWorld(ctx, module, '*', w, frame.people)
        : (module.hooks.world?.(ctx, w) ?? {}),
  }));
  const ownOf = (family: string) => world.find((w) => w.module.family === family);
  const clearingPaths = causeRecord((c) => {
    const lagged = builtUpPaths(parts, c, years, scale, shareOf);
    const constant = Object.fromEntries(
      Object.entries(clearingOf(parts, c))
        .filter(([, v]) => !isZero(v.own) || !isZero(v.joint))
        .map(([f, v]) => [f, familyPath(NO_FARM, v, years, scale, shareOf(f))]),
    );
    return Object.fromEntries(
      [...new Set([...Object.keys(constant), ...Object.keys(lagged)])].map((f) => [
        f,
        plusPath(constant[f], lagged[f]) as GasVector[],
      ]),
    );
  });
  /** A family's emissions after the farm in a cause, scaled and ramped like its farm emissions. */
  const chainOwn = (f: string, c: ChainCause): GasVector => {
    const a = { ...ZERO_GAS };
    for (const p of parts) {
      const v = p.chainFarm[f]?.[c];
      if (v) {
        addInPlace(a, v);
      }
    }
    return a;
  };
  /** Each family's chain path in each cause, once per pass, as it does not depend on the band. */
  const chainPaths = new Map<string, GasVector[] | undefined>(
    FAMILIES.flatMap((f) =>
      CHAIN_CAUSES.map((c) => {
        const own = chainOwn(f, c);
        return [
          `${f}|${c}`,
          isZero(own)
            ? undefined
            : familyPath({ own, joint: ZERO_GAS }, NO_CLEARING, years, scale, shareOf(f)),
        ] as const;
      }),
    ),
  );
  const chainPath = (f: string, c: CountedCause): GasVector[] | undefined =>
    chainPaths.get(`${f}|${c}`);
  /** A family's farm emissions in a band, or none, their grid electricity following the grid. */
  const farmPath = (f: string, band: Band): GasVector[] => {
    const farm = farmTotal(parts, f, band);
    const onGrid = grid
      ? gridPath(gridTotal(parts, f), grid.ratio, years, scale, shareOf(f).own)
      : undefined;
    return isZero(farm.own) && isZero(farm.joint)
      ? zeroPath(years)
      : (plusPath(familyPath(farm, NO_CLEARING, years, scale, shareOf(f)), onGrid) as GasVector[]);
  };
  /**
   * A farm family's paths: its farm emissions and the streams counted in farming (the carbon of
   * uncaught fish) in farming, its clearing in the other causes.
   */
  const farmPaths = (f: string, band: Band): ByCause<GasVector[]> =>
    causeRecord((c) =>
      c === 'agriculture'
        ? (plusPath(farmPath(f, band), clearingPaths.agriculture[f]) as GasVector[])
        : (plusPath(clearingPaths[c][f], chainPath(f, c)) ?? zeroPath(years)),
    );
  /**
   * A family's own emissions, all in the cause it mainly acts on; a farm family's are added to its
   * farm paths (the grid's CO₂ that clean farm energy adds back as the grid changes).
   */
  const ownPaths = (module: LeverModule, extra: GasVector[], f: string, band: Band) => {
    const onFarm = module.farm === false ? null : farmPaths(f, band);
    return causeRecord((c) => {
      const farm = onFarm ? onFarm[c] : zeroPath(years);
      return c === causeOfModule(module) ? (plusPath(farm, extra) as GasVector[]) : farm;
    });
  };
  const pathsIn = (band: Band): Record<string, ByCause<GasVector[]>> =>
    Object.fromEntries(
      FAMILIES.map((f) => {
        const own = ownOf(f);
        const extra = own?.part.extraEmissions?.[band];
        return [f, extra && own ? ownPaths(own.module, extra, f, band) : farmPaths(f, band)];
      }),
    );
  return {
    parts,
    countries,
    world,
    paths: Object.fromEntries(bands.map((b) => [b, pathsIn(b)])),
  };
};

/**
 * A family's CO₂e avoided in a cause once the shift is complete, kg a year: its emissions' at
 * GWP100, and, in its own cause, what its world part counts for beyond them.
 */
const avoidedCo2eAtEnd = (
  atEnd: GasVector | undefined,
  own: { module: LeverModule; part: WorldPart } | undefined,
  cause: CountedCause,
  completeIndex: number,
): number => {
  const beyond =
    own && cause === causeOfModule(own.module)
      ? (own.part.co2eAdjustment?.[completeIndex] ?? 0)
      : 0;
  return atEnd ? -co2eOf(atEnd) - beyond : 0;
};

/** The warming avoided in `year`: the emissions' and the extra forcing's, with its sign. */
const avoidedAt = (warming: number, extras: number[][], year: number): number =>
  0 - (warming + sum(extras.map((e) => e[year - FIRST_YEAR] ?? 0)));

/** The length of the first part of `pathValues`: [2050, 2100, CO₂e] for each cause. */
const HORIZON_SIZE = COUNTED_CAUSES.length * 3;

/**
 * The values of yearly emission changes by cause, as one vector: for each cause in
 * `COUNTED_CAUSES`, [2050, 2100, CO₂e] (the warming avoided at the horizons and the CO₂e avoided
 * once the shift is complete), then for each cause the warming avoided each year of `frame.years`.
 */
const pathValues = (
  frame: PassFrame,
  pathOf: (c: CountedCause) => readonly GasVector[],
  extrasOf: (c: CountedCause) => number[][],
  co2eAt: (c: CountedCause, atEnd: GasVector | undefined) => number,
): number[] => {
  const { ctx, completeIndex, years } = frame;
  const { climate } = ctx.prepared.data;
  const warmingAt = (c: CountedCause, at: readonly number[]) =>
    warmingFrom(pathOf(c), ctx.currentYear, climate, ctx.options.climate, 'median', at);
  const horizons = COUNTED_CAUSES.flatMap((c) => {
    const warming = warmingAt(c, HORIZON_YEARS);
    const extras = extrasOf(c);
    return [
      ...HORIZON_YEARS.map((y, h) => avoidedAt(warming[h] ?? 0, extras, y)),
      co2eAt(c, pathOf(c)[completeIndex]),
    ];
  });
  const yearly = COUNTED_CAUSES.flatMap((c) => {
    const warming = warmingAt(c, years);
    const extras = extrasOf(c);
    return years.map((y, i) => avoidedAt(warming[i] ?? 0, extras, y));
  });
  return [...horizons, ...yearly];
};

/** A family's `pathValues`, read on the median of a pass. */
const familyValues = (pass: Pass, frame: PassFrame, family: string): number[] => {
  const own = pass.world.find((w) => w.module.family === family);
  const paths = pass.paths.median?.[family];
  return pathValues(
    frame,
    (c) => paths?.[c] ?? [],
    (c) => (own ? warmingIn(own.module, own.part, c, 'median') : []),
    (c, atEnd) => avoidedCo2eAtEnd(atEnd, own, c, frame.completeIndex),
  );
};

const passCaches = memoPer<
  Prepared,
  ReturnType<typeof memoLatest<Prepared, Map<string, number[]>>>
>();

/**
 * The family values of a breakdown pass, one kept per set of production families in play: a
 * pass without the diet is not redone while only the diet moves, and none is while a lever
 * outside farming moves.
 */
const passCache = (prepared: Prepared, inPlay: string) => {
  const memo = passCaches(prepared, inPlay, () => memoLatest<Prepared, Map<string, number[]>>());
  return (key: string, compute: () => Map<string, number[]>) => memo(prepared, key, compute);
};

/**
 * The by-family breakdown, by cause: each acting family's Shapley value (attribution.ts) over
 * the acting families. Farming's families interact only through production (the diet and less
 * waste): the others act on the production the steps leave and not on each other, so a
 * coalition's farm worth is read from one pass per set of production families in it, at most
 * four, rather than one run per coalition. The families outside farming interact with each
 * other but not with farming: their worth is their world hooks run with the others' levers off.
 */
const FARM_MODULES = MODULES.filter((m) => m.farm === true || (m.family && m.farm !== false));

/**
 * The families acting in a run, as the breakdown counts them: those that change production (the
 * diet, the supply steps, and the modules that scale the farm emissions), those that act on the
 * production they leave, and those outside farming.
 */
const playersOf = (ctx: RunContext, chains: readonly Chain[]) => {
  const scaling = SCALING.filter((m) => m.hooks.scenarioScale?.(ctx)).map(familyOf);
  const production = [
    ...(dietActs(ctx.scenario) ? ['diet'] : []),
    ...chains.map((c) => c.family),
    ...scaling,
  ];
  const dependent = FARM_MODULES.filter(
    (m) => m.family && !m.hooks.scenarioScale && !production.includes(familyOf(m)) && acts(m, ctx),
  ).map(familyOf);
  const outside = MODULES.filter((m) => m.family && m.farm === false && acts(m, ctx)).map(familyOf);
  return { scaling, production, dependent, outside };
};

/** The adoption of every lever of `families`, which a pass of them depends on. */
const leversOf = (ctx: RunContext, families: readonly string[]): number[] =>
  MODULES.filter((m) => families.includes(familyOf(m))).flatMap((m) =>
    m.levers.map((l) => ctx.adoption(l.id)),
  );

/** Each family's Shapley values: at the horizons, and each year by cause (`pathValues`' parts). */
interface Shares {
  horizons: Map<string, number[]>;
  yearly: Map<string, number[]>;
}

const familyShares = (frame: PassFrame, full: Pass, chains: readonly Chain[]): Shares => {
  const { ctx } = frame;
  const { scaling, production, dependent, outside } = playersOf(ctx, chains);
  const players = [...production, ...dependent, ...outside];
  const fullKey = production.join('|');
  const size = HORIZON_SIZE;
  const length = size + COUNTED_CAUSES.length * frame.years.length;
  const valuesOf = (pass: Pass | null, families: readonly string[]) =>
    new Map(
      families.map((f) => [f, pass ? familyValues(pass, frame, f) : new Array(length).fill(0)]),
    );
  const fullValues = valuesOf(full, players);
  const passes = new Map<string, Map<string, number[]>>([[fullKey, fullValues]]);
  /** A pass's values, looked up once per set of production families rather than per coalition. */
  const passValues = (inPlay: readonly string[]): Map<string, number[]> => {
    const key = inPlay.join('|');
    if (!passes.has(key)) {
      passes.set(key, otherPass(inPlay, key));
    }
    return passes.get(key) as Map<string, number[]>;
  };
  /** The values of a pass with only the production families `inPlay`, kept per set of them. */
  const otherPass = (inPlay: readonly string[], key: string): Map<string, number[]> => {
    const { scenario, options, currentYear } = ctx;
    const { shift, groupShifts, basis, replacement, where } = scenario;
    const families = [...inPlay, ...dependent];
    return passCache(ctx.prepared, key)(
      JSON.stringify([
        inPlay.includes('diet') ? [shift, groupShifts, basis, replacement, where] : null,
        families,
        leversOf(ctx, families),
        options,
        scenario.rampEnd,
        scenario.timing ?? null,
        currentYear,
      ]),
      () =>
        valuesOf(
          inPlay.length === 0 && dependent.length === 0
            ? null
            : emissionsPass(
                inPlay.some((f) => scaling.includes(f))
                  ? frame
                  : { ...frame, scale: frame.baseScale },
                productionSteps(ctx, chains, (f) => inPlay.includes(f)),
                FARM_MODULES,
                ['median'],
              ),
          families,
        ),
    );
  };
  const outsideModules = MODULES.filter((m) => m.farm === false && outside.includes(familyOf(m)));
  const outsideKey = outside.join('|');
  const outsideCache = new Map<string, Map<string, number[]>>([[outsideKey, fullValues]]);
  /**
   * The values of the families outside farming with only `inPlay` of them acting: their world
   * hooks again, each lever of another family read as not adopted, as they interact with each
   * other (the grid renewable electricity leaves, the methane per kg of fuel the leak levers
   * leave) but not with farming.
   */
  const outsideValues = (inPlay: readonly string[]): Map<string, number[]> => {
    const key = inPlay.join('|');
    if (!outsideCache.has(key)) {
      const off = new Set(
        outsideModules
          .filter((m) => !inPlay.includes(familyOf(m)))
          .flatMap((m) => m.levers.map((l) => l.id)),
      );
      const masked: RunContext = {
        ...ctx,
        adoption: (id) => (off.has(id) ? 0 : ctx.adoption(id)),
      };
      const { years, tYears, completeIndex } = frame;
      const world = outsideModules.map((module) => ({
        module,
        part: outsideWorld(
          masked,
          module,
          key,
          {
            countries: full.countries,
            years,
            tYears,
            completeIndex,
            baselineScale: frame.baseScale,
          },
          frame.people,
        ),
      }));
      const paths = Object.fromEntries(
        world.map(({ module, part }) => [
          familyOf(module),
          causeRecord((c) =>
            c === causeOfModule(module) && part.extraEmissions
              ? part.extraEmissions.median
              : zeroPath(years),
          ),
        ]),
      );
      outsideCache.set(
        key,
        valuesOf({ parts: [], countries: full.countries, world, paths: { median: paths } }, inPlay),
      );
    }
    return outsideCache.get(key) as Map<string, number[]>;
  };
  const zero = new Array<number>(length).fill(0);
  const farmOf = (coalition: readonly string[]) =>
    passValues(production.filter((f) => coalition.includes(f)));
  const awayOf = (coalition: readonly string[]) =>
    outsideValues(outside.filter((f) => coalition.includes(f)));
  const horizons = shapley(players, (coalition) => {
    const farm = farmOf(coalition);
    const away = awayOf(coalition);
    return sumRows(
      coalition.map((f) => (outside.includes(f) ? away : farm).get(f) ?? zero),
      size,
    );
  });
  // The game is farming's plus the outside's, which share no player: each player's yearly value
  // is its value in its own game, over far fewer coalitions than all the players make.
  const yearly = (game: readonly string[], valuesIn: typeof farmOf) =>
    shapley(game, (coalition) =>
      sumRows(
        coalition.map((f) => valuesIn(coalition).get(f) ?? zero),
        length - size,
        size,
      ),
    );
  return {
    horizons,
    yearly: new Map([...yearly([...production, ...dependent], farmOf), ...yearly(outside, awayOf)]),
  };
};

/** What each food of each family split by food is worth on its own, as `pathValues`. */
type FoodWeights = Map<string, Map<string, number[]>>;

const aloneCaches = memoPer<Prepared, ReturnType<typeof memoLatest<Prepared, number[]>>>();

/**
 * A family's values in a pass of it alone, one food in full and every lever else off, times the
 * food's `share`: the worth of that food in the panel, scaled. In full, a pass is redone only
 * when the options, the ramp or what the family's foods read (`key`) change, not on each move.
 */
const aloneValues = (
  frame: PassFrame,
  family: string,
  food: string,
  share: number,
  lever: string | null,
  steps: (ctx: RunContext) => Step[],
  key: unknown,
): number[] => {
  const { prepared, options, scenario, currentYear } = frame.ctx;
  const ctx: RunContext = { ...frame.ctx, adoption: (id) => (id === lever ? 1 : 0) };
  const scaled = SCALING.some((m) => familyOf(m) === family);
  const alone = { ...frame, ctx, ...(scaled ? {} : { scale: frame.baseScale }) };
  // Only the streams that follow production (clearing) and the family's own hooks count in it.
  const modules = FARM_MODULES.filter((m) => m.hooks.country || familyOf(m) === family);
  const values = aloneCaches(prepared, `${family}|${food}`, () => memoLatest<Prepared, number[]>())(
    prepared,
    JSON.stringify([key, options, scenario.rampEnd, scenario.timing ?? null, currentYear]),
    () => familyValues(emissionsPass(alone, steps(ctx), modules, ['median']), alone, family),
  );
  return values.map((v) => v * share);
};

const dietShare = (scenario: Scenario, group: AnimalGroup): number =>
  clamp(scenario.groupShifts[group] ?? scenario.shift, 0, 1);

/** The diet's foods: each animal food it shifts. */
const dietWeights = (frame: PassFrame): Map<string, () => number[]> => {
  const { prepared, scenario, options } = frame.ctx;
  const { basis, replacement, where } = scenario;
  return new Map(
    ANIMAL_GROUPS.filter((g) => dietShare(scenario, g) > 0).map((g) => {
      const only = { ...scenario, shift: 0, groupShifts: { [g]: 1 } };
      return [
        g,
        () =>
          aloneValues(
            frame,
            'diet',
            g,
            dietShare(scenario, g),
            null,
            () => [{ family: 'diet', run: productionChanges(prepared, only, options) }],
            [basis, replacement, where],
          ),
      ];
    }),
  );
};

/** A module's foods when each of its levers is one: each lever adopted. */
const leverWeights = (frame: PassFrame, module: LeverModule): Map<string, () => number[]> => {
  const { prepared, scenario, options, adoption } = frame.ctx;
  const family = familyOf(module);
  const none = noProduction(prepared);
  const steps = (ctx: RunContext): Step[] => {
    const { used, chain } = supplyHooksOf(module, ctx);
    return [
      used || chain
        ? {
            family,
            run: productionChanges(
              prepared,
              scenario,
              options,
              { ...chain, ...(used ? { used } : {}) },
              none.food,
            ),
          }
        : { family: 'diet', run: none },
    ];
  };
  return new Map(
    module.levers
      .filter((l) => adoption(l.id) > 0)
      .map((l) => [
        l.id,
        () => aloneValues(frame, family, l.id, adoption(l.id), l.id, steps, null),
      ]),
  );
};

/** Each item's emissions of `tonnes`, times its `cut` when given, added into its group's. */
const addByGroup = (
  into: readonly GasVector[],
  index: Int32Array,
  tonnes: ItemVector,
  kg: Record<Gas, ItemVector>,
  cut: Record<Gas, ItemVector> | null,
  sign: number,
) => {
  for (const gas of GASES) {
    const k = kg[gas];
    const c = cut?.[gas];
    for (let i = 0; i < index.length; i++) {
      const v = (tonnes[i] as number) * (k[i] as number) * (c ? (c[i] as number) : 1);
      (into[index[i] as number] as GasVector)[gas] += sign * v;
    }
  }
};

/** The change in production of the step at `k` alone, in a country, or none. */
const stepChangeAt = (steps: readonly Step[], k: number, iso3: string): ItemVector | null => {
  const now = steps[k]?.run.change[iso3];
  const before = steps[k - 1]?.run.change[iso3];
  return now ? (before ? now.map((v, i) => v - (before[i] as number)) : now) : null;
};

/**
 * A family's farm emissions in the full pass split by the food group of each item, own and
 * joint: its step's change in production, and what its cut in intensity removes. Clearing and
 * the rest have no item, so these weigh in farming alone.
 */
const groupEmissions = (
  frame: PassFrame,
  steps: readonly Step[],
  module: LeverModule,
): Joint<GasVector>[] => {
  const { ctx } = frame;
  const { prepared, options } = ctx;
  const index = groupIndicesOf(prepared.items);
  const k = steps.findIndex((s) => s.family === familyOf(module));
  const cut = module.hooks.intensity?.(ctx) ?? null;
  const last = steps[steps.length - 1] as Step;
  const own = GROUPS.map(() => ({ ...ZERO_GAS }));
  const joint = GROUPS.map(() => ({ ...ZERO_GAS }));
  prepared.countries.forEach((pc) => {
    const iso3 = pc.country.iso3;
    const kg = countryIntensities(pc, prepared, options.scope).kgPerTonne;
    const change = stepChangeAt(steps, k, iso3);
    if (change) {
      addByGroup(own, index, change, kg, null, 1);
    }
    if (cut) {
      const share = cut(pc, 'median');
      addByGroup(own, index, pc.emitting, kg, share, -1);
      addByGroup(joint, index, last.run.change[iso3] as ItemVector, kg, share, -1);
    }
  });
  return GROUPS.map((_, g) => ({ own: own[g] as GasVector, joint: joint[g] as GasVector }));
};

/** A module's foods when they are food groups: each group, worth its part of the farm emissions. */
const groupWeights = (
  frame: PassFrame,
  steps: readonly Step[],
  module: LeverModule,
): Map<string, () => number[]> => {
  const { years, scale, shareOf } = frame;
  const byGroup = groupEmissions(frame, steps, module);
  return new Map(
    GROUPS.flatMap((g, k) => {
      const farm = byGroup[k] as Joint<GasVector>;
      const path = familyPath(farm, NO_CLEARING, years, scale, shareOf(familyOf(module)));
      return isZero(farm.own) && isZero(farm.joint)
        ? []
        : [
            [
              g,
              () =>
                pathValues(
                  frame,
                  (c) => (c === 'agriculture' ? path : []),
                  () => [],
                  (_, atEnd) => (atEnd ? -co2eOf(atEnd) : 0),
                ),
            ] as const,
          ];
    }),
  );
};

type Weighed = [string, Map<string, () => number[]>];

/**
 * What each food of each acting family split by food is worth on its own: the diet's animal
 * foods and a module's levers alone, a module's food groups as their part of its emissions. A
 * family with one food needs no weight: it is all of it.
 */
const foodWeights = (frame: PassFrame, steps: readonly Step[], chains: readonly Chain[]) => {
  const { ctx } = frame;
  const { production, dependent } = playersOf(ctx, chains);
  const acting = [...production, ...dependent];
  const split = MODULES.filter((m) => m.foods && acting.includes(familyOf(m)));
  const families: Weighed[] = [
    ...(acting.includes('diet') ? [['diet', dietWeights(frame)] as Weighed] : []),
    ...split.map((m): Weighed => [
      familyOf(m),
      m.foods === 'levers' ? leverWeights(frame, m) : groupWeights(frame, steps, m),
    ]),
  ];
  const length = HORIZON_SIZE + COUNTED_CAUSES.length * frame.years.length;
  return new Map(
    families.map(([f, foods]) => [
      f,
      new Map(
        [...foods].map(([food, weigh]) => [
          food,
          foods.size === 1 ? new Array<number>(length).fill(1) : weigh(),
        ]),
      ),
    ]),
  );
};

/**
 * Each acting family's yearly values (`Shares.yearly`, by cause) with the feedback shared out
 * and scaled to FaIR's total each year, as `breakdownOf` does at the horizons.
 */
const yearlyFamilies = (
  yearly: Map<string, number[]>,
  feedback: readonly number[],
  totals: readonly number[] | null,
  years: readonly number[],
): Map<string, number[]> => {
  const players = [...yearly.keys()];
  const n = years.length;
  const causes = COUNTED_CAUSES.length;
  const byYear = years.map((y, i) => {
    const linear = shareOut(
      players.flatMap((f) => COUNTED_CAUSES.map((_, c) => yearly.get(f)?.[c * n + i] ?? 0)),
      0 - (feedback[y - FIRST_YEAR] ?? 0),
    );
    return totals ? scaledTo(linear, totals[y - FIRST_YEAR] ?? 0) : linear;
  });
  return new Map(
    players.map((f, k) => [
      f,
      COUNTED_CAUSES.flatMap((_, c) => byYear.map((shared) => shared[k * causes + c] ?? 0)),
    ]),
  );
};

/**
 * The families split by food, at the horizons and each year: in each cause, each food's own
 * value and the rest of its family's shared out by their sizes (`foodParts`).
 */
const foodSplit = (
  weights: FoodWeights,
  familyCause: Breakdown['summary']['byFamilyCause'],
  yearly: Map<string, number[]>,
  frame: PassFrame,
): { summary: Summary['byFood']; temperature: Record<string, Record<string, number[]>> } => {
  const { years, tYears } = frame;
  const n = years.length;
  const farm = COUNTED_CAUSES.indexOf('agriculture');
  const families = [...weights].map(([family, byFood]) => ({
    family,
    foods: [...byFood.keys()],
    w: [...byFood.values()],
  }));
  const partsOf = (w: readonly number[][], total: number, own: number, fallback: number) =>
    foodParts(
      total,
      w.map((v) => v[own] as number),
      w.map((v) => v[fallback] as number),
    );
  const atHorizon = (measure: keyof Summary['byFood'], offset: number) =>
    Object.fromEntries(
      families.map(({ family, foods, w }) => {
        const byCause = causeRecord((c) =>
          partsOf(
            w,
            familyCause[measure][family]?.[c] ?? 0,
            COUNTED_CAUSES.indexOf(c) * 3 + offset,
            farm * 3 + offset,
          ),
        );
        return [
          family,
          Object.fromEntries(
            foods.map((food, j) => [food, causeRecord((c) => byCause[c][j] ?? 0)]),
          ),
        ];
      }),
    );
  const first = tYears.indexOf(years[0] as number);
  const temperature = Object.fromEntries(
    families.map(({ family, foods, w }) => {
      const values = yearly.get(family);
      const byYear = years.map((_, i) =>
        COUNTED_CAUSES.map((_, c) =>
          partsOf(
            w,
            values?.[c * n + i] ?? 0,
            HORIZON_SIZE + c * n + i,
            HORIZON_SIZE + farm * n + i,
          ),
        ),
      );
      return [
        family,
        Object.fromEntries(
          foods.map((food, j) => [
            food,
            tYears.map((_, t) =>
              t < first ? 0 : sum((byYear[t - first] ?? []).map((parts) => parts[j] ?? 0)),
            ),
          ]),
        ),
      ];
    }),
  );
  return {
    summary: {
      avoidedCo2e: atHorizon('avoidedCo2e', 2),
      avoidedWarming2050: atHorizon('avoidedWarming2050', 0),
      avoidedWarming2100: atHorizon('avoidedWarming2100', 1),
    },
    temperature,
  };
};

/** The people on Earth set by hand are reached in the year the panel shows the levers in place. */
const withPeopleYear = (options: Options, scenario: Scenario): Options =>
  options.people === undefined ? options : { ...options, peopleYear: panelYearOf(scenario) };

const foodsOf = (parts: readonly CountryParts[], chain: boolean): PackedFoods => {
  const byItem = parts.map((p) => p.byItem());
  const keys = [...new Set(byItem.flatMap((r) => Object.keys(r)))];
  return {
    chain,
    parts: keys,
    byCountry: Object.fromEntries(
      parts.map((p, k) => [p.result.iso3, p.foods(keys.map((key) => byItem[k]?.[key]))]),
    ),
  };
};

const summedCut = ([first, ...rest]: readonly Record<Gas, ItemVector>[]): Record<Gas, ItemVector> =>
  gasRecord((g) => addVectors((first as Record<Gas, ItemVector>)[g], ...rest.map((c) => c[g])));

/** The share of each item's intensity that cuts acting one after the other remove: 1 − Π(1 − cut). */
export const combinedCut = (cuts: readonly Record<Gas, ItemVector>[]): Record<Gas, ItemVector> =>
  gasRecord((g) => {
    const out = new Float64Array((cuts[0] as Record<Gas, ItemVector>)[g].length);
    for (let i = 0; i < out.length; i++) {
      let left = 1;
      for (const c of cuts) {
        left = left * (1 - (c[g][i] as number));
      }
      out[i] = 1 - left;
    }
    return out;
  });

const INTENSITY_MODULES = MODULES.filter((m) => m.hooks.intensity);

/**
 * The levers' share of each item's intensity removed in a country, median, combined, and what it
 * depends on (each module's intensity key, so moving another lever or option keeps the
 * footprints' frame); none without an intensity lever.
 */
const leverCut = (ctx: RunContext): { key: string; of: FootprintCut } | null => {
  const hooks = INTENSITY_MODULES.flatMap((m) => {
    const hook = m.hooks.intensity?.(ctx);
    return hook ? [hook] : [];
  });
  const keys = INTENSITY_MODULES.map(
    (m) =>
      m.hooks.intensityKey?.(ctx) ??
      JSON.stringify([m.levers.map((l) => ctx.adoption(l.id)), ctx.options, ctx.currentYear]),
  );
  return hooks.length === 0
    ? null
    : {
        key: keys.join('|'),
        of: (pc) => combinedCut(hooks.map((h) => h(pc, 'median'))),
      };
};

/** Each country's food footprint per person, today and with the levers, by ISO3. */
const footprintsOf = (ctx: RunContext, steps: readonly Step[]): Breakdown['footprints'] => {
  const { prepared, options } = ctx;
  const last = steps[steps.length - 1];
  return Object.fromEntries(
    foodFootprints(prepared, options.scope, options.feed, last?.run.supply ?? {}, leverCut(ctx)),
  );
};

/** What a run works from: its context, the supply chains and production steps, and the frame of
 * its emission passes. */
/** Each id's share by year, computed once over `years` and read from the table after. */
const memoShares = (scenario: Scenario, years: readonly number[], currentYear: number) => {
  const cache = new Map<string, (year: number) => number>();
  const first = years[0] ?? currentYear;
  return (id: string): ((year: number) => number) => {
    const key = scenario.timing?.[id] ? id : '';
    const found = cache.get(key);
    if (found) {
      return found;
    }
    const share = shareOf(scenario, id, currentYear);
    const table = Float64Array.from(years, share);
    const read = (year: number) => {
      const k = year - first;
      return k >= 0 && k < table.length ? (table[k] as number) : share(year);
    };
    cache.set(key, read);
    return read;
  };
};

/**
 * Each family's share by year: the diet's is the shift's; a lever family's is its levers' shares
 * weighted by their adoption, which is its own share when they share a timing.
 */
const familySharesOf = (ctx: RunContext): ((family: string) => FamilyShare) => {
  const diet = ctx.shareOf(SHIFT_TIMING);
  const cache = new Map<string, FamilyShare>();
  const leversOf = (family: string) =>
    MODULES.filter((m) => familyOf(m) === family).flatMap((m) => m.levers.map((l) => l.id));
  const ownOf = (family: string): ((year: number) => number) => {
    if (family === 'diet') {
      return diet;
    }
    const weighed = leversOf(family)
      .map((id) => ({ a: ctx.adoption(id), share: ctx.shareOf(id) }))
      .filter((w) => w.a > 0);
    const total = sum(weighed.map((w) => w.a));
    const distinct = new Set(weighed.map((w) => w.share));
    return distinct.size <= 1
      ? (weighed[0]?.share ?? ctx.shareOf(''))
      : (year) => sum(weighed.map((w) => w.a * w.share(year))) / total;
  };
  return (family) => {
    const found = cache.get(family);
    if (found) {
      return found;
    }
    const share = { own: ownOf(family), diet };
    cache.set(family, share);
    return share;
  };
};

const runFrame = (prepared: Prepared, scenario: Scenario, given: Options, currentYear: number) => {
  const options = withPeopleYear(given, scenario);
  const { climate } = prepared.data;
  const levers = scenario.levers ?? {};
  const years = range(currentYear, END_YEAR);
  const shareOfId = memoShares(scenario, years, currentYear);
  const ctx: RunContext = {
    prepared,
    scenario,
    options,
    currentYear,
    adoption: (id) => adoptionOf(levers, id),
    shareOf: shareOfId,
  };
  const chains = chainsOf(ctx);
  const steps = productionSteps(ctx, chains, () => true);
  const tYears = range(FIRST_YEAR, END_YEAR);
  const scale = tabulate(
    baselineScale(
      baselineOf(options),
      climate,
      worldPopulationOf(prepared, options, currentYear),
      prepared.baseYear,
    ),
    years,
  );
  const completeIndex =
    Math.min(Math.max(completeYearOf(scenario), currentYear), END_YEAR) - currentYear;
  const people = peopleOf(prepared, options, currentYear);
  const factor = scenarioFactorOf(ctx);
  const frame: PassFrame = {
    ctx,
    years,
    tYears,
    scale: factor ? tabulate((g, y) => scale(g, y) * factor(y), years) : scale,
    baseScale: scale,
    shareOf: familySharesOf(ctx),
    completeIndex,
    people,
  };
  return { options, climate, ctx, chains, steps, years, tYears, scale, completeIndex, frame };
};

/**
 * Each family's yearly emission change (median, every cause), kg a year from the current year,
 * for checking the breakdown against a climate model that is not linear in them.
 */
export const familyEmissionPaths = (
  prepared: Prepared,
  scenario: Scenario,
  given: Options,
  currentYear: number,
): { years: number[]; byFamily: Record<string, GasVector[]> } => {
  const { frame, steps, years } = runFrame(prepared, scenario, given, currentYear);
  const pass = emissionsPass(frame, steps, MODULES, ['median']);
  return {
    years,
    byFamily: Object.fromEntries(
      FAMILIES.map((f) => {
        const byCause = pass.paths.median?.[f] as ByCause<GasVector[]>;
        return [f, sumPaths(COUNTED_CAUSES.map((c) => byCause[c]))];
      }),
    ),
  };
};

/** FaIR's part of a run: its baseline and scenario across members, the warming the scenario
 * avoids member by member, and the CO₂ in the air. */
type FairPart = {
  baseline: BandSeries;
  scenario: BandSeries;
  avoided: BandSeries;
  co2: { baseline: BandSeries; scenario: BandSeries };
};

const fairRun = (
  ensemble: Ensemble,
  baseline: FairBaseline,
  change: readonly GasVector[],
  tYears: readonly number[],
): FairPart => {
  const bands = baselineBandsOf(baseline, tYears);
  const scenario = scenarioBands(ensemble, baseline, change, tYears);
  return {
    baseline: bands.warming,
    scenario: scenario.warming,
    avoided: scenario.avoided,
    co2: { baseline: bands.co2, scenario: scenario.co2 },
  };
};

/** FaIR's part of a run with the levers' emission `change` (kg a year from the current year),
 * or none when the model adds up pulse responses. */
const fairPartOf = (
  prepared: Prepared,
  options: Options,
  currentYear: number,
  change: readonly GasVector[],
  tYears: readonly number[],
): FairPart | null => {
  const ensemble = ensembleIn(prepared, options);
  return ensemble
    ? fairRun(ensemble, fairBaselineOf(prepared, options, currentYear, ensemble), change, tYears)
    : null;
};

/**
 * The warming avoided each year: FaIR's, member by member, less what the levers' other forcing
 * and the feedback add, band by band; each end of the range takes the nearer or farther of
 * theirs.
 */
const avoidedWithFair = (fair: BandSeries, other: Record<Band, number[]>) => {
  const at = (band: Band, i: number) => 0 - (other[band][i] ?? 0);
  return {
    median: fair.median.map((v, i) => v + at('median', i)),
    p05: fair.p05.map((v, i) => v + Math.min(at('p05', i), at('p95', i))),
    p95: fair.p95.map((v, i) => v + Math.max(at('p05', i), at('p95', i))),
  };
};

/** `parts` scaled to add up to `total`; kept as they are when they add up to nothing. */
export const scaledTo = (parts: readonly number[], total: number): number[] => {
  const s = sum(parts);
  return Math.abs(s) < 1e-12 ? [...parts] : parts.map((v) => (v * total) / s);
};

/** Rows (one per cause) of yearly values scaled so each year's add up to `totals`. */
const scaledColumns = (
  rows: readonly number[][],
  totals: readonly number[],
  apply: boolean,
): number[][] => (apply ? byColumns(rows, totals) : [...rows]);

const byColumns = (rows: readonly number[][], totals: readonly number[]): number[][] => {
  const columns = totals.map((total, i) =>
    scaledTo(
      rows.map((r) => r[i] ?? 0),
      total,
    ),
  );
  return rows.map((_, c) => columns.map((col) => col[c] as number));
};

/** The warming avoided each year: FaIR's with the levers' other forcing and the feedback, or
 * the pulse responses' from the change of each band. */
const avoidedOf = (
  fair: FairPart | null,
  delta: Record<Band, number[]>,
  other: Record<Band, number[]>,
): { median: number[]; p05: number[]; p95: number[] } =>
  fair ? avoidedWithFair(fair.avoided, other) : avoidedBand(delta);

/** The surface ocean's pH: from FaIR's CO₂ when it runs, else from the SSP's CO₂ changed by the
 * pulse response of the levers' CO₂. */
const oceanOf = (
  fair: FairPart | null,
  climate: Climate,
  ssp: Ssp,
  co2Change: readonly number[],
  currentYear: number,
) =>
  fair
    ? oceanFromCo2(fair.co2.baseline, fair.co2.scenario)
    : oceanPaths(climate, ssp, co2Change, currentYear);

/** A run in two parts: the result, then its breakdown, which needs passes of its own. */
export interface SplitRun {
  result: FirstResult;
  breakdown: () => Breakdown;
}

/** The breakdown's places in a result, held until it is filled, so a whole run's keys keep their order. */
const PENDING: { [K in 'summary' | 'temperature']: Partial<Breakdown[K]> } = {
  summary: { byFamily: undefined, byFamilyCause: undefined, byCause: undefined, byFood: undefined },
  temperature: {
    avoidedByCause: undefined,
    avoidedByGas: undefined,
    avoidedBySector: undefined,
    avoidedByFood: undefined,
  },
};

/**
 * The avoided warming split by cause and by each gas of a cause: the causes' pulse responses
 * with the feedback shared out, scaled to FaIR's total when it runs.
 */
const causeSplit = (
  frame: PassFrame,
  full: Pass,
  feedback: readonly number[],
  avoided: readonly number[],
  withFair: boolean,
): Omit<Breakdown['temperature'], 'avoidedByFood'> => {
  const { ctx, tYears } = frame;
  const { currentYear, options } = ctx;
  const { climate } = ctx.prepared.data;
  const { world } = full;
  const causeGas = causeRecord((c) =>
    warmingByGas(
      sumPaths(FAMILIES.map((f) => full.paths.median?.[f]?.[c] ?? [])),
      currentYear,
      climate,
      options.climate,
      'median',
      tYears,
    ),
  );
  const causeChange = causeRecord((c) =>
    addSeries(
      sumOfGases(causeGas[c]),
      sumSeries(
        world.flatMap((w) => warmingIn(w.module, w.part, c, 'median')),
        tYears,
      ),
    ),
  );
  // With FaIR, the causes' pulse responses only share its total out.
  const linearShares = shareFeedback(
    COUNTED_CAUSES.map((c) => causeChange[c]),
    feedback,
  );
  const causeShares = scaledColumns(
    linearShares,
    avoided.map((v) => 0 - v),
    withFair,
  );
  const avoidedByCause = causeRecord((c) =>
    (causeShares[COUNTED_CAUSES.indexOf(c)] ?? []).map((v) => 0 - v),
  );
  const leverGas = Object.fromEntries(
    GAS_LEVER_CAUSES.map((c) => [
      c,
      gasShares(causeGas[c], causeChange[c], causeShares[COUNTED_CAUSES.indexOf(c)] ?? []),
    ]),
  ) as Record<GasLeverCause, Record<Gas, number[]>>;
  const avoidedByGas = Object.fromEntries(
    GASES.map((g) => [
      g,
      Object.fromEntries(GAS_LEVER_CAUSES.map((c) => [c, leverGas[c][g].map((v) => 0 - v)])),
    ]),
  ) as Record<Gas, Record<GasLeverCause, number[]>>;

  return {
    avoidedByCause,
    avoidedByGas,
    avoidedBySector: sectorSplit(frame, world, causeChange.fossilIndustry, avoidedByCause),
  };
};

/**
 * The avoided warming of fossil fuels and industry by sector: what each module places in a sector
 * (the pulse responses of its emissions there, and its own forcing), the rest of the cause's
 * change split like the scenario's warming, scaled each year to the cause's avoided warming.
 */
const sectorSplit = (
  frame: PassFrame,
  world: readonly { module: LeverModule; part: WorldPart }[],
  change: readonly number[],
  avoidedByCause: ByCause<number[]>,
): BySector =>
  avoidedByCause.fossilIndustry.some((v) => v !== 0)
    ? actingSectorSplit(frame, world, change, avoidedByCause)
    : recordFrom(FOSSIL_SECTORS, () => zerosOn(frame.tYears));

const emits = (path: readonly GasVector[]) => path.some((v) => GASES.some((g) => v[g] !== 0));

const actingSectorSplit = (
  frame: PassFrame,
  world: readonly { module: LeverModule; part: WorldPart }[],
  change: readonly number[],
  avoidedByCause: ByCause<number[]>,
): BySector => {
  const { ctx, tYears } = frame;
  const { climate } = ctx.prepared.data;
  const warming = (path: readonly GasVector[]) =>
    warmingFrom(path, ctx.currentYear, climate, ctx.options.climate, 'median', tYears);
  const placed = world
    .filter((w) => causeOfModule(w.module) === 'fossilIndustry' && w.part.bySector)
    .map(({ part }) =>
      Object.fromEntries(
        (Object.entries(part.bySector?.() ?? {}) as [FossilSector, GasVector[]][])
          .filter(([s, path]) => emits(path) || s === part.extraWarmingSector)
          .map(([s, path]) => [
            s,
            s === part.extraWarmingSector && part.extraWarming
              ? addSeries(warming(path), part.extraWarming.median)
              : warming(path),
          ]),
      ),
    );
  const linear = splitBySector(
    change,
    addBySector(placed, tYears),
    sectorShares(climate, ctx.options.ssp, tYears),
  );
  const rows = byColumns(
    FOSSIL_SECTORS.map((s) => linear[s]),
    avoidedByCause.fossilIndustry.map((v) => 0 - v),
  );
  return recordFrom(FOSSIL_SECTORS, (_, i) => (rows[i] ?? []).map((v) => 0 - v));
};

/**
 * The by-family breakdown from the families' Shapley values: the feedback at the horizons shared
 * out, then scaled to FaIR's totals when it runs.
 */
const breakdownOf = (
  shares: Map<string, number[]>,
  feedbackAt: readonly number[],
  totalsAt: readonly number[] | null,
): Omit<Breakdown['summary'], 'byFood'> => {
  const players = [...shares.keys()];
  const causes = COUNTED_CAUSES.length;
  const sharedAt = HORIZON_YEARS.map((_, h) => {
    const linear = shareOut(
      players.flatMap((f) => COUNTED_CAUSES.map((_, c) => shares.get(f)?.[c * 3 + h] ?? 0)),
      feedbackAt[h] as number,
    );
    return totalsAt ? scaledTo(linear, totalsAt[h] as number) : linear;
  });
  const warmingOf = (family: string, c: number, h: number): number => {
    const k = players.indexOf(family);
    return k < 0 ? 0 : (sharedAt[h]?.[k * causes + c] ?? 0);
  };
  const co2eOfFamily = (family: string, c: number): number => shares.get(family)?.[c * 3 + 2] ?? 0;
  const perFamily = (f: (family: string) => number): Record<string, number> =>
    Object.fromEntries(FAMILIES.map((family) => [family, f(family)]));
  const byCauseOf = (f: (family: string, c: number) => number) =>
    Object.fromEntries(
      FAMILIES.map((family) => [family, causeRecord((c) => f(family, COUNTED_CAUSES.indexOf(c)))]),
    ) as Record<string, ByCause<number>>;
  const familyCause = {
    avoidedCo2e: byCauseOf(co2eOfFamily),
    avoidedWarming2050: byCauseOf((family, c) => warmingOf(family, c, 0)),
    avoidedWarming2100: byCauseOf((family, c) => warmingOf(family, c, 1)),
  };
  const totalOf = (r: ByCause<number>) => sum(COUNTED_CAUSES.map((c) => r[c]));
  const causeTotal = (r: Record<string, ByCause<number>>) =>
    causeRecord((c) => sum(FAMILIES.map((f) => r[f]?.[c] ?? 0)));
  return {
    byFamily: {
      avoidedCo2e: perFamily((f) => totalOf(familyCause.avoidedCo2e[f] as ByCause<number>)),
      avoidedWarming2050: perFamily((f) =>
        totalOf(familyCause.avoidedWarming2050[f] as ByCause<number>),
      ),
      avoidedWarming2100: perFamily((f) =>
        totalOf(familyCause.avoidedWarming2100[f] as ByCause<number>),
      ),
    },
    byFamilyCause: familyCause,
    byCause: {
      avoidedCo2e: causeTotal(familyCause.avoidedCo2e),
      avoidedWarming2050: causeTotal(familyCause.avoidedWarming2050),
      avoidedWarming2100: causeTotal(familyCause.avoidedWarming2100),
    },
  } as Omit<Breakdown['summary'], 'byFood'>;
};

/** The options on that change the baseline's warming but not the world's emissions. */
const uncountedOf = (options: Options): Uncounted[] =>
  (
    [
      ['permafrost', MODULES.some((m) => m.id === 'permafrost') && options.permafrost === 'on'],
      ['dataCentres', options.dataCentres === 'iea'],
      ['people', options.people !== undefined],
    ] as const
  )
    .filter(([, on]) => on)
    .map(([u]) => u);

/** The world's net emissions without and with the levers, when the data has the SSP's. */
const worldNetOf = (
  prepared: Prepared,
  options: Options,
  currentYear: number,
  years: readonly number[],
  change: readonly GasVector[],
  extraCo2e: readonly number[],
): WorldNet | null => {
  const world = prepared.data.climate.worldEmissions?.[options.ssp];
  const adjustment = adjustmentOf(prepared, options, currentYear).slice(
    Math.max(0, currentYear - prepared.baseYear),
  );
  return world ? worldNet(world, years, adjustment, change, extraCo2e, uncountedOf(options)) : null;
};

export const startPrepared = (
  prepared: Prepared,
  scenario: Scenario,
  given: Options,
  currentYear: number,
): SplitRun => {
  const { options, climate, ctx, chains, steps, years, tYears, scale, completeIndex, frame } =
    runFrame(prepared, scenario, given, currentYear);
  const full = emissionsPass(frame, steps, MODULES, BANDS);
  const { countries, world } = full;
  const worldBase = sumBy(countries, (c) => c.emissions);
  const byFamily = bandRecord((band): Record<string, GasVector[]> =>
    Object.fromEntries(
      FAMILIES.map((f) => {
        const byCause = full.paths[band]?.[f] as ByCause<GasVector[]>;
        return [f, sumPaths(COUNTED_CAUSES.map((c) => byCause[c]))];
      }),
    ),
  );
  const differenceIn = bandRecord((band) => sumPaths(FAMILIES.map((f) => byFamily[band][f] ?? [])));
  const baselinePath = years.map((y) => gasVector((g) => worldBase[g] * scale(g, y)));
  const farmDifference = sumPaths(FARM_FAMILIES.map((f) => byFamily.median[f] ?? []));

  const base = baselineTemperature(prepared, options, currentYear);
  const change = baselineByCause(prepared, options, currentYear);
  const extraWarming = bandRecord((band) =>
    sumSeries(
      world.flatMap((w) => [
        ...(w.part.extraWarming ? [w.part.extraWarming[band]] : []),
        ...Object.values(w.part.warmingByCause ?? {}).map((byBand) => byBand[band]),
      ]),
      tYears,
    ),
  );
  const fair = fairPartOf(prepared, options, currentYear, differenceIn.median, tYears);
  const pulses = (band: Band, paths: readonly GasVector[]) =>
    warmingFrom(paths, currentYear, climate, options.climate, band, tYears);
  const spread = bandRecord((band) =>
    fair && band !== 'median'
      ? pulses(band, subtractPaths(differenceIn[band], differenceIn.median))
      : zerosOn(tYears),
  );
  const leversDelta = bandRecord((band) =>
    addSeries(
      fair
        ? addSeries(subtract(fair.scenario[band], fair.baseline[band]), spread[band])
        : pulses(band, differenceIn[band]),
      extraWarming[band],
    ),
  );
  const feedbackDelta = bandRecord((band) =>
    sumSeries(
      MODULES.flatMap((m) => {
        const own = m.hooks.feedback?.({
          prepared,
          options,
          currentYear,
          band,
          tYears,
          temperature: base[band].temperature,
          memo: base[band].memo[m.id],
          delta: leversDelta[band],
        });
        return own ? [own] : [];
      }),
      tYears,
    ),
  );
  const delta = bandRecord((band) => addSeries(leversDelta[band], feedbackDelta[band]));
  const baseline = bandRecord((band) => base[band].temperature);
  const scenarioBand = bandRecord((band) => addSeries(baseline[band], delta[band]));

  const avoidedAt = differenceIn.median[completeIndex];
  const avoided = avoidedAt ? gasVector((g) => 0 - avoidedAt[g]) : ZERO_GAS;
  const seaPaths =
    climate.seaLevel &&
    seaLevelPaths(climate.seaLevel, baseline.median, scenarioBand.median, FIRST_YEAR);
  const avoidedSeries = avoidedOf(
    fair,
    delta,
    bandRecord((band) =>
      addSeries(addSeries(extraWarming[band], feedbackDelta[band]), spread[band]),
    ),
  );
  const avoidedIn = (year: number) => {
    const i = year - FIRST_YEAR;
    return {
      median: avoidedSeries.median[i] ?? 0,
      p05: avoidedSeries.p05[i] ?? 0,
      p95: avoidedSeries.p95[i] ?? 0,
    };
  };

  const result = {
    countries,
    years,
    baselineEmissions: baselinePath,
    scenarioEmissions: baselinePath.map((e, i) => addGas(e, farmDifference[i] as GasVector)),
    seaLevel: seaPaths,
    worldNet: worldNetOf(
      prepared,
      options,
      currentYear,
      years,
      differenceIn.median,
      world.reduce((acc, w) => addSeries(acc, w.part.co2eAdjustment ?? []), zerosOn(years)),
    ),
    ocean: oceanOf(
      fair,
      climate,
      options.ssp,
      differenceIn.median.map((v) => v.co2),
      currentYear,
    ),
    temperature: {
      years: tYears,
      observed: observedOn(climate.observed[options.temperature], tYears),
      baseline,
      scenario: scenarioBand,
      avoided: avoidedSeries,
      ...PENDING.temperature,
      baselineChange: change,
    },
    summary: Object.assign(
      {
        avoided,
        avoidedCo2e:
          co2eOf(avoided) - sum(world.map((w) => w.part.co2eAdjustment?.[completeIndex] ?? 0)),
        avoidedWarming2050: avoidedIn(2050),
        avoidedWarming2100: avoidedIn(2100),
        seaLevel2100: seaPaths && seaLevel2100(seaPaths),
        clipped: [...new Set(steps.flatMap((s) => s.run.clipped))].sort(),
        landBefore: countries.reduce((a, c) => addLand(a, c.land), NO_LAND),
        landFreed: countries.reduce(
          (a, c) => ({
            cropland: a.cropland - c.landChange.cropland,
            pasture: a.pasture - c.landChange.pasture,
          }),
          NO_LAND,
        ),
        ...PENDING.summary,
      },
      ...world.map((w) => w.part.summary ?? {}),
    ) as FirstResult['summary'],
  };
  const totalsAt = fair ? HORIZON_YEARS.map((y) => avoidedIn(y).median) : null;
  return {
    result: Object.assign(result, ...world.map((w) => w.part.result ?? {})) as FirstResult,
    breakdown: () => {
      const shares = familyShares(frame, full, chains);
      const summary = breakdownOf(
        shares.horizons,
        HORIZON_YEARS.map((y) => 0 - (feedbackDelta.median[y - FIRST_YEAR] ?? 0)),
        totalsAt,
      );
      const foods = foodSplit(
        foodWeights(frame, steps, chains),
        summary.byFamilyCause,
        yearlyFamilies(
          shares.yearly,
          feedbackDelta.median,
          fair ? avoidedSeries.median : null,
          years,
        ),
        frame,
      );
      return {
        footprints: footprintsOf(ctx, steps),
        foods: foodsOf(full.parts, prepared.data.chain !== undefined),
        summary: { ...summary, byFood: foods.summary },
        temperature: {
          ...causeSplit(frame, full, feedbackDelta.median, avoidedSeries.median, fair !== null),
          avoidedByFood: foods.temperature,
        },
      };
    },
  };
};

const whole = (run: SplitRun): ScenarioResult => withBreakdown(run.result, run.breakdown());

export const runPrepared = (
  prepared: Prepared,
  scenario: Scenario,
  given: Options,
  currentYear: number,
): ScenarioResult => whole(startPrepared(prepared, scenario, given, currentYear));

/** A run in its two parts, on data prepared once per data object. */
export const startScenario = (
  data: ModelData,
  scenario: Scenario,
  options: Options,
  currentYear: number,
): SplitRun => startPrepared(prepare(data), scenario, options, currentYear);

/**
 * Runs a scenario end to end. The scenario-independent part is prepared once per data
 * object and cached, so repeated calls on slider moves only redo the shift.
 */
export const runScenario = (
  data: ModelData,
  scenario: Scenario,
  options: Options,
  currentYear: number,
): ScenarioResult => whole(startScenario(data, scenario, options, currentYear));
