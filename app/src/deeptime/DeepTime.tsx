import { useEffect, useMemo, useRef, useState } from 'react';
import type { ViewContext } from '../app/context';
import { dataFolder, dataUrl } from '../data/load';
import { SITE_ROOT } from '../app/entry';
import { formatNumber, formatSignificant, formatTemperature } from '../i18n/format';
import type { RunResult } from '../model/engine';
import { deepTimeChart, type ChartTexts, type DeepTimeChart } from './chart';
import { EVENTS } from './events';
import {
  markerView,
  PRESET_VIEWS,
  PRESETS,
  sameView,
  yearAt,
  type Preset,
  type View,
} from './scale';
import {
  PALEO_IDS,
  paleoLines,
  ratesOf,
  recentLines,
  tableOf,
  warmingIn2100,
  type DeepTimeFile,
  type Line,
  type Point,
} from './series';
import { withPageTexts } from './texts';
import './deeptime.css';
import { CARD } from '../ui/classes';
import { ChartZoom } from '../ui/ChartZoom';
import { Steady } from '../ui/Steady';
import { columns } from '../ui/columns';
import { MenuHead } from '../ui/MenuHead';
import { useMenu } from '../ui/useMenu';

const TEXT = 'card-text text-muted';
const SWITCH = 'flex flex-wrap gap-1 rounded-lg bg-surface-2 p-[3px]';
const SWITCH_BUTTON =
  'min-h-8 cursor-pointer rounded-md border-0 bg-transparent px-2.5 py-1.5 text-[0.88rem] text-ink focus-visible:outline-offset-1 aria-pressed:bg-surface aria-pressed:font-bold aria-pressed:ring-1 aria-pressed:ring-rule';
const STICKY_WIDE =
  'min-[1200px]:sticky min-[1200px]:top-[calc(var(--header-h)+20px)] min-[1200px]:max-h-[calc(100dvh-var(--header-h)-32px)] min-[1200px]:overflow-y-auto';
const LIST = 'm-0 mb-2 grid gap-2 p-0';
const CELL = 'border-b border-rule px-2 py-1 whitespace-nowrap';
const MARKER_EDGE = {
  extinction: 'border-l-danger',
  human: 'border-l-accent',
  climate: 'border-l-muted',
};

type Loaded = DeepTimeFile | 'loading' | 'failed';

const useDeepTimeFile = (): Loaded => {
  const [file, setFile] = useState<Loaded>('loading');
  useEffect(() => {
    let live = true;
    fetch(`${dataUrl(dataFolder(location.search), SITE_ROOT)}deeptime.json`)
      .then((r) => (r.ok ? (r.json() as Promise<DeepTimeFile>) : Promise.reject(r.status)))
      .then((f) => live && setFile(f))
      .catch(() => live && setFile('failed'));
    return () => {
      live = false;
    };
  }, []);
  return file;
};

/**
 * A year as the reader says it: millions or thousands of years ago, or a calendar year, with the
 * digits a window `span` years wide needs to tell its two ends apart.
 */
const describeYear = (ctx: ViewContext, year: number, span: number): string => {
  const ago = ctx.currentYear - year;
  const { t, locale } = ctx;
  const digits = Math.min(9, Math.max(3, Math.ceil(Math.log10(Math.abs(ago) / span)) + 2));
  return ago >= 1e6
    ? t('deeptime.ago.myr', { n: formatSignificant(locale, ago / 1e6, digits) })
    : ago >= 1e4
      ? t('deeptime.ago.kyr', { n: formatSignificant(locale, ago / 1e3, digits) })
      : calendarYear(ctx, Math.round(year));
};

/** A value, with its 5–95% range where the series has one. */
const valueText = ({ t, locale }: ViewContext, p: Point): string =>
  p.lo === undefined || p.hi === undefined
    ? t('deeptime.hover.value', { value: formatNumber(locale, p.mid, 1) })
    : t('deeptime.hover.range', {
        value: formatNumber(locale, p.mid, 1),
        lo: formatNumber(locale, p.lo, 1),
        hi: formatNumber(locale, p.hi, 1),
      });

const calendarYear = (ctx: ViewContext, year: number): string =>
  year < 0 ? ctx.t('deeptime.bce', { year: String(-year) }) : String(year);

