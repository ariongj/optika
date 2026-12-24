// The keyboard in the forms of these pages: a browser scrolls a large field only as far as the writing mark in it.
import type { FocusEvent } from 'react';

/** On the element around a form (onFocus): the message field is shown whole when it is reached. */
export const showWhole = (e: FocusEvent<HTMLElement>) => {
  const field = e.target;
  if (field instanceof HTMLTextAreaElement) requestAnimationFrame(() => field.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
};
