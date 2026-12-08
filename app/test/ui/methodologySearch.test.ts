import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { withHeadingIds } from '../../src/methodology/headings';
import { renderMarkdown } from '../../src/methodology/markdown';
import {
  excerptOf,
  fold,
  foldWithMap,
  MAX_HITS,
  queryTerms,
  search,
  searchBlocks,
  windowOf,
  type SearchIndex,
  type SearchPage,
} from '../../src/methodology/matching';
import {
  buildSearchIndex,
  pageBlocks,
  plainText,
  texText,
} from '../../src/methodology/searchIndex';

const CLIMATE = [
  '# Climate',
  '',
  'Planetshift follows each gas apart, with $\\text{CO}_2$ in **tonnes**.',
  '',
  '$$',
  'T = \\sum_i F_i',
  '$$',
  '',
  '## The métriques & GWP100',
  '',
  '| Gas | GWP100 |',
  '| --- | --- |',
  '| CH₄ | 27 |',
  '',
  '## Permafrost',
  '',
  'Thawing permafrost releases carbon.',
].join('\n');

const textOf = (parts: { text: string; hit: boolean }[]) =>
  parts.map((p) => (p.hit ? `[${p.text}]` : p.text)).join('');

describe('the search index', () => {
  it('reads a formula as words', () => {
    expect(texText('\\text{CO}_2')).toBe('CO2');
    expect(texText('\\frac{a}{b} \\times 10^{12}')).toBe('ab 1012');
  });

  it('keeps blocks and cells apart and decodes entities', () => {
    expect(plainText('<p>a <em>b</em>,</p><table><tr><td>1</td><td>2</td></tr></table>')).toBe(
      'a b, 1 2',
    );
    expect(plainText('<p>R&amp;D &lt;5&gt; &quot;x&quot; it&#39;s</p>')).toBe(`R&D <5> "x" it's`);
  });

  it('splits a page at its h2 headings, under the anchors the page gives them', () => {
    const blocks = pageBlocks('climate', CLIMATE);
    const { heads } = withHeadingIds(renderMarkdown(CLIMATE), 'method-climate');
    expect(blocks.map(([anchor]) => anchor)).toEqual(['method-climate', ...heads.map((h) => h.id)]);
    expect(blocks.map(([anchor]) => anchor)).toEqual([
      'method-climate',
      'method-climate-the-metriques-gwp100',
      'method-climate-permafrost',
    ]);
    expect(blocks[0]?.[1]).toBe('Planetshift follows each gas apart, with CO2 in tonnes.');
    expect(blocks[1]?.[1]).toBe('Gas GWP100 CH₄ 27');
    expect(blocks[2]?.[1]).toBe('Thawing permafrost releases carbon.');
  });

  it('leaves out an empty opening', () => {
    expect(pageBlocks('x', '# X\n\n## A\n\nText').map(([a]) => a)).toEqual(['method-x-a']);
  });

  it('indexes each page in the language, in English where it is not translated', () => {
    const index = buildSearchIndex(
      {
        '/en/climate.md': '# Climate\n\nWarming.',
        '/fr/climate.md': '# Climat\n\nRéchauffement.',
        '/en/water.md': '# Water\n\nLitres.',
        'readme.txt': 'ignored',
      },
      'fr',
    );
    expect(index).toEqual({
      climate: [['method-climate', 'Réchauffement.']],
      water: [['method-water', 'Litres.']],
    });
  });
});

