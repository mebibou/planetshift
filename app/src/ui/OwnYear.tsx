import type { T } from '../i18n/i18n';
import type { Scenario } from '../model/api';
import { HINT_TEXT } from './classes';

/** Under a lever on years of its own, as a Goals scenario sets them: when it starts and is in full. */
export const OwnYear = ({ t, scenario, id }: { t: T; scenario: Scenario; id: string }) => {
  const own = scenario.timing?.[id];
  return own ? (
    <p className={`${HINT_TEXT} m-0`} data-own-year={id}>
      {own.start === undefined
        ? t('controls.ownYear', { end: own.end })
        : t('controls.ownYears', { start: own.start, end: own.end })}
    </p>
  ) : null;
};
