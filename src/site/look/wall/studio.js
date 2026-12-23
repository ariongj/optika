// Product photos of the shop in which more than the glasses can be seen. They were taken before the plain ground was set
// up: behind the pair stand the light box, a chair, a shelf of books. The glasses are fine; so these photos keep their place
// everywhere, but what is above the pair fades out (wall.css, .lk-wall-busy), and the first view of all products does not
// open with them. A photo taken anew in the CMS has another name and is left alone.
// Plain JavaScript, because the static first screen is drawn with it too (scripts/openings/wall.mjs).

const BUSY = /-(?:d(?:00\d|01[01])|o(?:00\d|01[0-8]|164|17[127]|18[124]))-\d(?:-sm)?\.webp$/;
export const busyGround = (src) => BUSY.test(src ?? '');

/** Pairs photographed or drawn on black: no pale ground there that could go on across a page. */
const DARK = /(?:-o23[67]-\d|-dark)(?:-sm)?\.webp$/;
export const darkGround = (src) => DARK.test(src ?? '');

/** For the tile of a product: what its photo needs (wall.css). */
export const tileClass = (src) => (busyGround(src) ? 'lk-wall-busy' : undefined);