describe('matching', () => {
  it('folds case, accents, subscripts and ligatures', () => {
    expect(fold('Pergélisol CO₂ Œuvre’s')).toBe("pergelisol co2 oeuvre's");
  });

  it('maps each folded character back to the text', () => {
    const { folded, from } = foldWithMap('Œil CO₂');
    expect(folded).toBe('oeil co2');
    expect(from).toEqual([0, 0, 1, 2, 3, 4, 5, 6]);
  });

  it('reads the query as folded words of two characters or more', () => {
    expect(queryTerms('  Émissions a  CO₂ émissions ')).toEqual(['emissions', 'co2']);
  });

  it('cuts an excerpt on spaces around the first term found', () => {
    const text = `${'word '.repeat(30)}Kigali ${'more '.repeat(40)}`.trim();
    const parts = excerptOf(text, ['kigali']);
    expect(parts[0]).toEqual({ text: '…', hit: false });
    expect(parts.at(-1)).toEqual({ text: '…', hit: false });
    expect(parts.filter((p) => p.hit)).toEqual([{ text: 'Kigali', hit: true }]);
    expect(textOf(parts)).toMatch(/^…word .* \[Kigali\] more .* more…$/);
    expect(windowOf('short text', 6)).toEqual({ start: 0, end: 10 });
  });

  it('marks the terms in the text as written', () => {
    expect(textOf(excerptOf('Le pergélisol, PERGELISOL et CO₂.', ['pergelisol', 'co2']))).toBe(
      'Le [pergélisol], [PERGELISOL] et [CO₂].',
    );
  });

  const index: SearchIndex = {
    climate: pageBlocks('climate', CLIMATE),
    hfc: [
      ['method-hfc', 'HFCs are refrigerants.'],
      ['method-hfc-kigali', 'The Kigali Amendment phases them down.'],
    ],
  };
  const pages: SearchPage[] = [
    {
      id: 'climate',
      title: 'Climate',
      heads: [
        { id: 'method-climate-the-metriques-gwp100', title: 'The métriques & GWP100' },
        { id: 'method-climate-permafrost', title: 'Permafrost' },
      ],
    },
    { id: 'hfc', title: 'Refrigerants', heads: [{ id: 'method-hfc-kigali', title: 'Kigali' }] },
  ];
  const blocks = searchBlocks(index, pages);

  it('finds a word in a section, with its page and heading', () => {
    const { hits, total } = search(blocks, 'kigali');
    expect(total).toBe(1);
    expect(hits[0]).toMatchObject({
      page: 'hfc',
      pageTitle: 'Refrigerants',
      anchor: 'method-hfc-kigali',
      heading: 'Kigali',
    });
  });

  it('matches without case or accents, in headings too', () => {
    expect(search(blocks, 'METRIQUES').hits.map((h) => h.anchor)).toEqual([
      'method-climate-the-metriques-gwp100',
    ]);
    expect(search(blocks, 'co2').hits.map((h) => h.anchor)).toEqual(['method-climate']);
  });

  it('needs every word, and puts a heading before the text', () => {
    expect(search(blocks, 'permafrost carbon').hits.map((h) => h.anchor)).toEqual([
      'method-climate-permafrost',
    ]);
    expect(search(blocks, 'permafrost kigali').total).toBe(0);
    expect(search(blocks, 'gwp100').hits.map((h) => h.anchor)).toEqual([
      'method-climate-the-metriques-gwp100',
    ]);
  });

  it('finds a page by its title on its opening block only', () => {
    expect(search(blocks, 'refrigerants').hits.map((h) => h.anchor)).toEqual(['method-hfc']);
    expect(search(blocks, 'refrigerants kigali').hits.map((h) => h.anchor)).toEqual([
      'method-hfc-kigali',
    ]);
  });

  it('finds nothing for a query too short', () => {
    expect(search(blocks, 'a')).toEqual({ hits: [], total: 0, terms: [] });
  });

  it(`lists at most ${MAX_HITS} results and counts them all`, () => {
    const many: SearchIndex = {
      p: Array.from({ length: 40 }, (_, i) => [`method-p-${i}`, `carbon ${i}`]),
    };
    const found = search(searchBlocks(many, [{ id: 'p', title: 'P', heads: [] }]), 'carbon');
    expect(found.total).toBe(40);
    expect(found.hits).toHaveLength(MAX_HITS);
  });
});

describe('the Methodology pages', () => {
  const root = new URL('../../../docs/methodology/', import.meta.url);
  const files = Object.fromEntries(
    ['en', 'fr'].flatMap((lang) =>
      readdirSync(new URL(lang, root))
        .filter((f) => f.endsWith('.md'))
        .map((f) => [`/${lang}/${f}`, readFileSync(new URL(`${lang}/${f}`, root), 'utf8')]),
    ),
  );

  it.each([
    ['en', 'Kigali', 'method-hfc-'],
    ['en', 'GWP100', 'method-'],
    ['fr', 'pergelisol', 'method-climate-pergelisol'],
  ])('in %s, finds “%s” in a section', (lang, query, anchor) => {
    const index = buildSearchIndex(files, lang);
    const pages = Object.entries(index).map(([id, blocks]) => ({
      id,
      title: id,
      heads: blocks.map(([a]) => ({ id: a, title: a })),
    }));
    expect(search(searchBlocks(index, pages), query).hits[0]?.anchor).toMatch(
      new RegExp(`^${anchor}`),
    );
  });
});
