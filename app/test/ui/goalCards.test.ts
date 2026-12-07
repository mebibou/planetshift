import { describe, expect, it } from 'vitest';
import {
  chanceText,
  inUse,
  closestText,
  effortLevel,
  effortText,
  headlineText,
} from '../../src/controls/goalCards';
import { translator } from '../../src/i18n/i18n';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import type { GoalAnswer } from '../../src/model/goalSearch';

const t = translator('en');
const GOAL = { year: 2100, level: 1.5 };
/** The page writes a no-break space before °C. */
const plain = (text: string | null) => text?.replace(/\u00a0/g, ' ') ?? null;

const answer = (met: boolean): GoalAnswer => ({
  kind: 'effort',
  scenario: BASE_SCENARIO,
  adoption: {},
  met,
  reached: met ? 1.5 : 1.86,
  likelihood: met ? 0.5 : 0.14,
  difficulty: 0.3,
  pastCap: [],
});

const headline = (met: boolean) => plain(headlineText(t, 'en-GB', GOAL, answer(met)));
const closest = (met: boolean) => plain(closestText(t, 'en-GB', GOAL, answer(met)));

describe('the answers’ texts', () => {
  it('says plainly when a goal is out of reach, then the closest', () => {
    expect(headline(false)).toBe('Out of reach: below 1.50 °C in 2100 with the levers allowed');
    expect(closest(false)).toBe('The closest it gets: 1.86 °C in 2100.');
    expect(headline(true)).toBe('1.50 °C in 2100');
    expect(closest(true)).toBeNull();
  });

  it('gives the chance of staying below the goal apart, for the gauge', () => {
    expect(chanceText(t, 'en-GB', answer(false))).toBe('14% chance of staying below the goal');
    expect(chanceText(t, 'en-GB', { ...answer(true), likelihood: null })).toBeNull();
  });

  it('puts the effort in words, by its share of every lever at its plausible share', () => {
    expect([0.1, 0.25, 0.375, 0.8, 1, 1.88].map(effortLevel)).toEqual([
      'low',
      'low',
      'moderate',
      'high',
      'high',
      'veryHigh',
    ]);
    expect(effortText(t, { ...answer(true), difficulty: 1.88 })).toBe('Effort: very high');
  });

  it('counts a card in use only once used, and only on its levers’ values and their years', () => {
    const scenario = {
      ...BASE_SCENARIO,
      levers: { electricCars: 0.4 },
      timing: { electricCars: { end: 2045 } },
    };
    const a = { ...answer(true), adoption: { electricCars: 0.4 }, scenario };
    expect(inUse(scenario, a, 'effort')).toBe(true);
    expect(inUse(scenario, a, undefined)).toBe(false);
    expect(inUse(scenario, a, 'personal')).toBe(false);
    expect(inUse({ ...scenario, timing: undefined }, a, 'effort')).toBe(false);
    expect(inUse({ ...scenario, timing: { electricCars: { end: 2050 } } }, a, 'effort')).toBe(
      false,
    );
    expect(inUse({ ...scenario, levers: { electricCars: 0.6 } }, a, 'effort')).toBe(false);
  });
});
