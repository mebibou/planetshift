import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import type { AppState, ViewContext } from '../app/context';
import { SITE_ROOT } from '../app/entry';
import { inAppLink } from '../app/inAppLink';
import { SEED_ID, seedJson, seedKey, withSeed, type LeverSeed } from '../app/leverSeed';
import {
  ALL_JOB,
  causeOfPage,
  fullOf,
  pageGroups,
  pageJobs,
  pagePath,
  type LeverPageId,
} from '../app/leverPages';
import { causeSizes } from '../app/panelOrder';
import { queryOf } from '../app/shell';
import type { Horizon, View } from '../app/url';
import type { Worth, WorthId } from '../app/worth';
import { DIET_GROUP, withGroupsAt } from '../controls/adoption';
import { worthText } from '../controls/panelModel';
import { readingsOf } from '../controls/readings';
import { ANIMAL_GROUPS, type AnimalGroup, type ModelData } from '../data/types';
import { formatTemperature } from '../i18n/format';
import { PANEL_MODULES } from '../levers/registry';
import { SHIFT_TIMING, type Scenario } from '../model/api';
import { BASE_SCENARIO } from '../model/scenarios';
import { Bar } from '../ui/Bar';
import { CARD } from '../ui/classes';
import { HorizonSwitch } from '../ui/HorizonSwitch';
import { AnyReading, GroupReading, ReadingsContext } from '../ui/Readings';
import { LeverConsequences } from '../ui/Consequences';
import { LeverNeeds } from '../ui/Needs';
import { useViewWorth } from '../ui/Worth';

interface Row {
  id: string;
  worth: WorthId;
  title: string;
  description?: string;
  /** The group it belongs to, named beside it in the ranking. */
  group?: string;
}

interface Group extends Row {
  rows: Row[];
}

/** A group of the page with its levers, or the diet with its animal foods. */
const groupOf = (t: ViewContext['t'], id: string): Group => {
  const module = PANEL_MODULES.find((m) => m.id === id);
  if (!module) {
    return {
      id: DIET_GROUP,
      worth: 'diet',
      title: t('diet.title'),
      description: t('diet.description'),
      rows: ANIMAL_GROUPS.map((g) => ({ id: g, worth: `group:${g}`, title: t(`groups.${g}`) })),
    };
  }
  const title = t(`levers.${id}.title`);
  return {
    id,
    worth: `family:${id}`,
    title,
    description: t(`levers.${id}.description`),
    rows: module.levers.map((l) => ({
      id: l.id,
      worth: `lever:${l.id}`,
      title: t(l.ui.label),
      description: t(l.ui.hint),
      group: title,
    })),
  };
};

/** The ranking's rows: the diet as one lever, then every module's levers. */
const rankingRows = (groups: readonly Group[]): Row[] =>
  groups.flatMap((g) => (g.id === DIET_GROUP ? [g] : g.rows));

/** A link to another view at its own address, followed in the app without a reload. */
const viewLink = (ctx: ViewContext, state: AppState, view: View, path: string, s?: Scenario) =>
  inAppLink(
    new URL(
      `${path || './'}${s ? queryOf({ ...state, scenario: s, ui: { ...state.ui, view } }, '') : ''}`,
      SITE_ROOT,
    ).href,
    () => {
      if (s) {
        ctx.setScenario(() => s);
      }
      ctx.setUi((u) => ({ ...u, view }));
    },
  );

interface Figures {
  values: ReadonlyMap<WorthId, Worth>;
  horizon: Horizon;
  /** The largest |change| of the rows at the horizon, the bars' full length. */
  largest: number;
  /** The bars' colour: the page's cause's. */
  colour: string;
  ctx: ViewContext;
}

/**
 * A row's bar and figure at the horizon, with both horizons in words for readers and search
 * engines; a hatched bar when the lever adds warming. Empty until its run has finished.
 */
