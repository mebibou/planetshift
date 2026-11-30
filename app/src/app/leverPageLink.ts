import type { ModuleCause } from '../data/types';
import type { Lang } from '../i18n/i18n';
import { SITE_ROOT } from './entry';
import { inAppLink, type InAppLink } from './inAppLink';
import { leverPagePath, pageOfCause, type LeverPageId } from './leverPages';
import type { UiState } from './url';

type SetUi = (change: (u: UiState) => UiState) => void;

/** A lever page's own address, in a language. */
export const leverPageHref = (topic: LeverPageId, lang: Lang): string =>
  new URL(leverPagePath(topic, lang), SITE_ROOT).href;

/** Opens a lever page in the app. */
export const openLeverPage = (setUi: SetUi, topic: LeverPageId) =>
  setUi((u) => ({ ...u, view: 'levers', topic }));

/** The link to the page of a cause's levers, if it has one. */
export const causePageLink =
  (lang: Lang, setUi: SetUi) =>
  (cause: ModuleCause): InAppLink | undefined => {
    const topic = pageOfCause(cause);
    return topic === undefined
      ? undefined
      : inAppLink(leverPageHref(topic, lang), () => openLeverPage(setUi, topic));
  };
