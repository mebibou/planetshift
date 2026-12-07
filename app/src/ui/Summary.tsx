import { useEffect, useId, useState } from 'react';
import { Bar as SharedBar } from './Bar';
import { milestones } from '../app/milestones';
import {
  GAS_STAT,
  LIVE_DELAY_MS,
  netZeroLines,
  netZeroNote,
  parisLines,
  summaryNote,
  summaryStats,
  type Stat,
} from '../app/summary';
import { causeGroups, OTHER_FOODS, type FamilyRow, type PerCapita } from '../app/summaryModel';
import type { Horizon } from '../app/url';
import { formatTemperature } from '../i18n/format';
import type { T } from '../i18n/i18n';
import { familyLabel, foodLabel } from '../levers/registry';
import type { Mammals, Species } from '../data/types';
import type { Options, ScenarioResult } from '../model/api';
import type { WorldNet } from '../model/netZero';
import { MenuHead } from './MenuHead';

export interface SummaryProps {
  t: T;
  locale: string;
  currentYear: number;
  result: ScenarioResult | null;
  perCapita: PerCapita | null;
  completeYear: number;
  horizon: Horizon;
  options: Options;
  /** The world's wild mammals, for the farmed mammals' figure. */
  wild?: Mammals['wild'] | undefined;
  /** Species committed per hectare and the ocean's fish, for their figures. */
  species?: Species | undefined;
  open: boolean;
  setOpen: (open: boolean) => void;
}

const STAT = {
  plain: {
    item: '',
    label: 'text-[0.8rem] text-muted',
    value: 'text-[1.3rem] font-bold',
  },
  hero: {
    item: 'col-span-2 border-l-4 border-l-[var(--series-scenario)] pl-3 max-xs:col-[1/-1] xl:col-[1/-1]',
    label: 'text-[0.9rem] font-bold text-ink',
    value: 'text-[length:clamp(2rem,4vw,2.8rem)] leading-[1.05] font-black',
  },
};
const DETAIL = 'stat-detail text-[0.78rem] text-muted';
const STATS =
  'summary-stats m-0 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-x-5 gap-y-3.5 xl:grid-cols-2 xl:[&>*:not(.stat-protein):not(.stat-kcal)]:col-span-2';
const GAS_STATS = 'gas-stats m-0 grid grid-cols-2 gap-x-5 gap-y-3.5';
const GAS_YEAR = 'gas-year m-0 mb-1.5 text-[0.8rem] font-bold text-muted';
const TITLE = 'breakdown-title m-0 mb-2 text-[0.9rem] font-bold';
const ROW = 'breakdown-row grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-0.5 text-[0.82rem]';
const VALUE = 'breakdown-value font-bold tabular-nums';
/** A family's toggle for its foods, a disclosure like the panel's groups. */
const TOGGLE =
  'breakdown-label breakdown-toggle chevron inline-flex cursor-pointer items-center gap-1 justify-self-start border-0 bg-transparent p-0 text-left text-inherit [font:inherit] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
/** A family's foods, inset under it as the animal foods are under the diet in the panel. */
const FOODS =
  'breakdown-foods col-[1/-1] m-0 mt-1 grid list-none gap-1 border-0 border-l-2 border-solid border-rule py-0.5 pr-0 pl-3 text-[0.78rem]';

const StatItem = ({ label, value, detail, className }: Stat) => {
  const s = STAT[className === 'stat-hero' ? 'hero' : 'plain'];
  return (
    <div className={`stat grid content-start gap-0.5 ${className ?? ''} ${s.item}`}>
      <dt className={s.label}>{label}</dt>
      <dd className="m-0 grid">
        <span className={`stat-value tracking-[-0.01em] tabular-nums ${s.value}`}>{value}</span>
        {detail && <span className={DETAIL}>{detail}</span>}
      </dd>
    </div>
  );
};

const Bar = (p: { width: number; added: boolean; faint?: boolean }) => (
  <SharedBar {...p} track="breakdown-track col-[1/-1] h-1.5 rounded-[3px]" bar="breakdown-bar" />
);