const Figure = ({ f, row }: { f: Figures; row: Row }) => {
  const worth = f.values.get(row.worth);
  if (!worth) {
    return <span className="lever-figure h-5" aria-hidden="true" />;
  }
  const change = -worth[f.horizon];
  const added = change > 0;
  const width = f.largest > 0 ? Math.min(1, Math.abs(change) / f.largest) : 0;
  return (
    <span
      className="lever-figure grid grid-cols-[minmax(0,1fr)_8ch] items-center gap-3"
      data-worth=""
      title={f.ctx.t('worth.title', { value: worthText(f.ctx.locale, change), year: f.horizon })}
      style={{ '--bar-colour': added ? 'var(--danger)' : f.colour } as CSSProperties}
    >
      <Bar width={width} added={added} track="h-2.5 rounded-[4px]" />
      <span
        className={`text-right text-[0.9rem] font-bold tabular-nums ${added ? 'text-danger' : 'text-ink'}`}
        aria-hidden="true"
      >
        {worthText(f.ctx.locale, change)}
      </span>
      <span className="visually-hidden">
        {f.ctx.t('leverPages.worth', {
          v2050: worthText(f.ctx.locale, -worth['2050']),
          v2100: worthText(f.ctx.locale, -worth['2100']),
        })}
      </span>
    </span>
  );
};

const ANIMALS: readonly string[] = ANIMAL_GROUPS;

/** What a row's lever in full means per person, for the levers that have a reading. */
const FullReading = ({ ctx, id, state }: { ctx: ViewContext; id: string; state: AppState }) => {
  const scenario = fullOf(id, state.scenario);
  return ANIMALS.includes(id) ? (
    <GroupReading t={ctx.t} locale={ctx.locale} scenario={scenario} group={id as AnimalGroup} />
  ) : (
    <>
      <AnyReading
        t={ctx.t}
        locale={ctx.locale}
        scenario={scenario}
        ssp={state.options.ssp}
        id={id === DIET_GROUP ? SHIFT_TIMING : id}
      />
      <LeverNeeds
        t={ctx.t}
        locale={ctx.locale}
        scenario={scenario}
        ssp={state.options.ssp}
        now={ctx.currentYear}
        id={id}
      />
    </>
  );
};

const LeverRow = ({
  f,
  row,
  ranked,
  reading,
  more,
}: {
  f: Figures;
  row: Row;
  ranked?: boolean;
  reading?: ReactNode;
  /** What follows the figure: the lever's consequences. */
  more?: ReactNode;
}) => (
  <li
    className={`lever-page-lever grid gap-y-1 py-2.5 ${ranked ? 'items-center gap-x-4 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]' : ''}`}
    data-lever={row.id}
  >
    {ranked ? (
      <span className="text-[0.92rem]">
        <span className="font-bold">{row.title}</span>
        {row.group && <span className="text-muted"> · {row.group}</span>}
      </span>
    ) : (
      <h4 className="m-0 text-[0.95rem] font-bold">{row.title}</h4>
    )}
    {!ranked && row.description && (
      <p className="m-0 text-[0.85rem] text-muted">{row.description}</p>
    )}
    {reading}
    <Figure f={f} row={row} />
    {more}
  </li>
);

const Stat = ({ label, value, accent }: { label: string; value: string; accent: string }) => (
  <div
    className="lever-page-stat grid content-start gap-1 border-0 border-l-4 border-solid pl-3"
    style={{ borderColor: accent }}
  >
    <dt className="text-[0.85rem] text-muted">{label}</dt>
    <dd className="m-0 text-[length:clamp(1.8rem,4vw,2.4rem)] leading-none font-black tracking-[-0.01em] tabular-nums">
      {value}
    </dd>
  </div>
);

/** Whether the element has scrolled up out of sight, under the sticky header where there is one. */
const useScrolledPast = (ref: RefObject<HTMLElement | null>): boolean => {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver !== 'function') {
      return;
    }
    const header = getComputedStyle(document.documentElement).getPropertyValue('--header-h');
    const observer = new IntersectionObserver(
      ([entry]) => setPast(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: `-${header.trim() || '0px'} 0px 0px 0px` },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return past;
};

interface HeadFigure {
  label: string;
  value: string;
  accent: string;
}

