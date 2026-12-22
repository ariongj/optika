// Saved demo data from before 2026-12-22 (versions 15–17) → version 18. Texts change only where they still read as delivered,
// so whatever the shop has written itself stays.
import { createSeed, DB_VERSION } from '@/data/seed';
import { DEFAULT_BRAND } from '@/lib/color';
import type { Discount, HomeSection, L10n, Offer, Placement, Product, Service, Settings } from '@/lib/types';
import type { StoreTheme } from '@/admin/components/store/theme';
import type { DbStore } from './db';

type Pairs = [old: string, now: string][];
/** Replaces fixed pieces of text anywhere in `x` (as stored, so quotes and line breaks are the escaped ones). */
const retext = <T>(x: T, pairs: Pairs): T => (x ? (JSON.parse(pairs.reduce((t, [a, b]) => t.split(a).join(b), JSON.stringify(x))) as T) : x);

/** "Up to −20%" on a flat 20%. */
const SALE: Pairs = [
  [' Kraj sezone: do −20%.', ''],
  [' Fund sezoni: deri −20%.', ''],
  [' End of season: up to −20%.', ''],
  ['Naočare za sunce do *−20%*', 'Naočare za sunce *−20%*'],
  ['Syze dielli deri *−20%*', 'Syze dielli *−20%*'],
  ['Sunglasses up to *−20%*', 'Sunglasses *−20%*'],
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

export function upgradeDb(old: DbStore): DbStore {
  const seed = createSeed();
  const faq = seed.home.find(isOf('faq'))?.data.items.at(-1);
  const seedSlides = seed.home.find(isOf('hero'))?.data.slides ?? [];
  const hero = (old.home ?? []).find(isOf('hero'))?.data;

  const home = <T extends HomeSection[] | null | undefined>(list: T): T =>
    retext(list, SALE)?.map((s) =>
      isOf('faq')(s) && faq ? { ...s, data: { ...s.data, items: s.data.items.map((q) => (q.a.sq.startsWith('Kontrollet bëhen me termin. Rezervoni përmes formularit në këtë faqe') ? { ...q, a: faq.a } : q)) } } : s,
    ) as T;

  /** The slideshow lives in Slideshow & banners now: slides the shop had changed in the page builder move there. */
  const placement = (p: Placement): Placement => {
    const was = seed.placements.find((x) => x.id === p.id);
    const i = seedSlides.findIndex((s) => p.id === `pl-${s.id}`);
    const s = i >= 0 ? hero?.slides.find((x) => x.id === seedSlides[i].id) : undefined;
    if (s && !same(s, seedSlides[i])) return { ...p, eyebrow: s.eyebrow, title: s.title, subtitle: s.subtitle, cta: s.primary, secondary: s.secondary, image: s.image };
    if (p.id === 'pl-b1' && p.overlay === 30) return { ...p, overlay: 50 };
    if (p.id === 'pl-b2' && was && p.cta.href === '/produktet' && p.cta.label.sq === 'Blini tani') return { ...p, cta: was.cta };
    return p;
  };

  const s: Settings & { theme?: StoreTheme } = old.settings;
  const settings: typeof s = {
    ...s,
    announcements: (s.announcements ?? []).filter((a) => a?.sq !== 'Fund sezoni: deri −20% në syze dielli'),
    brandColor: s.brandColor === '#776440' ? DEFAULT_BRAND : s.brandColor,
    locations: s.locations?.map((x) => (x.id === 'loc-klinika' && x.address === 'Klinika e syve' ? { ...x, address: '' } : x)),
    // parts missing from a saved theme are filled in when it is read (readTheme)
    ...(hero?.autoplay === false ? { theme: { ...s.theme, slideshow: { ...s.theme?.slideshow, autoplay: false } } as StoreTheme } : {}),
  };

  return {
    ...old,
    version: DB_VERSION,
    settings,
    home: home(old.home),
    homeDraft: home(old.homeDraft),
    placements: (old.placements ?? seed.placements).map(placement),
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
