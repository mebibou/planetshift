import { describe, expect, it } from 'vitest';
import {
  carKmElectric,
  dietKgLess,
  floorM2Improved,
  fullYearOf,
  heatKwhFromPumps,
  readingsOf,
  returnTripsFewer,
  wasteKgLess,
  type Readings,
} from '../../src/controls/readings';
import { aboutText, leverReadingText } from '../../src/controls/readingText';
import { formatPercent } from '../../src/i18n/format';
import { translator } from '../../src/i18n/i18n';
import { EFFICIENCY } from '../../src/levers/industry/model';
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

const flat = (v: number) => ({ years: [2023, 2100], values: [v, v] });
const R: Readings = {
  dietKg: { world: {} as never, highIncome: {} as never },
  wasteKg: 0,
  carKm: { ssp245: { years: [2023, 2100], values: [1000, 3000] } },
  heatKwh: { ssp245: flat(800) },
  tripsPerFlier: 2.5,
  floorM2: 30,
  needs: { carKm: {}, fossilKwh: {}, heatKwh: {}, factors: null, heatPumpKwhPerYear: null },
};
const t = translator('en');

describe('what electric cars and clean heating mean per person', () => {
  it('reads the cars in their own full year, else the scenario’s', () => {
    const s = { ...BASE_SCENARIO, rampEnd: 2050, levers: { electricCars: 0.5 } };
    expect(fullYearOf(s, 'electricCars')).toBe(2050);
    const own = { ...s, timing: { electricCars: { end: 2100 } } };
    expect(carKmElectric(R, own, 'ssp245')).toBeCloseTo(1500, 6);
    expect(carKmElectric(R, s, 'ssp370')).toBe(0);
  });
  it('puts heat pumps on the boilers that efficient buildings leave', () => {
    const s = { ...BASE_SCENARIO, levers: { cleanHeating: 1, efficientBuildings: 0.5 } };
    expect(heatKwhFromPumps(R, s, 'ssp245')).toBeCloseTo(800 * (1 - 0.5 * EFFICIENCY.potential), 6);
  });
  it('writes large figures to two significant digits, and nothing for a lever left out', () => {
    expect([aboutText('en-GB', 2287), aboutText('en-GB', 87.4), aboutText('en-GB', 0.4)]).toEqual([
      '2,300',
      '87',
      '0',
    ]);
    const s = { ...BASE_SCENARIO, rampEnd: 2050, levers: { cleanHeating: 1 } };
    expect(leverReadingText(t, 'en-GB', R, s, 'ssp245', 'cleanHeating')).toBe(
      'About 800 kWh of heat a person a year from heat pumps instead of boilers, in 2050.',
    );
    expect(leverReadingText(t, 'en-GB', R, s, 'ssp245', 'electricCars')).toBeNull();
    expect(leverReadingText(t, 'en-GB', R, s, 'ssp245', 'flyLess')).toBeNull();
  });
  it('reads less flying as return flights for each person who flies, and buildings as m²', () => {
    const at = (levers: Record<string, number>, id: string) =>
      leverReadingText(t, 'en-GB', R, { ...BASE_SCENARIO, levers }, 'ssp245', id);
    expect(at({ flyLess: 0.6 }, 'flyLess')).toBe(
      'About 1.5 fewer return flights a year for each person who flies today.',
    );
    expect(at({ flyLess: 0.2 }, 'flyLess')).toBe(
      'One fewer return flight every 2 years for each person who flies today.',
    );
    expect(at({ flyLess: 0.001 }, 'flyLess')).toBeNull();
    expect(at({ efficientBuildings: 0.5 }, 'efficientBuildings')).toBe(
      `About 15 m² per person of today's buildings renovated to use ${formatPercent('en-GB', EFFICIENCY.potential)} less energy.`,
    );
    expect(
      returnTripsFewer({ ...R, tripsPerFlier: null }, { ...BASE_SCENARIO, levers: { flyLess: 1 } }),
    ).toBe(0);
    expect(floorM2Improved(R, { ...BASE_SCENARIO, levers: {} })).toBe(0);
  });
  it('gives plausible figures on the real data', () => {
    const real = loadRealData();
    if (!real) {
      return;
    }
    const w = readingsOf(real);
    const year = 2050;
    const full = { ...BASE_SCENARIO, rampEnd: year, levers: { electricCars: 1, cleanHeating: 1 } };
    const km = carKmElectric(w, full, 'ssp245');
    const kwh = heatKwhFromPumps(w, full, 'ssp245');
    expect(km).toBeGreaterThan(1000);
    expect(km).toBeLessThan(5000);
    expect(kwh).toBeGreaterThan(500);
    expect(kwh).toBeLessThan(3000);
    expect(w.tripsPerFlier).toBeCloseTo(2.28, 2);
    expect(w.floorM2).toBeGreaterThan(30);
    expect(w.floorM2).toBeLessThan(40);
  });
});
