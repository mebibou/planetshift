import { describe, expect, it } from 'vitest';
import { excessOf, likelihoodOf, reachedOf, type Outcome } from '../../src/model/goals';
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
      expect(reachedOf({ year, level: 2 }, line)).toBeCloseTo(
        warmingAt(YEARS, line.median, year)!,
        9,
      ),
    );
    expect(centredMean(line.median).length).toBe(YEARS.length);
    expect(excessOf({ year: 2050, level: 2 }, line)).toBeCloseTo(-0.005, 6);
  });

  it('gives an even chance on the goal, more below it', () => {
    const flat = outcome(() => 1.8);
    expect(likelihoodOf({ year: 2050, level: 1.8 }, flat)).toBeCloseTo(0.5, 3);
    expect(likelihoodOf({ year: 2050, level: 2.1 }, flat)).toBeCloseTo(0.95, 2);
    expect(
      likelihoodOf(
        { year: 2050, level: 1.8 },
        outcome(() => 1.8, 0),
      ),
    ).toBeNull();
  });
});
