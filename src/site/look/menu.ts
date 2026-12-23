// The one menu of the site (layout/SiteMenu.tsx): opened from the header and from the black bar on phones.
import { create } from 'zustand';

interface MenuState {
  open: boolean;
  /** The entry that opens with it (its links under it are shown) */
  at: string | null;
  show: (at?: string) => void;
  hide: () => void;
  /** For a link in the menu: it stays until the new page is there, and goes away over that one. */
  leave: () => void;
}

let late: number | undefined;

export const useMenu = create<MenuState>((set, get) => ({
  open: false,
  at: null,
  show: (at) => {
    clearTimeout(late);
    set({ open: true, at: at ?? null });
  },
  hide: () => {
    clearTimeout(late);
    set({ open: false });
  },
  leave: () => {
    const from = window.location.pathname + window.location.search;
    clearTimeout(late);
    // (the address changes with the click, the page once its code is here; SiteMenu.tsx closes the menu then. A link to the
    // same page closes it at once, and so does a page that keeps us waiting.)
    late = window.setTimeout(() => {
      if (window.location.pathname + window.location.search === from) get().hide();
      else late = window.setTimeout(() => get().hide(), 2500);
    });
  },
}));
