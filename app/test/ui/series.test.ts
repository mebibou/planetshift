import { describe, expect, it } from 'vitest';
import type { BandSeries, Climate } from '../../src/data/types';
import {
  attributionOf,
  causeGasesOf,
  attributionRows,
  causesAt,
  causesBySize,
  causesIn,
  changeOf,
  ensoMarks,
  type Attribution,
  type CauseGas,
  gapAt,
  inRange,
  shiftedBy,
  stackKeys,
  zipBand,
  zipSeries,
} from '../../src/chart/series';
import { tickDigits } from '../../src/chart/frame';

const band = (median: number[]): BandSeries => ({
  years: [2000, 2001],
  median,
  p05: median,
  p95: median,
});
const attribution: Attribution = {
  fossilIndustry: band([0.8, 0.9]),
  agriculture: band([0.3, 0.3]),
  landUse: band([0.1, 0.1]),
  airPollution: band([-0.5, -0.6]),
  natural: band([0.05, -0.1]),
  other: band([0.25, 0.4]),
};
/** A build from before air pollution and the natural factors were split out of other. */
const older: Attribution = {
  fossilIndustry: band([0.8, 0.9]),
  agriculture: band([0.3, 0.3]),
  landUse: band([0.1, 0.1]),
  other: band([-0.2, -0.3]),
};

describe('series', () => {
  it('drops missing values', () => {
    expect(zipSeries([1, 2, 3], [1, null, 3])).toEqual([
      { year: 1, value: 1 },
      { year: 3, value: 3 },
    ]);
    expect(zipBand([1, 2], [0, 1], [2])).toEqual([{ year: 1, lo: 0, hi: 2 }]);
  });

  it('keeps a year range', () => {
    expect(inRange([{ year: 1 }, { year: 5 }, { year: 9 }], 2, 9)).toEqual([
      { year: 5 },
      { year: 9 },
    ]);
  });

  it('builds stack rows by year', () => {
    expect(attributionRows(attribution)[1]).toEqual({
      year: 2001,
      transport: 0,
      energySupply: 0,
      buildings: 0,
      industry: 0,
      fossilIndustry: 0.9,
      agriculture: 0.3,
      landUse: 0.1,
      waste: 0,
      burning: 0,
      landAlbedo: 0,
      permafrost: 0,
      airPollution: -0.6,
      natural: -0.1,
      other: 0.4,
    });
    expect(causesIn(older)).toEqual(['fossilIndustry', 'agriculture', 'landUse', 'other']);
    expect(attributionRows(older)[0]?.airPollution).toBe(0);
  });

  it('takes off each lever cause what the levers avoid', () => {
    const rows = attributionRows(attribution, {
      years: [2001],
      byCause: { fossilIndustry: [0.2], agriculture: [0.05], landUse: [0] },
    });
    expect(rows[0]?.fossilIndustry).toBeCloseTo(0.8);
    expect(rows[1]?.fossilIndustry).toBeCloseTo(0.7);
    expect(rows[1]?.agriculture).toBeCloseTo(0.25);
    expect(rows[1]?.other).toBeCloseTo(0.4);
  });

  it('orders the causes by size and adds them up', () => {
    expect(causesBySize(attribution, 2001)).toEqual([
      'fossilIndustry',
      'airPollution',
      'other',
      'agriculture',
      'landUse',
      'natural',
    ]);
    const now = causesAt(attribution, 2000);
    expect(now?.total).toBeCloseTo(1.0);
    expect(now?.byCause.airPollution).toBeCloseTo(-0.5);
    expect(causesAt(attribution, 1990)).toBeNull();
  });

  it('stacks one gas without the causes that do not emit it, and its levers on those that do', () => {
    const methane: Attribution = { agriculture: band([0.2, 0.25]), other: band([0.1, 0.1]) };
    expect(causesIn(methane)).toEqual(['agriculture', 'other']);
    const rows = attributionRows(methane, { years: [2001], byCause: { agriculture: [0.05] } });
    expect(rows[1]).toMatchObject({ year: 2001, agriculture: 0.2, other: 0.1, fossilIndustry: 0 });
    expect(causesAt(methane, 2000)?.total).toBeCloseTo(0.3);
  });

  it("reads a gas's attribution, or every cause's for all gases and for a build without the split", () => {
    const climate = {
      attribution: { ssp245: attribution },
      attributionByGas: {
        ssp245: { co2: { landUse: band([1, 1]) }, ch4: older, n2o: older },
      },
    } as unknown as Climate;
    expect(attributionOf(climate, 'ssp245', 'co2')).toEqual({ landUse: band([1, 1]) });
    expect(attributionOf(climate, 'ssp245', 'all')).toBe(attribution);
    const before = { ...climate, attributionByGas: undefined };
    expect(attributionOf(before as Climate, 'ssp245', 'ch4')).toBe(attribution);
  });

  it('offers the gases the build splits the warming of, HFCs only from a build that runs them', () => {
    const split = (gases: string[]) =>
      ({
        attribution: { ssp245: attribution },
        attributionByGas: { ssp245: Object.fromEntries(gases.map((g) => [g, older])) },
      }) as unknown as Climate;
    expect(causeGasesOf(split(['co2', 'ch4', 'n2o', 'hfc']))).toEqual([
      'all',
      'co2',
      'ch4',
      'n2o',
      'hfc',
    ]);
    expect(causeGasesOf(split(['co2', 'ch4', 'n2o']))).toEqual(['all', 'co2', 'ch4', 'n2o']);
    expect(causeGasesOf({ attribution: { ssp245: attribution } } as unknown as Climate)).toEqual([
      'all',
    ]);
  });

  it('measures the gap between two series in a year', () => {
    expect(gapAt([2049, 2050], [1, 2], [1, 1.9], 2050)).toBeCloseTo(-0.1);
    expect(gapAt([2049], [1], [1], 2050)).toBeNull();
  });
});

