import { COST_WEIGHT, FEASIBILITY, PACE_FROM, type Feasibility } from '../levers/feasibility';
import { SHIFT_TIMING, type Scenario, type Timing } from './api';
import {
  excessOf,
  likelihoodOf,
  reachedOf,
  reachedYearOf,
  TOLERANCE,
  type Goal,
  type Outcome,
} from './goals';
import { clamp, END_YEAR, sum } from './util';

/** The answers a search gives: the least effort, the most personal choices, the most technology. */
export const ANSWERS = ['effort', 'personal', 'technology'] as const;
export type AnswerKind = (typeof ANSWERS)[number];

/** A lever the visitor locks at its adoption in the scenario, or leaves out. */
export type Hold = 'lock' | 'exclude';
export type Holds = Partial<Record<string, Hold>>;

/** The levers people choose for themselves; firms and governments must make the rest possible. */
export const PERSONAL: readonly string[] = [
  SHIFT_TIMING,
  'foodWaste',
  'flyLess',
  'rice',
  'palmOil',
  'electricCars',
  'efficientBuildings',
  'cleanHeating',
];

/** How much steeper the effort rises past a behaviour change's plausible share. */
const SOFT_PENALTY = 4;
/** The personal levers' weight in the answer that favours them. */
const PERSONAL_DISCOUNT = 0.05;
/** The most a personal lever reaches in the answer that favours technology. */
const TECH_PERSONAL_MAX = 0.2;
/** Full runs per answer, the first included. */
const MAX_RUNS = 5;
const KG_PER_GT = 1e12;
const BISECTIONS = 60;

export interface SearchSetup {
  goal: Goal;
  /** The visitor's scenario: the locked levers' adoption and the diet's how come from it. */
  base: Scenario;
  holds: Holds;
  /** The levers the search may move, the diet shift as `SHIFT_TIMING`. */
  ids: readonly string[];
  currentYear: number;
}

export interface GoalAnswer {
  kind: AnswerKind;
  scenario: Scenario;
  /** Each lever's adoption, 0..1, the diet shift's under `SHIFT_TIMING`. */
  adoption: Record<string, number>;
  met: boolean;
  /** What the goal reads in the run, in its unit; null for net zero not reached by 2100. */
  reached: number | null;
  /** The year it reads it at, for a goal on the warming. */
  reachedYear: number | null;
  /** The chance the warming stays below the goal. */
  likelihood: number | null;
  /** The effort, as a share of every lever's at its plausible share. */
  difficulty: number;
  /** The behaviour changes taken past their plausible share. */
  pastCap: string[];
}

export interface GoalSearch {
  /** Whether the goal is met with no lever but those locked. */
  metAlready: boolean;
  answers: GoalAnswer[];
}

/** A lever as the solver sees it: its bounds, its gain per unit of adoption and its effort. */
interface Lever {
  id: string;
  lo: number;
  hi: number;
  /** The goal's unit per unit of adoption, from its run alone. */
  gain: number;
  /** The effort at its plausible share: its cost weight × the Gt of CO₂e it then avoids. */
  weight: number;
  cap: number;
}

const feasibilityOf = (id: string): Feasibility => FEASIBILITY[id] as Feasibility;

export const adoptionIn = (s: Scenario, id: string): number =>
  id === SHIFT_TIMING ? s.shift : (s.levers[id] ?? 0);

/** The year a lever reaches `a` at its plausible pace: its share by its full year, in a line. */
export const paceEnd = (f: Feasibility, a: number, currentYear: number): number =>
  clamp(Math.ceil(PACE_FROM + ((f.fullBy - PACE_FROM) * a) / f.cap), currentYear + 1, END_YEAR);

const timingOf = (setup: SearchSetup, id: string, a: number): Timing => {
  const own = setup.base.timing?.[id];
  return setup.holds[id] === 'lock' && own
    ? own
    : { end: paceEnd(feasibilityOf(id), a, setup.currentYear) };
};

/** The visitor's scenario with these adoptions, each lever at its plausible pace. */
export const scenarioOf = (setup: SearchSetup, adoption: Record<string, number>): Scenario => {
  const on = Object.entries(adoption).filter(([, a]) => a > 0);
  const timing = Object.fromEntries(on.map(([id, a]) => [id, timingOf(setup, id, a)]));
  return {
    ...setup.base,
    shift: adoption[SHIFT_TIMING] ?? 0,
    groupShifts: setup.holds[SHIFT_TIMING] === 'lock' ? setup.base.groupShifts : {},
    levers: Object.fromEntries(on.filter(([id]) => id !== SHIFT_TIMING)),
    timing: on.length > 0 ? timing : undefined,
  };
};

/** The least a lever can be at: its locked adoption, else 0. */
const floorOf = (setup: SearchSetup, id: string): number =>
  setup.holds[id] === 'lock' ? adoptionIn(setup.base, id) : 0;

