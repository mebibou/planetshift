import type { MouseEvent } from 'react';

/** A link to a page at its own address, followed in the app without a reload. */
export const inAppLink = (href: string, follow: () => void) => ({
  href,
  onClick: (e: MouseEvent) => {
    e.preventDefault();
    follow();
    window.scrollTo({ top: 0 });
  },
});

export type InAppLink = ReturnType<typeof inAppLink>;
