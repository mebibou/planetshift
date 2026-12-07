import { useState, type ReactNode } from 'react';
import {
  causeSizes,
  PANEL_GROUPS,
  orderKey,
  panelOrder,
  type CauseSection,
} from '../app/panelOrder';
import type { Horizon, PanelView } from '../app/url';
import type { Worth, WorthId } from '../app/worth';
import type { Climate, ModuleCause } from '../data/types';
import { formatTemperature } from '../i18n/format';
import { PANEL_MODULES, type LeverId } from '../levers/registry';
import type { Options } from '../model/api';
import { DietGroup, type PanelProps } from './DietGroup';
import { HorizonSwitch } from './HorizonSwitch';
import { Info } from './Info';
import { LeverGroup } from './LeverGroup';
import { OptionsDialog } from './OptionsDialog';
import { QuickPair } from './QuickPair';
import { Slider } from './Slider';
import { PeopleControl } from './PeopleControl';
import type { PopulationData } from '../levers/population/data';
import { IconTabs } from './IconTabs';
import { MENU_TOGGLE, MenuHead } from './MenuHead';
import { Icon } from './Icon';
import { Steady } from './Steady';
import { HINT, LINK_BUTTON } from './classes';
import { changedOptions } from '../controls/panelModel';
import type { T } from '../i18n/i18n';
import type { InAppLink } from '../app/inAppLink';

interface Ordered {
  order: CauseSection[];
  /** The key the order was last settled for, once every figure was known; null before. */
  settledFor: string | null;
  values: ReadonlyMap<WorthId, Worth>;
  key: string;
}

/** Whether every group's figure is known, computed with the current data. */
const allKnown = (values: ReadonlyMap<WorthId, Worth>, current: boolean): boolean =>
  current && PANEL_GROUPS.every((g) => values.has(g.worth));

/** The order once the figures or the key change: kept while settled for this key. */
const nextOrder = (
  ordered: Ordered,
  sizes: Record<ModuleCause, number>,
  values: ReadonlyMap<WorthId, Worth>,
  horizon: Horizon,
  key: string,
  current: boolean,
): Ordered => {
  const known = allKnown(values, current);
  const settled = ordered.settledFor === key || (!known && ordered.settledFor !== null);
  return {
    order: settled
      ? ordered.order
      : panelOrder(PANEL_GROUPS, sizes, (w) => (known ? values.get(w)?.[horizon] : undefined)),
    settledFor: !settled && known ? key : ordered.settledFor,
    values,
    key,
  };
};

/**
 * The groups under their causes, biggest first. The order moves once every group's worth is
 * known for the current options, horizon and data, and only then: a slider never reorders it.
 */
const usePanelOrder = (
  sizes: Record<ModuleCause, number>,
  values: ReadonlyMap<WorthId, Worth>,
  horizon: Horizon,
  key: string,
  current: boolean,
): CauseSection[] => {
  const [ordered, setOrdered] = useState<Ordered>(() => ({
    order: panelOrder(PANEL_GROUPS, sizes, () => undefined),
    settledFor: null,
    values,
    key,
  }));
  if (ordered.values !== values || ordered.key !== key) {
    setOrdered(nextOrder(ordered, sizes, values, horizon, key, current));
  }
  return ordered.order;
};

export interface SidePanelProps extends PanelProps {
  options: Options;
  horizon: Horizon;
  rampEnd: number;
  currentYear: number;
  climate: Climate;
  values: ReadonlyMap<WorthId, Worth>;
  /** Whether `values` were computed with the current data, not before a deferred file arrived. */
  worthCurrent: boolean;
  /** Goes up each time a deferred lever file arrives. */
  dataVersion: number;
  available: (id: LeverId) => boolean;
  /** The UN's projections, which mark the people-on-Earth control. */
  population?: PopulationData;
  setOptions: (change: (o: Options) => Options) => void;
  setHorizon: (horizon: Horizon) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The link to a cause's lever page, if it has one. */
  causePage?: (cause: ModuleCause) => InAppLink | undefined;
  view: PanelView;
  setView: (view: PanelView) => void;
  /** The Goals view's content. */
  goals: ReactNode;
}

/**
 * The year every lever, the diet included, is fully in place: they ramp in linearly from the
 * current year to it. At the top of the panel, as it applies to all of them, except the levers a
 * scenario gives their own timing, which a note counts and a button sets back to this year.
 */
