import { describe, expect, it } from 'vitest';
import { parseSeed, seedJson, seedKey, withSeed, type LeverSeed } from '../../src/app/leverSeed';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { DEFAULT_OPTIONS } from '../../src/model/options';

const key = seedKey(BASE_SCENARIO, DEFAULT_OPTIONS);
const seed: LeverSeed = {
  topic: 'waste',
  key,
  values: [
    ['all', { '2050': 0.02, '2100': 0.03 }],
    ['lever:landfills', { '2050': 0.01, '2100': 0.02 }],
  ],
};

describe("a lever page's pre-rendered figures", () => {
  it('are read back as written, and cannot close their script', () => {
    const text = seedJson({ ...seed, topic: '</script>' });
    expect(text).not.toContain('<');
    expect(parseSeed(text)).toEqual({ ...seed, topic: '</script>' });
    expect(parseSeed('{"topic":1}')).toBeNull();
    expect(parseSeed(null)).toBeNull();
  });

  it('stand in for the figures not computed yet, the computed ones first', () => {
    const computed = new Map([['all', { '2050': 0.5, '2100': 0.6 }]]);
    const values = withSeed(computed, seed, 'waste', key);
    expect(values.get('all')).toEqual({ '2050': 0.5, '2100': 0.6 });
    expect(values.get('lever:landfills')).toEqual({ '2050': 0.01, '2100': 0.02 });
  });

  it('are left out on another page or for other inputs', () => {
    const computed = new Map();
    expect(withSeed(computed, seed, 'farming', key)).toBe(computed);
    expect(
      withSeed(
        computed,
        seed,
        'waste',
        seedKey({ ...BASE_SCENARIO, rampEnd: 2040 }, DEFAULT_OPTIONS),
      ),
    ).toBe(computed);
    expect(withSeed(computed, null, 'waste', key)).toBe(computed);
  });
});
