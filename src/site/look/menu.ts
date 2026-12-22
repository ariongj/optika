// The one menu of the site (layout/SiteMenu.tsx): opened from the header and from the black bar on phones.
import { create } from 'zustand';

interface MenuState {
  open: boolean;
  /** The entry that opens with it (its links under it are shown) */
  at: string | null;
  show: (at?: string) => void;
  hide: () => void;
}

export const useMenu = create<MenuState>((set) => ({
  open: false,
  at: null,
  show: (at) => set({ open: true, at: at ?? null }),
  hide: () => set({ open: false }),
}));
