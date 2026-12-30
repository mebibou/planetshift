import { useEffect, useRef, type MouseEvent } from 'react';
import { LANGS, type Lang, type T } from '../i18n/i18n';
import { PlanetMark } from './Logo';
import type { Theme } from './theme';
import { NAV_VIEWS, type View } from './url';

export interface HeaderProps {
  t: T;
  lang: Lang;
  view: View;
  theme: Theme;
  go: (view: View) => void;
  setLang: (lang: Lang) => void;
  toggleTheme: () => void;
}

/** How far the brand's row, above the navigation on a phone, scrolls out of the window. */
const brandRow = (header: HTMLElement): number =>
  Math.max(
    0,
    (header.querySelector<HTMLElement>('.site-nav')?.offsetTop ?? 0) -
      parseFloat(getComputedStyle(header).paddingTop),
  );

/**
 * Keeps `--header-h` at the height of the header that stays in the window, so what sticks below
 * it fits the rest, and `--header-top` at what a phone lets scroll away: the brand's row.
 */
const useHeaderHeight = (ref: React.RefObject<HTMLElement | null>) =>
  useEffect(() => {
    const el = ref.current;
    const update = () => {
      if (el) {
        const away = brandRow(el);
        const { style } = document.documentElement;
        style.setProperty('--header-h', `${el.offsetHeight - away}px`);
        style.setProperty('--header-top', `${-away}px`);
      }
    };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (el) {
      observer?.observe(el);
    }
    window.addEventListener('resize', update);
    update();
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [ref]);

const follow = (go: () => void) => (e: MouseEvent) => {
  e.preventDefault();
  go();
};

export const Header = ({ t, lang, view, theme, go, setLang, toggleTheme }: HeaderProps) => {
  const ref = useRef<HTMLElement>(null);
  useHeaderHeight(ref);
  return (
    <header
      className="site-header sticky top-(--header-top) z-20 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-rule bg-surface px-(--gutter) py-3.5 has-[.wordmark:focus-visible]:top-0 max-lg:gap-x-2 max-lg:py-2"
      ref={ref}
    >
      <div className="brand mr-auto flex flex-wrap items-center gap-x-3 max-md:w-full">
        <a
          href="?"
          className="wordmark inline-flex items-center gap-2 text-[1.45rem] font-black tracking-[-0.03em] text-ink no-underline"
          onClick={follow(() => go('explore'))}
        >
          <PlanetMark />
          Planetshift
        </a>
        <p className="tagline m-0 text-[0.95rem] text-muted">{t('header.tagline')}</p>
      </div>
      <nav className="site-nav flex gap-1 max-md:mr-auto max-sm:gap-0" aria-label={t('header.nav')}>
        {NAV_VIEWS.map((v) => (
          <a
            key={v}
            href={`?view=${v}`}
            data-view={v}
            aria-current={v === view ? 'page' : undefined}
            className="rounded-md px-3 py-1.5 font-bold text-ink no-underline max-sm:px-2 hover:bg-surface-2 aria-[current=page]:bg-ink aria-[current=page]:text-surface"
            onClick={follow(() => go(v))}
          >
            {t(`nav.${v}`)}
          </a>
        ))}
      </nav>
      <div className="header-tools flex items-center gap-2">
        <div
          className="lang inline-flex overflow-hidden rounded-md border border-rule"
          role="group"
          aria-label={t('header.language')}
        >
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              lang={l}
              data-lang={l}
              aria-pressed={l === lang}
              className="min-h-8 cursor-pointer border-0 bg-transparent px-2.5 py-1 text-[0.85rem] font-bold max-sm:px-2 aria-pressed:bg-accent aria-pressed:text-accent-ink"
              onClick={() => setLang(l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="theme-toggle grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-rule bg-surface"
          aria-pressed={theme === 'dark'}
          title={t('header.darkTheme')}
          onClick={toggleTheme}
        >
          <span
            className="theme-icon h-4 w-4 rounded-full bg-[linear-gradient(90deg,var(--ink)_50%,transparent_50%)] shadow-[0_0_0_1.5px_var(--ink)]"
            aria-hidden="true"
          />
          <span className="visually-hidden">{t('header.darkTheme')}</span>
        </button>
      </div>
    </header>
  );
};
