import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppState, ViewContext } from '../app/context';
import { worldPerCapita } from '../app/summaryModel';
import {
  AVOIDED_VIEWS,
  CHARTS,
  EMISSIONS_GASES,
  WASTE_VIEWS,
  type AvoidedView,
  type ChartTab,
  type EmissionsGas,
  type Horizon,
  type WasteView,
} from '../app/url';
import { avoidedChart } from '../chart/avoided';
import { emissionsChart, type EmissionsChart } from '../chart/emissions';
import { OCEAN_PH, pathsChart, SEA_LEVEL } from '../chart/paths';
import { causeGasesOf, type CauseGas } from '../chart/series';
import { RANGE_START, temperatureChart, type Range } from '../chart/temperature';
import { wasteChart } from '../chart/waste';
import { dataFolder, dataUrl } from '../data/load';
import { SITE_ROOT } from '../app/entry';
import { causePageLink } from '../app/leverPageLink';
import type { ModelData } from '../data/types';
import { leverAvailable } from '../levers/registry';
import type { Options } from '../model/api';
import type { RunResult } from '../model/engine';
import { completeYearOf } from '../model/timePath';
import { SidePanel } from './Panel';
import { GoalsPanel, ScenarioLine } from './GoalsPanel';
import { inScenario } from '../app/goalState';
import { Impacts } from './Impacts';
import { Summary } from './Summary';
import { CARD, LINK_BUTTON, MAP_CARD } from './classes';
import { ChartLoading } from './ChartLoading';
import { ChartZoom } from './ChartZoom';
import { Info } from './Info';
import { Segmented } from './Segmented';
import { ScrollTabs } from './ScrollTabs';
import { useChartDownload } from './Download';
import { useDrawn } from './useDrawn';
import { useLatest } from './useLatest';
import { columns } from './columns';
import { useMenu } from './useMenu';
import { useViewWorth, WorthContext } from './Worth';
import { ReadingsContext } from './Readings';
import { readingsOf } from '../controls/readings';

/** A counter that goes up each time `data` changes: a deferred lever file arriving. */
const useVersion = (data: unknown): number => {
  const [seen, setSeen] = useState({ data, version: 0 });
  if (seen.data !== data) {
    setSeen({ data, version: seen.version + 1 });
  }
  return seen.data === data ? seen.version : seen.version + 1;
};

export interface ExploreProps {
  ctx: ViewContext;
  state: AppState;
  /** Undefined until the first run is back; null when a run failed. */
  result: RunResult | null | undefined;
  /** The data as loaded so far, a deferred lever file included once it has arrived. */
  data: ModelData;
  failures: number;
}

// Below the fold or behind a tab: loaded once the page has drawn, each in its own file.
const MapCard = lazy(() => import('./MapCard').then((m) => ({ default: m.MapCard })));
const CauseView = lazy(() => import('./CauseView').then((m) => ({ default: m.CauseView })));

/** The temperature chart, with the world population as an area behind its lines. */
const makeTemperature = (ctx: ViewContext) => {
  const chart = temperatureChart(ctx.t, ctx.locale, ctx.currentYear);
  return { el: chart.el, chart };
};

const ChartTabs = ({ ctx, chart }: { ctx: ViewContext; chart: ChartTab }) => (
  <ScrollTabs<ChartTab>
    t={ctx.t}
    prefix="chart"
    look="underline"
    label={ctx.t('charts.title')}
    tabs={CHARTS.map((tab) => ({ value: tab, label: ctx.t(`charts.tabs.${tab}`) }))}
    value={chart}
    onChange={(tab) => ctx.setUi((u) => ({ ...u, chart: tab }))}
    controls={(tab) => `chart-panel-${tab}`}
  />
);

interface Draw {
  result: RunResult | null | undefined;
  ui: AppState['ui'];
  options: Options;
  data: ModelData;
  currentYear: number;
}

