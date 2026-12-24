// What lies under the header: a light or a dark opening, and whether the page's opening runs up under it.
// The header is see-through over such an opening and takes the solid colour of the ground after 80 px of scrolling.
//
// From 1024 px the shop is a bright room: a page that opens dark on a phone opens light on a computer, unless the thing it
// shows shines in the dark (3D stage, simulator, mirror). So a ground can have two values; `useWide()` says which one counts,
// before the first picture is drawn. The static first screens say the same in CSS (scripts/openings/_frame.mjs).
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import { useLocation } from 'react-router';
import { create } from 'zustand';

export type Ground = 'light' | 'dark';

export interface PageGround {
  ground: Ground;
  /** The page's opening starts at the top edge of the screen, behind the header: it keeps `var(--head)` of room itself. */
  under: boolean;
}
/** … as it is written down: `wide` where a computer (1024 px and up) has another ground than a phone. */
interface GroundRule extends PageGround {
  wide?: Ground;
}

const WIDE = '(min-width: 1024px)';
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
/** True from 1024 px: where the header has its words, the black bar is gone, and dark grounds turn light. */
export const useWide = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );

/** Pages that are not in the table below: light, and they start below the header. */
const PLAIN: GroundRule = { ground: 'light', under: false };
/** Dark on every screen: a stage. */
const DARK: GroundRule = { ground: 'dark', under: true };
/** Dark on phones, light on computers: every opening of words, and every photo with its words beside it. */
const DAY: GroundRule = { ground: 'dark', wide: 'light', under: true };

/**
 * The ground of every address, for the first picture of a page (its own code may still be on the way). A page with one of
 * the openings of look/openings.tsx says it again itself, and what it says wins. The home page depends on the CMS: SiteLayout.
 */
const ROUTES: [RegExp, GroundRule][] = [
  [/^\/syze-inteligjente$/, DARK],
  [/^\/lentet$/, DARK],
  [/^\/optical-lab$/, DARK],
  // (the smart glasses of the shop; one that the CMS adds says it itself)
  [/^\/produkt\/(?:ray-ban-meta|meta-ray-ban|oakley-meta)-/, DARK],
  // (/rezervo, /kontakt and /rreth-nesh are white and start below the header: they need no line here)
  [/^\/(?:sherbimet|klinika|gjej-kornizen|lookbook|gjurmo-porosine|faqe\/[^/]+)$/, DAY],
  [/^\/produktet\/[^/]+$/, DAY],
  // (the lenses of the shop; one that the CMS adds says it itself)
  [/^\/produkt\/lente-/, DAY],
  [/^\/provo-virtualisht$/, { ground: 'dark', wide: 'light', under: false }],
  // advice and its articles: white from the top edge (without this the page moved up by the header while loading)
  [/^\/keshilla(?:\/[^/]+)?$/, { ground: 'light', under: true }],
];
/** The slideshow of the home page. */
export const HOME_GROUND = DAY;

/** The ground of a rule on this screen. */
export const groundFor = ({ ground, wide, under }: GroundRule, isWide: boolean): PageGround => ({ ground: isWide && wide ? wide : ground, under });

export const groundOf = (pathname: string): GroundRule => {
  const path = pathname.replace(/(.)\/$/, '$1');
  return ROUTES.find(([re]) => re.test(path))?.[1] ?? PLAIN;
};

/** What a page has said about itself (null: nothing, the table decides), and which one said it. */
const usePageGround = create<{ page: (PageGround & { path: string }) | null }>(() => ({ page: null }));

/**
 * What the page at this address has said. The former page's word does not count: while the next one is being put up it is
 * still there, and a wrong height at that moment moves the place that back and forward return to.
 */
export const useSaidGround = (pathname: string): PageGround | null => usePageGround((s) => (s.page?.path === pathname ? s.page : null));

/**
 * Said by an opening, or by a page that builds its own: `useGround('dark')`. `under: false` for a page whose first section
 * starts below the header. `wide`: the ground from 1024 px, where that is another one: `useGround('dark', { wide: 'light' })`.
 * Without a ground it says nothing, and the table decides.
 */
export function useGround(ground: Ground | undefined, { under = true, wide }: { under?: boolean; wide?: Ground } = {}) {
  const { pathname } = useLocation();
  const isWide = useWide();
  const now = ground && isWide && wide ? wide : ground;
  useLayoutEffect(() => {
    if (!now) return;
    const mine = { ground: now, under, path: pathname };
    usePageGround.setState({ page: mine });
    return () => {
      if (usePageGround.getState().page === mine) usePageGround.setState({ page: null });
    };
  }, [now, under, pathname]);
}

/** Parts of a page with another ground than its opening, which lie under the header right now. */
const useStageUnder = create<{ list: { ground: Ground }[] }>(() => ({ list: [] }));
/** The ground of such a part while it lies under the header (the header goes along with it), else undefined. */
export const useGroundUnder = () => useStageUnder((s) => s.list[s.list.length - 1]?.ground);

/** `ref`: a dark stage further down a light page (the 3D story of the home page). While it is under the header, the header is dark. */
export const useStage = (ref: RefObject<Element | null>) => usePart('dark', () => (ref.current ? [ref.current] : []));

/** The same for any parts of a page: `find` gives them, `again` changes when there are others (a page that is put up in steps). */
export function usePart(ground: Ground, find: () => Element[], again?: unknown) {
  const get = useRef(find);
  useLayoutEffect(() => {
    get.current = find;
  });
  useEffect(() => {
    const parts = get.current();
    if (!parts.length || !('IntersectionObserver' in window)) return;
    const me = { ground };
    const there = new Set<Element>();
    const set = (on: boolean) => {
      const { list } = useStageUnder.getState();
      if (on !== list.includes(me)) useStageUnder.setState({ list: on ? [...list, me] : list.filter((x) => x !== me) });
    };
    let io: IntersectionObserver | undefined;
    // (a strip of one pixel at the lower edge of the header)
    const watch = () => {
      io?.disconnect();
      there.clear();
      const y = (document.querySelector('.lk-head')?.getBoundingClientRect().height ?? 60) + 2;
      io = new IntersectionObserver((entries) => {
        for (const e of entries) there[e.isIntersecting ? 'add' : 'delete'](e.target);
        set(there.size > 0);
      }, { rootMargin: `-${y}px 0px -${Math.max(0, window.innerHeight - y - 1)}px 0px` });
      parts.forEach((el) => io?.observe(el));
    };
    watch();
    window.addEventListener('resize', watch);
    return () => {
      io?.disconnect();
      window.removeEventListener('resize', watch);
      set(false);
    };
  }, [ground, again]);
}
