import { ANIMAL_GROUPS, type AnimalGroup, type Country, type ModelData } from '../data/types';
import { wasteShare } from '../levers/waste/model';
import type { Scenario, Where } from '../model/api';
import { populationIn } from '../model/prepare';
import { recordFrom, sum } from '../model/util';

const KG_PER_TONNE = 1e3;

/**
 * What the diet and the food waste levers mean per person, at full adoption: each animal group's
 * food supply in kg a year, over the people where the shift applies, and the food wasted after
 * shops in kg a year, as the waste lever counts it, over the world's people.
 */
export interface Readings {
  dietKg: Record<Where, Record<AnimalGroup, number>>;
  wasteKg: number;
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

export const readingsOf = (data: ModelData): Readings => {
  const countries = data.countries.filter((c) => data.supply.byCountry[c.iso3]);
  const rich = countries.filter((c) => c.highIncome);
  return {
    dietKg: {
      world: recordFrom(ANIMAL_GROUPS, (g) => kgPerYear(data, countries, g)),
      highIncome: recordFrom(ANIMAL_GROUPS, (g) => kgPerYear(data, rich, g)),
    },
    wasteKg: wasteKgPerPerson(data, countries),
  };
};

/** Kg of each animal group's food supply less per person a year, at the scenario's shares. */
export const dietKgLess = (r: Readings, s: Scenario): Record<AnimalGroup, number> =>
  recordFrom(
    ANIMAL_GROUPS,
    (g) => (s.groupShifts[g] ?? s.shift) * (r.dietKg[s.where][g] as number),
  );

export const wasteKgLess = (r: Readings, adoption: number): number => adoption * r.wasteKg;
