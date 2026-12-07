import { createContext, useContext } from 'react';
import { dietKgLess, wasteKgLess, type Readings } from '../controls/readings';
import { formatNumber } from '../i18n/format';
import type { T } from '../i18n/i18n';
import type { AnimalGroup } from '../data/types';
import type { Scenario } from '../model/api';
import { sum } from '../model/util';
import { HINT_TEXT } from './classes';

export const ReadingsContext = createContext<Readings | null>(null);

const MEAT: readonly AnimalGroup[] = ['ruminantMeat', 'pigMeat', 'poultryMeat'];

const Line = ({ text }: { text: string }) => (
  <p className={`${HINT_TEXT} m-0`} data-reading>
    {text}
  </p>
);

const SHOWN = 0.05;
const kgText = (locale: string, kg: number): string => formatNumber(locale, kg, kg < 10 ? 1 : 0);

/** The diet's shift as kg of animal food less per person a year, and the meat among them. */
export const DietReading = ({
  t,
  locale,
  scenario,
}: {
  t: T;
  locale: string;
  scenario: Scenario;
}) => {
  const readings = useContext(ReadingsContext);
  const less = readings ? dietKgLess(readings, scenario) : null;
  const total = less ? sum(Object.values(less)) : 0;
  return less && total >= SHOWN ? (
    <Line
      text={t(scenario.where === 'highIncome' ? 'readings.dietHighIncome' : 'readings.diet', {
        kg: kgText(locale, total),
        meat: kgText(locale, sum(MEAT.map((g) => less[g]))),
      })}
    />
  ) : null;
};

/** One animal food's shift as kg less per person a year. */
export const GroupReading = ({
  t,
  locale,
  scenario,
  group,
}: {
  t: T;
  locale: string;
  scenario: Scenario;
  group: AnimalGroup;
}) => {
  const readings = useContext(ReadingsContext);
  const kg = readings ? dietKgLess(readings, scenario)[group] : 0;
  return kg >= SHOWN ? <Line text={t('readings.group', { kg: kgText(locale, kg) })} /> : null;
};

/** The food waste lever as kg less food wasted per person a year. */
export const WasteReading = ({
  t,
  locale,
  adoption,
}: {
  t: T;
  locale: string;
  adoption: number;
}) => {
  const readings = useContext(ReadingsContext);
  const kg = readings ? wasteKgLess(readings, adoption) : 0;
  return kg >= SHOWN ? <Line text={t('readings.foodWaste', { kg: kgText(locale, kg) })} /> : null;
};
