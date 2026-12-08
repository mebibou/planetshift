import { describe, expect, it } from 'vitest';
import {
  chosenKey,
  chosenOf,
  GOAL_LEVERS,
  goalOf,
  holdsOf,
  inScenario,
  printOf,
  withHold,
} from '../../src/app/goalState';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { DEFAULT_UI } from '../../src/app/url';
import { LEVERS } from '../../src/levers/registry';
import { OPTIONS } from '../../src/model/options';

describe('the goal in the URL', () => {
  it('reads the goal at the horizon, at its first level until one is set', () => {
    expect(goalOf(DEFAULT_UI, 2050)).toEqual({ kind: 'level', year: 2050, level: 1.8, aim: 0.66 });
    expect(goalOf(DEFAULT_UI, 2100)).toEqual({ kind: 'level', year: 2100, level: 2, aim: 0.66 });
    expect(goalOf({ ...DEFAULT_UI, goalLevel: '1.65' }, 2100)).toEqual({
      kind: 'level',
      year: 2100,
      level: 1.65,
      aim: 0.66,
    });
  });

  it('holds a lever one way at a time, and frees it again', () => {
    const locked = withHold(DEFAULT_UI, 'flyLess', 'lock');
    expect(holdsOf(locked)).toEqual({ flyLess: 'lock' });
    const out = withHold(locked, 'flyLess', 'exclude');
    expect(holdsOf(out)).toEqual({ flyLess: 'exclude' });
    expect(out.locked).toBe('');
    expect(holdsOf(withHold(out, 'flyLess', undefined))).toEqual({});
  });

  it('lists the diet shift and every lever with a plausible reach', () => {
    expect(GOAL_LEVERS[0]).toEqual({ id: 'shift', key: 'shift' });
    expect(GOAL_LEVERS.length).toBe(LEVERS.length + 1);
  });

  it('uses keys no lever or option uses', () => {
    const taken = new Set([...LEVERS.map((l) => l.key), ...OPTIONS.map((o) => o.key)]);
    ['panel', 'glevel', 'glock', 'gwithout', 'gused'].forEach((k) =>
      expect(taken.has(k)).toBe(false),
    );
  });
});

describe('the Goals card in use', () => {
  const used = {
    ...BASE_SCENARIO,
    shift: 0.4123,
    levers: { electricCars: 0.31234, flyLess: 0 },
    timing: { electricCars: { end: 2042 } },
  };
  const ui = {
    ...DEFAULT_UI,
    chosen: chosenKey('effort', { kind: 'level', level: 1.8, year: 2050 }, used),
  };

  it('stays in use while the scenario is the one it set, read back from a link too', () => {
    const fromLink = { ...used, shift: 0.412, levers: { electricCars: 0.312 } };
    expect(printOf(fromLink)).toBe(printOf(used));
    expect(chosenOf(ui, fromLink)).toEqual({
      kind: 'effort',
      goal: { kind: 'level', level: 1.8, year: 2050 },
      print: printOf(used),
    });
  });

  it('ends once a lever, its years or the shared year change', () => {
    expect(chosenOf(ui, { ...used, levers: { electricCars: 0.5 } })).toBeNull();
    expect(chosenOf(ui, { ...used, timing: undefined })).toBeNull();
    expect(chosenOf(ui, { ...used, rampEnd: used.rampEnd + 1 })).toBeNull();
    expect(chosenOf(DEFAULT_UI, used)).toBeNull();
  });

  it('is on while levers have years of their own, or the card set a scenario without any', () => {
    expect(inScenario(DEFAULT_UI, BASE_SCENARIO)).toBe(false);
    expect(inScenario(DEFAULT_UI, used)).toBe(true);
    const none = {
      ...DEFAULT_UI,
      chosen: chosenKey('effort', { kind: 'level', level: 2, year: 2050 }, BASE_SCENARIO),
    };
    expect(inScenario(none, BASE_SCENARIO)).toBe(true);
    expect(inScenario(none, { ...BASE_SCENARIO, levers: { flyLess: 0.2 } })).toBe(false);
  });
});
