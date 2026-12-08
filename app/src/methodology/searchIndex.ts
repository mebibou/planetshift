import { Marked, type TokenizerAndRendererExtension } from 'marked';
import markedKatex from 'marked-katex-extension';
import { withHeadingIds } from './headings';
import { renderMarkdown } from './markdown';
import { indexFiles } from './select';
import type { SearchIndex } from './matching';

/** A formula as words: its commands and markup dropped, so `\text{CO}_2` reads CO2. */
export const texText = (tex: string): string =>
  tex
    .replace(/\\(?:text|mathrm|mathit|operatorname)\s*\{([^}]*)\}/g, '$1')
    .replace(/\\[a-zA-Z]+|\\./g, ' ')
    .replace(/[{}_^&]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const katex = markedKatex({ nonStandard: true }).extensions as TokenizerAndRendererExtension[];

const plain = new Marked({
  extensions: katex.map((e) => ({
    ...e,
    renderer: (token) => (e.name === 'blockKatex' ? '\n' : texText(String(token.text))),
  })),
});

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };

/** The text of an HTML fragment, its blocks and cells kept apart by a space. */
export const plainText = (html: string): string =>
  html
    .replace(/<\/(p|li|td|th|h\d|tr|pre|blockquote|dt|dd)>|<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => ENTITIES[e] ?? '')
    .replace(/\s+/g, ' ')
    .trim();

const H2 = /<h2>[\s\S]*?<\/h2>/;

/** A page's blocks: its text before its first h2 under the page's anchor, then each h2's text. */
export const pageBlocks = (id: string, markdown: string): [string, string][] => {
  const prefix = `method-${id}`;
  const { heads } = withHeadingIds(renderMarkdown(markdown), prefix);
  const parts = plain
    .parse(markdown, { async: false })
    .replace(/<h1>[\s\S]*?<\/h1>/, '')
    .split(H2)
    .map(plainText);
  return parts.flatMap((text, i) => {
    const anchor = i === 0 ? prefix : heads[i - 1]?.id;
    return anchor && (text || i > 0) ? [[anchor, text] as [string, string]] : [];
  });
};

/** The search index of the pages in `lang`, in English where a page is not translated. */
export const buildSearchIndex = (files: Record<string, string>, lang: string): SearchIndex => {
  const byPage = indexFiles(files);
  const ids = [...new Set([...byPage.keys()].map((k) => k.split('/')[1] ?? ''))].sort();
  return Object.fromEntries(
    ids.flatMap((id) => {
      const text = byPage.get(`${lang}/${id}`) ?? byPage.get(`en/${id}`);
      return text === undefined ? [] : [[id, pageBlocks(id, text)]];
    }),
  );
};