interface Drawn {
  temperature: ReturnType<typeof makeTemperature>;
  avoided: ReturnType<typeof avoidedChart>;
  emissions: EmissionsChart;
  sealevel: ReturnType<typeof pathsChart>;
  ocean: ReturnType<typeof pathsChart>;
  waste: ReturnType<typeof wasteChart>;
}

/** How each chart that a run draws is drawn from it. */
const DRAW: Record<
  Exclude<ChartTab, 'cause'>,
  (d: Drawn, draw: Draw & { result: RunResult }) => void
> = {
  temperature: ({ temperature }, { result, ui, data, options }) => {
    const end = Number(ui.horizon);
    temperature.chart.update(
      result,
      ui.range,
      end,
      data.climate.naturalOnly,
      data.enso,
      options.ssp,
    );
  },
  avoided: ({ avoided }, { result, ui }) =>
    avoided.update(result, Number(ui.horizon), ui.avoidedView),
  emissions: ({ emissions }, { result, ui, data, options }) =>
    emissions.update({
      result,
      world: data.climate.worldEmissions?.[options.ssp],
      end: Number(ui.horizon),
      gas: ui.emissionsGas,
      ssp: options.ssp,
    }),
  sealevel: ({ sealevel }, { result, ui, data, options }) =>
    sealevel.update(
      result,
      Number(ui.horizon),
      ui.range,
      data.climate.seaLevel?.observed,
      options.ssp,
    ),
  ocean: ({ ocean }, { result, ui, data, options }) =>
    ocean.update(result, Number(ui.horizon), ui.range, data.climate.oceanPhObserved, options.ssp),
  waste: ({ waste }, { result, ui, data }) =>
    waste.update({
      result,
      view: ui.wasteView,
      solidwaste: data.solidwaste,
      oceanplastic: data.oceanplastic,
    }),
};

/** The charts, drawn again from the latest result and choices. */
const useCharts = ({ ctx, state, result, data }: ExploreProps) => {
  const [temperature, temperatureRef] = useDrawn(() => makeTemperature(ctx));
  const [avoided, avoidedRef] = useDrawn(() => avoidedChart(ctx.t, ctx.locale, ctx.currentYear));
  const [emissions, emissionsRef] = useDrawn(() =>
    emissionsChart(ctx.t, ctx.locale, ctx.currentYear),
  );
  const [sealevel, sealevelRef] = useDrawn(() =>
    pathsChart(ctx.t, ctx.locale, ctx.currentYear, SEA_LEVEL),
  );
  const [ocean, oceanRef] = useDrawn(() =>
    pathsChart(ctx.t, ctx.locale, ctx.currentYear, OCEAN_PH),
  );
  const [waste, wasteRef] = useDrawn(() => wasteChart(ctx.t, ctx.locale));
  const { ui, options } = state;
  useEffect(() => {
    const draw = { result, ui, options, data, currentYear: ctx.currentYear };
    if (result && ui.chart !== 'cause') {
      DRAW[ui.chart](
        { temperature, avoided, emissions, sealevel, ocean, waste },
        { ...draw, result },
      );
    }
  }, [
    result,
    ui,
    options,
    data,
    temperature,
    avoided,
    emissions,
    sealevel,
    ocean,
    waste,
    ctx.currentYear,
  ]);
  return { temperatureRef, avoidedRef, emissionsRef, sealevelRef, oceanRef, wasteRef };
};

/** The gas the Causes of warming tab shows: every emission when the build has no split for it. */
const causeGasOf = (ui: AppState['ui'], gases: readonly CauseGas[]): CauseGas =>
  gases.includes(ui.causeGas) ? ui.causeGas : 'all';

