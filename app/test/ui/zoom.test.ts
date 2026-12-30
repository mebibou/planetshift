import { describe, expect, it } from 'vitest';
import { shareOf } from '../../src/app/zoom';

describe('shareOf', () => {
  it('reads across then down in an upright box', () => {
    const box = { left: 10, top: 20, width: 200, height: 100 };
    expect(shareOf({ clientX: 60, clientY: 70 }, box, false)).toEqual({ x: 0.25, y: 0.5 });
  });

  it('reads down then leftwards in a box turned clockwise', () => {
    const box = { left: 10, top: 20, width: 100, height: 200 };
    expect(shareOf({ clientX: 85, clientY: 120 }, box, true)).toEqual({ x: 0.5, y: 0.25 });
  });

  it('stays finite in a box with no size', () => {
    const box = { left: 0, top: 0, width: 0, height: 0 };
    expect(shareOf({ clientX: 5, clientY: 5 }, box, false)).toEqual({ x: 5, y: 5 });
  });
});
