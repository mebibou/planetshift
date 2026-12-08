import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import type { Lang, T } from '../i18n/i18n';
import { search, searchBlocks, type SearchIndex, type SearchPage } from './matching';

const INDEXES: Record<Lang, () => Promise<{ default: SearchIndex }>> = {
  en: () => import('virtual:methodology-search-en'),
  fr: () => import('virtual:methodology-search-fr'),
};

const loaded = new Map<Lang, Promise<SearchIndex>>();

/** The search index of the pages in `lang`, loaded once, when the reader first searches. */
const indexFor = (lang: Lang): Promise<SearchIndex> => {
  const index = loaded.get(lang) ?? INDEXES[lang]().then((m) => m.default);
  loaded.set(lang, index);
  return index;
};

const useIndex = (lang: Lang, wanted: boolean): SearchIndex | null => {
  const [index, setIndex] = useState<{ lang: Lang; index: SearchIndex } | null>(null);
  useEffect(() => {
    let live = true;
    if (wanted) {
      void indexFor(lang).then((i) => live && setIndex({ lang, index: i }));
    }
    return () => {
      live = false;
    };
  }, [lang, wanted]);
  return index?.lang === lang ? index.index : null;
};

const statusOf = (t: T, query: string, ready: boolean, total: number, shown: number): string =>
  !query
    ? ''
    : !ready
      ? t('methodology.search.loading')
      : total === 0
        ? t('methodology.search.none', { query })
        : total > shown
          ? t('methodology.search.first', { shown, count: total })
          : total === 1
            ? t('methodology.search.one')
            : t('methodology.search.many', { count: total });

const STEP: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/** The result an arrow key moves to from result `at` (-1 the field): -1 for the field, or null. */
const arrowTarget = (step: number | undefined, at: number, count: number): number | null =>
  step === undefined || count === 0 || (at < 0 && step < 0) ? null : Math.min(at + step, count - 1);

const RESULT =
  'block rounded-md px-2.5 py-2 text-ink no-underline hover:bg-surface-2 focus-visible:-outline-offset-2';

interface SearchProps {
  t: T;
  lang: Lang;
  pages: readonly SearchPage[];
  query: string;
  setQuery: (query: string) => void;
  /** Called when a result is followed. */
  onPick: () => void;
}

/** A search across the Methodology's pages, listing the sections that hold the words. */
export const Search = ({ t, lang, pages, query, setQuery, onPick }: SearchProps) => {
  const [wanted, setWanted] = useState(false);
  const index = useIndex(lang, wanted || query !== '');
  const blocks = useMemo(() => (index ? searchBlocks(index, pages) : []), [index, pages]);
  const deferred = useDeferredValue(query);
  const found = useMemo(() => search(blocks, deferred), [blocks, deferred]);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const asked = found.terms.length > 0;
  const links = () => [...(list.current?.querySelectorAll<HTMLElement>('a') ?? [])];
  const clear = (e: KeyboardEvent) => {
    e.stopPropagation();
    setQuery('');
    input.current?.focus();
  };
  const move = (e: KeyboardEvent) => {
    const all = links();
    const next = arrowTarget(STEP[e.key], all.indexOf(e.target as HTMLElement), all.length);
    if (next !== null) {
      e.preventDefault();
      (next < 0 ? input.current : all[next])?.focus();
    }
  };
  const onKeyDown = (e: KeyboardEvent) => (e.key === 'Escape' && query ? clear(e) : move(e));
  const onClick = (e: MouseEvent) => (e.target as Element).closest('a') && onPick();
  return (
    <div className="method-search mb-3" role="search" onKeyDown={onKeyDown}>
      <label htmlFor="method-search-input" className="visually-hidden">
        {t('methodology.search.label')}
      </label>
      <input
        ref={input}
        id="method-search-input"
        type="search"
        className="min-h-9 w-full rounded-lg border border-rule focus-visible:outline-offset-[-2px] bg-surface px-2.5 py-1.5 text-[0.92rem] max-md:min-h-11"
        placeholder={t('methodology.search.placeholder')}
        autoComplete="off"
        spellCheck={false}
        aria-controls="method-search-results"
        aria-describedby="method-search-status"
        value={query}
        onFocus={() => setWanted(true)}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p
        id="method-search-status"
        className={`m-0 mt-2 text-[0.8rem] text-muted ${asked ? '' : 'visually-hidden'}`}
        role="status"
      >
        {asked ? statusOf(t, query.trim(), index !== null, found.total, found.hits.length) : ''}
      </p>
      <ol
        ref={list}
        id="method-search-results"
        className="method-search-results m-0 mt-1 list-none p-0 max-md:max-h-[calc(100dvh-var(--header-h)-150px)] max-md:overflow-y-auto"
        aria-label={t('methodology.search.results')}
        hidden={!asked || found.hits.length === 0}
        onClick={onClick}
      >
        {found.hits.map((h) => (
          <li key={h.anchor}>
            <a href={`#${h.anchor}`} className={RESULT}>
              <span className="block text-[0.82rem] font-bold">
                {h.pageTitle}
                {h.heading && <span className="font-normal text-muted"> › {h.heading}</span>}
              </span>
              <span className="mt-0.5 block text-[0.8rem] leading-[1.4] text-muted">
                {h.excerpt.map((p, i) =>
                  p.hit ? (
                    <mark key={i} className="rounded-sm bg-accent-soft px-px text-ink">
                      {p.text}
                    </mark>
                  ) : (
                    p.text
                  ),
                )}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
};
