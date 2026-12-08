import type { Range3, Series, Ssp } from '../../data/types';

/** The sectors the clean-heating and clean-industry levers act on. */
export const INDUSTRY_SECTORS = ['buildings', 'industry'] as const;
export type IndustrySector = (typeof INDUSTRY_SECTORS)[number];

/** The parts of industry the clean-industry lever acts on. */
export const INDUSTRY_PARTS = ['steel', 'cement', 'chemicals'] as const;
export type IndustryPart = (typeof INDUSTRY_PARTS)[number];

/**
 * A part of industry: its share of industry's direct CO₂, the share of its own CO₂ gone at full
 * adoption, and the electricity drawn per kg of CO₂ avoided (kWh/kg).
 */
export interface PartDef {
  share: number;
  cut: Range3;
  kwhPerKgCo2: Range3;
}

/** The rest of industry without ammonia; `lowHeat` is its share that is heat below 200 °C. */
export interface RestDef extends PartDef {
  lowHeat: number;
}

/**
 * industry.json: direct fossil CO₂ of buildings and of industry under each SSP, and what their
 * levers need. co2[ssp][sector]: kg CO₂ per year, base year..2100, part of the SSP's fossil CO₂.
 * heatPumpKwhPerKgCo2: electricity a heat pump draws per kg of a boiler's CO₂ it avoids.
 * industryParts: steel, cement and chemicals (methanol and high-value chemicals; ammonia is
 * the farm side's). industryRest: the rest of it. cementProcessCo2: the Global Carbon Budget's cement process
 * CO₂ in the base year, kg, from which cement's share is made.
 */
export interface Industry {
  co2: Record<Ssp, Record<IndustrySector, Series>>;
  heatPumpKwhPerKgCo2: Range3;
  /** kWh of heat a boiler delivers per kg of the CO₂ it emits; absent from older files. */
  heatKwhPerKgCo2?: Range3;
  /** kg CO₂e of making heat pumps, refrigerant leaks included, per kg of boiler CO₂ avoided. */
  heatPumpMakingKgPerKgCo2?: Range3;
  /** kWh of heat a heat pump delivers a year; absent from older files. */
  heatPumpHeatKwhPerYear?: number;
  /** The world's buildings' floor area in a year, m²; absent from older files. */
  floorArea?: { year: number; m2: number };
  industryParts: Record<IndustryPart, PartDef>;
  industryRest: RestDef;
  cementProcessCo2: { year: number; kg: number };
  source: string;
}

export const EMPTY_INDUSTRY = {} as Industry;

/** efficiency.json: `potential` is the share of buildings' demand avoided at full adoption. */
export interface BuildingsEfficiency {
  potential: number;
  electricityShare: number;
  source: string;
}

declare module '../../data/types' {
  interface ModelData {
    industry: Industry;
  }
}

export const INDUSTRY_LEVERS = [
  'efficientBuildings',
  'cleanHeating',
  'cleanIndustry',
  'otherIndustry',
] as const;
export type IndustryLever = (typeof INDUSTRY_LEVERS)[number];

/** Whether industry.json was loaded with data for the levers to act on. */
export const hasIndustry = (industry: Partial<Industry> | undefined): industry is Industry =>
  industry?.co2 !== undefined && Object.keys(industry.co2).length > 0;
