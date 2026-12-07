import { describe, expect, it } from 'vitest';
import { dietKgLess, readingsOf, wasteKgLess } from '../../src/controls/readings';
import { ANIMAL_GROUPS } from '../../src/data/types';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { populationIn } from '../../src/model/prepare';
import { sum } from '../../src/model/util';
import { lever } from '../levers';
import { loadFixtures } from '../model/fixtures';
import { loadRealData } from '../model/realData';

const data = loadFixtures();
const r = readingsOf(data);

describe('what the diet and food waste levers mean per person', () => {
  it('scales each animal food by its own share, or the main shift', () => {
    const s = { ...BASE_SCENARIO, shift: 0.5, groupShifts: { dairy: 1 } };
    const less = dietKgLess(r, s);
    expect(less.dairy).toBeCloseTo(r.dietKg.world.dairy, 12);
    expect(less.ruminantMeat).toBeCloseTo(r.dietKg.world.ruminantMeat / 2, 12);
    expect(sum(Object.values(dietKgLess(r, BASE_SCENARIO)))).toBe(0);
  });
  it('counts the people of high-income countries alone when the shift is theirs', () => {
    const s = { ...BASE_SCENARIO, shift: 1, where: 'highIncome' as const };
    expect(dietKgLess(r, s)).toEqual(r.dietKg.highIncome);
  });
  it('gives the food waste the lever avoids, per person a year, as the run counts it', () => {
    const run = lever('foodWaste', 1, { shift: 0 });
    const afterShops = sum(
      run.countries.map((c) => {
        const w = c.foodWasteChange;
        return w ? w.retail + w.foodService + w.household : 0;
      }),
    );
    const people = sum(
      data.countries
        .filter((c) => data.supply.byCountry[c.iso3])
        .map((c) => populationIn(c, data.supply.baseYear)),
    );
    expect(r.wasteKg).toBeGreaterThan(0);
    expect((-afterShops * 1000) / people).toBeCloseTo(r.wasteKg, 6);
    expect(wasteKgLess(r, 0.5)).toBeCloseTo(r.wasteKg / 2, 12);
  });
  it('gives plausible figures on the real data', () => {
    const real = loadRealData();
    if (!real) {
      return;
    }
    const w = readingsOf(real);
    const meat = w.dietKg.world.ruminantMeat + w.dietKg.world.pigMeat + w.dietKg.world.poultryMeat;
    ANIMAL_GROUPS.forEach((g) => expect(w.dietKg.highIncome[g], g).toBeGreaterThan(0));
    expect(meat).toBeGreaterThan(30);
    expect(meat).toBeLessThan(55);
    expect(w.dietKg.highIncome.ruminantMeat).toBeGreaterThan(w.dietKg.world.ruminantMeat);
    expect(w.wasteKg).toBeGreaterThan(50);
    expect(w.wasteKg).toBeLessThan(130);
  });
});
