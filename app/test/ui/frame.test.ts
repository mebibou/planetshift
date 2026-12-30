import { describe, expect, it } from 'vitest';
import { alongBox } from '../../src/chart/frame';

describe('alongBox', () => {
  it('reads left to right in an upright box', () => {
    const box = { left: 10, top: 20, width: 200, height: 100 };
    expect(alongBox({ clientX: 60, clientY: 90 }, box, false)).toBe(0.25);
  });

  it('reads top to bottom in a box turned clockwise', () => {
    const box = { left: 10, top: 20, width: 100, height: 200 };
    expect(alongBox({ clientX: 90, clientY: 70 }, box, true)).toBe(0.25);
  });

  it('stays finite in a box with no size', () => {
    const box = { left: 0, top: 0, width: 0, height: 0 };
    expect(alongBox({ clientX: 5, clientY: 5 }, box, false)).toBe(5);
  });
});
