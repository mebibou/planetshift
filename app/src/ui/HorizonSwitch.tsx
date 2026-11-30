import { HORIZONS, type Horizon } from '../app/url';
import type { T } from '../i18n/i18n';
import { Info } from './Info';
import { Segmented } from './Segmented';

export interface HorizonSwitchProps {
  t: T;
  horizon: Horizon;
  setHorizon: (horizon: Horizon) => void;
  /** Its name, which also sets its options' ids: a page that shows two gives each its own. */
  name?: string;
}

/** The year the results run to, 2050 or 2100, on one line with its label and its (i). */
export const HorizonSwitch = ({ t, horizon, setHorizon, name = 'horizon' }: HorizonSwitchProps) => (
  <Segmented<Horizon>
    compact
    name={name}
    legend={t('controls.horizon')}
    options={HORIZONS.map((v) => ({ value: v, label: v }))}
    value={horizon}
    info={
      <Info
        label={t('controls.info', { name: t('controls.horizon') })}
        text={t('controls.horizonHint')}
      />
    }
    onChange={setHorizon}
  />
);