/** The most: its locked adoption, 0 when left out, its share for a technology, 1 for a behaviour. */
const ceilOf = (setup: SearchSetup, id: string): number => {
  const hold = setup.holds[id];
  const f = feasibilityOf(id);
  return hold === 'lock'
    ? floorOf(setup, id)
    : hold === 'exclude'
      ? 0
      : f.limit === 'hard'
        ? f.cap
        : 1;
};

const atFloor = (setup: SearchSetup): Record<string, number> =>
  Object.fromEntries(setup.ids.map((id) => [id, floorOf(setup, id)]));

/** Effort at adoption `a`: u + u² for u = a ÷ share, steeper past the share. */
const effortAt = (l: Lever, a: number): number => {
  const u = a / l.cap;
  return l.weight * (u + u * u + SOFT_PENALTY * Math.max(0, u - 1) ** 2);
};

/** The adoption at which the effort's slope is λ × the lever's gain, within its bounds. */
const adoptionAt = (l: Lever, lambda: number): number => {
  const slope = l.gain <= 0 ? 0 : l.weight > 0 ? (lambda * l.gain) / l.weight : Infinity;
  const u0 = (slope - 1) / 2;
  const u = u0 <= 1 ? u0 : 1 + (u0 - 1) / (1 + SOFT_PENALTY);
  return clamp(u * l.cap, l.lo, l.hi);
};

const reductionAt = (levers: readonly Lever[], lambda: number): number =>
  sum(levers.map((l) => l.gain * (adoptionAt(l, lambda) - l.lo)));

const adoptionsAt = (levers: readonly Lever[], lambda: number): Record<string, number> =>
  Object.fromEntries(levers.map((l) => [l.id, adoptionAt(l, lambda)]));

/** The smallest λ, doubling from 1, whose reduction reaches `need`. */
const upperLambda = (levers: readonly Lever[], need: number, lambda = 1): number =>
  reductionAt(levers, lambda) >= need || lambda > 1e30
    ? lambda
    : upperLambda(levers, need, lambda * 2);

/**
 * The adoptions that reduce the goal's measure by `need` for the least effort, if the levers add
 * up as they do alone: the effort's slope over each lever's gain is the same λ for every lever
 * between its bounds.
 */
export const leastEffort = (levers: readonly Lever[], need: number): Record<string, number> => {
  const most = reductionAt(levers, Infinity);
  const lambda =
    need <= 0
      ? 0
      : need >= most
        ? Infinity
        : Array.from({ length: BISECTIONS }).reduce<[number, number]>(
            ([lo, hi]) => {
              const mid = (lo + hi) / 2;
              return reductionAt(levers, mid) >= need ? [lo, mid] : [mid, hi];
            },
            [0, upperLambda(levers, need)],
          )[1];
  return adoptionsAt(levers, lambda);
};

interface Screen {
  base: Outcome;
  /** Each lever's run alone, at its share or its most, above the floor. */
  alone: { id: string; at: number; out: Outcome }[];
}

/** The floor's run, then one run per lever that can move: what every answer is estimated from. */
const screen = (run: (s: Scenario) => Outcome, setup: SearchSetup): Screen => {
  const floor = atFloor(setup);
  return {
    base: run(scenarioOf(setup, floor)),
    alone: setup.ids.flatMap((id) => {
      const lo = floor[id] ?? 0;
      const at = Math.min(feasibilityOf(id).cap, ceilOf(setup, id));
      return at > lo ? [{ id, at, out: run(scenarioOf(setup, { ...floor, [id]: at })) }] : [];
    }),
  };
};

/** Each lever's bounds, gain and effort weight for one answer. */
const leversFor = (setup: SearchSetup, sc: Screen, kind: AnswerKind): Lever[] => {
  const baseExcess = excessOf(setup.goal, sc.base);
  return sc.alone.map(({ id, at, out }) => {
    const f = feasibilityOf(id);
    const lo = floorOf(setup, id);
    const free = setup.holds[id] === undefined && PERSONAL.includes(id);
    const gt = Math.max(0, out.avoidedCo2e - sc.base.avoidedCo2e) / KG_PER_GT / (at - lo);
    const weight = COST_WEIGHT[f.cost] * Math.max(gt, 1e-6) * f.cap;
    return {
      id,
      lo,
      hi:
        kind === 'technology' && free
          ? Math.max(lo, Math.min(ceilOf(setup, id), TECH_PERSONAL_MAX))
          : ceilOf(setup, id),
      gain: (baseExcess - excessOf(setup.goal, out)) / (at - lo),
      weight: kind === 'personal' && free ? weight * PERSONAL_DISCOUNT : weight,
      cap: f.cap,
    };
  });
};