/** The switches above the charts, together on one row with the full-screen and download buttons. */
const ChartSwitches = (props: {
  ctx: ViewContext;
  ui: AppState['ui'];
  gases: readonly CauseGas[];
  children: ReactNode;
}) => {
  const { ctx, ui, gases } = props;
  const { t } = ctx;
  return (
    <div className="chart-switches mt-3 mb-2 flex flex-wrap items-end gap-x-5 gap-y-3">
      <Segmented<Range>
        name="range"
        legend={t('chart.range')}
        options={(['full', 'recent'] as const).map((v) => ({
          value: v,
          label: t(
            ui.chart === 'sealevel' && v === 'full'
              ? 'chart.ranges.since1900'
              : `chart.ranges.${v}`,
          ),
        }))}
        value={ui.range}
        hidden={ui.chart === 'avoided' || ui.chart === 'waste' || ui.chart === 'emissions'}
        onChange={(r) => ctx.setUi((u) => ({ ...u, range: r }))}
      />
      <Segmented<WasteView>
        name="wasteview"
        legend={t('wasteChart.view')}
        options={WASTE_VIEWS.map((value) => ({ value, label: t(`wasteChart.views.${value}`) }))}
        value={ui.wasteView}
        hidden={ui.chart !== 'waste'}
        onChange={(v) => ctx.setUi((u) => ({ ...u, wasteView: v }))}
      />
      <Segmented<EmissionsGas>
        name="emgas"
        legend={t('emissionsChart.gas')}
        options={EMISSIONS_GASES.map((value) => ({
          value,
          label: t(`emissionsChart.gases.${value}`),
        }))}
        value={ui.emissionsGas}
        hidden={ui.chart !== 'emissions'}
        onChange={(g) => ctx.setUi((u) => ({ ...u, emissionsGas: g }))}
      />
      <Segmented<AvoidedView>
        name="avoidedview"
        legend={t('avoidedChart.view')}
        options={AVOIDED_VIEWS.map((value) => ({ value, label: t(`avoidedChart.views.${value}`) }))}
        value={ui.avoidedView}
        hidden={ui.chart !== 'avoided'}
        onChange={(v) => ctx.setUi((u) => ({ ...u, avoidedView: v }))}
      />
      <Segmented<CauseGas>
        name="causegas"
        legend={t('link.gas')}
        options={gases.map((value) => ({ value, label: t(`link.gasChoices.${value}`) }))}
        value={causeGasOf(ui, gases)}
        hidden={ui.chart !== 'cause' || gases.length < 2}
        info={
          <Info
            label={t('link.whyTitle')}
            text={['intro', 'whyMethane', 'whyNitrous', 'whyCo2', 'whyHfc'].map((k) =>
              t(`link.${k}`),
            )}
          />
        }
        onChange={(g) => ctx.setUi((u) => ({ ...u, causeGas: g }))}
      />
      <div className="ml-auto flex items-center gap-2">{props.children}</div>
    </div>
  );
};

/** The chart drawn in a tab's panel. */
const chartIn = (tab: ChartTab): HTMLElement | null =>
  document.querySelector<HTMLElement>(`#chart-panel-${tab} .drawn > figure`);

const RUN_ERROR = 'run-error m-0 mt-2 font-bold text-danger';

