import type { Ssp } from '../data/types';
import { formatNumber, formatPercent, formatSignificant } from '../i18n/format';
import { EFFICIENCY } from '../levers/industry/model';
import type { T } from '../i18n/i18n';
import type { Scenario } from '../model/api';
import {
  carKmElectric,
  floorM2Improved,
  fullYearOf,
  heatKwhFromPumps,
  returnTripsFewer,
  type Readings,
} from './readings';

/** A large figure to two significant digits: about 2,300 km, not 2,287. */
export const aboutText = (locale: string, v: number): string => {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(v, 1))) - 1);
  return formatNumber(locale, Math.round(v / step) * step, 0);
};

type Reading = (t: T, locale: string, r: Readings, s: Scenario, ssp: Ssp) => string | null;

/** Electric cars as km a person a year driven electric, in their full year. */
const carText: Reading = (t, locale, r, s, ssp) => {
  const km = carKmElectric(r, s, ssp);
  return km >= 1
    ? t('readings.electricCars', { km: aboutText(locale, km), year: fullYearOf(s, 'electricCars') })
    : null;
};

/** Clean heating as kWh of heat a person a year from heat pumps, in its full year. */
const heatText: Reading = (t, locale, r, s, ssp) => {
  const kwh = heatKwhFromPumps(r, s, ssp);
  return kwh >= 1
    ? t('readings.cleanHeating', {
        kwh: aboutText(locale, kwh),
        year: fullYearOf(s, 'cleanHeating'),
      })
    : null;
};

/** Flights fewer below one a year read as one every so many years; rarer than this, none. */
const RAREST_YEARS = 50;

/** Less flying as return flights fewer a year for each person who flies today. */
const flightText: Reading = (t, locale, r, s) => {
  const trips = returnTripsFewer(r, s);
  const years = trips > 0 ? 1 / trips : Infinity;
  return trips >= 1
    ? t('readings.flyLess', { trips: formatSignificant(locale, trips, 2) })
    : years <= RAREST_YEARS
      ? t('readings.flyLessYears', { years: formatSignificant(locale, years, 2) })
      : null;
};

/** Efficient buildings as m² a person of today's floor area brought to use less energy. */
const floorText: Reading = (t, locale, r, s) => {
  const m2 = floorM2Improved(r, s);
  return m2 >= 0.1
    ? t('readings.efficientBuildings', {
        m2: formatSignificant(locale, m2, 2),
        share: formatPercent(locale, EFFICIENCY.potential),
      })
    : null;
};

const READINGS: Partial<Record<string, Reading>> = {
  electricCars: carText,
  cleanHeating: heatText,
  flyLess: flightText,
  efficientBuildings: floorText,
};

/** A lever's reading per person under an SSP, for the levers that have one, else null. */
export const leverReadingText = (
  t: T,
  locale: string,
  r: Readings,
  s: Scenario,
  ssp: Ssp,
  id: string,
): string | null => READINGS[id]?.(t, locale, r, s, ssp) ?? null;
