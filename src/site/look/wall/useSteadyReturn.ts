import { useLayoutEffect } from 'react';

/**
 * Back from a product to the same place. The header takes room of its own until a page has said that its opening runs up
 * under it; the browser then "holds" the place just restored and ends up one header too high. For that moment it must not.
 */
export function useSteadyReturn() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('overflow-anchor', 'none');
    const t = window.setTimeout(() => root.style.removeProperty('overflow-anchor'), 300);
    return () => {
      clearTimeout(t);
      root.style.removeProperty('overflow-anchor');
    };
  }, []);
}