interface Try {
  need: number;
  adoption: Record<string, number>;
  out: Outcome;
  excess: number;
}

/** The next reduction to ask for: a secant step on the last two tries, else the last one's miss. */
const nextNeed = (tries: readonly Try[]): number => {
  const [a, b] = tries.slice(-2);
  const last = b ?? (a as Try);
  const step =
    b && a && b.excess !== a.excess
      ? (b.excess * (b.need - a.need)) / (a.excess - b.excess)
      : last.excess;
  return Math.max(0, last.need + (Number.isFinite(step) ? step : last.excess));
};

/** On the goal at the precision shown: at most half a tolerance over, and less than one under. */
const isMet = (t: Try, tol: number): boolean => t.excess <= tol / 2;
const onGoal = (t: Try, tol: number): boolean => isMet(t, tol) && t.excess > -tol;

/** A full run of the least-effort adoptions for a reduction. */
const tryNeed = (
  run: (s: Scenario) => Outcome,
  setup: SearchSetup,
  levers: readonly Lever[],
  need: number,
): Try => {
  const adoption = { ...atFloor(setup), ...leastEffort(levers, need) };
  const out = run(scenarioOf(setup, adoption));
  return { need, adoption, out, excess: excessOf(setup.goal, out) };
};

/** Tries reductions until a run lands on the goal, the levers are all in full, or runs run out. */
const refine = (
  run: (s: Scenario) => Outcome,
  setup: SearchSetup,
  levers: readonly Lever[],
  tries: readonly Try[],
): Try[] => {
  const last = tries[tries.length - 1] as Try;
  const done =
    onGoal(last, TOLERANCE[setup.goal.kind]) ||
    tries.length >= MAX_RUNS ||
    (last.excess > 0 && last.need >= reductionAt(levers, Infinity));
  return done
    ? [...tries]
    : refine(run, setup, levers, [...tries, tryNeed(run, setup, levers, nextNeed(tries))]);
};

/** The try to show: the met one asking least, else the nearest. */
const chosen = (tries: readonly Try[], tol: number): Try => {
  const met = tries.filter((t) => isMet(t, tol));
  return met.length > 0
    ? met.reduce((best, t) => (t.need < best.need ? t : best))
    : tries.reduce((best, t) => (t.excess < best.excess ? t : best));
};

const answerOf = (
  setup: SearchSetup,
  kind: AnswerKind,
  levers: readonly Lever[],
  t: Try,
  allEffort: number,
): GoalAnswer => ({
  kind,
  scenario: scenarioOf(setup, t.adoption),
  adoption: t.adoption,
  met: isMet(t, TOLERANCE[setup.goal.kind]),
  reached: reachedOf(setup.goal, t.out),
  reachedYear: reachedYearOf(setup.goal, t.out),
  likelihood: likelihoodOf(setup.goal, t.out),
  difficulty:
    allEffort > 0 ? sum(levers.map((l) => effortAt(l, t.adoption[l.id] ?? l.lo))) / allEffort : 0,
  pastCap: levers.filter((l) => (t.adoption[l.id] ?? 0) > l.cap + 1e-9).map((l) => l.id),
});

/** One answer: the least-effort estimate for its levers, then full runs to land on the goal. */
const answer = (
  run: (s: Scenario) => Outcome,
  setup: SearchSetup,
  sc: Screen,
  kind: AnswerKind,
  plain: readonly Lever[],
): GoalAnswer => {
  const levers = leversFor(setup, sc, kind);
  const first = tryNeed(run, setup, levers, excessOf(setup.goal, sc.base));
  const tries = refine(run, setup, levers, [first]);
  return answerOf(
    setup,
    kind,
    plain,
    chosen(tries, TOLERANCE[setup.goal.kind]),
    sum(plain.map((l) => effortAt(l, l.cap))),
  );
};

/**
 * The scenarios that reach a goal: one run of the floor and one per lever alone, then for each
 * answer a least-effort estimate that full runs correct, as levers overlap. A goal the floor
 * already meets needs no lever; one the world's emissions are missing for gives no answer.
 */
export const searchGoal = (run: (s: Scenario) => Outcome, setup: SearchSetup): GoalSearch => {
  const sc = screen(run, setup);
  const baseExcess = excessOf(setup.goal, sc.base);
  const floor = atFloor(setup);
  const plain = leversFor(setup, sc, 'effort');
  const baseTry: Try = { need: 0, adoption: floor, out: sc.base, excess: baseExcess };
  return {
    metAlready: baseExcess <= 0,
    answers: !Number.isFinite(baseExcess)
      ? []
      : ANSWERS.map((kind) =>
          baseExcess <= 0
            ? answerOf(setup, kind, plain, baseTry, sum(plain.map((l) => effortAt(l, l.cap))))
            : answer(run, setup, sc, kind, plain),
        ),
  };
};
