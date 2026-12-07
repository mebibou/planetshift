import { describe, expect, it } from 'vitest';
import { GOAL_LEVERS, goalOf, holdsOf, withHold } from '../../src/app/goalState';
import { DEFAULT_UI } from '../../src/app/url';
import { LEVERS } from '../../src/levers/registry';
import { OPTIONS } from '../../src/model/options';

describe('the goal in the URL', () => {
  it('reads the goal at the horizon, at its first level until one is set', () => {
    expect(goalOf(DEFAULT_UI, 2050)).toEqual({ year: 2050, level: 1.8 });
    expect(goalOf(DEFAULT_UI, 2100)).toEqual({ year: 2100, level: 2 });
    expect(goalOf({ ...DEFAULT_UI, goalLevel: '1.65' }, 2100)).toEqual({ year: 2100, level: 1.65 });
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
    ['panel', 'glevel', 'glock', 'gwithout'].forEach((k) => expect(taken.has(k)).toBe(false));
  });
});
