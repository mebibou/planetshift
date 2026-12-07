import { DIET_GROUP } from '../controls/adoption';
import { dietMeta, withGroupShift, withShift } from '../controls/panelModel';
import { ANIMAL_GROUPS } from '../data/types';
import { formatPercent } from '../i18n/format';
import type { T } from '../i18n/i18n';
import {
  SHIFT_TIMING,
  type Basis,
  type Replacement,
  type Scenario,
  type Where,
} from '../model/api';
import { Group } from './Group';
import { Info } from './Info';
import { QuickPair } from './QuickPair';
import { Segmented } from './Segmented';
import { Slider } from './Slider';
import { WorthPill } from './Worth';
import { OwnYear } from './OwnYear';
import { DietReading, GroupReading } from './Readings';
import { HINT, LEVER, LEVER_FOOT, LINK_BUTTON, SUBFOLD, SUBFOLD_SUMMARY } from './classes';

export interface PanelProps {
  t: T;
  locale: string;
  scenario: Scenario;
  setScenario: (change: (s: Scenario) => Scenario) => void;
}

const MAIN_MARKS = [0, 10, 25, 50, 75, 100];

const pct = (locale: string) => (v: number) => formatPercent(locale, v / 100);

/** One of the diet's switches: its legend, values and note from `controls.<field>` texts. */
const choice = <V extends string>(t: T, field: string, values: readonly V[]) => ({
  name: field,
  legend: t(`controls.${field}.label`),
  options: values.map((v) => ({ value: v, label: t(`controls.${field}.${v}`) })),
  info: (
    <Info
      label={t('controls.info', { name: t(`controls.${field}.label`) })}
      text={t(`controls.${field}.hint`)}
    />
  ),
});

/** The animal foods set apart from the main shift, each with its own slider. */
const FoodShifts = ({ t, locale, scenario, setScenario }: PanelProps) => (
  <details className={SUBFOLD} data-fold="advanced">
    <summary className={SUBFOLD_SUMMARY}>{t('controls.advanced')}</summary>
    <p className={HINT}>{t('controls.groupsHint')}</p>
    {ANIMAL_GROUPS.map((g) => (
      <div className={LEVER} key={g}>
        <Slider
          id={`group-${g}`}
          label={t(`groups.${g}`)}
          min={0}
          max={100}
          step={1}
          value={Math.round((scenario.groupShifts[g] ?? scenario.shift) * 100)}
          format={pct(locale)}
          info={
            <Info
              label={t('controls.info', { name: t(`groups.${g}`) })}
              text={t(`controls.groupHints.${g}`)}
            />
          }
          onChange={(v) => setScenario((s) => withGroupShift(s, g, v / 100))}
        />
        <div className={LEVER_FOOT}>
          <WorthPill id={`group:${g}`} />
        </div>
        <GroupReading t={t} locale={locale} scenario={scenario} group={g} />
      </div>
    ))}
    <button
      type="button"
      className={LINK_BUTTON}
      onClick={() => setScenario((s) => ({ ...s, groupShifts: {} }))}
    >
      {t('controls.groupsReset')}
    </button>
  </details>
);

/**
 * The Diet group, a lever group like the others, closed at first: the main shift, then kept
 * equal, replacement, where and the per-group shifts.
 */
export const DietGroup = (props: PanelProps) => {
  const { t, locale, scenario, setScenario } = props;
  const meta = dietMeta(scenario);
  const set =
    <K extends keyof Scenario>(key: K) =>
    (v: Scenario[K]) =>
      setScenario((s) => ({ ...s, [key]: v }));
  return (
    <Group
      id={DIET_GROUP}
      title={t('diet.title')}
      meta={t(meta.key, {
        share: formatPercent(locale, meta.params.share),
        year: meta.params.year,
      })}
      worth="diet"
      quick={
        <QuickPair
          ids={[DIET_GROUP]}
          scope={DIET_GROUP}
          locale={locale}
          scenario={scenario}
          name={(value) => t('quick.group', { name: t('diet.title'), value })}
          setScenario={setScenario}
        />
      }
    >
      <p className={HINT}>{t('diet.description')}</p>
      <Slider
        id="shift"
        label={t('controls.shift')}
        min={0}
        max={100}
        step={1}
        value={Math.round(scenario.shift * 100)}
        format={pct(locale)}
        marks={MAIN_MARKS.map((v) => ({ value: v, label: pct(locale)(v) }))}
        info={
          <Info
            label={t('controls.info', { name: t('controls.shift') })}
            text={t('controls.shiftHint')}
          />
        }
        onChange={(v) => setScenario((s) => withShift(s, v / 100))}
      />
      <DietReading t={t} locale={locale} scenario={scenario} />
      <OwnYear t={t} scenario={scenario} id={SHIFT_TIMING} />
      <Segmented<Basis>
        {...choice(t, 'basis', ['protein', 'kcal'] as const)}
        value={scenario.basis}
        onChange={set('basis')}
      />
      <Segmented<Replacement>
        {...choice(t, 'replacement', ['current', 'legumes', 'plantMilk'] as const)}
        value={scenario.replacement}
        onChange={set('replacement')}
      />
      <Segmented<Where>
        {...choice(t, 'where', ['world', 'highIncome'] as const)}
        value={scenario.where}
        onChange={set('where')}
      />
      <FoodShifts {...props} />
    </Group>
  );
};
