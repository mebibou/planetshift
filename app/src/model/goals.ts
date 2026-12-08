import type { FirstResult } from './api';
import { sum } from './util';

/**
 * What a goal asks of the warming or the emissions: below a level at the horizon, a peak below a
 * level and over by 2090, a rate per decade from 2040 no faster than a level, or world net CO₂
 * emissions at or below zero from a year on.
 */
export const GOAL_KINDS = ['level', 'peak', 'rate', 'netZero'] as const;
export type GoalKind = (typeof GOAL_KINDS)[number];

/**
 * A goal: `level` in °C, or °C per decade for a rate; `year` the horizon for a level, the year
 * net emissions reach zero by, else the year the goal starts or ends at.
 */
export interface Goal {
  kind: GoalKind;
  year: number;
  level: number;
  /** The chance aimed at for a goal on the warming, `AIM` when not given. */
  aim?: number;
}

/** The year a peak must be over by: warming no higher in 2100 than it was by then. */
export const PEAK_BY = 2090;
/** The first year a rate is read from: the start of its first 20 years. */
export const RATE_FROM = 2040;

/** Each kind's slider: its first value at each horizon, its range and step. */
export const GOAL_RANGE: Readonly<
  Record<
    GoalKind,
    { initial: Readonly<Record<number, number>>; min: number; max: number; step: number }
  >
> = {
  level: { initial: { 2050: 1.8, 2100: 2 }, min: 1.5, max: 3, step: 0.05 },
  peak: { initial: { 2050: 1.8, 2100: 1.8 }, min: 1.5, max: 3, step: 0.05 },
  rate: { initial: { 2050: 0.1, 2100: 0.1 }, min: 0, max: 0.3, step: 0.01 },
  netZero: { initial: { 2050: 2070, 2100: 2070 }, min: 2050, max: 2100, step: 5 },
};

/** Below this excess a run is on the goal, in the goal's unit. */
export const TOLERANCE: Readonly<Record<GoalKind, number>> = {
  level: 0.01,
  peak: 0.01,
  rate: 0.002,
  netZero: 0.1,
};

/** The chance the search aims at for a goal on the warming, when the climate range gives one. */
export const AIM = 0.66;

/** The chances a visitor can aim at: even, likely and very likely, as the IPCC words them. */
export const AIMS = [0.5, 0.66, 0.9] as const;

/** What a goal reads of a run: its warming and range, its net emissions and the CO₂e avoided. */
export interface Outcome {
  years: readonly number[];
  median: readonly number[];
  p05: readonly number[];
  p95: readonly number[];
  /** CO₂e avoided in the year the levers are complete, kg. */
  avoidedCo2e: number;
  /** World net CO₂ emissions, kg a year on `netYears`, if known. */
  netYears?: readonly number[];
  net?: readonly number[];
}

