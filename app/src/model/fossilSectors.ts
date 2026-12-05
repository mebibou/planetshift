import { FOSSIL_SECTORS, type Climate, type FossilSector, type Ssp } from '../data/types';
import { recordFrom, valueAt } from './util';

export type BySector = Record<FossilSector, number[]>;

/**
 * Each sector's share of the scenario's fossil fuels and industry warming in each of `years`, by
 * the size of its median; equal shares where the build has no split or they are all zero.
 */
export const sectorShares = (climate: Climate, ssp: Ssp, years: readonly number[]): BySector => {
  const split = climate.attributionBySector?.[ssp];
  const sizes = recordFrom(FOSSIL_SECTORS, (s) => {
    const band = split?.[s];
    return years.map((y) => (band ? Math.abs(valueAt(band.years, band.median, y)) : 0));
  });
  const totals = years.map((_, i) => FOSSIL_SECTORS.reduce((t, s) => t + sizes[s][i]!, 0));
  return recordFrom(FOSSIL_SECTORS, (s) =>
    sizes[s].map((v, i) => (totals[i]! > 0 ? v / totals[i]! : 1 / FOSSIL_SECTORS.length)),
  );
};

/**
 * A fossil fuels and industry series split by sector, adding up to `total`: what `known` puts in
 * each sector, and the rest by `shares`.
 */
export const splitBySector = (
  total: readonly number[],
  known: Partial<Record<FossilSector, readonly number[]>>,
  shares: BySector,
): BySector => {
  const rest = total.map(
    (v, i) => v - FOSSIL_SECTORS.reduce((t, s) => t + (known[s]?.[i] ?? 0), 0),
  );
  return recordFrom(FOSSIL_SECTORS, (s) =>
    total.map((_, i) => (known[s]?.[i] ?? 0) + rest[i]! * shares[s][i]!),
  );
};

/** Sector series added up, key by key, on `years`. */
export const addBySector = (
  parts: readonly Partial<Record<FossilSector, readonly number[]>>[],
  years: readonly number[],
): Partial<BySector> =>
  Object.fromEntries(
    FOSSIL_SECTORS.filter((s) => parts.some((p) => p[s])).map((s) => [
      s,
      years.map((_, i) => parts.reduce((t, p) => t + (p[s]?.[i] ?? 0), 0)),
    ]),
  );
