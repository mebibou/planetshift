import { useEffect, useState, type MouseEvent } from 'react';
import {
  chosenKey,
  aimOf,
  chosenOf,
  GOAL_LEVERS,
  goalOf,
  goalValueOf,
  holdsOf,
  withHold,
  type Chosen,
  type GoalUi,
} from '../app/goalState';
import type { Horizon } from '../app/url';
import {
  inUse,
  leverName,
  chanceText,
  closestText,
  effortText,
  headlineText,
  shareText,
  goalText,
  sidesOf,
  valueText,
  type Side,
} from '../controls/goalCards';
import { formatPercent } from '../i18n/format';
import type { T } from '../i18n/i18n';
import type { Options, Scenario } from '../model/api';
import type { Ssp } from '../data/types';
import type { ModelClient } from '../model/client';
import { AIM, AIMS, GOAL_KINDS, GOAL_RANGE, type Goal, type GoalKind } from '../model/goals';
import {
  adoptionIn,
  ANSWERS,
  type AnswerKind,
  type GoalAnswer,
  type GoalSearch,
  type Hold,
  type Holds,
} from '../model/goalSearch';
import { Segmented } from './Segmented';
import { Slider } from './Slider';
import { useLatest } from './useLatest';
import { FOLD, FOLD_SUMMARY, HINT, LINK_BUTTON, OUTLINE_BUTTON, SMALL_NOTE } from './classes';
import { Icon } from './Icon';
import { Info } from './Info';
import { AnyReading } from './Readings';
import { ScenarioConsequences } from './Consequences';
import { ScenarioNeeds } from './Needs';

export interface GoalsPanelProps {
  t: T;
  locale: string;
  ui: GoalUi;
  setUi: (change: (u: GoalUi) => GoalUi) => void;
  /** The page's "Results up to" year, which the goal is read at. */
  horizon: Horizon;
  scenario: Scenario;
  setScenario: (change: (s: Scenario) => Scenario) => void;
  options: Options;
  model: ModelClient;
  currentYear: number;
  /** Goes up each time a deferred lever file arrives: a search before it is out of date. */
  dataVersion: number;
  /** Loads every deferred lever file, so the search can use every lever. */
  loadAll: () => void;
  /** Whether the tab is shown: hidden, it keeps its answers and starts no search. */
  active: boolean;
}

type Found = { key: string; goal: Goal; search: GoalSearch | null };

/** What a search depends on: a result for another key is out of date. */
const searchKey = (p: GoalsPanelProps, goal: Goal, holds: Holds): string =>
  JSON.stringify([
    goal,
    holds,
    Object.keys(holds).map((id) => adoptionIn(p.scenario, id)),
    p.scenario.basis,
    p.scenario.replacement,
    p.scenario.where,
    p.options,
    p.dataVersion,
  ]);

/** How long the goal, the horizon and the holds must stay put before a search starts, ms. */
const SETTLE_MS = 500;

/**
 * Searches once the inputs have settled, and again whenever they change, while the tab is shown;
 * hidden, it keeps the last answers and waits. `current` is false from a change until its answers
 * arrive.
 */
const useGoalSearch = (p: GoalsPanelProps, goal: Goal, holds: Holds) => {
  const [found, setFound] = useState<Found | null>(null);
  const key = searchKey(p, goal, holds);
  const latest = useLatest({ p, goal, holds });
  const searching = p.active && found?.key !== key;
  useEffect(() => {
    const timer = searching
      ? setTimeout(() => {
          const { p, goal, holds } = latest.current;
          p.loadAll();
          void p.model
            .goals(goal, holds, p.scenario, p.options, p.currentYear)
            .then((search) => setFound({ key, goal, search }));
        }, SETTLE_MS)
      : undefined;
    return () => clearTimeout(timer);
  }, [key, latest, searching]);
  return { found, current: found?.key === key };
};

