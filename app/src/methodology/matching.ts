/** Each page's blocks, `[anchor, text]`: its text before its first h2, then each h2's text. */
export type SearchIndex = Record<string, [string, string][]>;

export interface SearchPage {
  id: string;
  title: string;
  heads: readonly { id: string; title: string }[];
}

export interface ExcerptPart {
  text: string;
  hit: boolean;
}

export interface SearchHit {
  page: string;
  pageTitle: string;
  anchor: string;
  /** The h2 the block sits under, or null for the page's opening text. */
  heading: string | null;
  excerpt: ExcerptPart[];
}

const LIGATURES: Record<string, string> = { œ: 'oe', æ: 'ae', ß: 'ss', '’': "'", ʼ: "'" };
const LIGATURE = /[œæß’ʼ]/g;

/** Text for matching: lower case, accents dropped, CO₂ read as co2, œ as oe. */
export const fold = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(LIGATURE, (l) => LIGATURES[l] ?? l);

/** The folded text with, for each of its characters, where it came from in `text`. */
export const foldWithMap = (text: string): { folded: string; from: number[] } => {
  const from: number[] = [];
  let folded = '';
  let i = 0;
  for (const c of text) {
    const f = c < '\x80' ? c.toLowerCase() : fold(c);
    folded += f;
    for (let k = 0; k < f.length; k += 1) {
      from.push(i);
    }
    i += c.length;
  }
  return { folded, from };
};

/** The query's words, folded, each at least two characters, longest first. */
export const queryTerms = (query: string): string[] =>
  [...new Set(fold(query).split(/\s+/))]
    .filter((w) => w.length >= 2)
    .sort((a, b) => b.length - a.length);

const count = (hay: string, term: string): number => {
  let n = 0;
  for (let at = hay.indexOf(term); at >= 0 && n < 5; at = hay.indexOf(term, at + term.length)) {
    n += 1;
  }
  return n;
};

export const MAX_HITS = 20;
const BEFORE = 50;
const AFTER = 110;

/** Where an excerpt around `first` starts and ends, on spaces between words where it is cut. */
export const windowOf = (text: string, first: number): { start: number; end: number } => {
  const after = text.indexOf(' ', first - BEFORE);
  const before = text.lastIndexOf(' ', first + AFTER);
  return {
    start: first <= BEFORE ? 0 : Math.min(first, after < 0 ? first : after + 1),
    end: first + AFTER >= text.length ? text.length : before <= first ? first + AFTER : before,
  };
};

const marksOf = (text: string, terms: readonly string[]): boolean[] => {
  const { folded, from } = foldWithMap(text);
  const marks = new Array<boolean>(text.length).fill(false);
  terms.forEach((t) => {
    for (let at = folded.indexOf(t); at >= 0; at = folded.indexOf(t, at + t.length)) {
      marks.fill(true, from[at], from[at + t.length] ?? text.length);
    }
  });
  return marks;
};

const ELLIPSIS: ExcerptPart = { text: '…', hit: false };

/** A short piece of `text` around the first place a term is found, with the terms marked. */
export const excerptOf = (text: string, terms: readonly string[]): ExcerptPart[] => {
  const marks = marksOf(text, terms);
  const at = marks.indexOf(true);
  const { start, end } = windowOf(text, Math.max(at, 0));
  const parts = marks.slice(start, end).reduce<ExcerptPart[]>((all, hit, i) => {
    const last = all[all.length - 1];
    const c = text[start + i] ?? '';
    return last?.hit === hit
      ? [...all.slice(0, -1), { text: last.text + c, hit }]
      : [...all, { text: c, hit }];
  }, []);
  return [...(start > 0 ? [ELLIPSIS] : []), ...parts, ...(end < text.length ? [ELLIPSIS] : [])];
};

export interface Block {
  page: SearchPage;
  anchor: string;
  heading: string | null;
  text: string;
  folded: { page: string; heading: string; text: string };
}

/** The index's blocks of the pages shown, in their order, folded once for matching. */
export const searchBlocks = (index: SearchIndex, pages: readonly SearchPage[]): Block[] =>
  pages.flatMap((page) =>
    (index[page.id] ?? []).map(([anchor, text]) => {
      const heading = page.heads.find((h) => h.id === anchor)?.title ?? null;
      return {
        page,
        anchor,
        heading,
        text,
        folded: { page: fold(page.title), heading: fold(heading ?? ''), text: fold(text) },
      };
    }),
  );

/** A block's score for the terms, 0 when it does not hold them all or only by its page's title. */
export const scoreOf = (b: Block, terms: readonly string[]): number => {
  const own = terms.map((t) => (b.folded.heading.includes(t) ? 8 : 0) + count(b.folded.text, t));
  const inTitle = terms.map((t) => b.folded.page.includes(t));
  const opening = b.heading === null;
  const found = terms.every((_, j) => (own[j] ?? 0) > 0 || inTitle[j]);
  const titled = inTitle.filter(Boolean).length * (opening ? 6 : 1);
  const score = own.reduce((s, n) => s + n, 0);
  return found && (opening || score > 0) ? score + titled : 0;
};

/**
 * The blocks holding every term in their page's title, their heading or their text, best first:
 * a term in the heading counts most, then in the page's title, then each time it is in the text.
 * A block found only by its page's title is the page's opening one.
 */
export const search = (
  blocks: readonly Block[],
  query: string,
): { hits: SearchHit[]; total: number; terms: string[] } => {
  const terms = queryTerms(query);
  if (!terms.length) {
    return { hits: [], total: 0, terms };
  }
  const scored = blocks.flatMap((b, i) => {
    const score = scoreOf(b, terms);
    return score > 0 ? [{ b, i, score }] : [];
  });
  const sorted = scored.sort((x, y) => y.score - x.score || x.i - y.i);
  return {
    total: sorted.length,
    terms,
    hits: sorted.slice(0, MAX_HITS).map(({ b }) => ({
      page: b.page.id,
      pageTitle: b.page.title,
      anchor: b.anchor,
      heading: b.heading,
      excerpt: excerptOf(b.text, terms),
    })),
  };
};
