import type { MouseEvent } from 'react';
import type { Lang, T } from '../i18n/i18n';
import { SITE_ROOT } from './entry';
import { LEVER_PAGE_IDS, leverPagePath, pagePath, type LeverPageId } from './leverPages';
import { CODE_LICENCE, DATA_LICENCES, REPOSITORY } from './links';
import { PlanetMark } from './Logo';
import type { UiState, View } from './url';

export interface FooterProps {
  t: T;
  lang: Lang;
  ui: UiState;
  go: (view: View, topic?: LeverPageId) => void;
  /** The data's base year, once it has loaded. */
  baseYear: number | null;
  currentYear: number;
}

interface Link {
  key: string;
  label: string;
  href: string;
  view?: View;
  current?: boolean;
  go?: () => void;
}

const LINK =
  'text-ink no-underline hover:text-accent hover:underline aria-[current=page]:font-bold aria-[current=page]:text-accent';
const HEADING = 'm-0 mb-3 text-[0.75rem] font-bold tracking-[0.08em] text-muted uppercase';

const Column = ({ title, links }: { title: string; links: Link[] }) => (
  <nav aria-label={title}>
    <h2 className={HEADING}>{title}</h2>
    <ul className="m-0 grid list-none gap-2 p-0">
      {links.map((l) => (
        <li key={l.key}>
          <a
            href={l.href}
            className={LINK}
            data-view={l.view}
            aria-current={l.current ? 'page' : undefined}
            onClick={
              l.go &&
              ((e: MouseEvent) => {
                e.preventDefault();
                l.go?.();
              })
            }
          >
            {l.label}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

const Brand = ({ t }: { t: T }) => (
  <div className="grid content-start gap-2">
    <p className="m-0 inline-flex items-center gap-2 text-[1.25rem] font-black tracking-[-0.03em] text-ink">
      <PlanetMark />
      Planetshift
    </p>
    <p className="m-0 max-w-[32ch] text-muted">{t('header.tagline')}</p>
  </div>
);

/**
 * The site's footer: the name, then a column each for the sections, the lever groups' pages and
 * the project, then the data's sources and the copyright. Each page link has its own address.
 */
export const Footer = ({ t, lang, ui, go, baseYear, currentYear }: FooterProps) => {
  const at = (path: string) => new URL(path || './', SITE_ROOT).href;
  const viewLink = (view: View, path: string): Link => ({
    key: view,
    label: t(`nav.${view}`),
    href: at(path),
    view,
    current: ui.view === view,
    go: () => go(view),
  });
  const sections = [
    viewLink('explore', pagePath('explore', lang)),
    viewLink('methodology', pagePath('methodology', lang)),
    // The deep-time prototype is linked from here only, not from the navigation.
    viewLink('deeptime', '?view=deeptime'),
  ];
  const levers = LEVER_PAGE_IDS.map((topic): Link => ({
    key: topic,
    label: t(`leverPages.${topic}.link`),
    href: at(leverPagePath(topic, lang)),
    view: 'levers',
    current: ui.view === 'levers' && ui.topic === topic,
    go: () => go('levers', topic),
  }));
  const project: Link[] = [
    { key: 'source', label: t('footer.source'), href: REPOSITORY },
    { key: 'code', label: t('footer.code'), href: CODE_LICENCE },
    { key: 'data', label: t('footer.data'), href: DATA_LICENCES },
  ];
  return (
    <footer className="site-footer mt-6 border-0 border-t border-solid border-rule bg-surface-2 px-(--gutter) pt-10 pb-8 text-[0.88rem]">
      <div className="mx-auto grid max-w-[1400px] gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
        <Brand t={t} />
        <Column title={t('footer.sections')} links={sections} />
        <Column title={t('footer.levers')} links={levers} />
        <Column title={t('footer.project')} links={project} />
      </div>
      <div className="mx-auto mt-8 grid max-w-[1400px] gap-3 border-0 border-t border-solid border-rule pt-5 text-[0.8rem] text-muted">
        {baseYear !== null && <p className="m-0">{t('footer.text', { year: baseYear })}</p>}
        <p className="m-0">{t('footer.copyright', { year: currentYear })}</p>
      </div>
    </footer>
  );
};
