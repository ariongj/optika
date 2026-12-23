import { useEffect, useRef, type RefObject } from 'react';

/**
 * After "show 24 more" (or "show all") the keyboard goes on at the first product that has just come in, instead of falling
 * back to the start of the page with the button that is gone. Call what it returns when the button is pressed.
 */
export function useGoOn(box: RefObject<HTMLElement | null>, count: number) {
  const from = useRef<number | null>(null);
  useEffect(() => {
    if (from.current === null || count <= from.current) return;
    const el = box.current?.querySelectorAll<HTMLElement>('.lk-tile a[data-photo]')[from.current];
    from.current = null;
    el?.focus({ preventScroll: true });
  }, [box, count]);
  return () => {
    from.current = count;
  };
}

/** Something in the list was reset, and the button that did it is gone: on to the first word of the sentence, or to the line above the list. */
export function focusList() {
  const all = document.querySelectorAll<HTMLElement>('main .lk-wall-word, main .lk-wall-bar :is(button, select)');
  [...all].find((e) => e.getClientRects().length > 0)?.focus({ preventScroll: true });
}