/** The goal: its kind, then its slider, a level, a pace or a year. */
const GoalSetting = ({ t, locale, ui, setUi, horizon }: GoalsPanelProps) => {
  const kind = ui.goalKind;
  const range = GOAL_RANGE[kind];
  const label = t(`goals.kinds.${kind}.slider`, { year: horizon });
  return (
    <div className="grid gap-2 border-b border-rule pb-3">
      <Segmented<GoalKind>
        name="goal-kind"
        legend={t('goals.kindLegend')}
        options={GOAL_KINDS.map((k) => ({
          value: k,
          label: t(`goals.kinds.${k}.name`, { year: horizon }),
        }))}
        value={kind}
        info={
          <Info
            label={t('controls.info', { name: t('goals.kindLegend') })}
            text={t('goals.intro')}
          />
        }
        onChange={(k) => setUi((u) => ({ ...u, goalKind: k, goalLevel: '' }))}
      />
      <Slider
        id="goal-level"
        label={label}
        min={range.min}
        max={range.max}
        step={range.step}
        value={goalValueOf(ui, Number(horizon))}
        format={(v) => valueText(t, locale, kind, v)}
        info={
          <Info
            label={t('controls.info', { name: label })}
            text={t(`goals.kinds.${kind}.hint`, { year: horizon })}
          />
        }
        onChange={(v) => setUi((u) => ({ ...u, goalLevel: String(v) }))}
      />
      <Segmented<string>
        name="goal-aim"
        legend={t('goals.aim')}
        options={AIMS.map((a) => ({
          value: String(Math.round(a * 100)),
          label: formatPercent(locale, a),
        }))}
        value={String(Math.round(aimOf(ui) * 100))}
        hidden={kind === 'netZero'}
        compact
        info={
          <Info label={t('controls.info', { name: t('goals.aim') })} text={t('goals.aimHint')} />
        }
        onChange={(a) =>
          setUi((u) => ({ ...u, goalAim: a === String(Math.round(AIM * 100)) ? '' : a }))
        }
      />
    </div>
  );
};

const HOLDS = ['allow', 'lock', 'exclude'] as const;

const HoldRow = ({ t, locale, ui, setUi, scenario, id }: GoalsPanelProps & { id: string }) => {
  const hold = holdsOf(ui)[id] ?? 'allow';
  const name = leverName(t, id);
  return (
    <label className="flex items-center justify-between gap-2 text-[0.85rem]" data-hold={id}>
      <span className="min-w-0">{name}</span>
      <select
        className="max-w-[48%] rounded border border-rule bg-surface px-1 py-0.5 text-[0.82rem]"
        value={hold}
        aria-label={t('goals.holdOf', { name })}
        onChange={(e) => {
          const next = e.target.value as (typeof HOLDS)[number];
          setUi((u) => withHold(u, id, next === 'allow' ? undefined : (next as Hold)));
        }}
      >
        {HOLDS.map((h) => (
          <option key={h} value={h}>
            {t(`goals.hold.${h}`, {
              value: formatPercent(locale, adoptionIn(scenario, id)),
            })}
          </option>
        ))}
      </select>
    </label>
  );
};

/** "All levers", else the counts kept and not used, each only when there is one. */
const holdsSummary = (t: T, holds: Holds): string => {
  const values = Object.values(holds);
  const parts = (
    [
      ['lock', 'goals.holdsKept'],
      ['exclude', 'goals.holdsUnused'],
    ] as const
  )
    .map(([hold, key]) => ({ key, count: values.filter((h) => h === hold).length }))
    .filter((p) => p.count > 0)
    .map((p) => t(p.key, { count: p.count }));
  return parts.length === 0 ? t('goals.holdsAll') : parts.join(', ');
};

const Holding = (p: GoalsPanelProps) => (
  <details className={`${FOLD} -mt-2.5 border-t-0 pt-0`} data-control="goal-holds">
    <summary className={FOLD_SUMMARY}>
      <span>{p.t('goals.holds')}</span>
      <span className={`${SMALL_NOTE} font-normal`}>{holdsSummary(p.t, holdsOf(p.ui))}</span>
    </summary>
    <p className={HINT}>{p.t('goals.holdsHint')}</p>
    <div className="mt-2 grid gap-1.5">
      {GOAL_LEVERS.map((l) => (
        <HoldRow key={l.id} {...p} id={l.id} />
      ))}
    </div>
    {Object.keys(holdsOf(p.ui)).length > 0 && (
      <button
        type="button"
        className={`${LINK_BUTTON} mt-2`}
        data-action="holds-reset"
        onClick={() => p.setUi((u) => ({ ...u, locked: '', without: '' }))}
      >
        {p.t('goals.holdsReset')}
      </button>
    )}
  </details>
);

