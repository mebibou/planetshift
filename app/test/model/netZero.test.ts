import { describe, expect, it } from 'vitest';
import type { WorldEmissions } from '../../src/data/types';
import { DEFAULT_OPTIONS, GWP100, type Options, type Scenario } from '../../src/model/api';
import { emissionsPaths, netEmissions, netZeroYear, worldNet } from '../../src/model/netZero';
import { emissionsRows } from '../../src/app/download';
import { runScenario } from '../../src/model/run';
import { BASE_SCENARIO } from '../../src/model/scenarios';
import { completeYearOf } from '../../src/model/timePath';
import { ZERO_GAS } from '../../src/model/util';
import { CURRENT_YEAR, loadFixtures } from './fixtures';
import { loadRealData } from './realData';

const YEARS = [2030, 2040, 2050, 2060];

describe('netZeroYear', () => {
  it('is the first year from which emissions stay at or below zero', () => {
    expect(netZeroYear(YEARS, [3, 1, 0, -1])).toBe(2050);
  });

  it('is null when emissions are still above zero at the end', () => {
    expect(netZeroYear(YEARS, [3, 2, 1, 0.5])).toBeNull();
  });

  it('skips a dip below zero that comes back up', () => {
    expect(netZeroYear(YEARS, [1, -1, 1, -1])).toBe(2060);
  });
});

const WORLD: WorldEmissions = {
  years: [2030, 2060],
  co2Ffi: [30, 0],
  co2Afolu: [4, 1],
  ch4: [0.1, 0.1],
  n2o: [0.01, 0.01],
  fgasCo2e: [1, 1],
};

describe('netEmissions', () => {
  it('adds the gases at GWP100 and the change on top of the SSP', () => {
    const change = YEARS.map(() => ({ ...ZERO_GAS, co2: -1, ch4: -0.1 }));
    const net = netEmissions(WORLD, YEARS, change, [0, 0, 0, 2]);
    expect(net.co2[0]).toBeCloseTo(33);
    expect(net.co2[3]).toBeCloseTo(0);
    expect(net.co2e[0]).toBeCloseTo(33 + 0.01 * GWP100.n2o + 1);
    expect(net.co2e[3]).toBeCloseTo(0.01 * GWP100.n2o + 1 + 2);
  });

  it('puts the population baseline’s farm change in both paths and the levers’ in the scenario', () => {
    const adjustment = YEARS.map(() => ({ ...ZERO_GAS, co2: 1 }));
    const change = YEARS.map(() => ({ ...ZERO_GAS, co2: -10 }));
    const net = worldNet(WORLD, YEARS, adjustment, change, [], []);
    expect(net.baseline.co2[0]).toBeCloseTo(35);
    expect(net.scenario.co2[0]).toBeCloseTo(25);
    expect(net.netZero.baseline.co2).toBeNull();
    expect(net.netZero.scenario.co2).toBe(2060);
  });
});

describe('emissionsPaths', () => {
  const net = worldNet(WORLD, YEARS, [], [], [], []);
  const world = { ...WORLD, years: [2015, 2060], co2Ffi: [30, 0], co2Afolu: [0, 0] };

  it('starts at the SSP’s first year, the levers’ path only from the run’s first year', () => {
    const paths = emissionsPaths(world, net, YEARS, 'co2');
    expect(paths.years.slice(0, 2)).toEqual([2015, 2030]);
    expect(paths.baseline[0]).toBeCloseTo(30);
    expect(paths.scenario[0]).toBeNull();
    expect(paths.scenario[1]).toBe(net.scenario.co2[0]);
  });
});

const run = (
  data: ReturnType<typeof loadFixtures>,
  s: Partial<Scenario>,
  o: Partial<Options> = {},
) => runScenario(data, { ...BASE_SCENARIO, ...s }, { ...DEFAULT_OPTIONS, ...o }, CURRENT_YEAR);

describe('a run’s world emissions', () => {
  const data = loadFixtures();

  it('are the SSP’s with no lever, on the run’s years', () => {
    const r = run(data, {}, { baseline: 'ssp2', permafrost: 'off' });
    const net = r.worldNet!;
    expect(net.baseline.co2).toHaveLength(r.years.length);
    expect(net.scenario.co2e).toEqual(net.baseline.co2e);
    expect(net.netZero.baseline.co2).toBe(net.netZero.scenario.co2);
  });

  it('change at the complete year by what the summary says the levers avoid', () => {
    const scenario = { ...BASE_SCENARIO, shift: 0.5, levers: { foodWaste: 1 } };
    const r = run(data, scenario);
    const i = r.years.indexOf(completeYearOf(scenario));
    const net = r.worldNet!;
    expect((net.baseline.co2e[i] ?? 0) - (net.scenario.co2e[i] ?? 0)).toBeCloseTo(
      r.summary.avoidedCo2e,
      -3,
    );
  });

  it('name what changes the warming but not these emissions', () => {
    expect(run(data, {}, { permafrost: 'off', dataCentres: 'ssp' }).worldNet!.uncounted).toEqual(
      [],
    );
    expect(run(data, {}, { dataCentres: 'iea' }).worldNet!.uncounted).toContain('dataCentres');
  });

  it('download as Gt a year from 2015, the levers’ columns empty before this year', () => {
    const r = run(data, { shift: 0.5 });
    const table = emissionsRows(r, data.climate.worldEmissions?.ssp245)!;
    const first = table.rows[0]!;
    const now = table.rows.find((row) => row[0] === CURRENT_YEAR)!;
    expect(first[0]).toBe(2015);
    expect(first[2]).toBeNull();
    expect(now[1]).toBeCloseTo((r.worldNet!.baseline.co2e[0] ?? 0) / 1e12);
    expect(emissionsRows(r, undefined)).toBeNull();
  });

  it('are absent from a build without them', () => {
    const climate = { ...data.climate, worldEmissions: undefined };
    expect(run({ ...data, climate }, {}).worldNet).toBeNull();
  });
});

const real = loadRealData();

describe.skipIf(!real?.climate.worldEmissions)('the world’s net emissions on the real data', () => {
  it('hold the CO₂ fair.json runs', () => {
    const world = real!.climate.worldEmissions!.ssp245;
    const fair = real!.fair!.ssp.ssp245.emissions;
    const at = (y: number) => y - 1750;
    [2015, 2050, 2100].forEach((y) => {
      const i = world.years.indexOf(y);
      const kg = ((fair['CO2 FFI']![at(y)] ?? 0) + (fair['CO2 AFOLU']![at(y)] ?? 0)) * 1e12;
      expect((world.co2Ffi[i] ?? 0) + (world.co2Afolu[i] ?? 0)).toBeCloseTo(kg, -10);
    });
  });

  it('reach net zero earlier with direct air capture', () => {
    const o = { ssp: 'ssp126' } as const;
    const none = run(real!, {}, o).worldNet!.netZero.scenario.co2 ?? 2101;
    const dac = run(real!, { levers: { directAirCapture: 1 } }, o).worldNet!.netZero.scenario.co2;
    expect(dac).not.toBeNull();
    expect(dac!).toBeLessThan(none);
  });
});