/** The header's figures and year switch in one line under the site's header, once scrolled past. */
const StickyFigures = (p: {
  ctx: ViewContext;
  horizon: Horizon;
  figures: HeadFigure[];
  shown: boolean;
  setHorizon: (h: Horizon) => void;
}) => (
  <div
    className="lever-page-bar fixed inset-x-0 top-(--header-h) z-10 border-0 border-b border-solid border-rule bg-surface/95 px-(--gutter) py-1.5 backdrop-blur"
    hidden={!p.shown}
  >
    <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-2.5 gap-y-1 sm:gap-x-5 max-sm:[&_.segmented_div>span:first-child]:hidden max-sm:[&_.segmented_label>span]:px-1.5">
      <HorizonSwitch t={p.ctx.t} horizon={p.horizon} setHorizon={p.setHorizon} name="horizon-bar" />
      {p.figures.map((f) => (
        <span
          key={f.label}
          className="inline-flex items-baseline gap-1.5 text-[0.78rem] whitespace-nowrap sm:text-[0.82rem]"
        >
          <span
            className="inline-block h-2.5 w-2.5 self-center rounded-full max-sm:hidden"
            style={{ background: f.accent }}
            aria-hidden="true"
          />
          <span className="text-muted">{f.label}</span>
          <span className="font-bold tabular-nums">{f.value}</span>
        </span>
      ))}
    </div>
  </div>
);

const CTA =
  'inline-flex min-h-10 items-center rounded-md bg-accent px-4 py-2 font-bold text-accent-ink no-underline hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const H2 = 'm-0 text-[1.25rem] font-bold';

export interface LeverPageProps {
  ctx: ViewContext;
  state: AppState;
  /** The data as loaded so far, a deferred lever file included once it has arrived. */
  data: ModelData;
  topic: LeverPageId;
  /** The figures the pre-rendered page was drawn with, shown until the app's own arrive. */
  seed: LeverSeed | null;
}

/** The page's figures: computed in the background, the bars scaled to the largest shown. */
const useFigures = (
  { ctx, state, data, topic, seed }: LeverPageProps,
  groups: readonly Group[],
) => {
  const jobs = (s: Scenario) => pageJobs(topic, s);
  const { values: computed, current } = useViewWorth(
    ctx,
    state.scenario,
    state.options,
    data,
    jobs,
  );
  const key = seedKey(state.scenario, state.options);
  const values = withSeed(computed, seed, topic, key);
  const horizon = state.ui.horizon;
  const rows = [...rankingRows(groups), ...groups.flatMap((g) => g.rows)];
  const largest = Math.max(0, ...rows.map((r) => Math.abs(values.get(r.worth)?.[horizon] ?? 0)));
  return {
    f: { values, horizon, largest, ctx, colour: `var(--cause-${causeOfPage(topic)})` },
    complete: current && jobs(state.scenario).every((j) => computed.has(j.id)),
    own: { topic, key, values: [...computed] },
  };
};

/**
 * A lever group's own page, for search engines and links: what the group is, the warming each of
 * its levers avoids on its own, ranked, then each group with its levers, and a link to try them
 * all together in Explore.
 */