describe('the baseline’s change by cause', () => {
  const change = { years: [2001, 2002], byCause: { fossilIndustry: [-0.2, -0.3] } };

  it('adds a cause only the baseline has, on the attribution’s years', () => {
    const shifted = shiftedBy(attribution, { years: [2001], byCause: { permafrost: [0.05] } });
    expect(shifted.permafrost?.median).toEqual([0, 0.05]);
    expect(causesIn(shifted)).toContain('permafrost');
  });

  it('adds no cause the change leaves at zero, as HFCs outside the food chain', () => {
    const hfc: Attribution = { other: band([0.01, 0.02]) };
    const shifted = shiftedBy(hfc, { years: [2001], byCause: { fossilIndustry: [0], other: [0] } });
    expect(causesIn(shifted)).toEqual(['other']);
  });

  it('moves a cause’s band by the change in its year, and leaves the others', () => {
    const shifted = shiftedBy(attribution, change);
    expect(shifted.fossilIndustry?.median).toEqual([0.8, 0.7]);
    expect(shifted.fossilIndustry?.p95).toEqual([0.8, 0.7]);
    expect(shifted.agriculture).toBe(attribution.agriculture);
  });

  it('leaves the attribution as it is without a change', () => {
    expect(shiftedBy(attribution, null)).toBe(attribution);
  });

  it('reads every cause’s change, or one gas’s', () => {
    const temperature = {
      years: [2001],
      baselineChange: {
        byCause: { fossilIndustry: [-0.2] },
        byGas: { ch4: { agriculture: [-0.1] } },
      },
    };
    const climate = {} as Climate;
    const changeIn = (t: typeof temperature | { years: number[] }, gas: CauseGas) =>
      changeOf(climate, 'ssp245', t, gas);
    expect(changeIn(temperature, 'all')?.byCause).toEqual({ fossilIndustry: [-0.2] });
    expect(changeIn(temperature, 'ch4')?.byCause).toEqual({ agriculture: [-0.1] });
    expect(changeIn(temperature, 'n2o')?.byCause).toEqual({});
    expect(changeIn({ years: [2001] }, 'all')).toBeNull();
  });

  it('splits fossil fuels’ change by sector: a module’s own, the rest like the scenario', () => {
    const band = (v: number) => ({ years: [2001], median: [v], p05: [v], p95: [v] });
    const climate = {
      attributionBySector: {
        ssp245: {
          transport: band(0.1),
          energySupply: band(0.3),
          buildings: band(0),
          industry: band(0),
        },
      },
    } as unknown as Climate;
    const temperature = {
      years: [2001],
      baselineChange: {
        byCause: { fossilIndustry: [0.6], agriculture: [0.1] },
        byGas: {},
        bySector: { energySupply: [0.2] },
      },
    };
    expect(changeOf(climate, 'ssp245', temperature, 'sectors')?.byCause).toEqual({
      agriculture: [0.1],
      transport: [expect.closeTo(0.1)],
      energySupply: [expect.closeTo(0.5)],
      buildings: [0],
      industry: [0],
    });
  });
});

describe('the stacking order', () => {
  it('stacks the natural factors next to zero, so their changes of sign do not jump', () => {
    expect(stackKeys(['fossilIndustry', 'agriculture', 'natural', 'airPollution'])).toEqual([
      'natural',
      'fossilIndustry',
      'agriculture',
      'airPollution',
    ]);
  });
});

describe('El Niño and La Niña marks', () => {
  const enso = {
    years: [2022, 2023, 2024],
    oni: [-0.79, 0.14, 0.96],
    phase: ['laNina', 'neutral', 'elNino'] as const,
    threshold: 0.5,
    source: '',
  };
  const observed = [
    { year: 2021, value: 1.1 },
    { year: 2022, value: 1.15 },
    { year: 2023, value: 1.48 },
    { year: 2024, value: 1.55 },
  ];

  it('marks the observed El Niño and La Niña years, not the neutral ones', () => {
    expect(ensoMarks({ ...enso, phase: [...enso.phase] }, observed)).toEqual([
      { year: 2022, value: 1.15, phase: 'laNina', oni: -0.79 },
      { year: 2024, value: 1.55, phase: 'elNino', oni: 0.96 },
    ]);
  });

  it('marks nothing without the file', () => {
    expect(ensoMarks(undefined, observed)).toEqual([]);
  });
});

describe('tickDigits', () => {
  it('gives the decimals that tell the ticks apart, one at least', () => {
    expect(tickDigits([0, 0.5, 1])).toBe(1);
    expect(tickDigits([0, 0.02, 0.04])).toBe(2);
    expect(tickDigits([0, 0.1, 0.2])).toBe(1);
    expect(tickDigits([0, 1, 2])).toBe(1);
    expect(tickDigits([0])).toBe(1);
  });
});
