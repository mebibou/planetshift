import { LEVER_PAGE_IDS, type LeverPageId } from '../app/leverPages';

const LEVER_LINK = /href="#levers-([a-z-]+)"/g;

/** The markdown's `#levers-<page>` links pointed at each lever page's own address. */
export const withLeverPageLinks = (html: string, href: (topic: LeverPageId) => string): string =>
  html.replace(LEVER_LINK, (link, topic: string) =>
    LEVER_PAGE_IDS.includes(topic) ? `href="${href(topic)}" data-topic="${topic}"` : link,
  );

/** The lever page a click in the text follows, if it was on such a link. */
export const leverPageClicked = (target: EventTarget | null): LeverPageId | undefined =>
  target instanceof Element
    ? target.closest<HTMLElement>('a[data-topic]')?.dataset.topic
    : undefined;
