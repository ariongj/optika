// The gold button in the black bar at the bottom of a phone belongs to the page on screen:
//   useDock({ label: 'Shto në shportë', onClick: add })
//   useDock({ label: 'Vazhdo', to: '/pagesa' })
//   useDock(null)          hides the whole bar (camera, simulator, try-on)
//   useDock(undefined)     no wish: "Rezervo", or the bag with its sum once something is in it
import { useLayoutEffect, useRef } from 'react';
import { create } from 'zustand';

export type DockWish = {
  label: string;
  /** Longer name for screen readers, when the label alone does not say enough */
  aria?: string;
  disabled?: boolean;
} & ({ to: string; onClick?: () => void } | { to?: undefined; onClick: () => void });

interface Entry {
  id: number;
  wish: DockWish | null;
}

/** The wishes of what is on screen, the latest one last: that one counts. */
export const useDockStore = create<{ list: Entry[] }>(() => ({ list: [] }));

let next = 1;
const put = (e: Entry) =>
  useDockStore.setState((s) => (s.list.some((x) => x.id === e.id) ? { list: s.list.map((x) => (x.id === e.id ? e : x)) } : { list: [...s.list, e] }));
const drop = (id: number) => useDockStore.setState((s) => (s.list.some((x) => x.id === id) ? { list: s.list.filter((x) => x.id !== id) } : s));

export function useDock(wish: DockWish | null | undefined) {
  const id = useRef(0);
  if (!id.current) id.current = next++;
  // the page may pass a new function every time it renders: the bar always calls the latest one, and is not drawn again for it
  const click = useRef<(() => void) | undefined>(undefined);
  useLayoutEffect(() => {
    click.current = wish?.onClick;
  });
  const none = wish === undefined;
  const hide = wish === null;
  const { label, aria, disabled, to } = wish ?? {};
  const acts = !!wish?.onClick;
  useLayoutEffect(() => {
    if (none) drop(id.current);
    else if (hide || !label) put({ id: id.current, wish: null });
    else {
      const press = () => click.current?.();
      put({ id: id.current, wish: to !== undefined ? { label, aria, disabled, to, onClick: acts ? press : undefined } : { label, aria, disabled, onClick: press } });
    }
  }, [none, hide, label, aria, disabled, to, acts]);
  useLayoutEffect(() => () => drop(id.current), []);
}

/** What the page wants: its button, null for no bar at all, undefined for no wish. */
export const useDockWish = () => useDockStore((s) => s.list[s.list.length - 1]?.wish);