const LeverPage = (props: LeverPageProps) => {
  const { ctx, state, data, topic } = props;
  const { t, locale, lang } = ctx;
  const horizon = state.ui.horizon;
  const cause = causeOfPage(topic);
  const ids = pageGroups(topic);
  const groups = ids.map((id) => groupOf(t, id));
  const { f, complete, own } = useFigures(props, groups);
  const byHorizon = (r: Row) => f.values.get(r.worth)?.[horizon] ?? -Infinity;
  const ranked = [...rankingRows(groups)].sort((a, b) => byHorizon(b) - byHorizon(a));
  const all = withGroupsAt({ ...BASE_SCENARIO, rampEnd: state.scenario.rampEnd }, ids, 1);
  const together = f.values.get(ALL_JOB);
  const causeName = t(`link.causes.${cause}`);
  const colour = f.colour;
  const setHorizon = (h: Horizon) => ctx.setUi((u) => ({ ...u, horizon: h }));
  const figuresRef = useRef<HTMLDivElement>(null);
  const readings = useMemo(() => readingsOf(data), [data]);
  const scrolledPast = useScrolledPast(figuresRef);
  const causeValue = formatTemperature(
    locale,
    causeSizes(data.climate, state.options, horizon)[cause],
    2,
  );
  const togetherValue = together ? worthText(locale, -together[horizon]) : '…';
  const barFigures: HeadFigure[] = [
    { label: causeName, value: causeValue, accent: colour },
    { label: t('leverPages.barTogether'), value: togetherValue, accent: 'var(--accent)' },
  ];
  const tryAll = (
    <a className={CTA} {...viewLink(ctx, state, 'explore', pagePath('explore', lang), all)}>
      {t(`leverPages.${topic}.tryAll`)}
    </a>
  );
  return (
    <ReadingsContext.Provider value={readings}>
      <article
        className="lever-page mx-auto grid max-w-[1100px] gap-8"
        data-topic={topic}
        data-complete={complete ? '' : undefined}
      >
        <header className="grid items-end gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <p className="m-0 mb-2 text-[0.8rem] font-bold tracking-[0.08em] text-accent uppercase">
              {causeName}
            </p>
            <h1 className="m-0 text-[length:clamp(1.7rem,4vw,2.6rem)] leading-[1.1] font-black">
              {t(`leverPages.${topic}.title`)}
            </h1>
            <p className="m-0 mt-4 text-[1.08rem] leading-relaxed">
              {t(`leverPages.${topic}.lede`)}
            </p>
            <p className="m-0 mt-5">{tryAll}</p>
          </div>
          <div className={`${CARD} lever-page-figures grid gap-5 p-5`} ref={figuresRef}>
            <div className="border-0 border-b border-solid border-rule pb-3">
              <HorizonSwitch t={t} horizon={horizon} setHorizon={setHorizon} />
            </div>
            <dl className="m-0 grid gap-5">
              <Stat
                label={t('leverPages.causes', { cause: causeName, year: horizon })}
                value={causeValue}
                accent={colour}
              />
              <Stat
                label={t('leverPages.together', { year: horizon })}
                value={togetherValue}
                accent="var(--accent)"
              />
            </dl>
          </div>
        </header>
        <StickyFigures
          ctx={ctx}
          horizon={horizon}
          setHorizon={setHorizon}
          figures={barFigures}
          shown={scrolledPast}
        />

        <section className={`${CARD} p-5`} aria-labelledby="lever-ranking">
          <h2 id="lever-ranking" className={H2}>
            {t('leverPages.ranking', { year: horizon })}
          </h2>
          <p className="m-0 mt-2 text-[0.88rem] text-muted">
            {t('worth.legend', { year: horizon })} {t('leverPages.combined')}
          </p>
          <ol className="lever-ranking m-0 mt-2 list-none divide-y divide-rule p-0">
            {ranked.map((r) => (
              <LeverRow key={r.id} f={f} row={r} ranked />
            ))}
          </ol>
        </section>

        <section aria-labelledby="lever-groups">
          <h2 id="lever-groups" className={`${H2} mb-4`}>
            {t('leverPages.levers')}
          </h2>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {groups.map((g) => (
              <section key={g.id} className={`${CARD} lever-page-group p-5`} data-group={g.id}>
                <h3 className="m-0 text-[1.1rem] font-bold">{g.title}</h3>
                {g.description && (
                  <p className="m-0 mt-1.5 text-[0.9rem] text-muted">{g.description}</p>
                )}
                {g.id === DIET_GROUP && <FullReading ctx={ctx} id={g.id} state={state} />}
                <div
                  className="mt-3 rounded-md px-3 py-2"
                  style={{ background: `color-mix(in srgb, ${colour} 14%, var(--surface))` }}
                >
                  <p className="m-0 mb-1 text-[0.8rem] font-bold">{t('leverPages.groupTotal')}</p>
                  <Figure f={f} row={g} />
                </div>
                {g.id === DIET_GROUP && (
                  <LeverConsequences t={t} locale={locale} id={SHIFT_TIMING} />
                )}
                <ul className="m-0 mt-2 list-none divide-y divide-rule p-0">
                  {g.rows.map((r) => (
                    <LeverRow
                      key={r.id}
                      f={f}
                      row={r}
                      reading={<FullReading ctx={ctx} id={r.id} state={state} />}
                      more={<LeverConsequences t={t} locale={locale} id={r.id} />}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>

        <footer className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {tryAll}
          <a {...viewLink(ctx, state, 'methodology', pagePath('methodology', lang))}>
            {t('leverPages.methodology')}
          </a>
        </footer>
        {complete && (
          <script
            type="application/json"
            id={SEED_ID}
            dangerouslySetInnerHTML={{ __html: seedJson(own) }}
          />
        )}
      </article>
    </ReadingsContext.Provider>
  );
};

export default LeverPage;