export const outcomeOf = (r: FirstResult): Outcome => ({
  years: r.temperature.years,
  median: r.temperature.scenario.median,
  p05: r.temperature.scenario.p05,
  p95: r.temperature.scenario.p95,
  avoidedCo2e: r.summary.avoidedCo2e,
  ...(r.worldNet ? { netYears: r.years, net: r.worldNet.scenario.co2 } : {}),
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

/** The highest median warming and its year, up to `upTo`. */
const peakOf = (o: Outcome, upTo = Infinity): { value: number; index: number } =>
  o.median.reduce<{ value: number; index: number }>(
    (best, v, i) => ((o.years[i] ?? 0) <= upTo && v > best.value ? { value: v, index: i } : best),
    { value: -Infinity, index: -1 },
  );

/** The least-squares slope of a series over the 20 years centred on a year, °C per decade. */
const slopeAround = (o: Outcome, centre: number, values = o.median): number => {
  const pts = o.years.flatMap((y, i) =>
    y >= centre - 10 && y < centre + 10 ? [[y, values[i] ?? 0] as const] : [],
  );
  const mx = sum(pts.map(([x]) => x)) / pts.length;
  const my = sum(pts.map(([, v]) => v)) / pts.length;
  const sxx = sum(pts.map(([x]) => (x - mx) ** 2));
  return sxx > 0 ? (10 * sum(pts.map(([x, v]) => (x - mx) * (v - my)))) / sxx : NaN;
};

/** The centres of the 20-year spans the run holds in full, from `RATE_FROM` on. */
const rateCentres = (o: Outcome): number[] => {
  const first = RATE_FROM + 10;
  const last = o.years[o.years.length - 1] ?? 0;
  return Array.from({ length: Math.max(0, last - 9 - first + 1) }, (_, i) => first + i);
};

/** The fastest rate from `RATE_FROM`, °C per decade, and the year it is centred on. */
const fastestRate = (o: Outcome): { value: number; year: number } =>
  rateCentres(o).reduce<{ value: number; year: number }>(
    (best, c) => {
      const v = slopeAround(o, c);
      return v > best.value ? { value: v, year: c } : best;
    },
    { value: -Infinity, year: NaN },
  );

const KG_PER_GT = 1e12;

/** The most world net CO₂ emissions reach from the goal's year on, Gt a year. */
const netFrom = (goal: Goal, o: Outcome): number => {
  const after = (o.net ?? []).filter((_, i) => (o.netYears?.[i] ?? 0) >= goal.year);
  return after.length ? Math.max(...after) / KG_PER_GT : NaN;
};

/** The first year from which world net CO₂ emissions stay at or below zero, or null. */
const netZeroYearOf = (o: Outcome): number | null => {
  const net = o.net ?? [];
  const last = net.reduce((found, v, i) => (v > 0 ? i : found), -1);
  return net.length > 0 && last + 1 < net.length ? (o.netYears?.[last + 1] ?? null) : null;
};

/**
 * What the goal reads, in its unit: the median's 20-year mean at the horizon, the peak, the
 * fastest rate, or the year net emissions reach zero (null when they don't by 2100).
 */
export const reachedOf = (goal: Goal, o: Outcome): number | null => {
  switch (goal.kind) {
    case 'level':
      return meanAround(o.years, o.median, goal.year);
    case 'peak':
      return peakOf(o).value;
    case 'rate':
      return fastestRate(o).value;
    case 'netZero':
      return netZeroYearOf(o);
  }
};

/** The year what the goal reads is at: the horizon, the peak's or the fastest rate's; else null. */
export const reachedYearOf = (goal: Goal, o: Outcome): number | null =>
  goal.kind === 'level'
    ? goal.year
    : goal.kind === 'peak'
      ? (o.years[peakOf(o).index] ?? null)
      : goal.kind === 'rate'
        ? fastestRate(o).year
        : null;

/** The climate range's standard deviation around a year, as the 5–95% range of a normal. */
const Z90 = 1.645;
const spreadAt = (o: Outcome, year: number): number =>
  (meanAround(o.years, o.p95, year) - meanAround(o.years, o.p05, year)) / (2 * Z90);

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

/** The normal quantile of a chance, by bisection on the distribution. */
export const normalQuantile = (p: number): number =>
  Array.from({ length: 60 }).reduce<[number, number]>(
    ([lo, hi]) => {
      const mid = (lo + hi) / 2;
      return normalCdf(mid) < p ? [mid, hi] : [lo, mid];
    },
    [-8, 8],
  )[0];

/**
 * The spread a pace is read with: the 5–95% lines' slopes at its fastest, read as a normal's. The
 * lines are mostly the least and most sensitive members, so their slopes stand in for the range
 * of the members' own.
 */
const rateSpread = (o: Outcome): number => {
  const { year } = fastestRate(o);
  return (slopeAround(o, year, o.p95) - slopeAround(o, year, o.p05)) / (2 * Z90);
};

/**
 * The spread a goal on the warming is read with: the climate range's at the year it reads, or its
 * slopes' for a pace; null for net zero or without a range.
 */
const spreadOf = (goal: Goal, o: Outcome): number | null => {
  const year = reachedYearOf(goal, o);
  const s =
    goal.kind === 'netZero' || year === null
      ? NaN
      : goal.kind === 'rate'
        ? rateSpread(o)
        : spreadAt(o, year);
  return s > 0 ? s : null;
};

/**
 * The chance the warming stays below the goal, from the climate range read as a normal spread
 * around the median; null for net zero, a goal on the emissions, or without a range.
 */
export const likelihoodOf = (goal: Goal, o: Outcome): number | null => {
  const spread = spreadOf(goal, o);
  const reached = reachedOf(goal, o);
  return spread !== null && reached !== null ? normalCdf((goal.level - reached) / spread) : null;
};

/** How much a peak still rises after `PEAK_BY`, °C: 0 or less once it is over. */
const lateRise = (o: Outcome): number => peakOf(o).value - peakOf(o, PEAK_BY).value;

/**
 * How far a run is from the goal, in the goal's unit: at or below 0 when it meets it. A goal on
 * the warming is read at the chance it aims at, when the climate range gives one; net zero
 * half a tolerance under zero, so a run on the goal reaches it by its year.
 */
const peakExcess = (goal: Goal, o: Outcome, margin: number): number => {
  const over = peakOf(o).value + margin - goal.level;
  return lateRise(o) > TOLERANCE.peak / 2 ? Math.max(over, lateRise(o)) : over;
};

const EXCESS: Readonly<Record<GoalKind, (goal: Goal, o: Outcome, margin: number) => number>> = {
  level: (goal, o, margin) => (reachedOf(goal, o) ?? NaN) + margin - goal.level,
  peak: peakExcess,
  rate: (goal, o, margin) => fastestRate(o).value + margin - goal.level,
  netZero: (goal, o) => netFrom(goal, o) + TOLERANCE.netZero / 2,
};

export const excessOf = (goal: Goal, o: Outcome): number =>
  EXCESS[goal.kind](goal, o, normalQuantile(goal.aim ?? AIM) * (spreadOf(goal, o) ?? 0));
