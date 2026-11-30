// The pre-rendered pages, from the list the app reads too (src/app/pages.json): Explore and the
// Methodology, then each lever group's page, in each language.

import { readFileSync } from 'node:fs';

const { languages, views, levers } = JSON.parse(
  readFileSync(new URL('../src/app/pages.json', import.meta.url), 'utf8'),
);

const pathOf = (view, lang, topic = '') =>
  `${languages[lang]}${views[view].replace('{topic}', topic)}`;

/** Each page: its path under the site's root, the view, its topic and the language it shows. */
export const PAGES = [
  ...Object.keys(languages).flatMap((lang) =>
    ['explore', 'methodology'].map((view) => ({ path: pathOf(view, lang), view, lang })),
  ),
  ...Object.keys(levers).flatMap((topic) =>
    Object.keys(languages).map((lang) => ({
      path: pathOf('levers', lang, topic),
      view: 'levers',
      topic,
      lang,
    })),
  ),
];
