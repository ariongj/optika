import { useEffect, useRef } from 'react';
import { scrollMotion } from '@/lib/utils';

/**
 * For a request form that swaps itself for a (much shorter) thank-you card. Put `form` on the <form> and `card` on the
 * card (with tabIndex={-1}): after a send that was refused the first field with an error is focused and brought on screen,
 * after a successful one the card is.
 * `tries` = something new for every refused send, and only then: a form whose errors go away while they are corrected counts
 * its sends, or a corrected name would throw the visitor on into the telephone.
 */
export function useFormFocus(tries: unknown, sent: unknown) {
  const form = useRef<HTMLFormElement>(null);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => show(form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')), [tries]);
  useEffect(() => {
    if (sent) show(card.current);
  }, [sent]);
  return { form, card };
}

function show(el: HTMLElement | null | undefined) {
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ behavior: scrollMotion(), block: 'center' });
}