const Timing = ({ t, scenario, setScenario, currentYear }: SidePanelProps) => (
  <div className="timing" data-control="timing">
    <Slider
      id="rampEnd"
      label={t('controls.rampEnd')}
      min={Math.min(currentYear + 1, 2050)}
      max={2050}
      step={1}
      value={scenario.rampEnd}
      format={String}
      marks={[2030, 2035, 2040, 2050]
        .filter((y) => y > currentYear)
        .map((y) => ({ value: y, label: String(y) }))}
      info={
        <Info
          label={t('controls.info', { name: t('controls.rampEnd') })}
          text={t('controls.rampHint')}
        />
      }
      onChange={(rampEnd) => setScenario((s) => ({ ...s, rampEnd }))}
    />
    <TimedNote t={t} scenario={scenario} setScenario={setScenario} />
  </div>
);

const TimedNote = ({
  t,
  scenario,
  setScenario,
}: Pick<PanelProps, 't' | 'scenario' | 'setScenario'>) => {
  const count = Object.keys(scenario.timing ?? {}).length;
  return count === 0 ? null : (
    <>
      <p className={HINT}>{t('controls.timed', { count })}</p>
      <button
        type="button"
        className={LINK_BUTTON}
        onClick={() => setScenario((s) => ({ ...s, timing: undefined }))}
      >
        {t('controls.timedReset')}
      </button>
    </>
  );
};

const Cause = ({
  props,
  cause,
  ids,
  size,
}: {
  props: SidePanelProps;
  cause: ModuleCause;
  ids: string[];
  size: number;
}) => {
  const { t, locale, horizon, scenario, setScenario } = props;
  const name = t(`link.causes.${cause}`);
  const page = props.causePage?.(cause);
  return (
    <section className="cause-section mt-2.5" data-cause={cause} aria-label={name}>
      <div className="cause-head flex items-start justify-between gap-2">
        <h3 className="cause-heading m-0 mb-0.5 flex min-w-0 flex-auto flex-wrap items-center gap-x-2 gap-y-1 text-[0.85rem] font-bold">
          <span className={`key key-cause-${cause}`} aria-hidden="true" />
          {page ? (
            <a
              {...page}
              className="cause-page min-w-0 flex-[1_1_0] text-ink no-underline hover:text-accent hover:underline"
              title={t('levers.causePage', { name })}
            >
              {name}
            </a>
          ) : (
            <span className="min-w-0 flex-[1_1_0]">{name}</span>
          )}
          <span className="cause-meta basis-full text-[0.78rem] font-normal text-muted">
            {t('levers.causeWarming', { value: formatTemperature(locale, size, 2), year: horizon })}
          </span>
        </h3>
        {ids.length > 0 && (
          <QuickPair
            ids={ids}
            scope={`cause-${cause}`}
            locale={locale}
            scenario={scenario}
            name={(value) => t('quick.cause', { name, value })}
            setScenario={setScenario}
            className="-mt-0.5"
          />
        )}
      </div>
      <div className="cause-groups">
        {ids.map((id) => {
          const module = PANEL_MODULES.find((m) => m.id === id);
          return module ? (
            <LeverGroup key={id} {...props} module={module} available={props.available} />
          ) : (
            <DietGroup key={id} {...props} />
          );
        })}
      </div>
    </section>
  );
};

/** The panel's two views: the levers moved by hand, or a goal the search reaches. */
const PanelTabs = ({
  t,
  view,
  setView,
}: {
  t: T;
  view: PanelView;
  setView: (v: PanelView) => void;
}) => (
  <IconTabs<PanelView>
    wide
    label={t('panel.label')}
    prefix="panel"
    tabs={[
      { value: 'levers', icon: 'levers', label: <Steady text={t('panel.levers')} /> },
      { value: 'goals', icon: 'goals', label: <Steady text={t('panel.goals')} /> },
    ]}
    value={view}
    onChange={setView}
  />
);

/**
 * The cog beside the panel's heading, drawn as the collapse button beside it: it opens the method
 * options in a dialog and counts those changed from their defaults.
 */