const SideList = ({
  t,
  locale,
  title,
  side,
  scenario,
  ssp,
}: {
  t: T;
  locale: string;
  title: string;
  side: Side;
  scenario: Scenario;
  ssp: Ssp;
}) => (
  <div className="min-w-0">
    <h4 className="m-0 text-[0.8rem] font-bold">{title}</h4>
    <ul className="m-0 mt-1 grid list-none gap-1.5 p-0 text-[0.8rem]">
      {side.levers.length === 0 && <li className="text-muted">{t('goals.none')}</li>}
      {side.levers.map((l) => (
        <li key={l.id}>
          <span className="flex justify-between gap-2">
            <span className="min-w-0">{leverName(t, l.id)}</span>
            <span className="tabular-nums">{shareText(locale, l.adoption)}</span>
          </span>
          <AnyReading t={t} locale={locale} scenario={scenario} ssp={ssp} id={l.id} />
        </li>
      ))}
    </ul>
  </div>
);

const PastCap = ({ t, a }: { t: T; a: GoalAnswer }) =>
  a.pastCap.length === 0 ? null : (
    <p className={`${HINT} inline-flex items-center gap-1.5 text-ink`} data-note="past-cap">
      {t('goals.pastCap', { count: a.pastCap.length })}
      <Info
        label={t('controls.info', { name: t('goals.pastCapName') })}
        text={t('goals.pastCapHint', {
          names: a.pastCap.map((id) => leverName(t, id)).join(', '),
        })}
      />
    </p>
  );

const AnswerNotes = ({ t, a }: { t: T; a: GoalAnswer }) => (
  <>
    <p className={`${HINT} inline-flex items-center gap-1.5`}>
      {effortText(t, a)}
      <Info
        label={t('controls.info', { name: t('goals.effortName') })}
        text={t('goals.effortHint')}
      />
    </p>
    <PastCap t={t} a={a} />
  </>
);

/** The chance of staying below the goal: a bar filled to it, and its value. */
const ChanceGauge = ({ t, locale, a }: { t: T; locale: string; a: GoalAnswer }) => {
  const label = chanceText(t, locale, a);
  return label === null || a.likelihood === null ? null : (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 text-[0.78rem] tabular-nums text-muted"
      role="img"
      aria-label={label}
      title={label}
      data-chance={a.likelihood.toFixed(2)}
    >
      <span className="block h-1.5 w-12 overflow-hidden rounded-full bg-rule">
        <span
          className={`block h-full rounded-full ${a.met ? 'bg-accent' : 'bg-danger'}`}
          style={{ width: `${Math.round(a.likelihood * 100)}%` }}
        />
      </span>
      {formatPercent(locale, a.likelihood)}
    </span>
  );
};

const BAR = 'block rounded bg-rule motion-safe:animate-pulse';

const Title = ({ t, kind }: { t: T; kind: AnswerKind }) => (
  <h3 className="m-0 inline-flex items-center gap-1.5 text-[0.95rem] font-bold">
    {t(`goals.answers.${kind}.title`)}
    <Info
      label={t('controls.info', { name: t(`goals.answers.${kind}.title`) })}
      text={t(`goals.answers.${kind}.hint`)}
    />
  </h3>
);

/** A card while its answer is searched for: its title, and grey bars where its figures go. */
const SkeletonCard = ({ t, kind }: { t: T; kind: AnswerKind }) => (
  <article
    className="goal-answer-skeleton grid gap-2.5 rounded-lg border border-rule p-3"
    data-answer={kind}
  >
    <div className="flex items-center justify-between gap-2">
      <Title t={t} kind={kind} />
      <span className={`${BAR} h-1.5 w-20`} />
    </div>
    <span className={`${BAR} h-4 w-28`} />
    <span className={`${BAR} h-3 w-24`} />
    <span className={`${BAR} h-3 w-52 max-w-full`} />
    <button
      type="button"
      className={`${OUTLINE_BUTTON} mt-1 justify-center disabled:cursor-default disabled:opacity-70`}
      disabled
    >
      {t('goals.use')}
    </button>
  </article>
);