const chartTexts = (ctx: ViewContext): ChartTexts => {
  const { t, locale } = ctx;
  return {
    label: (v) =>
      t('deeptime.chartLabel', {
        from: describeYear(ctx, v.start, v.end - v.start),
        to: describeYear(ctx, v.end, v.end - v.start),
      }),
    axis: {
      myr: t('deeptime.axis.myr'),
      kyr: t('deeptime.axis.kyr'),
      year: t('deeptime.axis.year'),
    },
    yAxis: t('deeptime.yAxis'),
    tick: (tick, unit) =>
      unit === 'year' ? calendarYear(ctx, tick.value) : formatNumber(locale, tick.value, 1),
    formatY: (v) => formatNumber(locale, v, 1),
    event: (id) => t(`deeptime.events.${id}.short`),
    paris: (level) => t('deeptime.paris', { level: formatNumber(locale, level, 1) }),
    end: (which, value) =>
      t(`deeptime.end.${which}`, { value: formatTemperature(locale, value, 1) }),
    keys: t('deeptime.keys'),
    hoverYear: (year, span) => describeYear(ctx, year, span),
    series: (id) => t(`deeptime.series.${id}`),
    value: (p) => valueText(ctx, p),
  };
};

/** The chart, made once the data is there and kept; redrawn when the lines change. */
const useChart = (
  ctx: ViewContext,
  lines: Line[] | null,
  end: { baseline: number; scenario: number } | null,
  onView: (v: View) => void,
) => {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<DeepTimeChart | null>(null);
  const ready = lines !== null;
  useEffect(() => {
    if (!host.current || !ready) {
      return;
    }
    chart.current = deepTimeChart(
      host.current,
      chartTexts(ctx),
      PRESET_VIEWS.glacial,
      ctx.currentYear,
      onView,
    );
    return () => {
      chart.current?.destroy();
      chart.current = null;
    };
    // The chart is made once; the texts change only with the language, which remounts the view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => {
    if (lines) {
      chart.current?.draw(lines, end);
    }
  }, [lines, end]);
  return { host, chart };
};

const Presets = ({
  ctx,
  view,
  go,
}: {
  ctx: ViewContext;
  view: View | null;
  go: (p: Preset) => void;
}) => (
  <div className={`deeptime-presets ${SWITCH}`} role="group" aria-label={ctx.t('deeptime.presets')}>
    {PRESETS.map((p) => (
      <button
        key={p}
        type="button"
        data-preset={p}
        className={SWITCH_BUTTON}
        aria-pressed={view !== null && sameView(view, PRESET_VIEWS[p])}
        onClick={() => go(p)}
      >
        <Steady text={ctx.t(`deeptime.preset.${p}`)} />
      </button>
    ))}
  </div>
);

const Steps = ({ ctx, chart }: { ctx: ViewContext; chart: DeepTimeChart | null }) => {
  const steps: [string, () => void][] = [
    ['panLeft', () => chart?.pan(0.2)],
    ['zoomIn', () => chart?.zoom(0.5)],
    ['zoomOut', () => chart?.zoom(2)],
    ['panRight', () => chart?.pan(-0.2)],
  ];
  return (
    <div className={`deeptime-steps ${SWITCH}`} role="group" aria-label={ctx.t('deeptime.move')}>
      {steps.map(([id, act]) => (
        <button
          key={id}
          type="button"
          data-step={id}
          className={`${SWITCH_BUTTON} min-w-9 font-bold`}
          aria-label={ctx.t(`deeptime.${id}`)}
          onClick={act}
        >
          <span aria-hidden="true">{ctx.t(`deeptime.${id}Icon`)}</span>
        </button>
      ))}
    </div>
  );
};

const LEGEND: Line['id'][] = [...PALEO_IDS, 'observed', 'baseline', 'scenario'];

const Legend = ({ ctx }: { ctx: ViewContext }) => (
  <ul className="chart-legend deeptime-legend">
    {LEGEND.map((id) => (
      <li key={id}>
        <span className={`key deeptime-key-${id}`} />
        {ctx.t(`deeptime.series.${id}`)}
      </li>
    ))}
  </ul>
);

const ScenarioEnd = ({
  ctx,
  end,
}: {
  ctx: ViewContext;
  end: { baseline: number; scenario: number } | null;
}) => {
  const { t, locale } = ctx;
  const ssp = t(`options.ssp.${ctx.state.options.ssp}`);
  const same = end !== null && Math.abs(end.baseline - end.scenario) < 0.05;
  return (
    <section
      className={`${CARD} deeptime-scenario [grid-area:scenario]`}
      aria-labelledby="deeptime-scenario"
    >
      <h2 id="deeptime-scenario">{t('deeptime.scenario.title')}</h2>
      {end === null ? (
        <p>{t('load.loading')}</p>
      ) : (
        <p>
          {same
            ? t('deeptime.scenario.none', {
                ssp,
                value: formatTemperature(locale, end.baseline, 1),
              })
            : t('deeptime.scenario.text', {
                ssp,
                without: formatTemperature(locale, end.baseline, 1),
                with: formatTemperature(locale, end.scenario, 1),
              })}
        </p>
      )}
      <p className={TEXT}>{t('deeptime.scenario.scale')}</p>
    </section>
  );
};

