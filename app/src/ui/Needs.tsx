import { useContext } from 'react';
import { leverNeeds, scenarioNeeds, type Need } from '../controls/needs';
import type { Ssp } from '../data/types';
import { formatArea, formatMass, formatSignificant } from '../i18n/format';
import type { T } from '../i18n/i18n';
import type { Scenario } from '../model/api';
import { HINT_TEXT } from './classes';
import { ReadingsContext } from './Readings';

const MILLION = 1e6;

/**
 * A count, two significant digits, in words from a million (1.7 billion, 650 million); French
 * puts "de" between such a word and the noun ("650 millions de voitures").
 */
const formatCount = (locale: string, n: number): string =>
  n >= MILLION
    ? `${new Intl.NumberFormat(locale, {
        notation: 'compact',
        compactDisplay: 'long',
        maximumSignificantDigits: 2,
      }).format(n)}${locale.startsWith('fr') ? ' de' : ''}`
    : formatSignificant(locale, n, 2);

type Texts = (t: T, locale: string, need: never) => string[];

const TEXTS: Record<Need['kind'], Texts> = {
  electricCars: (t, locale, n: Extract<Need, { kind: 'electricCars' }>) => [
    t('needs.electricCars', {
      cars: formatCount(locale, n.cars),
      year: n.year,
      lithium: formatMass(locale, n.lithiumKg),
      copper: formatMass(locale, n.copperKg),
    }),
    ...(n.retiredPerYear > 0
      ? [t('needs.retired', { cars: formatCount(locale, n.retiredPerYear) })]
      : []),
  ],
  renewableElectricity: (t, locale, n: Extract<Need, { kind: 'renewableElectricity' }>) => [
    t('needs.renewableElectricity', {
      twh: formatSignificant(locale, n.twh, 2),
      year: n.year,
      solar: formatArea(locale, n.solarHa),
      wind: formatArea(locale, n.windHa),
      footprint: formatArea(locale, n.windFootprintHa),
      copper: formatMass(locale, n.copperKg),
    }),
  ],
  cleanHeating: (t, locale, n: Extract<Need, { kind: 'cleanHeating' }>) => [
    t('needs.cleanHeating', { pumps: formatCount(locale, n.heatPumps), year: n.year }),
  ],
};

/** The sentences that say what a need is. */
export const needTexts = (t: T, locale: string, need: Need): string[] =>
  TEXTS[need.kind](t, locale, need as never);

const Lines = ({ t, locale, needs }: { t: T; locale: string; needs: readonly Need[] }) => (
  <>
    {needs.flatMap((n) =>
      needTexts(t, locale, n).map((text) => (
        <p key={text} className={`${HINT_TEXT} m-0`} data-need={n.kind}>
          {text}
        </p>
      )),
    )}
  </>
);

interface NeedsProps {
  t: T;
  locale: string;
  scenario: Scenario;
  ssp: Ssp | undefined;
  now: number;
}

/** What one lever needs, in the year it is in full, under its reading. */
export const LeverNeeds = ({ id, ...p }: NeedsProps & { id: string }) => {
  const readings = useContext(ReadingsContext);
  const need = readings && p.ssp ? leverNeeds(readings.needs, p.scenario, p.ssp, p.now, id) : null;
  return need ? <Lines t={p.t} locale={p.locale} needs={[need]} /> : null;
};

/** What a scenario's levers need together, under a heading; nothing when none is sized. */
export const ScenarioNeeds = (p: NeedsProps) => {
  const readings = useContext(ReadingsContext);
  const needs = readings && p.ssp ? scenarioNeeds(readings.needs, p.scenario, p.ssp, p.now) : [];
  return needs.length > 0 ? (
    <div className="min-w-0" data-needs>
      <h4 className="m-0 text-[0.8rem] font-bold">{p.t('needs.title')}</h4>
      <div className="mt-1 grid gap-1">
        <Lines t={p.t} locale={p.locale} needs={needs} />
      </div>
    </div>
  ) : null;
};
