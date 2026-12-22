// The place on a page the visitor comes back to with back, forward or a reload. The router remembers it; the pages have to
// know that it does: one that builds itself up bit by bit must be complete at once, and an anchor in the address must not
// pull the visitor away again.

/**
 * Every full page load starts as history key "default", so keying by it restored the previous page's scroll position onto a
 * different page opened in the same tab. Fresh loads are keyed by their address instead (a reload still comes back to where you
 * were), anchor included: a link to /#rezervo leads to the booking form, wherever the home page was left before. In-app
 * navigations keep their unique keys (back/forward).
 */
export const scrollKey = (location: { key: string; pathname: string; hash: string }) => (location.key === 'default' ? location.pathname + location.hash : location.key);

/** A position kept from before a reload. (Within a visit the router keeps them in memory, where this can't see them.) */
function hasSavedScroll(key: string) {
  try {
    return (JSON.parse(sessionStorage.getItem('react-router-scroll-positions') ?? '{}') as Record<string, number>)[key] > 0;
  } catch {
    return false;
  }
}

/** Has the visitor gone from the page he opened to another one? From then on every "POP" is a real way back or forward. */
let moved = false;
export const movedOn = () => {
  moved = true;
};

/** Back or forward within the visit. */
export const isWayBack = (type: string) => type === 'POP' && moved;
/** The same, or a reload of a page that had been scrolled. */
export const returnsToPlace = (type: string, location: Parameters<typeof scrollKey>[0]) => type === 'POP' && (moved || hasSavedScroll(scrollKey(location)));
