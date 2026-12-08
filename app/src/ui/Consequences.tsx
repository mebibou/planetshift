import {
  consequenceTextKey,
  leverConsequences,
  scenarioConsequences,
  STATUSES,
  type ConsequenceStatus,
} from '../controls/consequences';
import { leverName } from '../controls/goalCards';
import { has, type Lang, type T } from '../i18n/i18n';
import { HINT_TEXT, SUBFOLD, SUBFOLD_SUMMARY } from './classes';

interface Line {
  status: ConsequenceStatus;
  text: string;
}

const langOf = (locale: string): Lang => (locale.startsWith('fr') ? 'fr' : 'en');

/** A consequence's text for one lever, or the text shared by several. */
const textOf = (t: T, locale: string, key: string, lever?: string): string =>
  t(consequenceTextKey((k) => has(langOf(locale), k), key, lever));

/** One lever's consequences as they read on its page. */
export const leverLines = (t: T, locale: string, id: string): Line[] =>
  leverConsequences(id).map((c) => ({ status: c.status, text: textOf(t, locale, c.key, id) }));

/** A scenario's consequences, each once, with the levers it comes from. */
export const scenarioLines = (t: T, locale: string, ids: readonly string[]): Line[] =>
  scenarioConsequences(ids).map((c) => ({
    status: c.status,
    text: `${c.levers.map((id) => leverName(t, id)).join(', ')}: ${textOf(
      t,
      locale,
      c.key,
      c.levers.length > 1 ? undefined : c.levers[0],
    )}`,
  }));

/** The lines under their status, counted first, with what is never estimated after them. */
const Lists = ({ t, lines }: { t: T; lines: readonly Line[] }) => (
  <>
    {STATUSES.map((status) => {
      const texts = lines.filter((l) => l.status === status).map((l) => l.text);
      return texts.length === 0 ? null : (
        <div key={status} data-status={status}>
          <p className="m-0 text-[0.78rem] font-semibold">{t(`consequences.status.${status}`)}</p>
          <ul className={`${HINT_TEXT} m-0 grid list-disc gap-0.5 pl-4`}>
            {texts.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      );
    })}
    <p className={`${HINT_TEXT} m-0`}>{t('consequences.notEstimated')}</p>
  </>
);

const Fold = ({ t, lines }: { t: T; lines: readonly Line[] }) =>
  lines.length === 0 ? null : (
    <details className={SUBFOLD} data-consequences>
      <summary className={SUBFOLD_SUMMARY}>{t('consequences.title')}</summary>
      <div className="grid gap-1.5">
        <Lists t={t} lines={lines} />
      </div>
    </details>
  );

/** What a lever changes besides the emissions it cuts, folded under it. */
export const LeverConsequences = ({ t, locale, id }: { t: T; locale: string; id: string }) => (
  <Fold t={t} lines={leverLines(t, locale, id)} />
);

/** What a scenario's levers change besides the emissions they cut, folded. */
export const ScenarioConsequences = ({
  t,
  locale,
  ids,
}: {
  t: T;
  locale: string;
  ids: readonly string[];
}) => <Fold t={t} lines={scenarioLines(t, locale, ids)} />;