const OptionsButton = ({ t, options, onOpen }: { t: T; options: Options; onOpen: () => void }) => {
  const count = changedOptions(options);
  const label = count > 0 ? t('options.titleChanged', { count }) : t('options.title');
  return (
    <button
      type="button"
      id="panel-options-button"
      className={`${MENU_TOGGLE} relative border-transparent bg-transparent`}
      aria-haspopup="dialog"
      aria-label={label}
      title={label}
      onClick={onOpen}
    >
      <Icon name="options" />
      {count > 0 && (
        <span
          className="options-count absolute -top-1 -right-1 rounded-full bg-accent px-1.5 text-[0.7rem] leading-[1.4] font-bold text-accent-ink"
          aria-hidden="true"
        >
          {count}
        </span>
      )}
    </button>
  );
};

/** The panel beside the charts: when levers are in place, the levers by cause, the options. */
export const SidePanel = (props: SidePanelProps) => {
  const { t, locale, options, horizon, scenario, setScenario, climate, values } = props;
  const { view, setView } = props;
  const [optionsOpen, setOptionsOpen] = useState(false);
  const sizes = causeSizes(climate, options, horizon);
  const order = usePanelOrder(
    sizes,
    values,
    horizon,
    orderKey(options, horizon, props.dataVersion),
    props.worthCurrent,
  );
  return (
    <aside
      className={`panel lg:[grid-area:panel] sticky top-[calc(var(--header-h)+20px)] grid max-h-[calc(100dvh-var(--header-h)-32px)] gap-3 overflow-y-auto rounded-card border border-rule bg-surface p-4 max-lg:static max-lg:max-h-none ${props.open ? '' : 'lg:p-1.5'}`}
      aria-label={t('explore.panel')}
    >
      <MenuHead
        t={t}
        id="panel"
        open={props.open}
        setOpen={props.setOpen}
        controls="panel-content"
        side="left"
        rail="lg:hidden"
        actions={<OptionsButton t={t} options={options} onOpen={() => setOptionsOpen(true)} />}
        title={
          <h2 className="panel-heading m-0 text-[0.78rem] tracking-[0.06em] text-muted uppercase">
            {t('explore.panel')}
          </h2>
        }
      />
      <div className={`panel-horizon ${props.open ? '' : 'lg:hidden'}`}>
        <HorizonSwitch t={t} horizon={horizon} setHorizon={props.setHorizon} />
      </div>
      <div id="panel-content" className="grid gap-[18px]" hidden={!props.open}>
        <PanelTabs t={t} view={view} setView={setView} />
        <div
          role="tabpanel"
          id="panel-panel-levers"
          aria-labelledby="panel-tab-levers"
          hidden={view !== 'levers'}
          className="grid gap-[18px]"
        >
          <div className="time-settings grid gap-3.5 border-b border-rule pb-3">
            <Timing {...props} />
          </div>
          {props.population && (
            <PeopleControl
              t={t}
              locale={locale}
              options={options}
              population={props.population}
              year={scenario.rampEnd}
              setOptions={props.setOptions}
            />
          )}
          <section className="levers grid gap-0" aria-labelledby="levers-title">
            <div className="levers-head mt-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <h2
                  id="levers-title"
                  className="panel-heading m-0 text-[0.78rem] tracking-[0.06em] text-muted uppercase"
                >
                  {t('levers.title')}
                </h2>
                <Info
                  label={t('controls.info', { name: t('levers.title') })}
                  text={[t('levers.intro'), t('worth.legend', { year: horizon })]}
                />
              </span>
              <span className="quick-all inline-flex items-center gap-1.5">
                <span className="quick-label text-[0.72rem] text-muted" aria-hidden="true">
                  {t('quick.allLabel')}
                </span>
                <QuickPair
                  ids={PANEL_GROUPS.map((g) => g.id)}
                  scope="all"
                  locale={locale}
                  scenario={scenario}
                  name={(value) => t('quick.all', { value })}
                  setScenario={setScenario}
                />
              </span>
            </div>
            <div className="cause-sections">
              {order.map(({ cause, groups }) => (
                <Cause key={cause} props={props} cause={cause} ids={groups} size={sizes[cause]} />
              ))}
            </div>
          </section>
        </div>
        <div
          role="tabpanel"
          id="panel-panel-goals"
          aria-labelledby="panel-tab-goals"
          hidden={view !== 'goals'}
        >
          {view === 'goals' && props.goals}
        </div>
      </div>
      {optionsOpen && (
        <OptionsDialog
          t={t}
          options={options}
          setOptions={props.setOptions}
          onClose={() => setOptionsOpen(false)}
        />
      )}
    </aside>
  );
};
