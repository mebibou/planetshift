import type { FossilSector, GasVector, Ssp } from '../../data/types';
import { dataValueAt, recordFrom } from '../../model/util';
import { hasCoEmissions, type CoYear } from './coemissions';
import type { CoEmissions, CoSector } from './data';

/** The fossil sector each source of co-emissions burns its fuel in. */
const SECTOR_OF: Record<CoSector, FossilSector> = {
  roadPassenger: 'transport',
  roadFreight: 'transport',
  aviation: 'transport',
  shipping: 'transport',
  aviationOwn: 'transport',
  electricity: 'energySupply',
  buildings: 'buildings',
  industry: 'industry',
};

/** aviationOwn carries flying's own co-emissions, not CO₂ of its own. */
const CO2_SOURCE = (s: CoSector) => s !== 'aviationOwn';

const n2oPerKg = (co: Partial<CoEmissions> | undefined, ssp: Ssp, s: CoSector, year: number) =>
  hasCoEmissions(co) && co.perKgCo2[ssp][s]
    ? dataValueAt(co.years, co.perKgCo2[ssp][s].n2o, year)
    : 0;

/**
 * A module's change in gases by fossil sector, adding up to `total` each year: each source's
 * CO₂ and the N₂O of burning its fuel go to the sector that burns it; the rest (supplying the
 * fuel: its CO₂ and leaked methane) goes to energy supply, as in the sectors' history.
 */
export const gasesBySector = (
  co: Partial<CoEmissions> | undefined,
  ssp: Ssp,
  years: readonly number[],
  coYears: readonly CoYear[],
  total: readonly GasVector[],
): Record<FossilSector, GasVector[]> => {
  const own = (sector: FossilSector): GasVector[] =>
    years.map((y, i) =>
      Object.entries((coYears[i] as CoYear).co2)
        .filter(([s]) => SECTOR_OF[s as CoSector] === sector)
        .reduce(
          (g, [s, kg = 0]) => ({
            ...g,
            co2: g.co2 + (CO2_SOURCE(s as CoSector) ? kg : 0),
            n2o: g.n2o + kg * n2oPerKg(co, ssp, s as CoSector, y),
          }),
          { co2: 0, ch4: 0, n2o: 0, hfc: 0 },
        ),
    );
  const burnt = recordFrom(['transport', 'buildings', 'industry'] as const, own);
  const supply = total.map((t, i) => ({
    co2: t.co2 - burnt.transport[i]!.co2 - burnt.buildings[i]!.co2 - burnt.industry[i]!.co2,
    ch4: t.ch4,
    n2o: t.n2o - burnt.transport[i]!.n2o - burnt.buildings[i]!.n2o - burnt.industry[i]!.n2o,
    hfc: t.hfc,
  }));
  return { ...burnt, energySupply: supply };
};
