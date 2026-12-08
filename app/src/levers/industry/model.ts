import type { Range3, Ssp } from '../../data/types';
import { towards } from '../../model/bands';
import type { Band } from '../../model/climate';
import { dataValueAt, recordFrom, sum } from '../../model/util';
import { coChange, NO_CO_CHANGE, type CoYear } from '../energy/coemissions';
import type { CoEmissions, Sectors } from '../energy/data';
import { gridAt, hasSectors, makingOf, sectorCo2 } from '../energy/model';
import { NO_LEAKS, withLeaks, type LeaksOf } from '../fossilMethane/model';
import efficiency from './efficiency.json';
import { INDUSTRY_PARTS, type BuildingsEfficiency, type Industry } from './data';
import type { IndustrySector, PartDef } from './data';
import { hasIndustry, INDUSTRY_LEVERS, type IndustryLever } from './data';
import type { ShareOf } from '../types';
import { adoptionIn } from '../define';
export { hasIndustry, INDUSTRY_LEVERS, type IndustryLever };

/** Levers on the direct fossil CO₂ of buildings and of industry (industry.md). */

export const EFFICIENCY: BuildingsEfficiency = efficiency;

/** The energy lever whose cleaner grid the heat pumps and clean industry draw on. */
export const RENEWABLE_ELECTRICITY = 'renewableElectricity';

/** kg of CO₂ a sector emits in a year under an SSP. */
export const industryCo2 = (
  industry: Industry,
  ssp: Ssp,
  sector: IndustrySector,
  year: number,
): number => {
  const s = industry.co2[ssp]?.[sector];
  return s ? dataValueAt(s.years, s.values, year) : 0;
};

/** The adoptions reached in a year: the module's levers and renewable electricity. */
export type IndustryAdoption = Record<IndustryLever | typeof RENEWABLE_ELECTRICITY, number>;

const ALL: Range3 = { median: 1, low: 1, high: 1 };

/** The rest of industry as two parts: its low-temperature heat, all of it on heat pumps, and the remainder. */
export const restParts = (industry: Industry): PartDef[] => {
  const r = industry.industryRest;
  return [
    { share: r.share * r.lowHeat, cut: ALL, kwhPerKgCo2: industry.heatPumpKwhPerKgCo2 },
    { share: r.share * (1 - r.lowHeat), cut: r.cut, kwhPerKgCo2: r.kwhPerKgCo2 },
  ];
};

/** The share of industry's CO₂ some parts cut, and the electricity they draw per kg of it. */
const cutBy = (parts: readonly PartDef[], band: Band) => {
  const cut = parts.map((p) => p.share * towards(p.cut, band, true));
  return {
    share: sum(cut),
    kwh: sum(parts.map((p, i) => (cut[i] as number) * towards(p.kwhPerKgCo2, band, false))),
  };
};

export interface YearContext {
  industry: Industry;
  sectors: Sectors;
  ssp: Ssp;
  band: Band;
}

/** The sectors whose fossil CO₂ the heating and industry levers change. */
export type IndustrySource = 'buildings' | 'industry' | 'electricity';

/**
 * Change in fossil CO₂ in a year by the sector that emits it, kg (negative when avoided):
 * efficiency cuts buildings' fuel and their share of the grid's CO₂, heat pumps replace the
 * boilers it leaves, and clean steel, cement and chemicals and the cleaner rest of industry save
 * their parts of industry's; heat pumps and the industry levers draw electricity on the grid left
 * after renewable electricity. Making the heat pumps is industry's, as a share of the CO₂ they avoid.
 */
export const industryCo2BySource = (
  ctx: YearContext,
  year: number,
  a: IndustryAdoption,
): Record<IndustrySource, number> => {
  const { industry, sectors, ssp, band } = ctx;
  const grid = gridAt(sectors, ssp, year) * (1 - a.renewableElectricity);
  const saved = a.efficientBuildings * EFFICIENCY.potential;
  const buildings = industryCo2(industry, ssp, 'buildings', year);
  const heated = a.cleanHeating * (1 - saved) * buildings;
  const made = a.cleanIndustry * industryCo2(industry, ssp, 'industry', year);
  const rest = a.otherIndustry * industryCo2(industry, ssp, 'industry', year);
  const clean = cutBy(
    INDUSTRY_PARTS.map((name) => industry.industryParts[name]),
    band,
  );
  const other = cutBy(restParts(industry), band);
  return {
    buildings: -saved * buildings - heated,
    industry:
      heated * makingOf(industry.heatPumpMakingKgPerKgCo2, band) -
      (made * clean.share + rest * other.share),
    electricity:
      (heated * towards(industry.heatPumpKwhPerKgCo2, band, false) +
        made * clean.kwh +
        rest * other.kwh) *
        grid -
      saved *
        EFFICIENCY.electricityShare *
        sectorCo2(sectors, ssp, 'electricity', year) *
        (1 - a.renewableElectricity),
  };
};

export interface IndustryPaths {
  /** kg of fossil CO₂ a year, by year (negative when avoided). */
  co2: number[];
  /** That CO₂ by sector and what comes with it (methane, air pollution), by year. */
  co: CoYear[];
}

/** The levers' changes each year, ramping in like the shift; zero without the data. */
export const industryPaths = (
  industry: Partial<Industry> | undefined,
  sectors: Partial<Sectors> | undefined,
  co: Partial<CoEmissions> | undefined,
  adoption: (id: string) => number,
  ssp: Ssp,
  band: Band,
  years: readonly number[],
  shareOf: ShareOf,
  leaks: LeaksOf = NO_LEAKS,
): IndustryPaths =>
  hasIndustry(industry) && hasSectors(sectors) && INDUSTRY_LEVERS.some((id) => adoption(id) > 0)
    ? actingPaths({ industry, sectors, ssp, band }, co, adoption, years, shareOf, leaks)
    : { co2: years.map(() => 0), co: years.map(() => ({ co2: {}, change: NO_CO_CHANGE })) };

/** The paths once some industry lever acts on the data. */
const actingPaths = (
  ctx: YearContext,
  co: Partial<CoEmissions> | undefined,
  adoption: (id: string) => number,
  years: readonly number[],
  shareOf: ShareOf,
  leaks: LeaksOf,
): IndustryPaths => {
  const { ssp } = ctx;
  const bySource = years.map((y) =>
    industryCo2BySource(
      ctx,
      y,
      recordFrom([...INDUSTRY_LEVERS, RENEWABLE_ELECTRICITY], adoptionIn(adoption, shareOf, y)),
    ),
  );
  return {
    co2: bySource.map((s) => s.buildings + s.industry + s.electricity),
    co: years.map((y, i) => {
      const co2 = bySource[i] as Record<IndustrySource, number>;
      return { co2, change: withLeaks(coChange(co, ssp, y, co2), leaks(y, co2)) };
    }),
  };
};
