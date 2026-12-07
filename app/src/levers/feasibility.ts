/**
 * How far and how fast each lever can plausibly go, and what it costs per tonne: researched for
 * the goal scenarios (issue #98), shown on each lever's Methodology page. The model's 100% is a
 * lever's technical maximum; `cap` is the share of it the sources find plausible by `fullBy`.
 */

/** IPCC AR6 WGIII's cost bands, USD per tonne of CO₂e, or a behaviour change it does not cost. */
export const COST_BANDS = [
  'below0',
  'to20',
  'to50',
  'to100',
  'to200',
  'above200',
  'behavioural',
] as const;
export type CostBand = (typeof COST_BANDS)[number];

/** A band's weight in the effort: its midpoint ÷ 100; behaviour changes, not costed, 0.5. */
export const COST_WEIGHT: Readonly<Record<CostBand, number>> = {
  below0: 0.05,
  to20: 0.1,
  to50: 0.35,
  to100: 0.75,
  to200: 1.5,
  above200: 2.5,
  behavioural: 0.5,
};

/**
 * Whether a figure comes from a source, is inferred from one (another measure, a slipped
 * pledge), or has none yet and is a placeholder.
 */
export type Basis = 'source' | 'inferred' | 'none';

export const FEASIBILITY_SOURCES = {
  ipccCh7: 'https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter07.pdf',
  ipccCh12: 'https://www.ipcc.ch/report/ar6/wg3/downloads/report/IPCC_AR6_WGIII_Chapter12.pdf',
  ieaNze2023:
    'https://iea.blob.core.windows.net/assets/9a698da4-4002-4e53-8ef3-631d8971bf84/NetZeroRoadmap_AGlobalPathwaytoKeepthe1.5CGoalinReach-2023Update.pdf',
  ieaGmt2026: 'https://www.iea.org/reports/global-methane-tracker-2026/key-findings',
  kigali:
    'https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed',
  sdg123: 'https://unstats.un.org/sdgs/metadata/?Text=&Goal=12&Target=12.3',
  sdg63: 'https://unstats.un.org/sdgs/metadata/?Text=&Goal=6&Target=6.3',
  unepFwi2024: 'https://wedocs.unep.org/20.500.11822/45230',
  eatLancet:
    'https://www.carbonbrief.org/eat-lancet-report-three-key-takeaways-on-climate-and-diet-change/',
  forestDeclaration: 'https://forestdeclaration.org/press-release-forest-pledges-2025/',
} as const;
export type FeasibilitySource = keyof typeof FEASIBILITY_SOURCES;

export interface Feasibility {
  /** The share of the model's 100% plausible by `fullBy`. */
  cap: number;
  fullBy: number;
  cost: CostBand;
  /** Hard: stock turnover and build-out are physical limits. Soft: a behaviour change. */
  limit: 'hard' | 'soft';
  basis: { cap: Basis; pace: Basis; cost: Basis };
  sources: readonly FeasibilitySource[];
}

/** The year the pace starts from: no lever has risen above 0 before it. */
export const PACE_FROM = 2026;

type Row = [number, number, CostBand, Basis, Basis, Basis, FeasibilitySource[]];

const hard = ([cap, fullBy, cost, capBasis, pace, costBasis, sources]: Row): Feasibility => ({
  cap,
  fullBy,
  cost,
  limit: 'hard',
  basis: { cap: capBasis, pace, cost: costBasis },
  sources,
});
const soft = (row: Row): Feasibility => ({ ...hard(row), limit: 'soft' });

