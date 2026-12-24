// Saved demo data of earlier versions, step by step up to the present one. A step runs once, on data older than itself, so
// whatever the shop has written itself stays: texts change only where they still read as delivered (15–17 → 18), and a
// new section that the shop then removes does not come back (→ 19), and the home page's first photo changes only where it is
// still the delivered one (→ 20).
import { buildPlacements } from '@/data/cms';
import { createSeed, DB_VERSION } from '@/data/seed';
import { DEFAULT_BRAND } from '@/lib/color';
import { defaultLocation } from '@/lib/locations';
import type { Discount, HomeSection, L10n, Offer, Placement, Product, Service, Settings } from '@/lib/types';
import type { StoreTheme } from '@/admin/components/store/theme';
import type { DbStore } from './db';

type Pairs = [old: string, now: string][];
/** Replaces fixed pieces of text anywhere in `x` (as stored, so quotes and line breaks are the escaped ones). */
const retext = <T>(x: T, pairs: Pairs): T => (x ? (JSON.parse(pairs.reduce((t, [a, b]) => t.split(a).join(b), JSON.stringify(x))) as T) : x);

/** "Up to −20%" on a flat 20%, and the code without its minimum. */
const SALE: Pairs = [
  [' Kraj sezone: do −20%.', ''],
  [' Fund sezoni: deri −20%.', ''],
  [' End of season: up to −20%.', ''],
  ['Naočare za sunce do *−20%*', 'Naočare za sunce *−20%*'],
  ['Syze dielli deri *−20%*', 'Syze dielli *−20%*'],
  ['Sunglasses up to *−20%*', 'Sunglasses *−20%*'],
  ['Sa kodom MIFTARI10 ostvarujete dodatnih 10%.', 'Uz kod MIFTARI10 dodatnih 10% za porudžbine od 100 €.'],
  ['Me kodin MIFTARI10 përfitoni edhe 10% shtesë.', 'Me kodin MIFTARI10 përfitoni edhe 10% shtesë për porosi nga 100 €.'],
  ['Use code MIFTARI10 for an extra 10% off.', 'Use code MIFTARI10 for an extra 10% off orders from €100.'],
];
const PAGES: Pairs = [
  [' (ProCredit Bank Kosovo)', ''],
  ['\\n- **Platnom karticom** — uskoro', ''],
  ['\\n- **Kartelë pagese** — së shpejti', ''],
  ['\\n- **Card** — coming soon', ''],
  ['; plaćanje karticom uskoro', ''],
  ['; pagesa me kartelë së shpejti', ''],
  ['; card payment is coming soon', ''],
];
const SERVICES: Pairs = [
  ['kod optometriste. 15 € — besplatno uz', 'kod optometriste. Besplatno uz'],
  ['te optometristi. 15 € — falas me', 'te optometristi. Falas me'],
  ['with our optometrist. €15 — free when', 'with our optometrist. Free when'],
  ['i podešavanje drški. Besplatno.', 'i podešavanje drški. Podešavanja su besplatna 30 dana od preuzimanja, a uz Negu+ cele godine.'],
  ['dhe rregullimi i bishtave. Falas.', 'dhe rregullimi i bishtave. Rregullimet janë falas 30 ditë pas dorëzimit, me Kujdes+ gjatë gjithë vitit.'],
  ['and temple adjustment. Free.', 'and temple adjustment. Adjustments are free for 30 days after collection, all year with Care+.'],
];
/** The day each page's text was last changed: before, a page claimed the day the visitor first came. */
const PAGE_DAY: Record<string, string> = {
  'pg-dostava': '2026-12-22', 'pg-uslovi': '2026-12-22', 'pg-reklamacije': '2026-10-09', 'pg-kujdes': '2026-10-09', 'pg-receta': '2026-11-12', 'pg-privatnost': '2026-11-12',
};
const OFFER_PLACES: Record<string, [string, Offer['placements']]> = {
  'of-dielli': ['banner,announcement,home-block', ['banner', 'announcement']],
  'of-mireseardhja': ['banner,home-block', ['banner']],
  'of-korniza-lente': ['home-block', []],
};

const isOf = <K extends HomeSection['type']>(type: K) => (s: HomeSection): s is Extract<HomeSection, { type: K }> => s.type === type;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const empty = (): L10n => ({ me: '', sq: '', en: '' });