/** A family's row, and, behind a toggle on it, closed at first, its foods when it is split by food. */
const FamilyItem = ({
  t,
  row,
  valueText,
}: {
  t: T;
  row: FamilyRow;
  valueText: (v: number) => string;
}) => {
  const [open, setOpen] = useState(false);
  const id = useId();
  const label = t(familyLabel(row.family));
  return (
    <li className={ROW} data-family={row.family}>
      {row.foods.length > 0 ? (
        <button
          type="button"
          className={TOGGLE}
          aria-expanded={open}
          aria-controls={id}
          aria-label={t('summary.byFood.label', { group: label })}
          onClick={() => setOpen((o) => !o)}
        >
          {label}
        </button>
      ) : (
        <span className="breakdown-label">{label}</span>
      )}
      <span className={VALUE}>{valueText(row.value)}</span>
      <Bar width={row.width} added={row.value < 0} faint />
      {row.foods.length > 0 && (
        <ul
          className={FOODS}
          id={id}
          hidden={!open}
          aria-label={t('summary.byFood.label', { group: label })}
        >
          {row.foods.map((food) => (
            <li key={food.food} className={ROW} data-food={food.food}>
              <span className="breakdown-label">
                {food.food === OTHER_FOODS
                  ? t('summary.byFood.other')
                  : t(foodLabel(row.family, food.food))}
              </span>
              <span className={VALUE}>{valueText(food.value)}</span>
              <Bar width={food.width} added={food.value < 0} faint />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
};

/** The warming each cause and each family of levers avoids by the horizon. */
const Breakdown = ({ t, locale, result, horizon }: SummaryProps & { result: ScenarioResult }) => {
  const s = result.summary;
  const groups = causeGroups(
    horizon === '2100' ? s.byFamilyCause.avoidedWarming2100 : s.byFamilyCause.avoidedWarming2050,
    horizon === '2100' ? s.byFood.avoidedWarming2100 : s.byFood.avoidedWarming2050,
  );
  const valueText = (v: number) =>
    v < 0
      ? t('summary.byFamily.added', { value: formatTemperature(locale, -v, 3) })
      : formatTemperature(locale, v, 3);
  return (
    <div className="lever-breakdown mt-4 border-t border-rule pt-3" hidden={groups.length === 0}>
      <h3 className={TITLE}>{t('summary.byFamily.title', { year: horizon })}</h3>
      <ul className="breakdown-list m-0 mb-1.5 grid list-none gap-1.5 p-0">
        {groups.map((g) => (
          <li
            key={g.cause}
            className={`breakdown-cause cause-row-${g.cause} grid gap-1`}
            data-cause={g.cause}
          >
            <div className={`${ROW} breakdown-head`}>
              <span className="breakdown-label inline-flex items-center gap-1.5 font-bold">
                <span className={`key key-cause-${g.cause}`} aria-hidden="true" />
                {t(`link.causes.${g.cause}`)}
              </span>
              <span className={VALUE}>{valueText(g.value)}</span>
              <Bar width={g.width} added={g.value < 0} />
            </div>
            <ul className="breakdown-families m-0 grid list-none gap-1 py-0 pr-0 pl-4">
              {g.rows.map((r) => (
                <FamilyItem key={r.family} t={t} row={r} valueText={valueText} />
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className={DETAIL}>{t('summary.byFamily.note')}</p>
    </div>
  );
};

/** What the live region says, once the page has been quiet, so a slider drag is read once. */
const useLive = (text: string): string => {
  const [said, setSaid] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setSaid(text), LIVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);
  return said;
};

type Shown = SummaryProps & { result: ScenarioResult; perCapita: PerCapita };

/** The figures: the emissions ones together under the year the levers are in full. */
const Stats = ({ t, completeYear, stats }: { t: T; completeYear: number; stats: Stat[] }) => {
  const gas = stats.filter((s) => s.className === GAS_STAT);
  const first = stats.slice(0, stats.indexOf(gas[0] as Stat));
  const rest = stats.filter((s) => s.className !== GAS_STAT && !first.includes(s));
  const items = (list: Stat[]) => list.map((s) => <StatItem key={s.label} {...s} />);
  return (
    <div className="grid gap-y-3.5">
      <dl className={STATS}>{items(first)}</dl>
      {gas.length > 0 && (
        <div>
          <p className={GAS_YEAR}>{t('summary.gasYear', { year: completeYear })}</p>
          <dl className={GAS_STATS}>{items(gas)}</dl>
        </div>
      )}
      <dl className={STATS}>{items(rest)}</dl>
    </div>
  );
};

/** When the world's net emissions reach zero, without and with the levers. */
const NetZero = ({ t, net, end }: { t: T; net: WorldNet; end: number }) => {
  const note = netZeroNote(net, t);
  return (
    <div className="net-zero-summary mt-4 border-t border-rule pt-3">
      <h3 className={TITLE}>{t('netZero.title')}</h3>
      <ul className="net-zero-list m-0 grid gap-1 py-0 pr-0 pl-[1.1em] text-[0.82rem]">
        {netZeroLines(net, end, t).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {note && <p className={`net-zero-note m-0 mt-1.5 ${DETAIL}`}>{note}</p>}
    </div>
  );
};

/** The figures, the Paris Agreement's levels, the breakdown and the note, from a result. */
const Body = (props: Shown) => {
  const {
    t,
    locale,
    currentYear,
    result,
    perCapita,
    completeYear,
    horizon,
    options,
    wild,
    species,
  } = props;
  return (
    <>
      <Stats
        t={t}
        completeYear={completeYear}
        stats={summaryStats(
          t,
          locale,
          result,
          perCapita,
          completeYear,
          horizon,
          options,
          wild,
          species,
        )}
      />
      <div className="milestones-summary mt-4 border-t border-rule pt-3">
        <h3 className={TITLE}>{t('milestones.title')}</h3>
        <ul className="milestone-list m-0 grid gap-1 py-0 pr-0 pl-[1.1em] text-[0.82rem]">
          {parisLines(milestones(result.temperature, currentYear), t, locale).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      {result.worldNet && <NetZero t={t} net={result.worldNet} end={result.years.at(-1) ?? 2100} />}
      <Breakdown {...props} />
      <p className="summary-note m-0 mt-3 text-[0.8rem] text-muted">{summaryNote(t, result)}</p>
    </>
  );
};

const liveText = (props: SummaryProps): string => {
  const w =
    props.result?.summary[props.horizon === '2100' ? 'avoidedWarming2100' : 'avoidedWarming2050'];
  return w
    ? props.t('summary.live', {
        year: props.horizon,
        value: formatTemperature(props.locale, w.median, 3),
      })
    : '';
};

/** Avoided emissions by gas and as CO₂e, protein and kcal kept, avoided warming by the horizon. */
export const Summary = (props: SummaryProps) => {
  const { t, result, perCapita } = props;
  const live = useLive(liveText(props));
  return (
    <section
      className={`summary rounded-card border border-rule bg-surface p-4 lg:[grid-area:summary] xl:sticky xl:top-[calc(var(--header-h)+20px)] xl:max-h-[calc(100dvh-var(--header-h)-32px)] xl:overflow-y-auto ${props.open ? '' : 'xl:p-1.5'}`}
      aria-labelledby="summary-title"
    >
      <MenuHead
        t={t}
        id="summary"
        open={props.open}
        setOpen={props.setOpen}
        controls="summary-content"
        side="right"
        rail="xl:hidden"
        reverse="xl:flex-row-reverse"
        title={
          <h2
            id="summary-title"
            className="m-0 text-[0.78rem] tracking-[0.06em] text-muted uppercase"
          >
            {t('summary.title')}
          </h2>
        }
      />
      <p className="visually-hidden" role="status">
        {live}
      </p>
      <div id="summary-content" className="mt-3" hidden={!props.open}>
        {result && perCapita ? (
          <Body {...props} result={result} perCapita={perCapita} />
        ) : (
          <dl className={STATS} />
        )}
      </div>
    </section>
  );
};
