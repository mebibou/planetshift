import { FEASIBILITY } from '../levers/feasibility';
import { LEVERS } from '../levers/registry';
import { SHIFT_TIMING } from '../model/api';
import { GOAL_LEVEL, type Goal } from '../model/goals';
import type { Hold, Holds } from '../model/goalSearch';

/** The levers a goal can hold, the diet shift first, each under its key in the URL. */
export const GOAL_LEVERS: readonly { id: string; key: string }[] = [
  { id: SHIFT_TIMING, key: 'shift' },
  ...LEVERS.filter((l) => FEASIBILITY[l.id] !== undefined).map(({ id, key }) => ({ id, key })),
];

const keyOf = new Map(GOAL_LEVERS.map((l) => [l.id, l.key]));
const idOf = new Map(GOAL_LEVERS.map((l) => [l.key, l.id]));

/** What the goal part of the URL holds: its level ('' for the horizon's first) and the holds. */
export interface GoalUi {
  goalLevel: string;
  /** The keys of the levers locked at their adoption, and of those left out, comma-separated. */
  locked: string;
  without: string;
}

/** A level within the slider's range, as written in the URL, else ''. */
export const readLevel = (raw: string | null): string => {
  const { min, max } = GOAL_LEVEL;
  const n = raw === null || raw.trim() === '' ? NaN : Number(raw);
  return Number.isFinite(n) && n >= min && n <= max ? String(n) : '';
};

/** The known lever keys of a comma-separated list, once each, in the panel's order. */
export const readKeys = (raw: string | null): string => {
  const given = new Set((raw ?? '').split(','));
  return GOAL_LEVERS.filter((l) => given.has(l.key))
    .map((l) => l.key)
    .join(',');
};

/** Warming below the level at the horizon, the page's "Results up to" year. */
export const goalOf = (ui: GoalUi, year: number): Goal => ({
  year,
  level: ui.goalLevel === '' ? (GOAL_LEVEL.initial[year] ?? 2) : Number(ui.goalLevel),
});

const idsIn = (keys: string): string[] =>
  keys === '' ? [] : keys.split(',').flatMap((k) => idOf.get(k) ?? []);

export const holdsOf = (ui: GoalUi): Holds =>
  Object.fromEntries([
    ...idsIn(ui.locked).map((id) => [id, 'lock']),
    ...idsIn(ui.without).map((id) => [id, 'exclude']),
  ]);

const withKey = (keys: string, key: string, on: boolean): string =>
  readKeys([...keys.split(',').filter((k) => k !== key), ...(on ? [key] : [])].join(','));

/** The goal part with a lever held as given, or allowed when `hold` is undefined. */
export const withHold = <U extends GoalUi>(ui: U, id: string, hold: Hold | undefined): U => {
  const key = keyOf.get(id) ?? '';
  return {
    ...ui,
    locked: withKey(ui.locked, key, hold === 'lock'),
    without: withKey(ui.without, key, hold === 'exclude'),
  };
};