/** The home page's first photo as delivered up to version 19 (a portrait in the dark), and what was said about it. */
const DARK_FIRST = '/images/hero/optical.webp';
const DARK_ALT = 'Grua me syze në ngjyrë breshke, në sfond të errët';

function to18(old: DbStore): DbStore {
  const seed = createSeed();
  const faq = seed.home.find(isOf('faq'))?.data.items.at(-1);
  // (compared with what was delivered then: the first slide had its former photo)
  const seedSlides = (seed.home.find(isOf('hero'))?.data.slides ?? []).map(({ imageMobile, focal, ...s }) => (imageMobile || focal ? { ...s, image: DARK_FIRST } : s));
  const heroSection = retext((old.home ?? []).find(isOf('hero')), SALE);
  const hero = heroSection?.data;
  const made = heroSection ? buildPlacements([heroSection]) : [];

  const home = <T extends HomeSection[] | null | undefined>(list: T): T =>
    retext(list, SALE)?.map((s) =>
      isOf('faq')(s) && faq ? { ...s, data: { ...s.data, items: s.data.items.map((q) => (q.a.sq.startsWith('Kontrollet bëhen me termin. Rezervoni përmes formularit në këtë faqe') ? { ...q, a: faq.a } : q)) } } : s,
    ) as T;

  /** The slideshow lives in Slideshow & banners now: slides the shop had changed in the page builder move there. */
  const placement = (p: Placement): Placement => {
    const was = seed.placements.find((x) => x.id === p.id);
    const i = seedSlides.findIndex((s) => p.id === `pl-${s.id}`);
    const s = i >= 0 ? hero?.slides.find((x) => x.id === seedSlides[i].id) : undefined;
    // (another picture: the description of the old one goes)
    const alt = s && s.image !== p.image ? made.find((x) => x.id === p.id)?.alt : undefined;
    if (s && !same(s, seedSlides[i])) return { ...p, eyebrow: s.eyebrow, title: s.title, subtitle: s.subtitle, cta: s.primary, secondary: s.secondary, image: s.image, alt: alt ?? p.alt };
    if (p.id === 'pl-b1' && p.overlay === 30) return { ...p, overlay: 50 };
    if (p.id === 'pl-b2' && was && p.cta.href === '/produktet' && p.cta.label.sq === 'Blini tani') return { ...p, cta: was.cta };
    return p;
  };

  const placements = (): Placement[] => {
    const list = retext(old.placements ?? seed.placements, SALE).map(placement);
    const ids = (x: { id: string }[]) => x.map((v) => v.id);
    if (!hero || same(ids(hero.slides), ids(seedSlides))) return list;
    // slides added, removed or put in another order there: the home page keeps showing the same ones
    const slides = hero.slides.map((x, i) => ({ ...(list.find((p) => p.id === `pl-${x.id}`) ?? made.find((p) => p.id === `pl-${x.id}`)!), order: i + 1 }));
    const rest = list.filter((p) => !ids(slides).includes(p.id));
    const after = ids(rest.filter((p) => p.position === 'home-hero').sort((a, b) => a.order - b.order));
    return [
      ...slides,
      ...rest.map((p): Placement => {
        if (p.position !== 'home-hero') return p;
        const removed = seedSlides.some((x) => p.id === `pl-${x.id}`);
        return { ...p, order: slides.length + 1 + after.indexOf(p.id), ...(removed ? { status: 'draft' } : {}) };
      }),
    ];
  };

  const s: Settings & { theme?: StoreTheme } = old.settings;
  // the shop's address is that of the default location now: one typed in Settings → General moves there
  const at = { address: s.address ?? seed.settings.address, city: s.city ?? seed.settings.city };
  const delivered = (x: { address: string; city: string }) => x.address === seed.settings.address && x.city === seed.settings.city;
  const store = defaultLocation(s);
  const moved = !!store && delivered(store) && !delivered(at) ? store.id : '';
  const settings: typeof s = {
    ...s,
    announcements: (s.announcements ?? []).filter((a) => a?.sq !== 'Fund sezoni: deri −20% në syze dielli'),
    brandColor: s.brandColor === '#776440' ? DEFAULT_BRAND : s.brandColor,
    locations: s.locations?.map((x) => (x.id === moved ? { ...x, ...at } : x.id === 'loc-klinika' && x.address === 'Klinika e syve' ? { ...x, address: '' } : x)),
    // parts missing from a saved theme are filled in when it is read (readTheme)
    ...(hero?.autoplay === false ? { theme: { ...s.theme, slideshow: { ...s.theme?.slideshow, autoplay: false } } as StoreTheme } : {}),
  };

  return {
    ...old,
    settings,
    home: home(old.home),
    homeDraft: home(old.homeDraft) ?? null,
    placements: placements(),
    offers: (old.offers ?? []).map((o) => (OFFER_PLACES[o.id]?.[0] === o.placements?.join() ? { ...o, placements: OFFER_PLACES[o.id][1] } : o)),
    services: retext(old.services, SERVICES)?.map((x: Service) => (x.id === 'sv-marrja' && x.price === 0 ? { ...x, price: undefined } : x)),
    pages: (old.pages ?? []).map((p) => {
      const now = seed.pages.find((x) => x.id === p.id);
      const next = retext(p, PAGES);
      return now && PAGE_DAY[p.id] && same(next.body, now.body) ? { ...next, updatedAt: `${PAGE_DAY[p.id]}T10:00:00.000Z` } : next;
    }),
    products: (old.products ?? []).map((p: Product) => ({ ...p, specs: retext(p.specs, [['"1 vjet"', '"1 vit"'], ['"1 years"', '"1 year"']]) })),
    // the old editor copied the internal name into an empty public title
    discounts: (old.discounts ?? []).map((d: Discount) => (d.publicTitle && [d.publicTitle.me, d.publicTitle.sq, d.publicTitle.en].every((x) => x === d.title) ? { ...d, publicTitle: empty() } : d)),
  };
}