/** The chart card: its tabs, its switches and the chart shown. */
const ChartCard = (props: ExploreProps) => {
  const { ctx, state, result } = props;
  const { t } = ctx;
  const { temperatureRef, avoidedRef, emissionsRef, sealevelRef, oceanRef, wasteRef } =
    useCharts(props);
  const latest = useLatest({ result, state, climate: props.data.climate, data: props.data });
  const download = useChartDownload(t, () => ({
    ...latest.current,
    result: latest.current.result ?? null,
    currentYear: ctx.currentYear,
  }));
  const failed = ctx.failedFiles();
  const { chart, range } = state.ui;
  const gases = causeGasesOf(props.data.climate);
  const causeGas = causeGasOf(state.ui, gases);
  return (
    <section
      className={`${CARD} chart-card max-[640px]:px-3 lg:[grid-area:chart] max-lg:aria-busy:min-h-[1000px]`}
      aria-label={t('charts.title')}
      aria-busy={result === undefined}
    >
      <ChartTabs ctx={ctx} chart={chart} />
      <ChartSwitches ctx={ctx} ui={state.ui} gases={gases}>
        <ChartZoom t={t} title={t(`charts.tabs.${chart}`)} chart={() => chartIn(chart)} />
        {download.button}
      </ChartSwitches>
      {download.status}
      <div
        role="tabpanel"
        id="chart-panel-temperature"
        aria-labelledby="chart-tab-temperature"
        hidden={chart !== 'temperature'}
      >
        <span className="drawn" ref={temperatureRef} />
        <button
          type="button"
          className={`${LINK_BUTTON} see-causes mt-2`}
          aria-controls="chart-panel-cause"
          onClick={() => ctx.setUi((u) => ({ ...u, chart: 'cause' }))}
        >
          {t('charts.seeCauses')}
        </button>
      </div>
      <div
        role="tabpanel"
        id="chart-panel-avoided"
        aria-labelledby="chart-tab-avoided"
        hidden={chart !== 'avoided'}
      >
        <span className="drawn" ref={avoidedRef} />
      </div>
      <div
        role="tabpanel"
        id="chart-panel-emissions"
        aria-labelledby="chart-tab-emissions"
        hidden={chart !== 'emissions'}
      >
        <span className="drawn" ref={emissionsRef} />
      </div>
      <div
        role="tabpanel"
        id="chart-panel-sealevel"
        aria-labelledby="chart-tab-sealevel"
        hidden={chart !== 'sealevel'}
      >
        <span className="drawn" ref={sealevelRef} />
      </div>
      <div
        role="tabpanel"
        id="chart-panel-ocean"
        aria-labelledby="chart-tab-ocean"
        hidden={chart !== 'ocean'}
      >
        <span className="drawn" ref={oceanRef} />
      </div>
      <div
        role="tabpanel"
        id="chart-panel-waste"
        aria-labelledby="chart-tab-waste"
        hidden={chart !== 'waste'}
      >
        <span className="drawn" ref={wasteRef} />
      </div>
      <div
        role="tabpanel"
        id="chart-panel-cause"
        aria-labelledby="chart-tab-cause"
        hidden={chart !== 'cause'}
      >
        {chart === 'cause' && (
          <Suspense
            fallback={
              <div className="cause-view grid gap-2" aria-busy="true">
                <ChartLoading t={t} />
              </div>
            }
          >
            <CauseView
              t={t}
              locale={ctx.locale}
              currentYear={ctx.currentYear}
              result={result ?? null}
              climate={props.data.climate}
              ssp={state.options.ssp}
              temperature={state.options.temperature}
              from={RANGE_START[range]}
              end={Number(state.ui.horizon)}
              gas={causeGas}
            />
          </Suspense>
        )}
      </div>
      <p className={RUN_ERROR} role="alert" hidden={result !== null}>
        {result === null ? t('explore.runError') : ''}
      </p>
      <p className={RUN_ERROR} role="alert" hidden={failed.length === 0}>
        {failed.length
          ? t('explore.fileError', { files: failed.map((f) => `${f}.json`).join(', ') })
          : ''}
      </p>
    </section>
  );
};

