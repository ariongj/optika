// Saved demo data of earlier versions, step by step up to the present one. A step runs once, on data older than itself, so
// whatever the shop has written itself stays: texts change only where they still read as delivered (15–17 → 18), and a
// new section that the shop then removes does not come back (→ 19). Version 20 was the redesign of 23 and 24 December 2026,
// taken back: only its first photo of the home page is undone (→ 21). What was untrue goes: the price of Kujdes+, a sample
// training told to visitors as a real one, two covers with a price number on the lens (→ 22).
import { buildCollections, buildPlacements } from '@/data/cms';
import { createSeed, DB_VERSION } from '@/data/seed';
import { DEFAULT_BRAND } from '@/lib/color';
import { defaultLocation } from '@/lib/locations';
import type { Discount, HomeSection, L10n, Offer, Placement, Product, Service, Settings } from '@/lib/types';
import type { StoreTheme } from '@/admin/components/store/theme';
import type { BookingRules } from '@/admin/components/appointments/rules';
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
/** Kujdes+ costs what the bag charges: by the price of the frame, not by its kind. */
const CARE: Pairs = [
  ['Košta 25 € za dioptrijske naočare i 19 € za naočare za sunce, a dodajete', 'Košta 15 € za okvire ispod 100 € i 25 € za okvire od 100 €, a dodajete'],
  ['Kushton 25 € për syze optike dhe 19 € për syze dielli dhe e shtoni', 'Kushton 15 € për korniza nën 100 € dhe 25 € për korniza nga 100 €, dhe e shtoni'],
  ['It costs €25 for optical frames and €19 for sunglasses, and you add', 'It costs €15 for frames under €100 and €25 for frames from €100, and you add'],
  ['- **25 €** za dioptrijske naočare\\n- **19 €** za naočare za sunce', '- **15 €** za okvire ispod 100 €\\n- **25 €** za okvire od 100 €'],
  ['- **25 €** për syze optike\\n- **19 €** për syze dielli', '- **15 €** për korniza nën 100 €\\n- **25 €** për korniza nga 100 €'],
  ['- **€25** for optical frames\\n- **€19** for sunglasses', '- **€15** for frames under €100\\n- **€25** for frames from €100'],
];
/** The day each page's text was last changed: before, a page claimed the day the visitor first came. */
const PAGE_DAY: Record<string, string> = {
  'pg-dostava': '2026-12-22', 'pg-uslovi': '2026-12-22', 'pg-reklamacije': '2026-10-09', 'pg-receta': '2026-11-12', 'pg-privatnost': '2026-11-12',
};
const OFFER_PLACES: Record<string, [string, Offer['placements']]> = {
  'of-dielli': ['banner,announcement,home-block', ['banner', 'announcement']],
  'of-mireseardhja': ['banner,home-block', ['banner']],
  'of-korniza-lente': ['home-block', []],
};

const isOf = <K extends HomeSection['type']>(type: K) => (s: HomeSection): s is Extract<HomeSection, { type: K }> => s.type === type;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const empty = (): L10n => ({ me: '', sq: '', en: '' });

function to18(old: DbStore): DbStore {
  const seed = createSeed();
  const faq = seed.home.find(isOf('faq'))?.data.items.at(-1);
  const seedSlides = seed.home.find(isOf('hero'))?.data.slides ?? [];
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

/** The home page's first photo as the redesign delivered it (stored with or without the base of the site in front). */
const REDESIGN_FIRST = /(^|\/)images\/lookbook\/editorial\.webp$/;

/** Data of the redesign (version 20): the first slide has its former photo again, unless the shop has chosen another one. */
function from20(old: DbStore): DbStore {
  const seed = createSeed();
  const slide = seed.home.find(isOf('hero'))?.data.slides[0];
  const now = seed.placements.find((p) => p.id === `pl-${slide?.id}`);
  if (!slide || !now) return old;
  type Photo = { id: string; image: string; imageMobile?: string; focal?: { x: number; y: number } };
  const back = <T extends Photo>(x: T): T => {
    if (!REDESIGN_FIRST.test(x.image) || !x.imageMobile?.endsWith('hero/optical-m.webp') || !same(x.focal, { x: 72, y: 14 })) return x;
    const { imageMobile: _m, focal: _f, ...rest } = x;
    return { ...rest, image: slide.image } as T;
  };
  const home = <T extends HomeSection[] | null | undefined>(list: T): T =>
    list?.map((s) => (isOf('hero')(s) ? { ...s, data: { ...s.data, slides: s.data.slides.map((x) => (x.id === slide.id ? back(x) : x)) } } : s)) as T;
  return {
    ...old,
    home: home(old.home),
    homeDraft: home(old.homeDraft) ?? null,
    placements: old.placements?.map((p) => {
      const was = p.id === now.id ? back(p) : p;
      return was === p ? p : { ...was, alt: p.alt?.sq === 'Grua me syze në ngjyrë breshke' ? now.alt : p.alt };
    }),
  };
}

/** The covers of two collections as they were delivered, photos of the product with a number written on the lens. */
const NUMBERED: Record<string, RegExp> = {
  'col-ekran': /(^|\/)images\/p\/guess-gu50332-o218-1\.webp$/,
  'col-bestseleri': /(^|\/)images\/p\/guess-gu50192-o215-1\.webp$/,
};

/** Data up to version 21: the price of Kujdes+ in the questions and on its page, the sample training, the two covers. */
function from21(old: DbStore): DbStore {
  const covers = buildCollections(new Date());
  const faq = <T extends HomeSection[] | null | undefined>(list: T): T => list?.map((s) => (isOf('faq')(s) ? retext(s, CARE) : s)) as T;
  // (stored only since the shop saved its rules, and then with the sample of that day)
  const settings: Settings & { booking?: Partial<BookingRules> } = old.settings;
  const { booking } = settings;
  return {
    ...old,
    settings: booking?.exceptions ? ({ ...settings, booking: { ...booking, exceptions: booking.exceptions.filter((e) => e.id !== 'ex-trajnim') } } as Settings) : settings,
    home: faq(old.home),
    homeDraft: faq(old.homeDraft) ?? null,
    pages: old.pages?.map((p) => {
      const next = p.id === 'pg-kujdes' ? retext(p, CARE) : p;
      return same(next, p) ? p : { ...next, updatedAt: '2026-12-24T10:00:00.000Z' };
    }),
    collections: old.collections?.map((c) => (NUMBERED[c.id]?.test(c.image ?? '') ? { ...c, image: covers.find((x) => x.id === c.id)?.image ?? c.image } : c)),
  };
}

export function upgradeDb(old: DbStore, from = old.version ?? 15): DbStore {
  let db = old;
  if (from < 18) db = to18(db);
  if (from < 19) db = to19(db);
  if (from === 20) db = from20(db);
  if (from < 22) db = from21(db);
  return { ...db, version: DB_VERSION };
}
