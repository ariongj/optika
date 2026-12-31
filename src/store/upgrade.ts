// Saved demo data of earlier versions, step by step up to the present one. A step runs once, on data older than itself, so
// whatever the shop has written itself stays: texts change only where they still read as delivered (15–17 → 18), and a
// new section that the shop then removes does not come back (→ 19). Version 20 was the redesign of 23 and 24 December 2026,
// taken back: only its first photo of the home page is undone (→ 21). What was untrue goes: the price of Kujdes+, a sample
// training told to visitors as a real one, two covers with a price number on the lens (→ 22), and what the smart glasses
// were said to have but the makers do not sell: colours, lenses, markets, "specifications vary" (→ 23).
import { buildCollections, buildPlacements } from '@/data/cms';
import { createSeed, DB_VERSION } from '@/data/seed';
import { DEFAULT_BRAND } from '@/lib/color';
import { defaultLocation } from '@/lib/locations';
import type { Discount, HomeSection, L10n, Offer, Placement, Product, ProductOption, ProductOptionValue, ProductSpec, Service, Settings } from '@/lib/types';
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

/** A short fingerprint of some texts. */
const mark = (...x: unknown[]) => {
  let h = 5381;
  for (const c of JSON.stringify(x)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return h.toString(36);
};
const words = (x: L10n) => [x.me, x.sq, x.en];
const valueMark = (id: string, o: string, v: ProductOptionValue) => mark(id, o, v.id, words(v.label), v.swatch ?? '', v.priceDelta ?? 0);
const rowMark = (id: string, r: ProductSpec) => mark(id, words(r.label), words(r.value));
/**
 * The six smart glasses as they were delivered up to version 22 (the same since they came in): the fingerprints of the texts,
 * colours, lenses and lines that were wrong, and of each whole list. Whatever reads otherwise is the shop's own and stays.
 */
const SMART_WAS = new Set(
  (
    '16ptk4c 1hi6hsn 1ct2ksy lc31ab 12mmljx 71nfdw 1jms3zd 1htgsyu lu0umr 19m72jo qylbsu 90w5rh 102c2z8 1g2gpvw qvssm1 c2oiu0 1i34mbq 9cyebt ' +
    '14btjs9 10swr00 aaavka kihee1 o9aizi 1ckvuww 69mg9z if91jr 1i9p5f9 1qgf065 r4wwcg 384qp1 1isxa26 hp0k9x mpew2a 179j3nh 9l9wo8 dk2bcg aljzie ' +
    '4dvvm5 96b3wo 1p7db96 qbdhn2 uqh56i 6muu3q 1nkd32q 1l2zbm4 1qiks3m pj4q1h v46uru 1pqpxy8 irv75v y25sv6 hi6syi 1nw0w5b 17cmret qfijx0 qzdvft ' +
    'wdlp5t 1s1lx3r 13xrh2s'
  ).split(' '),
);
/** The delivered choices that do not exist, and the real one that takes their place (one with the same id goes first). */
const SMART_NOW: Record<string, string> = {
  gold: 'havana', black: 'shiny-black', silver: 'umber', brown: 'grey-lilac',
  'sg-original': 'sg-transitions', 'sg-rx': 'sg-transitions', 'sg-photo': 'sg-transitions',
};

/** Data up to version 22: the smart glasses say what their makers say. */
function from22(old: DbStore): DbStore {
  const seed = createSeed().products;
  const was = (m: string) => SMART_WAS.has(m);
  const text = (id: string, field: string, x: L10n, now: L10n): L10n => {
    const pick = (k: keyof L10n) => (was(mark(id, field, k, x[k])) ? now[k] : x[k]);
    return { ...x, me: pick('me'), sq: pick('sq'), en: pick('en') };
  };
  /** A list the shop has changed: only the wrong pieces in it are replaced (or go), its own ones and its order stay. */
  const mend = <T>(list: T[], wrong: (x: T) => boolean, right: (x: T) => T | undefined, key: (x: T) => string): T[] => {
    const kept = new Set(list.filter((x) => !wrong(x)).map(key));
    return list.flatMap((x) => {
      if (!wrong(x)) return [x];
      const now = right(x);
      if (!now || kept.has(key(now))) return [];
      kept.add(key(now));
      return [now];
    });
  };
  const product = (p: Product): Product => {
    const now = p.categoryId === 'cat-smart' ? seed.find((x) => x.id === p.id) : undefined;
    if (!now) return p;
    const option = (o: ProductOption): ProductOption => {
      const next = now.options.find((x) => x.id === o.id);
      if (!next) return o;
      if (was(mark(p.id, o.id, words(o.name), o.values.map((v) => valueMark(p.id, o.id, v))))) return next;
      const right = (v: ProductOptionValue) => next.values.find((x) => x.id === v.id) ?? next.values.find((x) => x.id === SMART_NOW[v.id]);
      return { ...o, values: mend(o.values, (v) => was(valueMark(p.id, o.id, v)), right, (v) => v.id) };
    };
    const untouched = was(mark(p.id, 'specs', p.specs.map((r) => rowMark(p.id, r))));
    return {
      ...p,
      short: text(p.id, 'short', p.short, now.short),
      description: text(p.id, 'description', p.description, now.description),
      // (a shop that keeps stock per combination has built on these choices: they stay as they are)
      options: p.variants?.length ? p.options : p.options.map(option),
      specs: untouched ? now.specs : mend(p.specs, (r) => was(rowMark(p.id, r)), (r) => now.specs.find((x) => same(words(x.label), words(r.label))), (r) => r.label.en),
    };
  };
  return { ...old, products: old.products?.map(product) };
}

export function upgradeDb(old: DbStore, from = old.version ?? 15): DbStore {
  let db = old;
  if (from < 18) db = to18(db);
  if (from < 19) db = to19(db);
  if (from === 20) db = from20(db);
  if (from < 22) db = from21(db);
  if (from < 23) db = from22(db);
  return { ...db, version: DB_VERSION };
}