interface Menu {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const Rates = ({
  ctx,
  file,
  lines,
  menu,
}: {
  ctx: ViewContext;
  file: DeepTimeFile;
  lines: Line[];
  menu: Menu;
}) => {
  const { t, locale } = ctx;
  const rates = ratesOf(file, lines, ctx.currentYear);
  const today = rates.find((r) => r.id === 'observed')!.perCentury;
  const top = Math.max(...rates.map((r) => r.perCentury));
  return (
    <section
      className={`${CARD} deeptime-rates [grid-area:rates] ${STICKY_WIDE} ${menu.open ? '' : 'min-[1200px]:p-1.5'}`}
      aria-labelledby="deeptime-rates"
    >
      <MenuHead
        t={t}
        id="rates"
        {...menu}
        controls="deeptime-rates-content"
        side="right"
        rail="min-[1200px]:hidden"
        reverse="min-[1200px]:flex-row-reverse"
        title={<h2 id="deeptime-rates">{t('deeptime.rates.title')}</h2>}
      />
      <div id="deeptime-rates-content" className="mt-2" hidden={!menu.open}>
        <ul className={`${LIST} list-none`}>
          {rates.map((r) => (
            <li
              key={r.id}
              data-rate={r.id}
              className="grid grid-cols-[minmax(0,1fr)_30%] gap-x-3 gap-y-0.5 text-[0.9rem] min-[1200px]:grid-cols-[minmax(0,1fr)]"
            >
              <span className="deeptime-rate-label col-[1/-1]">
                {t(`deeptime.rates.${r.id}`, { from: ctx.currentYear })}
              </span>
              <span
                className="deeptime-rate-bar h-2.5 self-center rounded-[3px] bg-surface-2"
                aria-hidden="true"
              >
                <span
                  className={`block h-full rounded-[3px] ${r.id === 'observed' || r.id === 'projected' ? 'bg-danger' : 'bg-[var(--series-baseline)]'}`}
                  style={{ width: `${Math.max(0.5, (100 * r.perCentury) / top)}%` }}
                />
              </span>
              <span className="deeptime-rate-value text-[0.85rem] text-muted">
                {t('deeptime.rates.value', { value: formatSignificant(locale, r.perCentury, 2) })}
                {r.id !== 'observed' && r.id !== 'projected' && r.perCentury > 0
                  ? ` · ${t('deeptime.rates.slower', { times: formatSignificant(locale, today / r.perCentury, 2) })}`
                  : ''}
              </span>
            </li>
          ))}
        </ul>
        <p className={TEXT}>{t('deeptime.rates.note')}</p>
      </div>
    </section>
  );
};

/** Lights the marker hovered or focused in the panel on the chart, again after each redraw. */
const useActiveMarker = (host: React.RefObject<HTMLDivElement | null>, view: View | null) => {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    host.current?.querySelectorAll<SVGGElement>('[data-event]').forEach((g) => {
      g.classList.toggle('is-active', g.dataset.event === active);
    });
  }, [host, active, view]);
  return setActive;
};

