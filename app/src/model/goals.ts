import type { FirstResult } from './api';
import { sum } from './util';

/**
 * Warming below a level at a year, the page's horizon (2050 or 2100): its 20-year mean, as the
 * impacts and the summary read it.
 */
export interface Goal {
  year: number;
  level: number;
}

/** The goal's level: its first value at each horizon, its range and its step, °C. */
export const GOAL_LEVEL = {
  initial: { 2050: 1.8, 2100: 2 } as Readonly<Record<number, number>>,
  min: 1.5,
  max: 3,
  step: 0.05,
};

/** What a goal reads of a run: its median warming and range, and the CO₂e it avoids. */
export interface Outcome {
  years: readonly number[];
  median: readonly number[];
  p05: readonly number[];
  p95: readonly number[];
  /** CO₂e avoided in the year the levers are complete, kg. */
  avoidedCo2e: number;
}

export const outcomeOf = (r: FirstResult): Outcome => ({
  years: r.temperature.years,
  median: r.temperature.scenario.median,
  p05: r.temperature.scenario.p05,
  p95: r.temperature.scenario.p95,
  avoidedCo2e: r.summary.avoidedCo2e,
});

/**
 * The 20-year mean centred on a year, on the years the run has: 2040–2059 for 2050, 2090–2100
 * for 2100, as `centredMean` in the app's milestones.
 */
export const meanAround = (
  years: readonly number[],
  values: readonly number[],
  centre: number,
): number => {
  const part = values.filter(
    (_, i) => (years[i] ?? 0) >= centre - 10 && (years[i] ?? 0) < centre + 10,
  );
  return part.length ? sum(part) / part.length : NaN;
};

/** The warming the goal reads, °C: the median's 20-year mean at its year. */
export const reachedOf = (goal: Goal, o: Outcome): number =>
  meanAround(o.years, o.median, goal.year);

/** How far a run is above the goal, °C: at or below 0 when its median meets it. */
export const excessOf = (goal: Goal, o: Outcome): number => reachedOf(goal, o) - goal.level;

/** Below this excess a run is on the goal, °C. */
export const TOLERANCE = 0.01;

/** The standard normal's cumulative distribution (Abramowitz and Stegun 7.1.26). */
const normalCdf = (z: number): number => {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
};

/** 5–95% spans ±1.645 standard deviations. */
const Z90 = 1.645;

/**
 * The chance the warming stays below the goal, from the climate range read as a normal spread
 * around the median; null without a range.
 */
export const likelihoodOf = (goal: Goal, o: Outcome): number | null => {
  const spread =
    (meanAround(o.years, o.p95, goal.year) - meanAround(o.years, o.p05, goal.year)) / (2 * Z90);
  return spread > 0 ? normalCdf((goal.level - reachedOf(goal, o)) / spread) : null;
};
