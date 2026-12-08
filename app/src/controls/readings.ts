import {
  ANIMAL_GROUPS,
  type AnimalGroup,
  type Country,
  type ModelData,
  type Series,
  type Ssp,
} from '../data/types';
import { EFFICIENCY } from '../levers/industry/model';
import { wasteShare } from '../levers/waste/model';
import type { Scenario, Where } from '../model/api';
import { populationIn } from '../model/prepare';
import { dataValueAt, recordFrom, sum } from '../model/util';
import { needsReadingsOf, type NeedsReadings } from './needs';

const KG_PER_TONNE = 1e3;

/**
 * What the levers mean per person, at full adoption: each animal group's food supply in kg a
 * year, over the people where the shift applies; the food wasted after shops in kg a year, as the
 * waste lever counts it; and by year under each SSP, the km road passengers drive and the heat
 * buildings' boilers deliver, each over the world's people. A deferred file not yet loaded leaves
 * its SSPs out.
 */
export interface Readings {
  dietKg: Record<Where, Record<AnimalGroup, number>>;
  wasteKg: number;
  carKm: Partial<Record<Ssp, Series>>;
  heatKwh: Partial<Record<Ssp, Series>>;
  /** Return trips a year per person who flies today. */
  tripsPerFlier: number | null;
  /** The floor area of today's buildings per person, m². */
  floorM2: number | null;
  needs: NeedsReadings;
}

const people = (c: Country, year: number): number => {
  const p = populationIn(c, year);
  return Number.isFinite(p) ? p : 0;
};

const foodTonnes = (data: ModelData, iso3: string, codes: readonly number[]): number[] =>
  codes.map((code) => data.supply.byCountry[iso3]?.[String(code)]?.food ?? 0);

const kgPerYear = (data: ModelData, countries: readonly Country[], group: AnimalGroup): number => {
  const codes = data.items.filter((i) => i.animal && i.group === group).map((i) => i.code);
  const year = data.supply.baseYear;
  const population = sum(countries.map((c) => people(c, year)));
  const tonnes = sum(countries.flatMap((c) => foodTonnes(data, c.iso3, codes)));
  return population > 0 ? (tonnes * KG_PER_TONNE) / population : 0;
};

const wasteKgPerPerson = (data: ModelData, countries: readonly Country[]): number => {
  const year = data.supply.baseYear;
  const codes = data.items.map((i) => i.code);
  const wasted = countries.map((c) => {
    const food = foodTonnes(data, c.iso3, codes);
    return (
      wasteShare(data.waste.byCountry[c.iso3], Float64Array.from(food), people(c, year)) * sum(food)
    );
  });
  const population = sum(countries.map((c) => people(c, year)));
  return population > 0 ? (sum(wasted) * KG_PER_TONNE) / population : 0;
};

const worldPeople = (countries: readonly Country[], year: number): number =>
  sum(countries.map((c) => people(c, year)));

/** A series of kg of CO₂ a year turned into a quantity per person a year, `perKg` per kg. */
const perPerson = (
  countries: readonly Country[],
  series: Series | undefined,
  perKg: number | undefined,
): Series | null =>
  series && perKg
    ? {
        years: series.years,
        values: series.years.map((y, i) => {
          const n = worldPeople(countries, y);
          return n > 0 ? ((series.values[i] ?? 0) * perKg) / n : 0;
        }),
      }
    : null;

const bySsp = (
  co2: Partial<Record<Ssp, Series | undefined>>,
  countries: readonly Country[],
  perKg: number | undefined,
): Partial<Record<Ssp, Series>> =>
  Object.fromEntries(
    Object.entries(co2).flatMap(([ssp, series]) => {
      const p = perPerson(countries, series, perKg);
      return p ? [[ssp, p]] : [];
    }),
  );

const carKmOf = (data: ModelData): Partial<Record<Ssp, Series>> =>
  bySsp(
    Object.fromEntries(
      Object.entries(data.sectors?.co2 ?? {}).map(([ssp, s]) => [ssp, s.roadPassenger]),
    ),
    data.countries,
    data.sectors?.evKmPerKgCo2?.median,
  );

const heatKwhOf = (data: ModelData): Partial<Record<Ssp, Series>> =>
  bySsp(
    Object.fromEntries(
      Object.entries(data.industry?.co2 ?? {}).map(([ssp, s]) => [ssp, s.buildings]),
    ),
    data.countries,
    data.industry?.heatKwhPerKgCo2?.median,
  );

const floorM2Of = (data: ModelData): number | null => {
  const floor = data.industry?.floorArea;
  const n = floor ? worldPeople(data.countries, floor.year) : 0;
  return floor && n > 0 ? floor.m2 / n : null;
};

export const readingsOf = (data: ModelData): Readings => {
  const countries = data.countries.filter((c) => data.supply.byCountry[c.iso3]);
  const rich = countries.filter((c) => c.highIncome);
  return {
    dietKg: {
      world: recordFrom(ANIMAL_GROUPS, (g) => kgPerYear(data, countries, g)),
      highIncome: recordFrom(ANIMAL_GROUPS, (g) => kgPerYear(data, rich, g)),
    },
    wasteKg: wasteKgPerPerson(data, countries),
    carKm: carKmOf(data),
    heatKwh: heatKwhOf(data),
    tripsPerFlier: data.sectors?.returnTripsPerFlier ?? null,
    floorM2: floorM2Of(data),
    needs: needsReadingsOf(data),
  };
};

/** Kg of each animal group's food supply less per person a year, at the scenario's shares. */
export const dietKgLess = (r: Readings, s: Scenario): Record<AnimalGroup, number> =>
  recordFrom(
    ANIMAL_GROUPS,
    (g) => (s.groupShifts[g] ?? s.shift) * (r.dietKg[s.where][g] as number),
  );

export const wasteKgLess = (r: Readings, adoption: number): number => adoption * r.wasteKg;

/** The year a lever is in full: its own timing, else the scenario's. */
export const fullYearOf = (s: Scenario, id: string): number => s.timing?.[id]?.end ?? s.rampEnd;

const at = (series: Series | undefined, year: number): number =>
  series ? dataValueAt(series.years, series.values, year) : 0;

/** Km a person a year driven electric instead of on petrol, in the cars' full year. */
export const carKmElectric = (r: Readings, s: Scenario, ssp: Ssp): number =>
  (s.levers.electricCars ?? 0) * at(r.carKm[ssp], fullYearOf(s, 'electricCars'));

/**
 * kWh of heat a person a year from heat pumps instead of boilers, in clean heating's full year:
 * heat pumps replace the boilers that efficient buildings leave.
 */
export const heatKwhFromPumps = (r: Readings, s: Scenario, ssp: Ssp): number =>
  (s.levers.cleanHeating ?? 0) *
  (1 - (s.levers.efficientBuildings ?? 0) * EFFICIENCY.potential) *
  at(r.heatKwh[ssp], fullYearOf(s, 'cleanHeating'));

/** Return flights fewer a year for each person who flies today, at less flying's adoption. */
export const returnTripsFewer = (r: Readings, s: Scenario): number =>
  (s.levers.flyLess ?? 0) * (r.tripsPerFlier ?? 0);

/** M² a person of today's buildings brought to use less energy, at efficient buildings' adoption. */
export const floorM2Improved = (r: Readings, s: Scenario): number =>
  (s.levers.efficientBuildings ?? 0) * (r.floorM2 ?? 0);
