import type { Lang } from '../i18n/i18n';
import { DIET_CAUSE, PANEL_CAUSES, PANEL_MODULES } from '../levers/registry';
import type { Scenario } from '../model/api';
import { DIET_GROUP, withGroupsAt, withLever } from '../controls/adoption';
import { ANIMAL_GROUPS, type ModuleCause } from '../data/types';
import PAGES from './pages.json';
import { PANEL_GROUPS } from './panelOrder';
import { alone, worthJobs, type WorthJob } from './worth';

/** A lever group with a page of its own: the panel's groups under one cause. */
export type LeverPageId = string;
const CAUSES: Readonly<Record<LeverPageId, ModuleCause>> = PAGES.levers as Record<
  LeverPageId,
  ModuleCause
>;
/** The pages in the order of the panel's causes. */
export const LEVER_PAGE_IDS: readonly LeverPageId[] = Object.keys(CAUSES).sort(
  (a, b) => PANEL_CAUSES.indexOf(CAUSES[a]!) - PANEL_CAUSES.indexOf(CAUSES[b]!),
);

/** The views with a pre-rendered page of their own. */
type PageView = keyof typeof PAGES.views;

/** A page's path under the site's root, in a language; a lever group's page takes its topic. */
export const pagePath = (view: PageView, lang: Lang, topic = ''): string =>
  `${PAGES.languages[lang]}${PAGES.views[view].replace('{topic}', topic)}`;

export const causeOfPage = (id: LeverPageId): ModuleCause => CAUSES[id] ?? DIET_CAUSE;

/** The page of a cause's levers, if it has one. */
export const pageOfCause = (cause: ModuleCause): LeverPageId | undefined =>
  LEVER_PAGE_IDS.find((id) => CAUSES[id] === cause);

/** The panel's groups under the page's cause, in the panel's order. */
export const pageGroups = (id: LeverPageId): string[] =>
  PANEL_GROUPS.filter((g) => g.cause === causeOfPage(id)).map((g) => g.id);

/** The worth id of the run with all of a page's groups in full. */
export const ALL_JOB = 'all';

/**
 * The worth runs the page shows: every group together, then each group, its levers and, with the
 * diet, each food.
 */
export const pageJobs = (id: LeverPageId, s: Scenario): WorthJob[] => {
  const groups = pageGroups(id);
  const diet = groups.includes(DIET_GROUP);
  return [
    { id: ALL_JOB, scenario: withGroupsAt(alone(s), groups, 1) },
    ...worthJobs(
      s,
      PANEL_MODULES.filter((m) => groups.includes(m.id)),
    ).filter((j) => diet || (j.id !== 'diet' && !j.id.startsWith('group:'))),
  ];
};

/** A lever group's page path in a language. */
export const leverPagePath = (id: LeverPageId, lang: Lang): string => pagePath('levers', lang, id);

const DIET_IDS: readonly string[] = [DIET_GROUP, ...ANIMAL_GROUPS];

/** A row's lever alone and in full, as the page's figure runs it: the diet for the diet's foods. */
export const fullOf = (id: string, s: Scenario): Scenario =>
  DIET_IDS.includes(id) ? withGroupsAt(alone(s), [DIET_GROUP], 1) : withLever(alone(s), id, 1);
