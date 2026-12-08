import { formatPercent, formatTemperature } from '../i18n/format';
import type { T } from '../i18n/i18n';
import { LEVERS } from '../levers/registry';
import { SHIFT_TIMING, type Scenario } from '../model/api';
import { AIM, type Goal, type GoalKind } from '../model/goals';
import { adoptionIn, PERSONAL, type AnswerKind, type GoalAnswer } from '../model/goalSearch';

/** A lever's name, the diet shift's included. */
export const leverName = (t: T, id: string): string => {
  const lever = LEVERS.find((l) => l.id === id);
  return id === SHIFT_TIMING ? t('diet.title') : lever ? t(lever.ui.label) : id;
};

/** A goal's value, as its slider shows it: °C, °C a decade, or a year. */
export const valueText = (t: T, locale: string, kind: GoalKind, v: number): string =>
  kind === 'rate'
    ? t('goals.perDecade', { value: formatTemperature(locale, v, 2) })
    : kind === 'netZero'
      ? String(v)
      : formatTemperature(locale, v, 2);

/** A goal in words, after "below" or its kind's own start. */
export const goalText = (t: T, locale: string, goal: Goal): string =>
  t(`goals.kinds.${goal.kind}.goal`, {
    level: valueText(t, locale, goal.kind, goal.level),
    year: goal.year,
  });

/** What an answer reaches, as its goal reads it. */
export const reachedText = (t: T, locale: string, goal: Goal, a: GoalAnswer): string =>
  a.reached === null
    ? t(`goals.kinds.${goal.kind}.notReached`)
    : t(`goals.kinds.${goal.kind}.reached`, {
        value: valueText(t, locale, goal.kind, a.reached),
        year: a.reachedYear ?? goal.year,
      });

/** An answer's chance of staying below the goal, for its gauge; null without a climate range. */
export const chanceText = (t: T, locale: string, a: GoalAnswer): string | null =>
  a.likelihood === null ? null : t('goals.chance', { value: formatPercent(locale, a.likelihood) });

/** An answer's headline: what it reaches, or plainly that the goal is out of its reach. */
export const headlineText = (t: T, locale: string, goal: Goal, a: GoalAnswer): string =>
  a.met
    ? reachedText(t, locale, goal, a)
    : goal.kind !== 'netZero'
      ? t('goals.outOfReachChance', {
          goal: goalText(t, locale, goal),
          chance: formatPercent(locale, goal.aim ?? AIM),
        })
      : t('goals.outOfReach', { goal: goalText(t, locale, goal) });

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * Under a missed goal's headline: the closest the answer gets. With a climate range, its chance
 * first, as the goal is judged on it, then the median, which may sit below the goal all the same.
 */
export const closestText = (t: T, locale: string, goal: Goal, a: GoalAnswer): string | null => {
  const reached = lowerFirst(reachedText(t, locale, goal, a));
  const chance = a.likelihood === null ? null : formatPercent(locale, a.likelihood);
  return a.met
    ? null
    : chance === null
      ? t('goals.closest', { reached })
      : t('goals.closestChance', { chance, reached });
};

/** Shares below this are left out of an answer's list: half a percent. */
const SHOWN_FROM = 0.005;

export interface Side {
  ids: string[];
  /** Each lever's adoption, largest first. */
  levers: { id: string; adoption: number }[];
}

/** An answer's levers in two columns: what people choose, and what firms and governments do. */
export const sidesOf = (a: GoalAnswer): { people: Side; firms: Side } => {
  const on = Object.entries(a.adoption)
    .filter(([, v]) => v >= SHOWN_FROM)
    .sort((x, y) => y[1] - x[1])
    .map(([id, adoption]) => ({ id, adoption }));
  const side = (personal: boolean): Side => {
    const levers = on.filter((l) => PERSONAL.includes(l.id) === personal);
    return { ids: levers.map((l) => l.id), levers };
  };
  return { people: side(true), firms: side(false) };
};

/** A lever's years in a scenario, as one comparable text: its own, else none. */
const yearsOf = (s: Scenario, id: string): string => {
  const t = s.timing?.[id];
  return t ? `${t.start ?? ''}-${t.end}` : '';
};

/** Whether two scenarios give every lever the same years, their own or the shared one. */
const sameYears = (s: Scenario, other: Scenario): boolean =>
  s.rampEnd === other.rampEnd &&
  Object.keys({ ...s.timing, ...other.timing }).every(
    (id) => yearsOf(s, id) === yearsOf(other, id),
  );

/**
 * Whether the answer's card is in use: it is the card last used, as answers can share a scenario
 * (the one with no lever, when the goal is met already), and the scenario is still its own, each
 * lever within half a percent of its adoption and on the answer's years.
 */
export const inUse = (s: Scenario, a: GoalAnswer, used: AnswerKind | undefined): boolean =>
  used === a.kind &&
  Object.entries(a.adoption).every(([id, v]) => Math.abs(adoptionIn(s, id) - v) < SHOWN_FROM) &&
  Object.entries(s.levers).every(([id, v]) => (v ?? 0) < SHOWN_FROM || id in a.adoption) &&
  sameYears(s, a.scenario);

/** A share as a whole percent, at least 1% when above 0. */
export const shareText = (locale: string, v: number): string =>
  formatPercent(locale, Math.max(0.01, Math.round(v * 100) / 100));

/**
 * The words an answer's effort is shown in, each up to its upper bound, as a share of the effort
 * of every lever at its plausible share; every lever at half its share is 0.375.
 */
export const EFFORT_LEVELS = [
  { level: 'low', upTo: 0.25 },
  { level: 'moderate', upTo: 0.6 },
  { level: 'high', upTo: 1 },
  { level: 'veryHigh', upTo: Infinity },
] as const;

export type EffortLevel = (typeof EFFORT_LEVELS)[number]['level'];

export const effortLevel = (difficulty: number): EffortLevel =>
  (EFFORT_LEVELS.find((e) => difficulty <= e.upTo) ?? EFFORT_LEVELS[3]).level;

/** An answer's effort in words. */
export const effortText = (t: T, a: GoalAnswer): string =>
  t('goals.effort', { value: t(`goals.effortLevel.${effortLevel(a.difficulty)}`) });