/** The home page gets its story of the glasses that come apart, where a new shop has it: after the collections. */
function to19(old: DbStore): DbStore {
  const story = createSeed().home.find(isOf('anatomy'));
  const add = <T extends HomeSection[] | null | undefined>(list: T): T => {
    if (!list || !story || list.some(isOf('anatomy'))) return list;
    const types = list.map((s) => s.type);
    const i = (['categories', 'trust', 'hero'] as const).map((k) => types.lastIndexOf(k)).find((x) => x >= 0) ?? list.length - 1;
    return [...list.slice(0, i + 1), story, ...list.slice(i + 1)] as T;
  };
  // (earlier versions of the page in its history stay what they were)
  return { ...old, home: add(old.home), homeDraft: add(old.homeDraft) ?? null };
}

/**
 * The first slide gets the photo a new shop has: a light one on computers, the former one on phones. Only while it still has
 * the delivered photo, without a crop, a phone photo or a description of the shop's own.
 */
function to20(old: DbStore): DbStore {
  const seed = createSeed();
  const slide = seed.home.find(isOf('hero'))?.data.slides[0];
  const now = seed.placements.find((p) => p.id === `pl-${slide?.id}`);
  if (!slide || !now) return old;
  const { image, imageMobile, focal } = slide;
  const delivered = (x: { image: string; imageMobile?: string; focal?: unknown; focalMobile?: unknown }) => x.image === DARK_FIRST && !x.imageMobile && !x.focal && !x.focalMobile;
  const home = <T extends HomeSection[] | null | undefined>(list: T): T =>
    list?.map((s) => (isOf('hero')(s) ? { ...s, data: { ...s.data, slides: s.data.slides.map((x) => (x.id === slide.id && delivered(x) ? { ...x, image, imageMobile, focal } : x)) } } : s)) as T;
  return {
    ...old,
    home: home(old.home),
    homeDraft: home(old.homeDraft) ?? null,
    placements: old.placements?.map((p) => (p.id === now.id && delivered(p) ? { ...p, image, imageMobile, focal, alt: !p.alt || p.alt.sq === DARK_ALT ? now.alt : p.alt } : p)),
  };
}

export function upgradeDb(old: DbStore, from = old.version ?? 15): DbStore {
  let db = old;
  if (from < 18) db = to18(db);
  if (from < 19) db = to19(db);
  if (from < 20) db = to20(db);
  return { ...db, version: DB_VERSION };
}
