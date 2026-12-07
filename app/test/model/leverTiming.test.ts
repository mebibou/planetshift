import { describe, expect, it } from 'vitest';
import { SHIFT_TIMING, type Scenario } from '../../src/model/api';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { decodeState, encodeState } from '../../src/model/state';
import { completeYearOf, panelYearOf, shareOf } from '../../src/model/timePath';
import { sum } from '../../src/model/util';
import { DEFAULT_OPTIONS } from '../../src/model/options';
import { CURRENT_YEAR, run } from '../levers';
import { exactShapley } from './families';

const total = (r: Record<string, number>) => sum(Object.values(r));

const LEVERS = {
  foodWaste: 0.5,
  feedAdditives: 1,
  manureManagement: 1,
  electricCars: 1,
  flyLess: 0.5,
  cleanHeating: 1,
  landfills: 0.5,
  hfcPhaseDown: 0.5,
};

const MIXED: Partial<Scenario> = {
  shift: 0.5,
  levers: LEVERS,
  timing: {
    [SHIFT_TIMING]: { end: 2045 },
    foodWaste: { end: 2030 },
    feedAdditives: { start: 2030, end: 2040 },
    electricCars: { end: 2045 },
    flyLess: { start: 2028, end: 2032 },
    landfills: { end: 2040 },
  },
};

describe('each lever’s own timing', () => {
  it('ramps from its start to its end, and follows the scenario’s ramp when unset', () => {
    const s = { ...BASE_SCENARIO, timing: { a: { start: 2030, end: 2040 } } };
    const a = shareOf(s, 'a', CURRENT_YEAR);
    expect([a(2029), a(2030), a(2035), a(2040), a(2060)]).toEqual([0, 0, 0.5, 1, 1]);
    const b = shareOf(s, 'b', CURRENT_YEAR);
    expect([b(CURRENT_YEAR - 1), b(CURRENT_YEAR), b(BASE_SCENARIO.rampEnd)]).toEqual([0, 0, 1]);
    expect(completeYearOf({ ...s, timing: { a: { end: 2048 } } })).toBe(2048);
  });
  it('shows the last of the levers’ own years while they have some, else the shared year', () => {
    const s = { ...BASE_SCENARIO, rampEnd: 2035 };
    expect(panelYearOf(s)).toBe(2035);
    expect(panelYearOf({ ...s, timing: { a: { end: 2030 }, b: { start: 2028, end: 2044 } } })).toBe(
      2044,
    );
  });
  it('changes nothing when every timing is the scenario’s ramp', () => {
    const end = { end: BASE_SCENARIO.rampEnd };
    const timing = Object.fromEntries([SHIFT_TIMING, ...Object.keys(LEVERS)].map((k) => [k, end]));
    const plain = run({ shift: 0.5, levers: LEVERS });
    expect(run({ shift: 0.5, levers: LEVERS, timing }).summary).toEqual(plain.summary);
  });
  it('avoids nothing before a lever starts, and less by 2050 when it ends later', () => {
    const late = run({
      levers: { electricCars: 1 },
      timing: { electricCars: { start: 2040, end: 2050 } },
    });
    const early = run({ levers: { electricCars: 1 } });
    const { years, avoided } = late.temperature;
    years
      .filter((y) => y <= 2040)
      .forEach((y) => expect(avoided.median[years.indexOf(y)], String(y)).toBeCloseTo(0, 12));
    expect(late.summary.avoidedWarming2050.median).toBeGreaterThan(0);
    expect(late.summary.avoidedWarming2050.median).toBeLessThan(
      early.summary.avoidedWarming2050.median,
    );
  });
  it('times levers of one family apart: between both early and both late', () => {
    const levers = { electricCars: 1, flyLess: 1 };
    const at = (ev: number, fl: number) =>
      run({ levers, timing: { electricCars: { end: ev }, flyLess: { end: fl } } }).summary
        .avoidedWarming2050.median;
    const mixed = at(2045, 2030);
    expect(mixed).toBeGreaterThan(at(2045, 2045));
    expect(mixed).toBeLessThan(at(2030, 2030));
  });
  it('keeps the breakdown adding up to the totals with mixed timings', () => {
    const s = run(MIXED).summary;
    expect(total(s.byFamily.avoidedWarming2050)).toBeCloseTo(s.avoidedWarming2050.median, 9);
    expect(total(s.byFamily.avoidedWarming2100)).toBeCloseTo(s.avoidedWarming2100.median, 9);
    expect(total(s.byCause.avoidedWarming2100)).toBeCloseTo(s.avoidedWarming2100.median, 9);
  });
  it('keeps the breakdown equal to the Shapley values of full runs with mixed timings', () => {
    const options = { ...DEFAULT_OPTIONS, permafrost: 'off' as const };
    const scenario = { ...BASE_SCENARIO, ...MIXED };
    const on = run(scenario, options).summary;
    const exact = exactShapley(scenario, options, (sc, o) => {
      const r = run(sc, o).summary;
      return [r.avoidedWarming2050.median, r.avoidedWarming2100.median];
    });
    exact.forEach(([w50, w100], f) => {
      expect(on.byFamily.avoidedWarming2050[f], f).toBeCloseTo(w50 as number, 9);
      expect(on.byFamily.avoidedWarming2100[f], f).toBeCloseTo(w100 as number, 9);
    });
  });
  it('round-trips through the URL, and ignores invalid timings', () => {
    const scenario = { ...BASE_SCENARIO, ...MIXED } as Scenario;
    const query = encodeState(scenario, DEFAULT_OPTIONS);
    expect(query).toContain('t.shift=2045');
    expect(query).toContain('t.fl=2028-2032');
    expect(decodeState(query).scenario).toEqual(scenario);
    expect(decodeState('t.ev=2040-2030&t.fl=1990&t.shift=x').scenario.timing).toBeUndefined();
  });
});
