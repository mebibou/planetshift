import { describe, expect, it } from 'vitest';
import {
  leverNeeds,
  needsReadingsOf,
  scenarioNeeds,
  type Need,
  type NeedsReadings,
} from '../../src/controls/needs';
import type { SectorNeeds } from '../../src/levers/energy/data';
import { translator } from '../../src/i18n/i18n';
import { EFFICIENCY } from '../../src/levers/industry/model';
import { needTexts } from '../../src/ui/Needs';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { loadRealData } from '../model/realData';

const flat = (v: number) => ({ years: [2023, 2100], values: [v, v] });
const F: SectorNeeds = {
  carKmPerYear: 10_000,
  carYears: 20,
  carLithiumKg: 10,
  carCopperKg: 30,
  fossilKgCo2PerKwh: 0.8,
  solarShare: 0.5,
  capacityFactor: { wind: 0.25, solar: 0.125 },
  copperKgPerMw: { wind: 3000, solar: 2000 },
  haPerTwh: { wind: 10_000, windFootprint: 100, solar: 2000 },
};
const N: NeedsReadings = {
  carKm: { ssp245: flat(1e12) },
  fossilKwh: { ssp245: flat(2e12) },
  heatKwh: { ssp245: flat(1e12) },
  factors: F,
  heatPumpKwhPerYear: 20_000,
};
const scenario = (levers: Record<string, number>) => ({ ...BASE_SCENARIO, levers, rampEnd: 2035 });

describe('what the levers need', () => {
  it('counts the electric cars on the road, their minerals and the petrol cars retired early', () => {
    const need = leverNeeds(N, scenario({ electricCars: 0.5 }), 'ssp245', 2025, 'electricCars');
    expect(need).toEqual({
      kind: 'electricCars',
      year: 2035,
      cars: 5e7,
      lithiumKg: 5e8,
      copperKg: 1.5e9,
      retiredPerYear: 5e7 * (1 / 10 - 1 / 20),
    });
  });

  it('retires no petrol car early when the fleet turns over slower than the cars’ life', () => {
    const s = {
      ...scenario({ electricCars: 1 }),
      timing: { electricCars: { start: 2025, end: 2050 } },
    };
    const need = leverNeeds(N, s, 'ssp245', 2025, 'electricCars');
    expect(need?.kind === 'electricCars' && need.retiredPerYear).toBe(0);
  });

  it('sizes wind and solar from the fossil power they replace', () => {
    const need = leverNeeds(
      N,
      scenario({ renewableElectricity: 1 }),
      'ssp245',
      2025,
      'renewableElectricity',
    );
    const mw = (twh: number, cf: number) => (twh * 1e6) / (cf * 8760);
    expect(need).toMatchObject({ twh: 2000, solarHa: 2e6, windHa: 1e7, windFootprintHa: 1e5 });
    expect(need?.kind === 'renewableElectricity' && need.copperKg).toBeCloseTo(
      mw(1000, 0.125) * 2000 + mw(1000, 0.25) * 3000,
      3,
    );
  });

  it('counts the heat pumps for the boilers efficient buildings leave', () => {
    const s = scenario({ cleanHeating: 1, efficientBuildings: 1 });
    expect(leverNeeds(N, s, 'ssp245', 2025, 'cleanHeating')).toEqual({
      kind: 'cleanHeating',
      year: 2035,
      heatPumps: (1e12 * (1 - EFFICIENCY.potential)) / 20_000,
    });
  });

  it('lists nothing for a lever not used, one with no sized need, or without the factors', () => {
    expect(leverNeeds(N, scenario({}), 'ssp245', 2025, 'electricCars')).toBeNull();
    expect(leverNeeds(N, scenario({ flyLess: 1 }), 'ssp245', 2025, 'flyLess')).toBeNull();
    const none = { ...N, factors: null, heatPumpKwhPerYear: null };
    const all = scenario({ electricCars: 1, renewableElectricity: 1, cleanHeating: 1 });
    expect(scenarioNeeds(none, all, 'ssp245', 2025)).toEqual([]);
    expect(scenarioNeeds(N, all, 'ssp245', 2025).map((n) => n.kind)).toEqual([
      'electricCars',
      'renewableElectricity',
      'cleanHeating',
    ]);
  });

  const real = loadRealData();
  const sizeOf = (n: Need): number =>
    n.kind === 'electricCars' ? n.cars : n.kind === 'renewableElectricity' ? n.twh : n.heatPumps;

  it.skipIf(!real)('gives sizes of the order the literature reports on the real data', () => {
    const s = scenario({ electricCars: 1, renewableElectricity: 1, cleanHeating: 1 });
    const [cars, twh, pumps] = scenarioNeeds(needsReadingsOf(real!), s, 'ssp245', 2026).map(sizeOf);
    expect(cars).toBeGreaterThan(1e9);
    expect(cars).toBeLessThan(2.5e9);
    expect(twh).toBeGreaterThan(10_000);
    expect(twh).toBeLessThan(25_000);
    expect(pumps).toBeGreaterThan(3e8);
    expect(pumps).toBeLessThan(1.5e9);
  });
});

describe('what the needs say', () => {
  const s = scenario({ electricCars: 1, renewableElectricity: 1, cleanHeating: 1 });
  const texts = (lang: 'en' | 'fr') =>
    scenarioNeeds(N, s, 'ssp245', 2025).flatMap((n) => needTexts(translator(lang), lang, n));

  it('words the counts and puts the minerals and land in their units', () => {
    expect(texts('en')).toEqual([
      'About 100 million electric cars on the road in 2035, holding 1\u00a0Mt of lithium and 3\u00a0Mt more copper than petrol cars.',
      'About 5 million petrol cars a year retired before the end of their life to get there.',
      'About 2,000 TWh a year from wind and solar in 2035. Solar farms take 2\u00a0Mha of land and wind farms 10\u00a0Mha, of which 100\u00a0kha lies under the turbines and their roads. Their plants hold 3.2\u00a0Mt of copper.',
      'About 50 million heat pumps in 2035.',
    ]);
  });

  it('says the same in French', () => {
    expect(texts('fr')[0]).toContain('100 millions de voitures électriques');
    expect(texts('fr')).toHaveLength(4);
  });
});
