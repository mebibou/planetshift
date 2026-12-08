import type { ModelData, Series, Ssp } from '../data/types';
import type { SectorNeeds } from '../levers/energy/data';
import { EFFICIENCY } from '../levers/industry/model';
import type { Scenario } from '../model/api';
import { dataValueAt } from '../model/util';

const KWH_PER_TWH = 1e9;
const MWH_PER_TWH = 1e6;
const HOURS_PER_YEAR = 8760;

/**
 * What sizes the levers' physical needs: world totals a year under each SSP (km road passengers
 * drive, kWh of fossil power, kWh of heat buildings' boilers deliver) and the factors that turn
 * them into cars, minerals, land and heat pumps. Null factors leave a need out.
 */
export interface NeedsReadings {
  carKm: Partial<Record<Ssp, Series>>;
  fossilKwh: Partial<Record<Ssp, Series>>;
  heatKwh: Partial<Record<Ssp, Series>>;
  factors: SectorNeeds | null;
  heatPumpKwhPerYear: number | null;
}

export interface CarNeeds {
  kind: 'electricCars';
  year: number;
  cars: number;
  lithiumKg: number;
  copperKg: number;
  /** Petrol cars a year retired before their end of life while the fleet turns electric. */
  retiredPerYear: number;
}

export interface WindSolarNeeds {
  kind: 'renewableElectricity';
  year: number;
  twh: number;
  solarHa: number;
  windHa: number;
  windFootprintHa: number;
  copperKg: number;
}

export interface HeatPumpNeeds {
  kind: 'cleanHeating';
  year: number;
  heatPumps: number;
}

export type Need = CarNeeds | WindSolarNeeds | HeatPumpNeeds;

/** The levers whose needs are sized, in the order they are listed. */
export const NEED_LEVERS = ['electricCars', 'renewableElectricity', 'cleanHeating'] as const;

const scaled = (
  co2: Partial<Record<Ssp, Series | undefined>>,
  per: number | undefined,
): Partial<Record<Ssp, Series>> =>
  per
    ? Object.fromEntries(
        Object.entries(co2).flatMap(([ssp, s]) =>
          s ? [[ssp, { years: s.years, values: s.values.map((v) => v * per) }]] : [],
        ),
      )
    : {};

const sectorOf = <K extends string>(
  co2: Partial<Record<Ssp, Partial<Record<K, Series>>>> | undefined,
  key: K,
): Partial<Record<Ssp, Series | undefined>> =>
  Object.fromEntries(Object.entries(co2 ?? {}).map(([ssp, s]) => [ssp, s?.[key]]));

const fossilKwhOf = (data: ModelData, factors: SectorNeeds | null) =>
  scaled(
    sectorOf(data.sectors?.co2, 'electricity'),
    factors ? 1 / factors.fossilKgCo2PerKwh : undefined,
  );

const heatKwhOf = (data: ModelData) =>
  scaled(sectorOf(data.industry?.co2, 'buildings'), data.industry?.heatKwhPerKgCo2?.median);

const carKmOf = (data: ModelData) =>
  scaled(sectorOf(data.sectors?.co2, 'roadPassenger'), data.sectors?.evKmPerKgCo2?.median);

export const needsReadingsOf = (data: ModelData): NeedsReadings => {
  const factors = data.sectors?.needs ?? null;
  return {
    carKm: carKmOf(data),
    fossilKwh: fossilKwhOf(data, factors),
    heatKwh: heatKwhOf(data),
    factors,
    heatPumpKwhPerYear: data.industry?.heatPumpHeatKwhPerYear ?? null,
  };
};

const at = (series: Series | undefined, year: number): number =>
  series ? dataValueAt(series.years, series.values, year) : 0;

const startOf = (s: Scenario, id: string, now: number): number => s.timing?.[id]?.start ?? now;
const endOf = (s: Scenario, id: string): number => s.timing?.[id]?.end ?? s.rampEnd;

const carNeeds = (n: NeedsReadings, f: SectorNeeds, s: Scenario, ssp: Ssp, now: number): Need => {
  const start = startOf(s, 'electricCars', now);
  const end = endOf(s, 'electricCars');
  const cars = ((s.levers.electricCars ?? 0) * at(n.carKm[ssp], end)) / f.carKmPerYear;
  return {
    kind: 'electricCars',
    year: end,
    cars,
    lithiumKg: cars * f.carLithiumKg,
    copperKg: cars * f.carCopperKg,
    retiredPerYear: cars * Math.max(0, 1 / Math.max(1, end - start) - 1 / f.carYears),
  };
};

/** MW of a source to make its share of `twh` a year, at its capacity factor. */
const mwFor = (twh: number, factor: number): number =>
  (twh * MWH_PER_TWH) / (factor * HOURS_PER_YEAR);

const windSolarNeeds = (n: NeedsReadings, f: SectorNeeds, s: Scenario, ssp: Ssp): Need => {
  const year = endOf(s, 'renewableElectricity');
  const twh = ((s.levers.renewableElectricity ?? 0) * at(n.fossilKwh[ssp], year)) / KWH_PER_TWH;
  const solar = twh * f.solarShare;
  const wind = twh - solar;
  return {
    kind: 'renewableElectricity',
    year,
    twh,
    solarHa: solar * f.haPerTwh.solar,
    windHa: wind * f.haPerTwh.wind,
    windFootprintHa: wind * f.haPerTwh.windFootprint,
    copperKg:
      mwFor(solar, f.capacityFactor.solar) * f.copperKgPerMw.solar +
      mwFor(wind, f.capacityFactor.wind) * f.copperKgPerMw.wind,
  };
};

/** Heat pumps replace the boilers that efficient buildings leave, each delivering its year's heat. */
const heatPumpNeeds = (n: NeedsReadings, perPump: number, s: Scenario, ssp: Ssp): Need => {
  const year = endOf(s, 'cleanHeating');
  const left = 1 - (s.levers.efficientBuildings ?? 0) * EFFICIENCY.potential;
  return {
    kind: 'cleanHeating',
    year,
    heatPumps: ((s.levers.cleanHeating ?? 0) * left * at(n.heatKwh[ssp], year)) / perPump,
  };
};

type Builder = (n: NeedsReadings, s: Scenario, ssp: Ssp, now: number) => Need | null;

const BUILDERS: Readonly<Record<string, Builder>> = {
  electricCars: (n, s, ssp, now) => (n.factors ? carNeeds(n, n.factors, s, ssp, now) : null),
  renewableElectricity: (n, s, ssp) => (n.factors ? windSolarNeeds(n, n.factors, s, ssp) : null),
  cleanHeating: (n, s, ssp) =>
    n.heatPumpKwhPerYear ? heatPumpNeeds(n, n.heatPumpKwhPerYear, s, ssp) : null,
};

/** What a lever needs in the year it is in full, world totals; null when it has no sized need. */
export const leverNeeds = (
  n: NeedsReadings,
  s: Scenario,
  ssp: Ssp,
  now: number,
  id: string,
): Need | null => ((s.levers[id] ?? 0) > 0 ? (BUILDERS[id]?.(n, s, ssp, now) ?? null) : null);

/** Every sized need of a scenario's levers. */
export const scenarioNeeds = (n: NeedsReadings, s: Scenario, ssp: Ssp, now: number): Need[] =>
  NEED_LEVERS.flatMap((id) => {
    const need = leverNeeds(n, s, ssp, now, id);
    return need ? [need] : [];
  });
