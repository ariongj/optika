// From card to product and back: the photo of the product that is opened moves from its card to its place on the product
// page, and returns to the card when the visitor goes back. It rides on the cross-fade between pages (View Transitions,
// see the end of App.tsx) and exists only where that does; without it nothing here is ever called.
//
// A travelling photo is one element of the old page and one of the new page with the same `view-transition-name`. A name
// that is there twice makes the browser drop the whole transition, so names are given for one journey only, to exactly
// the card that was pressed:
//   depart()  just before the browser takes its picture of the old page
//   arrive()  when the new page is in the document and scrolled to its place, before it is drawn
//   carriedPhoto() lets the gallery show the small photo of the card until its own large one is there

const PHOTO = 'product-photo';
const HEADER = 'site-header';

type Journey = { slug: string; to: 'gallery' | 'card'; src: string };
let journey: Journey | null = null;
let named: HTMLElement[] = [];
let pressed: HTMLElement | null = null;

const slugOf = (path: string) => /\/produkt\/([^/?#]+)/.exec(path)?.[1] ?? null;
const cards = (slug: string) => [...document.querySelectorAll<HTMLElement>('[data-photo]')].filter((e) => e.dataset.photo === slug);
const gallery = () => document.querySelector<HTMLElement>('[data-photo-main]');

/** Enough of it is on the screen for the eye to follow it. */
function inView(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el?.isConnected) return false;
  const r = el.getBoundingClientRect();
  const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
  const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  return r.width > 0 && w > r.width * 0.35 && h > r.height * 0.25;
}

function name(el: HTMLElement | null, value: string) {
  if (!el) return;
  el.style.setProperty('view-transition-name', value);
  named.push(el);
}
function clear() {
  for (const el of named) {
    el.style.removeProperty('view-transition-name');
    delete el.dataset.travel;
  }
  named = [];
}

/** Which card was pressed: a product can be on a page more than once. */
export function watchCards() {
  document.addEventListener(
    'click',
    (e) => {
      pressed = (e.target as Element | null)?.closest?.('article')?.querySelector<HTMLElement>('[data-photo]') ?? null;
    },
    { capture: true, passive: true },
  );
}

/** The old page is still up and a cross-fade to the new one is about to start. */
export function depart(from: string, to: string) {
  clear();
  journey = null;
  const a = slugOf(from);
  const b = slugOf(to);
  if (a === b) return;
  if (b && pressed?.dataset.photo === b && inView(pressed)) {
    const img = pressed.querySelector('img');
    journey = { slug: b, to: 'gallery', src: img?.complete && img.naturalWidth ? img.currentSrc : '' };
    name(pressed, PHOTO);
  } else if (a && inView(gallery())) {
    journey = { slug: a, to: 'card', src: '' };
    // it leaves at its own size, not zoomed in under the mouse
    for (const slide of gallery()!.querySelectorAll<HTMLElement>('[data-zoom]')) {
      if (slide.firstElementChild) (slide.firstElementChild as HTMLElement).style.transition = 'none';
      delete slide.dataset.zoom;
    }
    name(gallery(), PHOTO);
  } else return;
  // the header stays above the photo that passes it
  name(document.querySelector('header'), HEADER);
}

/** The new page is in place. */
export function arrive(path: string) {
  const j = journey;
  journey = null;
  if (!j) return;
  clear();
  const target = j.to === 'gallery' ? (slugOf(path) === j.slug ? gallery() : null) : (cards(j.slug).find(inView) ?? null);
  name(document.querySelector('header'), HEADER);
  if (target && inView(target)) {
    // (its photo is shown at once instead of fading in: see [data-travel] in app.css)
    target.dataset.travel = '';
    name(target, PHOTO);
  }
  window.setTimeout(() => !journey && clear(), 1200);
}

/** The photo of this product as its card showed it, while it is on its way to the product page. */
export const carriedPhoto = () => (journey?.to === 'gallery' ? journey.src : '');