/** The three cards as skeletons, and a status only screen readers hear. */
const Searching = ({ t }: { t: T }) => (
  <div className="goal-answers grid gap-2.5" aria-busy="true">
    <p className="sr-only" role="status">
      {t('goals.searching')}
    </p>
    {ANSWERS.map((kind) => (
      <SkeletonCard key={kind} t={t} kind={kind} />
    ))}
  </div>
);

const CardHead = ({ p, goal, a }: { p: GoalsPanelProps; goal: Goal; a: GoalAnswer }) => {
  const { t, locale } = p;
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Title t={t} kind={a.kind} />
        <ChanceGauge t={t} locale={locale} a={a} />
      </div>
      <p className={`m-0 text-[0.9rem] font-bold tabular-nums ${a.met ? '' : 'text-danger'}`}>
        {headlineText(t, locale, goal, a)}
      </p>
      {!a.met && <p className="m-0 text-[0.85rem]">{closestText(t, locale, goal, a)}</p>}
    </>
  );
};

/** The levers' count per side, a button that shows or hides them, and the lists when shown. */
const CardLevers = ({
  t,
  locale,
  ssp,
  now,
  a,
  open,
  toggle,
}: {
  t: T;
  locale: string;
  ssp: Ssp;
  now: number;
  a: GoalAnswer;
  open: boolean;
  toggle: () => void;
}) => {
  const sides = sidesOf(a);
  const id = `goal-levers-${a.kind}`;
  return (
    <>
      <button
        type="button"
        className="flex cursor-pointer items-center justify-between gap-2 border-0 bg-transparent p-0 text-left text-[0.85rem] text-accent"
        aria-expanded={open}
        aria-controls={id}
        data-action="answer-levers"
        onClick={toggle}
      >
        {t('goals.split', {
          people: sides.people.levers.length,
          firms: sides.firms.levers.length,
        })}
        <span className={`inline-flex transition-transform ${open ? 'rotate-90' : ''}`}>
          <Icon name="more" size={16} />
        </span>
      </button>
      <div id={id} className="mt-1 grid gap-3" hidden={!open}>
        {(['people', 'firms'] as const).map((side) => (
          <SideList
            key={side}
            t={t}
            locale={locale}
            title={t(`goals.${side}`)}
            side={sides[side]}
            scenario={a.scenario}
            ssp={ssp}
          />
        ))}
        <ScenarioNeeds t={t} locale={locale} scenario={a.scenario} ssp={ssp} now={now} />
        <ScenarioConsequences
          t={t}
          locale={locale}
          ids={[...sides.people.levers, ...sides.firms.levers].map((l) => l.id)}
        />
      </div>
    </>
  );
};

/** A click on the card, outside its buttons and popovers, shows or hides its levers. */
const onCard = (toggle: () => void) => (e: MouseEvent<HTMLElement>) =>
  (e.target as Element).closest('button, a, [popover]') === null && toggle();

const AnswerCard = ({
  p,
  goal,
  a,
  open,
  toggle,
}: {
  p: GoalsPanelProps;
  goal: Goal;
  a: GoalAnswer;
  open: boolean;
  toggle: () => void;
}) => {
  const used = inUse(p.scenario, a, chosenOf(p.ui, p.scenario)?.kind);
  return (
    <article
      className={`goal-answer grid cursor-pointer gap-1.5 rounded-lg border p-3 hover:bg-surface-2 ${a.met ? (open ? 'border-accent' : 'border-rule') : 'border-danger'}`}
      data-answer={a.kind}
      data-met={a.met}
      data-open={open}
      onClick={onCard(toggle)}
    >
      <CardHead p={p} goal={goal} a={a} />
      <AnswerNotes t={p.t} a={a} />
      <CardLevers
        t={p.t}
        locale={p.locale}
        ssp={p.options.ssp}
        now={p.currentYear}
        a={a}
        open={open}
        toggle={toggle}
      />
      <button
        type="button"
        className={`${OUTLINE_BUTTON} mt-1 justify-center hover:bg-accent-soft disabled:cursor-default disabled:opacity-70`}
        data-action="use-answer"
        disabled={used}
        onClick={() => {
          p.setScenario(() => a.scenario);
          p.setUi((u) => ({ ...u, chosen: chosenKey(a.kind, goal, a.scenario) }));
        }}
      >
        {p.t(used ? 'goals.inUse' : 'goals.use')}
      </button>
    </article>
  );
};

