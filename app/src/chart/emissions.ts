import { line, scaleLinear, type ScaleLinear } from 'd3';
import { h } from '../app/dom';
import type { WorldEmissions, Ssp } from '../data/types';
import { formatNumber } from '../i18n/format';
import type { T } from '../i18n/i18n';
import type { ScenarioResult } from '../model/api';
import { emissionsPaths, type EmissionsPaths, type NetGas, type WorldNet } from '../model/netZero';
import {
  addHover,
  drawAxes,
  frame,
  isTight,
  legendList,
  onResize,
  tightened,
  verticalRule,
  type Frame,
  type HoverRow,
  type Margin,
} from './frame';
import { zipSeries, type Point } from './series';
import { scenarioSentence } from './temperature';

const MARGIN: Margin = { top: 24, right: 16, bottom: 28, left: 56 };
const KG_PER_GT = 1e12;

export interface EmissionsInput {
  result: ScenarioResult;
  world: WorldEmissions | undefined;
  end: number;
  gas: NetGas;
  ssp: Ssp;
}

export interface EmissionsChart {
  el: HTMLElement;
  update: (input: EmissionsInput) => void;
}

type Scale = ScaleLinear<number, number>;
type Kind = 'baseline' | 'scenario';

/** A path in Gt a year, on the years up to `end`. */
const gigatonnes = (years: number[], values: (number | null)[], end: number): Point[] =>
  zipSeries(
    years,
    values.map((v) => (v === null ? null : v / KG_PER_GT)),
  ).filter((p) => p.year <= end);

const drawLine = (f: Frame, points: Point[], x: Scale, y: Scale, kind: Kind) =>
  f.plot
    .append('path')
    .datum(points)
    .attr('class', `line ${kind}-line`)
    .attr(
      'd',
      line<Point>()
        .x((p) => x(p.year))
        .y((p) => y(p.value)),
    );

/** A dot on the zero line in the year a path reaches net zero, labelled unless the chart is narrow. */
const netZeroDot = (f: Frame, x: Scale, y: Scale, year: number, kind: Kind, narrow: boolean) => {
  const g = f.plot.append('g').attr('class', `net-zero-mark net-zero-${kind}`);
  g.append('circle')
    .attr('class', `crossing-${kind}`)
    .attr('cx', x(year))
    .attr('cy', y(0))
    .attr('r', 4)
    .append('title')
    .text(String(year));
  if (!narrow) {
    g.append('text')
      .attr('class', `crossing-${kind}-label`)
      .attr('x', x(year))
      .attr('y', y(0) + (kind === 'baseline' ? 15 : -7))
      .attr('text-anchor', 'middle')
      .text(String(year));
  }
};

/** The net-zero years to mark: each path's, once when they are the same, within the years shown. */
const marks = (zero: WorldNet['netZero'], gas: NetGas, end: number): [number, Kind][] => {
  const scenario = zero.scenario[gas];
  const baseline = zero.baseline[gas] === scenario ? null : zero.baseline[gas];
  return (
    [
      [baseline, 'baseline'],
      [scenario, 'scenario'],
    ] as [number | null, Kind][]
  ).filter((m): m is [number, Kind] => m[0] !== null && m[0] <= end);
};

const valueIn = (paths: EmissionsPaths, kind: Kind, year: number) =>
  paths[kind][paths.years.indexOf(year)];

/** The world's net emissions each year, without and with the levers, and where they reach zero. */
export const emissionsChart = (t: T, locale: string, currentYear: number): EmissionsChart => {
  const plotEl = h('div', {
    class: 'chart-plot',
    style: '--plot-h: 340px; --plot-h-narrow: 260px',
    'data-loading': t('load.loading'),
  });
  const caption = h('p', { class: 'chart-caption' });
  const el = h(
    'figure',
    { class: 'chart emissions-chart' },
    legendList([
      { label: t('chart.baseline'), className: 'key-baseline', toggle: 'baseline' },
      { label: t('chart.scenario'), className: 'key-scenario', toggle: 'scenario' },
    ]),
    plotEl,
    h('figcaption', {}, caption),
  );
  let last: EmissionsInput | null = null;
  const draw = ({ result, world, end, gas, ssp }: EmissionsInput) => {
    caption.textContent = [t(`emissionsChart.caption.${gas}`), scenarioSentence(t, ssp)].join(' ');
    const net = result.worldNet;
    if (!world || !net) {
      return;
    }
    const paths = emissionsPaths(world, net, result.years, gas);
    const base = gigatonnes(paths.years, paths.baseline, end);
    const scen = gigatonnes(paths.years, paths.scenario, end);
    const narrow = (plotEl.clientWidth || 640) < 520;
    const margin = tightened(MARGIN, isTight(plotEl));
    const f = frame(plotEl, narrow ? 260 : 340, margin, t('emissionsChart.label', { year: end }));
    const values = [...base, ...scen].map((p) => p.value);
    const x = scaleLinear()
      .domain([paths.years[0] ?? currentYear, end])
      .range([0, f.innerWidth]);
    const y = scaleLinear()
      .domain([Math.min(0, ...values), Math.max(0, ...values)])
      .nice()
      .range([f.innerHeight, 0]);
    drawAxes(f, x, y, (v) => formatNumber(locale, v, 0));
    f.plot
      .append('text')
      .attr('class', 'axis-title')
      .attr('x', -margin.left + 4)
      .attr('y', -10)
      .text(t(`emissionsChart.unit.${gas}`));
    f.plot
      .append('line')
      .attr('class', 'zero')
      .attr('x1', 0)
      .attr('x2', f.innerWidth)
      .attr('y1', y(0))
      .attr('y2', y(0));
    verticalRule(f, x(currentYear), String(currentYear));
    drawLine(f, base, x, y, 'baseline');
    drawLine(f, scen, x, y, 'scenario');
    marks(net.netZero, gas, end).forEach(([year, kind]) => netZeroDot(f, x, y, year, kind, narrow));
    const text = (v: number | null | undefined) =>
      v === null || v === undefined
        ? '–'
        : t('emissionsChart.value', { value: formatNumber(locale, v / KG_PER_GT, 1) });
    const row = (kind: Kind, year: number): HoverRow[] =>
      kind === 'scenario' && year < currentYear
        ? []
        : [
            {
              label: t(`chart.${kind}`),
              value: text(valueIn(paths, kind, year)),
              swatch: `var(--series-${kind})`,
              toggle: kind,
            },
          ];
    addHover(
      plotEl,
      f,
      x,
      margin,
      (year) => [...row('baseline', year), ...row('scenario', year)],
      t('chart.keys'),
    );
  };
  onResize(plotEl, () => last && draw(last));
  return {
    el,
    update: (input) => {
      last = input;
      draw(input);
    },
  };
};
