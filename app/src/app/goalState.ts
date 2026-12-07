import { FEASIBILITY } from '../levers/feasibility';
import { LEVERS } from '../levers/registry';
import { SHIFT_TIMING, type Scenario } from '../model/api';
import { GOAL_LEVEL, type Goal } from '../model/goals';
import { ANSWERS, type AnswerKind, type Hold, type Holds } from '../model/goalSearch';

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
  /** The card whose scenario was last used, as `chosenKey` writes it, else ''. */
  chosen: string;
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

/** A share as the URL keeps it, to a tenth of a percent. */
const tenth = (v: number): number => Math.round(v * 1000) / 1000;

const sorted = <V>(record: Partial<Record<string, V>> | undefined, f: (v: V) => unknown) =>
  Object.keys(record ?? {})
    .sort()
    .map((k) => [k, f((record ?? {})[k] as V)]);

/**
 * A short print of what a goal scenario sets: the diet, the levers and their years, rounded as the
 * URL keeps them, so a scenario read back from a link prints the same.
 */
export const printOf = (s: Scenario): string => {
  const text = JSON.stringify([
    tenth(s.shift),
    sorted(s.groupShifts, tenth),
    s.basis,
    s.replacement,
    s.where,
    s.rampEnd,
    sorted(s.levers, (v: number) => tenth(v)).filter(([, v]) => v !== 0),
    sorted(s.timing, (t: { start?: number; end: number }) => [t.start ?? null, t.end]),
  ]);
  const hash = [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
  return (hash >>> 0).toString(36);
};

/** What the URL keeps of a used card: its kind, its goal and its scenario's print. */
export const chosenKey = (kind: AnswerKind, goal: Goal, s: Scenario): string =>
  [kind, goal.level, goal.year, printOf(s)].join('~');

export interface Chosen {
  kind: AnswerKind;
  goal: Goal;
  print: string;
}

const parseChosen = (raw: string): Chosen | null => {
  const [kind, level, year, print] = raw.split('~');
  const goal = { level: Number(level), year: Number(year) };
  const known = ANSWERS.find((k) => k === kind);
  return known && Number.isFinite(goal.level) && Number.isFinite(goal.year) && print
    ? { kind: known, goal, print }
    : null;
};

/** A used card as written in the URL, if it reads as one, else ''. */
export const readChosen = (raw: string | null): string =>
  raw !== null && parseChosen(raw) ? raw : '';

/** The used card, while the scenario is still the one it set. */
export const chosenOf = (ui: GoalUi, s: Scenario): Chosen | null => {
  const c = parseChosen(ui.chosen);
  return c && c.print === printOf(s) ? c : null;
};

/** Whether a Goals scenario is on: levers on years of their own, or the card that set them. */
export const inScenario = (ui: GoalUi, scenario: Scenario): boolean =>
  Object.keys(scenario.timing ?? {}).length > 0 || chosenOf(ui, scenario) !== null;
