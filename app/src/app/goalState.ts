import { FEASIBILITY } from '../levers/feasibility';
import { LEVERS } from '../levers/registry';
import { SHIFT_TIMING, type Scenario } from '../model/api';
import {
  AIM,
  AIMS,
  GOAL_KINDS,
  GOAL_RANGE,
  PEAK_BY,
  RATE_FROM,
  type Goal,
  type GoalKind,
} from '../model/goals';
import { ANSWERS, type AnswerKind, type Hold, type Holds } from '../model/goalSearch';

/** The levers a goal can hold, the diet shift first, each under its key in the URL. */
export const GOAL_LEVERS: readonly { id: string; key: string }[] = [
  { id: SHIFT_TIMING, key: 'shift' },
  ...LEVERS.filter((l) => FEASIBILITY[l.id] !== undefined).map(({ id, key }) => ({ id, key })),
];

const keyOf = new Map(GOAL_LEVERS.map((l) => [l.id, l.key]));
const idOf = new Map(GOAL_LEVERS.map((l) => [l.key, l.id]));

/**
 * What the goal part of the URL holds: its kind, its slider's value ('' for the kind's first at the
 * horizon) and the holds.
 */
export interface GoalUi {
  goalKind: GoalKind;
  goalLevel: string;
  /** The chance aimed at, in whole percent ('' for `AIM`). */
  goalAim: string;
  /** The keys of the levers locked at their adoption, and of those left out, comma-separated. */
  locked: string;
  without: string;
  /** The card whose scenario was last used, as `chosenKey` writes it, else ''. */
  chosen: string;
}

/** A chance a visitor can aim at, in whole percent as in the URL, else ''. */
export const readAim = (raw: string | null): string =>
  AIMS.map((a) => String(Math.round(a * 100))).find((a) => a === raw) ?? '';

/** The chance aimed at, 0..1. */
export const aimOf = (ui: GoalUi): number => (ui.goalAim === '' ? AIM : Number(ui.goalAim) / 100);

export const readGoalKind = (raw: string | null): GoalKind =>
  GOAL_KINDS.find((k) => k === raw) ?? 'level';

/** A number as written in the URL, else ''; `goalOf` checks it against the kind's range. */
export const readLevel = (raw: string | null): string => {
  const n = raw === null || raw.trim() === '' ? NaN : Number(raw);
  return Number.isFinite(n) ? String(n) : '';
};

/** The slider's value: the URL's within the kind's range, else the kind's first at the horizon. */
export const goalValueOf = (ui: GoalUi, horizon: number): number => {
  const { initial, min, max } = GOAL_RANGE[ui.goalKind];
  const n = ui.goalLevel === '' ? NaN : Number(ui.goalLevel);
  return n >= min && n <= max ? n : (initial[horizon] ?? min);
};

/** The known lever keys of a comma-separated list, once each, in the panel's order. */
export const readKeys = (raw: string | null): string => {
  const given = new Set((raw ?? '').split(','));
  return GOAL_LEVERS.filter((l) => given.has(l.key))
    .map((l) => l.key)
    .join(',');
};

/**
 * The goal the URL sets: warming below the level at the horizon, the page's "Results up to" year;
 * a peak below it by `PEAK_BY`; a rate no faster from `RATE_FROM`; or net zero by the year set.
 */
export const goalOf = (ui: GoalUi, horizon: number): Goal => {
  const value = goalValueOf(ui, horizon);
  switch (ui.goalKind) {
    case 'level':
      return { kind: 'level', year: horizon, level: value, aim: aimOf(ui) };
    case 'peak':
      return { kind: 'peak', year: PEAK_BY, level: value, aim: aimOf(ui) };
    case 'rate':
      return { kind: 'rate', year: RATE_FROM, level: value };
    case 'netZero':
      return { kind: 'netZero', year: value, level: 0 };
  }
};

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
  [kind, goal.kind, goal.level, goal.year, printOf(s)].join('~');

export interface Chosen {
  kind: AnswerKind;
  goal: Goal;
  print: string;
}

/** A used card's parts; one written before goals had kinds is on a level. */
const partsOf = (raw: string): string[] => {
  const parts = raw.split('~');
  return parts.length === 4 ? [parts[0] ?? '', 'level', ...parts.slice(1)] : parts;
};

const goalIn = (kind: string | undefined, level: string | undefined, year: string | undefined) => {
  const known = GOAL_KINDS.find((k) => k === kind);
  const goal = known && { kind: known, level: Number(level), year: Number(year) };
  return goal && Number.isFinite(goal.level) && Number.isFinite(goal.year) ? goal : null;
};

const parseChosen = (raw: string): Chosen | null => {
  const [kind, goalKind, level, year, print] = partsOf(raw);
  const known = ANSWERS.find((k) => k === kind);
  const goal = goalIn(goalKind, level, year);
  return known && goal && print ? { kind: known, goal, print } : null;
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