/** The Explore view: the charts, the panel of levers beside them, the summary and the map. */
export const Explore = (props: ExploreProps) => {
  const { ctx, state, data } = props;
  const { t, locale } = ctx;
  const { values, current: worthCurrent } = useViewWorth(ctx, state.scenario, state.options, data);
  const dataVersion = useVersion(data);
  const horizon = state.ui.horizon;
  const worth = useMemo(() => ({ values, horizon, t, locale }), [values, horizon, t, locale]);
  const readings = useMemo(() => readingsOf(data), [data]);
  const shown = props.result ?? null;
  const [panelOpen, setPanelOpen] = useMenu('panel', false);
  const [summaryOpen, setSummaryOpen] = useMenu('summary');
  return (
    <WorthContext.Provider value={worth}>
      <ReadingsContext.Provider value={readings}>
        <div
          className="explore grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-4 *:min-w-0 lg:grid-cols-[var(--panel-col)_minmax(0,1fr)] lg:[grid-template-areas:'panel_chart'_'panel_summary'_'panel_impacts'_'panel_map'] xl:grid-cols-[var(--panel-col)_minmax(0,1fr)_var(--summary-col)] xl:[grid-template-areas:'panel_chart_summary'_'panel_impacts_summary'_'panel_map_summary']"
          style={columns({
            panel: [panelOpen, 'minmax(280px,340px)'],
            summary: [summaryOpen, 'minmax(260px,320px)'],
          })}
        >
          <SidePanel
            t={t}
            locale={locale}
            scenario={state.scenario}
            setScenario={ctx.setScenario}
            options={state.options}
            setOptions={ctx.setOptions}
            horizon={horizon}
            setHorizon={(h: Horizon) => ctx.setUi((u) => ({ ...u, horizon: h }))}
            rampEnd={state.scenario.rampEnd}
            currentYear={ctx.currentYear}
            climate={data.climate}
            values={values}
            worthCurrent={worthCurrent}
            dataVersion={dataVersion}
            available={(id) => leverAvailable(data, id)}
            population={data.population}
            open={panelOpen}
            setOpen={setPanelOpen}
            causePage={causePageLink(ctx.lang, ctx.setUi)}
            view={state.ui.panel}
            setView={(panel) => ctx.setUi((u) => ({ ...u, panel }))}
            scenarioOn={inScenario(state.ui, state.scenario)}
            chosen={
              <ScenarioLine
                t={t}
                locale={locale}
                ui={state.ui}
                scenario={state.scenario}
                toGoals={() => ctx.setUi((u) => ({ ...u, panel: 'goals' }))}
                clear={() => {
                  ctx.setScenario((sc) => ({ ...sc, timing: undefined }));
                  ctx.setUi((u) => ({ ...u, chosen: '' }));
                }}
              />
            }
            goals={
              <GoalsPanel
                t={t}
                locale={locale}
                ui={state.ui}
                setUi={(change) => ctx.setUi((u) => ({ ...u, ...change(u) }))}
                scenario={state.scenario}
                setScenario={ctx.setScenario}
                options={state.options}
                model={ctx.model}
                currentYear={ctx.currentYear}
                horizon={horizon}
                dataVersion={dataVersion}
                loadAll={ctx.loadAll}
                active={state.ui.panel === 'goals'}
              />
            }
          />
          <ChartCard {...props} />
          <Summary
            t={t}
            locale={locale}
            currentYear={ctx.currentYear}
            result={shown}
            perCapita={
              shown ? worldPerCapita(shown.countries, data.countries, data.meta.baseYear) : null
            }
            completeYear={completeYearOf(state.scenario)}
            horizon={horizon}
            options={state.options}
            wild={data.mammals?.wild}
            species={data.species}
            open={summaryOpen}
            setOpen={setSummaryOpen}
          />
          {data.impacts && (
            <Impacts
              t={t}
              locale={locale}
              impacts={data.impacts}
              result={shown}
              horizon={horizon}
            />
          )}
          <Suspense fallback={<section className={MAP_CARD} aria-busy="true" />}>
            <MapCard
              t={t}
              locale={locale}
              lang={ctx.lang}
              world={ctx.world}
              countries={data.countries}
              intensities={data.intensities}
              climate={data.climate}
              meta={data.meta}
              landUse={data.landuse}
              fires={data.fires}
              currentYear={ctx.currentYear}
              folder={dataUrl(dataFolder(location.search), SITE_ROOT)}
              files={__DATA_FILES__[dataFolder(location.search)] ?? []}
              result={shown}
              waste={data}
              state={state}
              setUi={ctx.setUi}
            />
          </Suspense>
        </div>
      </ReadingsContext.Provider>
    </WorthContext.Provider>
  );
};
