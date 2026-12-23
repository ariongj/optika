// What lies under the header: a light or a dark opening, and whether the page's opening runs up under it.
// The header is see-through over such an opening and takes the solid colour of the ground after 80 px of scrolling.
import { useLayoutEffect } from 'react';
import { create } from 'zustand';

export type Ground = 'light' | 'dark';

export interface PageGround {
  ground: Ground;
  /** The page's opening starts at the top edge of the screen, behind the header: it keeps `var(--head)` of room itself. */
  under: boolean;
}

/** Pages that are not in the table below: light, and they start below the header. */
const PLAIN: PageGround = { ground: 'light', under: false };
const DARK: PageGround = { ground: 'dark', under: true };

/**
 * The ground of every address, for the first picture of a page (its own code may still be on the way). A page with one of
 * the openings of look/openings.tsx says it again itself, and what it says wins. The home page depends on the CMS: SiteLayout.
 */
const ROUTES: [RegExp, PageGround][] = [
  [/^\/syze-inteligjente$/, DARK],
  [/^\/lentet$/, DARK],
  [/^\/optical-lab$/, DARK],
  [/^\/sherbimet$/, DARK],
  [/^\/produktet\/[^/]+$/, DARK],
  [/^\/lookbook$/, DARK],
  [/^\/gjej-kornizen$/, DARK],
  [/^\/provo-virtualisht$/, { ground: 'dark', under: false }],
  // advice, articles and info pages: white from the top edge (without this the page moved up by the header while loading)
  [/^\/(?:keshilla|faqe)(?:\/[^/]+)?$/, { ground: 'light', under: true }],
];

export const groundOf = (pathname: string): PageGround => {
  const path = pathname.replace(/(.)\/$/, '$1');
  return ROUTES.find(([re]) => re.test(path))?.[1] ?? PLAIN;
};

/** What the page on screen has said about itself (null: nothing, the table decides). */
export const usePageGround = create<{ page: PageGround | null }>(() => ({ page: null }));

/**
 * Said by an opening, or by a page that builds its own: `useGround('dark')`. `under: false` for a page whose first section
 * starts below the header. Without a ground it says nothing, and the table decides.
 */
export function useGround(ground: Ground | undefined, { under = true }: { under?: boolean } = {}) {
  useLayoutEffect(() => {
    if (!ground) return;
    const mine: PageGround = { ground, under };
    usePageGround.setState({ page: mine });
    return () => {
      if (usePageGround.getState().page === mine) usePageGround.setState({ page: null });
    };
  }, [ground, under]);
}
