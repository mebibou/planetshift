import { describe, expect, it } from 'vitest';
import {
  AIM,
  excessOf,
  likelihoodOf,
  normalQuantile,
  PEAK_BY,
  RATE_FROM,
  reachedOf,
  reachedYearOf,
  TOLERANCE,
  type Goal,
  type Outcome,
} from '../../src/model/goals';
import { centredMean } from '../../src/app/milestones';
import { warmingAt } from '../../src/app/impacts';

const YEARS = Array.from({ length: 251 }, (_, i) => 1850 + i);

/** An outcome whose median warming is `f(year)`, its 5–95% range ±`half`. */
const outcome = (f: (y: number) => number, half = 0.3): Outcome => {
  const median = YEARS.map(f);
  return {
    years: YEARS,
    median,
    p05: median.map((v) => v - half),
    p95: median.map((v) => v + half),
    avoidedCo2e: 0,
  };
};

describe('a goal read on a run', () => {
  const line = outcome((y) => (y - 1850) / 100);

  it('reads the 20-year mean at its year, as the impacts card does', () => {
    [2050, 2100].forEach((year) =>
      expect(reachedOf({ kind: 'level', year, level: 2 }, line)).toBeCloseTo(
        warmingAt(YEARS, line.median, year)!,
        9,
      ),
    );
    expect(centredMean(line.median).length).toBe(YEARS.length);
    expect(
      excessOf(
        { kind: 'level', year: 2050, level: 2 },
        outcome((y) => (y - 1850) / 100, 0),
      ),
    ).toBeCloseTo(-0.005, 6);
  });

  it('aims a goal on the warming at a two-in-three chance', () => {
    const flat = outcome(() => 1.8);
    const goal: Goal = { kind: 'level', year: 2050, level: 1.8 };
    const sigma = 0.3 / 1.645;
    expect(excessOf(goal, flat)).toBeCloseTo(normalQuantile(AIM) * sigma, 3);
    const onAim = outcome(() => 1.8 - normalQuantile(AIM) * sigma);
    expect(excessOf(goal, onAim)).toBeCloseTo(0, 3);
    expect(likelihoodOf(goal, onAim)).toBeCloseTo(AIM, 2);
    expect(excessOf({ ...goal, aim: 0.5 }, flat)).toBeCloseTo(0, 6);
    expect(excessOf({ ...goal, aim: 0.9 }, flat)).toBeCloseTo(1.2816 * sigma, 3);
  });

  it('gives an even chance on the goal, more below it', () => {
    const flat = outcome(() => 1.8);
    expect(likelihoodOf({ kind: 'level', year: 2050, level: 1.8 }, flat)).toBeCloseTo(0.5, 3);
    expect(likelihoodOf({ kind: 'level', year: 2050, level: 2.1 }, flat)).toBeCloseTo(0.95, 2);
    expect(
      likelihoodOf(
        { kind: 'level', year: 2050, level: 1.8 },
        outcome(() => 1.8, 0),
      ),
    ).toBeNull();
  });

  it('reads a peak, and holds a peak not over by 2090 above the goal', () => {
    const hump = outcome((y) => 1.6 - ((y - 2060) / 100) ** 2, 0);
    const peak: Goal = { kind: 'peak', year: PEAK_BY, level: 1.65 };
    expect(reachedOf(peak, hump)).toBeCloseTo(1.6, 9);
    expect(reachedYearOf(peak, hump)).toBe(2060);
    expect(excessOf(peak, hump)).toBeCloseTo(-0.05, 9);
    expect(
      excessOf(
        peak,
        outcome((y) => (y - 1850) / 100, 0),
      ),
    ).toBeCloseTo(0.85, 9);
    const late = outcome((y) => Math.min(1.5, 1.4 + (y - 2080) / 1000), 0);
    expect(excessOf(peak, late)).toBeCloseTo(0.01, 9);
    expect(
      likelihoodOf(
        peak,
        outcome((y) => 1.6 - ((y - 2060) / 100) ** 2),
      ),
    ).toBeGreaterThan(0.5);
  });

  it('reads the fastest rate over 20 years from 2040, in °C a decade', () => {
    const rate: Goal = { kind: 'rate', year: RATE_FROM, level: 0.1 };
    expect(reachedOf(rate, line)).toBeCloseTo(0.1, 9);
    expect(excessOf(rate, line)).toBeCloseTo(0, 9);
    const slowing = outcome((y) => (y < 2050 ? (y - 1850) * 0.03 : 6 + (y - 2050) * 0.005));
    expect(reachedOf(rate, slowing)).toBeLessThan(0.3);
    expect(reachedYearOf(rate, slowing)).toBe(2050);
    expect(likelihoodOf(rate, slowing)).not.toBeNull();
    const fanning = outcome((y) => (y - 1850) / 100, 0);
    const wider: Outcome = {
      ...fanning,
      p05: fanning.median.map((v, i) => v - (YEARS[i]! - 1850) * 0.0005),
      p95: fanning.median.map((v, i) => v + (YEARS[i]! - 1850) * 0.0005),
    };
    expect(likelihoodOf(rate, wider)).toBeCloseTo(0.5, 3);
    expect(likelihoodOf({ ...rate, level: 0.105 }, wider)).toBeCloseTo(0.95, 2);
    expect(likelihoodOf(rate, fanning)).toBeNull();
  });

  it('reads net zero as the first year net CO₂ stays at or below zero', () => {
    const net = (zeroIn: number): Outcome => ({
      ...line,
      netYears: YEARS,
      net: YEARS.map((y) => (zeroIn - y) * 1e12),
    });
    const goal: Goal = { kind: 'netZero', year: 2070, level: 0 };
    expect(reachedOf(goal, net(2060))).toBe(2060);
    expect(excessOf(goal, net(2060))).toBeLessThan(0);
    expect(excessOf(goal, net(2080))).toBeGreaterThan(0);
    expect(excessOf(goal, net(2070))).toBeCloseTo(TOLERANCE.netZero / 2, 9);
    expect(reachedOf(goal, { ...line, netYears: YEARS, net: YEARS.map(() => 1) })).toBeNull();
    expect(likelihoodOf(goal, net(2060))).toBeNull();
    expect(excessOf(goal, line)).toBeNaN();
  });
});
