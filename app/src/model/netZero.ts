import { GASES, type GasVector, type WorldEmissions } from '../data/types';
import { GWP100 } from './api';
import { addGas, valueAt, ZERO_GAS } from './util';

/** World net emissions, kg a year on a run's years: CO₂, and every greenhouse gas as CO₂e. */
export interface NetEmissions {
  co2: number[];
  co2e: number[];
}

/** The first year net emissions reach zero and stay at or below it to 2100, or null. */
export interface NetZeroYears {
  co2: number | null;
  co2e: number | null;
}

const at = (world: WorldEmissions, key: Exclude<keyof WorldEmissions, 'years'>, year: number) =>
  valueAt(world.years, world[key], year);

/** The CO₂e of every gas but CO₂. */
const otherCo2e = (v: GasVector): number =>
  GASES.reduce((s, g) => s + (g === 'co2' ? 0 : v[g] * GWP100[g]), 0);

/**
 * The SSP's world emissions on `years`, with `change` in each gas added, kg a year on the same
 * years, and `extraCo2e`, the CO₂e of what a gas stands in for beyond its GWP100.
 */
export const netEmissions = (
  world: WorldEmissions,
  years: readonly number[],
  change: readonly GasVector[],
  extraCo2e: readonly number[],
): NetEmissions => {
  const co2 = years.map(
    (y, i) => at(world, 'co2Ffi', y) + at(world, 'co2Afolu', y) + (change[i]?.co2 ?? 0),
  );
  return {
    co2,
    co2e: years.map(
      (y, i) =>
        (co2[i] ?? 0) +
        at(world, 'ch4', y) * GWP100.ch4 +
        at(world, 'n2o', y) * GWP100.n2o +
        at(world, 'fgasCo2e', y) +
        (change[i] ? otherCo2e(change[i]) : 0) +
        (extraCo2e[i] ?? 0),
    ),
  };
};

/** The first of `years` from which `values` stay at or below zero, or null. */
export const netZeroYear = (years: readonly number[], values: readonly number[]): number | null => {
  const last = values.reduce((found, v, i) => (v > 0 ? i : found), -1);
  return last + 1 < years.length ? (years[last + 1] ?? null) : null;
};

export const netZeroYears = (years: readonly number[], net: NetEmissions): NetZeroYears => ({
  co2: netZeroYear(years, net.co2),
  co2e: netZeroYear(years, net.co2e),
});

/** What changes the baseline's warming but not these emissions: permafrost, data centres, people. */
export type Uncounted = 'permafrost' | 'dataCentres' | 'people';

export interface WorldNet {
  baseline: NetEmissions;
  scenario: NetEmissions;
  netZero: { baseline: NetZeroYears; scenario: NetZeroYears };
  uncounted: Uncounted[];
}

/**
 * The emissions FaIR runs, without the levers and with them: the SSP's, the population baseline's
 * farm `adjustment` and, in the scenario, the levers' `change` and its `extraCo2e`.
 */
export const worldNet = (
  world: WorldEmissions,
  years: readonly number[],
  adjustment: readonly GasVector[],
  change: readonly GasVector[],
  extraCo2e: readonly number[],
  uncounted: Uncounted[],
): WorldNet => {
  const baseline = netEmissions(world, years, adjustment, []);
  const scenario = netEmissions(
    world,
    years,
    years.map((_, i) => addGas(adjustment[i] ?? ZERO_GAS, change[i] ?? ZERO_GAS)),
    extraCo2e,
  );
  return {
    baseline,
    scenario,
    netZero: { baseline: netZeroYears(years, baseline), scenario: netZeroYears(years, scenario) },
    uncounted,
  };
};

export const NET_GASES = ['co2e', 'co2'] as const;
export type NetGas = (typeof NET_GASES)[number];

/** A gas's net emissions from the SSP's first year: without the levers, and with them from now. */
export interface EmissionsPaths {
  years: number[];
  baseline: number[];
  scenario: (number | null)[];
}

/** The SSP's own emissions before the run's first year, then the run's paths, kg a year. */
export const emissionsPaths = (
  world: WorldEmissions,
  net: WorldNet,
  runYears: readonly number[],
  gas: NetGas,
): EmissionsPaths => {
  const before = world.years.filter((y) => y < (runYears[0] ?? 0));
  return {
    years: [...before, ...runYears],
    baseline: [...netEmissions(world, before, [], [])[gas], ...net.baseline[gas]],
    scenario: [...before.map(() => null), ...net.scenario[gas]],
  };
};