/** Each lever's, and the diet shift's (`shift`), with the issue's research behind each figure. */
export const FEASIBILITY: Readonly<Record<string, Feasibility>> = {
  shift: soft([
    0.35,
    2050,
    'behavioural',
    'inferred',
    'inferred',
    'none',
    ['ipccCh7', 'eatLancet'],
  ]),
  feedAdditives: hard([
    0.25,
    2035,
    'to100',
    'source',
    'inferred',
    'inferred',
    ['ipccCh7', 'ipccCh12'],
  ]),
  breedingAndFeed: hard([
    0.25,
    2050,
    'to20',
    'source',
    'inferred',
    'inferred',
    ['ipccCh7', 'ipccCh12'],
  ]),
  manureManagement: hard([
    0.33,
    2040,
    'to100',
    'source',
    'inferred',
    'inferred',
    ['ipccCh7', 'ipccCh12'],
  ]),
  riceWater: hard([0.67, 2040, 'to20', 'source', 'inferred', 'inferred', ['ipccCh7', 'ipccCh12']]),
  nitrogenEfficiency: hard([
    0.67,
    2040,
    'to20',
    'source',
    'inferred',
    'inferred',
    ['ipccCh7', 'ipccCh12'],
  ]),
  farmEnergy: hard([
    0.8,
    2050,
    'to100',
    'inferred',
    'inferred',
    'inferred',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  rice: soft([0.1, 2050, 'behavioural', 'none', 'inferred', 'none', []]),
  palmOil: soft([0.2, 2040, 'behavioural', 'none', 'inferred', 'none', []]),
  foodWaste: soft([
    0.5,
    2040,
    'behavioural',
    'source',
    'inferred',
    'none',
    ['sdg123', 'unepFwi2024', 'ipccCh12'],
  ]),
  supplyLosses: hard([
    0.5,
    2040,
    'to50',
    'inferred',
    'inferred',
    'inferred',
    ['sdg123', 'unepFwi2024'],
  ]),
  landfills: hard([0.85, 2040, 'below0', 'inferred', 'inferred', 'source', ['ipccCh12']]),
  wastewater: hard([0.5, 2050, 'to200', 'source', 'inferred', 'source', ['sdg63', 'ipccCh12']]),
  deforestation: hard([
    0.75,
    2035,
    'to20',
    'source',
    'inferred',
    'source',
    ['ipccCh7', 'ipccCh12', 'forestDeclaration'],
  ]),
  peatRewetting: hard([
    0.5,
    2050,
    'to100',
    'source',
    'inferred',
    'source',
    ['ipccCh7', 'ipccCh12'],
  ]),
  coverCrops: hard([0.5, 2045, 'to50', 'inferred', 'inferred', 'source', ['ipccCh7', 'ipccCh12']]),
  agroforestry: hard([1, 2050, 'to100', 'source', 'inferred', 'source', ['ipccCh7', 'ipccCh12']]),
  biochar: hard([1, 2050, 'to100', 'source', 'inferred', 'source', ['ipccCh7', 'ipccCh12']]),
  enhancedWeathering: hard([0.3, 2050, 'to200', 'inferred', 'inferred', 'source', ['ipccCh12']]),
  electricCars: hard([
    0.9,
    2050,
    'to50',
    'inferred',
    'inferred',
    'inferred',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  electricTrucks: hard([
    0.6,
    2050,
    'to100',
    'inferred',
    'inferred',
    'inferred',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  flyLess: soft([0.2, 2050, 'behavioural', 'source', 'source', 'none', ['ieaNze2023']]),
  cleanAviationFuel: hard([
    0.7,
    2050,
    'to200',
    'source',
    'source',
    'inferred',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  cleanShipping: hard([
    0.85,
    2050,
    'to200',
    'source',
    'inferred',
    'inferred',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  renewableElectricity: hard([
    0.95,
    2045,
    'to20',
    'source',
    'inferred',
    'source',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  efficientBuildings: hard([
    0.8,
    2050,
    'to50',
    'source',
    'source',
    'inferred',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  cleanHeating: hard([
    0.7,
    2050,
    'to100',
    'inferred',
    'inferred',
    'inferred',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  cleanIndustry: hard([
    0.9,
    2050,
    'to100',
    'source',
    'source',
    'source',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  otherIndustry: hard([
    0.8,
    2050,
    'to50',
    'inferred',
    'inferred',
    'source',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  acidN2o: hard([1, 2030, 'to20', 'inferred', 'inferred', 'source', ['ipccCh12']]),
  directAirCapture: hard([
    0.5,
    2060,
    'above200',
    'inferred',
    'inferred',
    'source',
    ['ieaNze2023', 'ipccCh12'],
  ]),
  oilGasMethane: hard([
    0.9,
    2032,
    'below0',
    'source',
    'inferred',
    'source',
    ['ieaGmt2026', 'ipccCh12'],
  ]),
  coalMineMethane: hard([
    0.8,
    2035,
    'to20',
    'inferred',
    'inferred',
    'source',
    ['ieaGmt2026', 'ipccCh12'],
  ]),
  hfcPhaseDown: hard([0.9, 2050, 'to20', 'source', 'source', 'source', ['kigali', 'ipccCh12']]),
};

export const effortWeight = (f: Feasibility): number => COST_WEIGHT[f.cost];

/** The most a lever can reach by `year` at its plausible pace: its cap, reached in a line by `fullBy`. */
export const paceLimit = (f: Feasibility, year: number): number =>
  f.cap * Math.min(1, Math.max(0, (year - PACE_FROM) / (f.fullBy - PACE_FROM)));
