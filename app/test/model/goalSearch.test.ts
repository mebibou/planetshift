import { describe, expect, it } from 'vitest';
import { FEASIBILITY } from '../../src/levers/feasibility';
import { SHIFT_TIMING, type Scenario } from '../../src/model/api';
import { excessOf, TOLERANCE, type Goal, type Outcome } from '../../src/model/goals';
import {
  adoptionIn,
  paceEnd,
  PERSONAL,
  scenarioOf,
  searchGoal,
  type Holds,
  type SearchSetup,
} from '../../src/model/goalSearch';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { shareOf } from '../../src/model/timePath';

const YEAR = 2026;
const YEARS = Array.from({ length: 251 }, (_, i) => 1850 + i);
/** Each lever's warming avoided in full, °C, and the Gt CO₂e it then avoids. */
const LEVERS: Record<string, { cut: number; gt: number }> = {
  [SHIFT_TIMING]: { cut: 0.25, gt: 6 },
  flyLess: { cut: 0.05, gt: 1 },
  renewableElectricity: { cut: 0.3, gt: 12 },
  oilGasMethane: { cut: 0.12, gt: 3 },
  directAirCapture: { cut: 0.1, gt: 2 },
};
const IDS = Object.keys(LEVERS);

/**
 * A model in which each lever cuts warming in line with its share in place, the levers together
 * a tenth less than their sum, as they overlap.
 */
const fakeRun = (s: Scenario): Outcome => {
  const cutIn = (y: number) =>
    IDS.reduce((acc, id) => acc + LEVERS[id]!.cut * adoptionIn(s, id) * shareOf(s, id, YEAR)(y), 0);
  const median = YEARS.map((y) => {
    const cut = cutIn(y);
    return (y - 1850) * 0.0105 - cut * (1 - 0.1 * cut);
  });
  return {
    years: YEARS,
    median,
    p05: median.map((v) => v - 0.3),
    p95: median.map((v) => v + 0.4),
    avoidedCo2e: IDS.reduce((acc, id) => acc + LEVERS[id]!.gt * 1e12 * adoptionIn(s, id), 0),
  };
};

const setup = (goal: Goal, holds: Holds = {}, base: Scenario = BASE_SCENARIO): SearchSetup => ({
  goal,
  base,
  holds,
  ids: IDS,
  currentYear: YEAR,
});

const GOAL: Goal = { kind: 'level', year: 2050, level: 1.85 };

describe('the scenarios that reach a goal', () => {
  const found = searchGoal(fakeRun, setup(GOAL));

  it('gives three answers that each land on the goal', () => {
    expect(found.metAlready).toBe(false);
    expect(found.answers.map((a) => a.kind)).toEqual(['effort', 'personal', 'technology']);
    found.answers.forEach((a) => {
      expect(a.met).toBe(true);
      const excess = excessOf(GOAL, fakeRun(a.scenario));
      expect(excess).toBeLessThanOrEqual(TOLERANCE.level / 2);
      expect(excess).toBeGreaterThan(-TOLERANCE.level);
      expect(a.likelihood).toBeGreaterThan(0.6);
      expect(a.likelihood).toBeLessThan(0.72);
    });
  });

  it('keeps technologies within their plausible share', () => {
    found.answers.forEach((a) =>
      Object.entries(a.adoption)
        .filter(([id]) => FEASIBILITY[id]!.limit === 'hard')
        .forEach(([id, v]) => expect(v).toBeLessThanOrEqual(FEASIBILITY[id]!.cap + 1e-9)),
    );
  });

  it('leans on personal choices in one answer and on technology in another', () => {
    const [, personal, technology] = found.answers;
    const personalShare = (a: Record<string, number>) =>
      PERSONAL.reduce((acc, id) => acc + (a[id] ?? 0), 0);
    expect(personalShare(personal!.adoption)).toBeGreaterThan(personalShare(technology!.adoption));
    PERSONAL.forEach((id) => expect(technology!.adoption[id] ?? 0).toBeLessThanOrEqual(0.2));
  });

  it('keeps a locked lever at its value and a left-out one at 0', () => {
    const base = { ...BASE_SCENARIO, levers: { flyLess: 0.4 } };
    const held = searchGoal(
      fakeRun,
      setup(GOAL, { flyLess: 'lock', renewableElectricity: 'exclude' }, base),
    );
    held.answers.forEach((a) => {
      expect(a.adoption.flyLess).toBe(0.4);
      expect(a.adoption.renewableElectricity).toBe(0);
    });
  });

  it('needs no lever for a goal already met', () => {
    const easy = searchGoal(fakeRun, setup({ kind: 'level', year: 2050, level: 2.2 }));
    expect(easy.metAlready).toBe(true);
    easy.answers.forEach((a) => expect(Object.values(a.adoption).every((v) => v === 0)).toBe(true));
  });

  it('shows the nearest when no mix reaches the goal', () => {
    const far = searchGoal(fakeRun, setup({ kind: 'level', year: 2050, level: 1.5 }));
    far.answers.forEach((a) => {
      expect(a.met).toBe(false);
      expect(a.reached).toBeGreaterThan(1.5);
    });
  });
});

describe('a lever at its plausible pace', () => {
  it('reaches its share by its full year, and less sooner', () => {
    const f = FEASIBILITY.renewableElectricity!;
    expect(paceEnd(f, f.cap, YEAR)).toBe(f.fullBy);
    expect(paceEnd(f, f.cap / 2, YEAR)).toBe(Math.ceil((2026 + f.fullBy) / 2));
    expect(paceEnd(f, 0.001, YEAR)).toBe(YEAR + 1);
  });

  it('sets each adopted lever’s own end year, and the diet shift', () => {
    const s = scenarioOf(setup(GOAL), { [SHIFT_TIMING]: 0.35, flyLess: 0, oilGasMethane: 0.9 });
    expect(s.shift).toBe(0.35);
    expect(s.levers).toEqual({ oilGasMethane: 0.9 });
    expect(s.timing).toEqual({
      [SHIFT_TIMING]: { end: FEASIBILITY.shift!.fullBy },
      oilGasMethane: { end: FEASIBILITY.oilGasMethane!.fullBy },
    });
  });
});