/** The markers beside the chart: each one zooms the chart to it and lights its line. */
const Markers = ({
  ctx,
  view,
  go,
  light,
  menu,
}: {
  ctx: ViewContext;
  view: View | null;
  go: (v: View) => void;
  light: (id: string | null) => void;
  menu: Menu;
}) => (
  <aside
    className={`${CARD} deeptime-markers [grid-area:markers] ${STICKY_WIDE} ${menu.open ? '' : 'min-[1200px]:p-1.5'}`}
    aria-labelledby="deeptime-markers"
  >
    <MenuHead
      t={ctx.t}
      id="markers"
      {...menu}
      controls="deeptime-markers-content"
      side="left"
      rail="min-[1200px]:hidden"
      title={<h2 id="deeptime-markers">{ctx.t('deeptime.eventsTitle')}</h2>}
    />
    <div id="deeptime-markers-content" className="mt-2" hidden={!menu.open}>
      <p className={TEXT}>{ctx.t('deeptime.markersHint')}</p>
      <ol className="m-0 mb-2 grid list-none gap-0.5 p-0">
        {EVENTS.map((e) => (
          <li
            key={e.id}
            className={`deeptime-event-${e.kind}`}
            data-outside={view && (e.year < view.start || e.year > view.end) ? '' : undefined}
          >
            <button
              type="button"
              className={`grid w-full cursor-pointer gap-0.5 rounded-r-md border-0 border-l-3 border-solid bg-transparent py-1.5 pr-2 pl-3 text-left text-ink hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none in-data-outside:opacity-55 ${MARKER_EDGE[e.kind]}`}
              onClick={() => go(markerView(e.year))}
              onMouseEnter={() => light(e.id)}
              onMouseLeave={() => light(null)}
              onFocus={() => light(e.id)}
              onBlur={() => light(null)}
            >
              <span className="deeptime-marker-name text-[0.9rem] font-bold">
                {ctx.t(`deeptime.events.${e.id}.short`)}
              </span>
              <span className="deeptime-marker-note text-[0.82rem] leading-[1.4] text-muted">
                {ctx.t(`deeptime.events.${e.id}.note`)}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className={TEXT}>{ctx.t('deeptime.extinctions')}</p>
    </div>
  </aside>
);

const Offsets = ({ ctx, file }: { ctx: ViewContext; file: DeepTimeFile }) => (
  <section
    className={`${CARD} deeptime-offsets [grid-area:offsets]`}
    aria-labelledby="deeptime-offsets"
  >
    <h2 id="deeptime-offsets">{ctx.t('deeptime.offsets.title')}</h2>
    <ul className={`${LIST} list-disc pl-[1.2em]`}>
      {PALEO_IDS.map((id) => (
        <li key={id} data-offset={id}>
          {ctx.t(`deeptime.offsets.${id}`, {
            offset: formatNumber(ctx.locale, file.offsets[id], 2),
          })}
        </li>
      ))}
      <li>{ctx.t('deeptime.offsets.recent')}</li>
    </ul>
    <p className={TEXT}>{ctx.t('deeptime.offsets.disagree')}</p>
    <p className={TEXT}>{ctx.t('deeptime.offsets.resolution')}</p>
  </section>
);

const TABLE_ROWS = 12;

/** The chart's window as a table, for reading the values without the chart; follows the zoom. */
const DataTable = ({ ctx, lines, view }: { ctx: ViewContext; lines: Line[]; view: View }) => {
  const span = view.end - view.start;
  const years = Array.from({ length: TABLE_ROWS }, (_, i) => yearAt(view, i / (TABLE_ROWS - 1)));
  const { ids, rows } = tableOf(lines, years);
  return (
    <details className="deeptime-table mt-2 text-[0.85rem]">
      <summary className="cursor-pointer text-accent">{ctx.t('deeptime.table.show')}</summary>
      <table className="mt-2 block w-full border-collapse overflow-x-auto">
        <caption className="pb-1.5 text-left text-muted">{ctx.t('deeptime.table.caption')}</caption>
        <thead>
          <tr>
            <th scope="col" className={`${CELL} text-left`}>
              {ctx.t('deeptime.table.when')}
            </th>
            {ids.map((id) => (
              <th key={id} scope="col" className={`${CELL} text-right`}>
                {ctx.t(`deeptime.series.${id}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.year}>
              <th scope="row" className={`${CELL} text-left`}>
                {describeYear(ctx, r.year, span)}
              </th>
              {r.values.map((p, i) => (
                <td key={ids[i]} className={`${CELL} text-right`}>
                  {p ? valueText(ctx, p) : '–'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
};

const Status = ({ ctx, file }: { ctx: ViewContext; file: Loaded }) =>
  file === 'failed' ? (
    <p role="alert">{ctx.t('deeptime.failed')}</p>
  ) : file === 'loading' ? (
    <p role="status">{ctx.t('load.loading')}</p>
  ) : null;

export interface DeepTimeProps {
  ctx: ViewContext;
  result: RunResult | null | undefined;
}

/** What follows the chart: its window read out, its caption and its table. */
const UnderChart = ({
  ctx,
  view,
  lines,
}: {
  ctx: ViewContext;
  view: View | null;
  lines: Line[] | null;
}) => (
  <>
    <p className="visually-hidden" aria-live="polite">
      {view && chartTexts(ctx).label(view)}
    </p>
    <p className="chart-caption">{ctx.t('deeptime.caption')}</p>
    {lines && view && <DataTable ctx={ctx} lines={lines} view={view} />}
  </>
);

/** The file's series and the run's, merged once each changes, and the run's 2100. */
const useSeries = (result: RunResult | null | undefined, currentYear: number) => {
  const file = useDeepTimeFile();
  const loaded = typeof file === 'object' ? file : null;
  const paleo = useMemo(() => loaded && paleoLines(loaded), [loaded]);
  const recent = useMemo(
    () => (result ? recentLines(result.temperature, currentYear) : []),
    [result, currentYear],
  );
  const lines = useMemo(() => (paleo ? [...paleo, ...recent] : null), [paleo, recent]);
  const end = useMemo(() => (result ? warmingIn2100(result.temperature) : null), [result]);
  return { file, loaded, recent, lines, end };
};

/** The deep-time page: a zoomable timeline of warming, ending with Explore's scenario. */
const DeepTime = ({ ctx: app, result }: DeepTimeProps) => {
  const ctx = useMemo(() => ({ ...app, t: withPageTexts(app.t, app.lang) }), [app]);
  const { file, loaded, recent, lines, end } = useSeries(result, ctx.currentYear);
  const [view, setView] = useState<View | null>(null);
  const { host, chart } = useChart(ctx, lines, end, setView);
  const figure = useRef<HTMLDivElement>(null);
  const light = useActiveMarker(host, view);
  const { t } = ctx;
  const [markersOpen, setMarkersOpen] = useMenu('markers', false);
  const [ratesOpen, setRatesOpen] = useMenu('rates');
  return (
    <div
      className="deeptime grid grid-cols-2 items-start gap-x-5 gap-y-4 [grid-template-areas:'main_main'_'markers_markers'_'scenario_rates'_'offsets_offsets'] max-md:grid-cols-[minmax(0,1fr)] max-md:[grid-template-areas:'main'_'markers'_'scenario'_'rates'_'offsets'] min-[1200px]:grid-cols-[var(--markers-col)_minmax(0,1fr)_var(--rates-col)] min-[1200px]:[grid-template-areas:'markers_main_rates'_'markers_scenario_rates'_'markers_offsets_rates'] [&_h1]:m-0 [&_h1]:text-[1.4rem] [&_h2]:m-0 [&_h2]:mb-2 [&_h2]:text-[1.05rem] [&_.menu-head_h2]:mb-0"
      style={columns({
        markers: [markersOpen, 'minmax(260px,320px)'],
        rates: [ratesOpen, 'minmax(280px,360px)'],
      })}
    >
      <section
        className={`${CARD} deeptime-main max-[640px]:px-3 [grid-area:main]`}
        aria-labelledby="deeptime-title"
      >
        <div className="card-head mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 id="deeptime-title">{t('deeptime.title')}</h1>
          <span className="deeptime-badge rounded-full bg-accent-soft px-2.5 py-0.5 text-[0.75rem] font-bold tracking-[0.04em] text-accent uppercase">
            {t('deeptime.prototype')}
          </span>
        </div>
        <p className={TEXT}>{t('deeptime.intro')}</p>
        <p className="deeptime-context">{t('deeptime.context')}</p>
        <div className="deeptime-tools mt-3 mb-2 flex flex-wrap justify-between gap-x-4 gap-y-2">
          <Presets ctx={ctx} view={view} go={(p) => chart.current?.go(PRESET_VIEWS[p])} />
          <div className="flex gap-2">
            <Steps ctx={ctx} chart={chart.current} />
            <ChartZoom t={t} title={t('deeptime.title')} chart={() => figure.current} />
          </div>
        </div>
        <Status ctx={ctx} file={file} />
        <div className="drawn">
          <div ref={figure} className="deeptime-figure">
            <div
              ref={host}
              className="deeptime-plot relative cursor-grab select-none focus-visible:rounded focus-visible:outline-offset-4 active:cursor-grabbing"
            />
            <Legend ctx={ctx} />
          </div>
        </div>
        <UnderChart ctx={ctx} view={view} lines={lines} />
      </section>
      <Markers
        ctx={ctx}
        view={view}
        go={(v) => chart.current?.go(v)}
        light={light}
        menu={{ open: markersOpen, setOpen: setMarkersOpen }}
      />
      <ScenarioEnd ctx={ctx} end={end} />
      {loaded && result && (
        <Rates
          ctx={ctx}
          file={loaded}
          lines={recent}
          menu={{ open: ratesOpen, setOpen: setRatesOpen }}
        />
      )}
      {loaded && <Offsets ctx={ctx} file={loaded} />}
    </div>
  );
};

export default DeepTime;
