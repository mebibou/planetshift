/**
 * What a lever changes besides the emissions it cuts: counted in the warming, sized on the
 * Methodology pages but outside the warming, or only named. Texts are `consequences.shared.<key>`,
 * overridden for one lever by `consequences.levers.<lever>.<key>`.
 */
export type ConsequenceStatus = 'counted' | 'sized' | 'named';

export const STATUSES: readonly ConsequenceStatus[] = ['counted', 'sized', 'named'];

export interface Consequence {
  key: string;
  status: ConsequenceStatus;
}

/** One lever's consequences, written `key:status`. */
type Items = readonly `${string}:${ConsequenceStatus}`[];

const CLEAN_FUEL: Items = ['gridPower:counted', 'airPollution:counted', 'fuelSupply:counted'];
const FOOD_LAND: Items = ['landFreed:sized', 'regrowth:counted'];
const METHANE_KEPT: Items = ['co2FromMethane:counted', 'ozone:named'];

const ITEMS: Readonly<Record<string, Items>> = {
  shift: [
    ...FOOD_LAND,
    'lessClearing:counted',
    'cropsReplacing:counted',
    'nutrition:sized',
    'livelihoods:named',
  ],
  feedAdditives: ['needsIncentive:named', 'additiveSafety:named', 'effectFades:named'],
  breedingAndFeed: ['herdRebound:named', 'moreFeedCrops:named', 'animalWelfare:named'],
  manureManagement: ['digesterLeaks:named', 'ammonia:named', 'energyRecovered:named'],
  riceWater: ['n2oRise:counted', 'yields:named', 'waterSaved:named'],
  nitrogenEfficiency: [
    'fertiliserMaking:counted',
    'ammonia:named',
    'additiveSafety:named',
    'waterQuality:named',
  ],
  farmEnergy: ['gridPower:counted', 'heavyMachinery:named', 'airPollution:named'],
  rice: ['cropsReplacing:counted', 'waterSaved:named', 'nutrition:named', 'culture:named'],
  palmOil: ['lessClearing:counted', 'cropsReplacing:counted', 'nonFood:named', 'livelihoods:named'],
  foodWaste: [...FOOD_LAND, 'rebound:sized'],
  supplyLosses: [...FOOD_LAND, 'coldChain:named', 'livelihoods:named'],
  landfills: [
    'legacyWaste:counted',
    'energyRecovered:named',
    'infrastructure:named',
    'airQuality:named',
  ],
  wastewater: [
    'nitrousOxide:named',
    'energyRecovered:named',
    'infrastructure:named',
    'health:named',
  ],
  deforestation: [
    'forestSaved:sized',
    'albedo:named',
    'biodiversity:named',
    'livelihoods:named',
    'leakage:named',
  ],
  peatRewetting: ['methane:counted', 'lessFarming:named', 'biodiversity:named'],
  coverCrops: ['saturation:counted', 'reversal:named', 'yieldsAndN2o:named', 'soilHealth:named'],
  agroforestry: ['saturation:counted', 'reversal:named', 'albedo:named', 'yields:named'],
  biochar: ['permanence:counted', 'feedstock:sized', 'making:named', 'yieldsAndN2o:named'],
  enhancedWeathering: [
    'permanence:counted',
    'mining:sized',
    'rockSupply:sized',
    'unproven:named',
    'yields:named',
  ],
  electricCars: [...CLEAN_FUEL, 'making:counted', 'minerals:sized', 'carsRetired:sized'],
  electricTrucks: [...CLEAN_FUEL, 'making:counted'],
  flyLess: ['contrails:counted', 'fuelSupply:counted'],
  cleanAviationFuel: ['contrails:counted', 'cleanerContrails:named', 'fuelSupply:counted'],
  cleanShipping: [
    'airPollution:counted',
    'noxKept:counted',
    'fuelSupply:counted',
    'ammoniaSlip:named',
  ],
  renewableElectricity: [
    'cleanerGrid:counted',
    'airPollution:counted',
    'making:counted',
    'land:sized',
    'minerals:sized',
    'storageGrid:named',
  ],
  efficientBuildings: [...CLEAN_FUEL, 'fewerHeatPumps:counted'],
  cleanHeating: [...CLEAN_FUEL, 'making:counted', 'heatPumps:sized'],
  cleanIndustry: [...CLEAN_FUEL, 'making:named', 'hydrogenLeak:named'],
  otherIndustry: ['gridPower:counted', 'airPollution:counted', 'land:named', 'making:named'],
  acidN2o: ['destructionFuel:named'],
  directAirCapture: ['gridPower:counted', 'making:counted', 'powerSupply:sized', 'storage:named'],
  oilGasMethane: [...METHANE_KEPT, 'flaring:named'],
  coalMineMethane: [...METHANE_KEPT, 'energyRecovered:named', 'mineSafety:named'],
  hfcPhaseDown: ['refrigerants:named', 'flammable:named', 'coolingPower:named', 'endOfLife:named'],
};

const parse = (item: string): Consequence => {
  const [key = '', status] = item.split(':');
  return { key, status: status as ConsequenceStatus };
};

/** Every lever with consequences, the diet as `shift`. */
export const CONSEQUENCE_LEVERS: readonly string[] = Object.keys(ITEMS);

/** A lever's consequences, counted first, then sized, then named. */
export const leverConsequences = (id: string): Consequence[] =>
  STATUSES.flatMap((status) => (ITEMS[id] ?? []).map(parse).filter((c) => c.status === status));

/** A consequence of a scenario: shared by the levers listed, or one lever's own. */
export interface ScenarioConsequence extends Consequence {
  levers: string[];
}

/**
 * The consequences of the levers used, each once with every lever that has it, grouped by status
 * in the order the levers come.
 */
export const scenarioConsequences = (ids: readonly string[]): ScenarioConsequence[] => {
  const all = ids.flatMap((id) => leverConsequences(id).map((c) => ({ ...c, lever: id })));
  const keyOf = (c: Consequence) => `${c.key}:${c.status}`;
  const keys = [...new Set(STATUSES.flatMap((s) => all.filter((c) => c.status === s).map(keyOf)))];
  return keys.map((k) => {
    const same = all.filter((c) => keyOf(c) === k);
    return { ...parse(k), levers: same.map((c) => c.lever) };
  });
};

/** The i18n key of a consequence's text for one lever, or for several when `lever` is absent. */
export const consequenceTextKey = (
  has: (key: string) => boolean,
  key: string,
  lever?: string,
): string => {
  const own = `consequences.levers.${lever}.${key}`;
  return lever && has(own) ? own : `consequences.shared.${key}`;
};