/**
 * The goal met already, with no lever or only those kept: one card with what it reaches, as the
 * three answers would all be that same scenario.
 */
const MetCard = ({ p, goal, a }: { p: GoalsPanelProps; goal: Goal; a: GoalAnswer }) => {
  const sides = sidesOf(a);
  const kept = sides.people.levers.length + sides.firms.levers.length > 0;
  return (
    <article className="goal-met grid gap-1.5 rounded-lg border border-rule p-3" data-met="already">
      <h3 className="m-0 text-[0.95rem] font-bold">
        {p.t(kept ? 'goals.metKept' : 'goals.metNone')}
      </h3>
      <p className="m-0 text-[0.9rem] font-bold tabular-nums">
        {headlineText(p.t, p.locale, goal, a)}
      </p>
    </article>
  );
};

const Answers = ({
  p,
  found,
  open,
  setOpen,
}: {
  p: GoalsPanelProps;
  found: Found & { search: GoalSearch };
  open: AnswerKind | null;
  setOpen: (change: (k: AnswerKind | null) => AnswerKind | null) => void;
}) => {
  const { search, goal } = found;
  return (
    <div className="goal-answers grid gap-2.5" aria-busy="false">
      {search.metAlready && search.answers[0] ? (
        <MetCard p={p} goal={goal} a={search.answers[0]} />
      ) : (
        search.answers.map((a) => (
          <AnswerCard
            key={a.kind}
            p={p}
            goal={goal}
            a={a}
            open={open === a.kind}
            toggle={() => setOpen((k) => (k === a.kind ? null : a.kind))}
          />
        ))
      )}
    </div>
  );
};

const Results = ({ p, found, current }: { p: GoalsPanelProps; found: Found; current: boolean }) => {
  const { search } = found;
  const [open, setOpen] = useState<AnswerKind | null>(null);
  return !current ? (
    <Searching t={p.t} />
  ) : search === null || search.answers.length === 0 ? (
    <p className={HINT} role="status">
      {p.t('goals.failed')}
    </p>
  ) : (
    <Answers p={p} found={{ ...found, search }} open={open} setOpen={setOpen} />
  );
};

/** The Goals view: the goal, the levers held, and three answers. */
export const GoalsPanel = (p: GoalsPanelProps) => {
  const goal = goalOf(p.ui, Number(p.horizon));
  const holds = holdsOf(p.ui);
  const { found, current } = useGoalSearch(p, goal, holds);
  return (
    <div className="goals grid gap-[18px]">
      <GoalSetting {...p} />
      <Holding {...p} />
      {found ? <Results p={p} found={found} current={current} /> : <Searching t={p.t} />}
    </div>
  );
};

const ScenarioTitle = ({ t, locale, chosen }: { t: T; locale: string; chosen: Chosen | null }) => (
  <span>
    {chosen
      ? t('goals.chosen', {
          title: t(`goals.answers.${chosen.kind}.title`),
          goal: goalText(t, locale, chosen.goal),
        })
      : t('goals.chosenChanged')}
  </span>
);

/**
 * In the Levers tab, in place of the shared year while levers are on years of their own: the
 * Goals card that set them while the scenario is unchanged, a link back to the Goals tab, and a
 * button that clears the scenario's years and brings the shared year back.
 */
export const ScenarioLine = ({
  t,
  locale,
  ui,
  scenario,
  toGoals,
  clear,
}: {
  t: T;
  locale: string;
  ui: GoalUi;
  scenario: Scenario;
  toGoals: () => void;
  clear: () => void;
}) => (
  <div
    className="grid gap-1.5 rounded-lg bg-accent-soft px-3 py-2 text-[0.85rem]"
    data-note="chosen"
  >
    <ScenarioTitle t={t} locale={locale} chosen={chosenOf(ui, scenario)} />
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <button type="button" className={LINK_BUTTON} onClick={toGoals}>
        {t('goals.backToGoals')}
      </button>
      <span className="inline-flex items-center gap-1.5">
        <button type="button" className={LINK_BUTTON} data-action="clear-scenario" onClick={clear}>
          {t('goals.clear')}
        </button>
        <Info label={t('controls.info', { name: t('goals.clear') })} text={t('goals.clearHint')} />
      </span>
    </span>
  </div>
);
