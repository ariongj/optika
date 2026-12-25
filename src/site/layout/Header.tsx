import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router';
import { Link, NavLink } from '@/lib/router-links';
import {
  Aperture, ArrowRight, ArrowUpRight, CalendarCheck, ChevronDown, Eye, FlaskConical, Glasses, Heart, Layers, Menu, PackageSearch, Phone, Ruler, ScanFace, Search, ShoppingBag,
  Sparkles, Stethoscope, type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from '@/lib/motion';
import { LangSwitcher } from '@/components/LangSwitcher';
import { ButtonLink } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { Drawer } from '@/components/ui/Overlay';
import { defineDict, useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { useUi } from '@/store/ui';
import { isBookingHref, openBooking } from '@/site/components/utility/Booking';
import { useActiveProducts, useCategories, usePlacements, useSettings } from '@/store/hooks';
import { inWideHeader, isPromo, type NavNode } from '@/admin/components/menus/links';
import { useNavMenu, usePromoFigure, useSaleHref } from '@/admin/components/menus/useNav';
import type { L10n } from '@/lib/types';
import { cn } from '@/lib/utils';
import { SiteLogo } from './SiteLogo';

/** The menu for links that do not fit in the header. */
const M = defineDict({ me: { more: 'Još' }, sq: { more: 'Më shumë' }, en: { more: 'More' } });
/** Its id, next to the ids of the links. */
const MORE = '#more';

/* ------------------------------------------------------------------ */
/* Main menu (CMS → Menus "main"), with the built-in links as fallback  */
/* ------------------------------------------------------------------ */
/** A header link, already in the shopper's language. */
interface NavItem {
  id: string;
  label: string;
  /** Router path or absolute URL; '' = heading without a link */
  to: string;
  external: boolean;
  type: NavNode['type'];
  image?: string;
  sub?: string;
  /** Icon for picture-less pages in the dropdown (see PAGE_HINTS) */
  icon?: LucideIcon;
  /** A page link shown as an image tile (its picture comes from PAGE_HINTS) */
  tile?: boolean;
  children: NavItem[];
}

/**
 * Built-in pages have no picture of their own: a dropdown tile gets an icon and a one-line description. A page with an
 * `image` here (frame finder, lens guide, smart glasses) is shown as a photo tile, like a category.
 */
const PAGE_HINTS: Record<string, { icon: LucideIcon; sub: L10n; image?: string }> = {
  '/sherbimet': { icon: Sparkles, sub: { me: 'Pregled, prilagođavanje, popravke i još mnogo toga', sq: 'Kontroll, përshtatje, riparime dhe më shumë', en: 'Eye exams, fittings, repairs and more' } },
  '/rezervo': { icon: CalendarCheck, sub: { me: 'Izaberite uslugu, dan i vreme online', sq: 'Zgjidhni shërbimin, ditën dhe orën online', en: 'Pick the service, day and time online' } },
  '/klinika': { icon: Stethoscope, sub: { me: 'Specijalističke konsultacije za oči', sq: 'Konsulta specialistike për sytë', en: 'Specialist eye consultations' } },
  '/optical-lab': { icon: FlaskConical, sub: { me: 'Dioptrijska sočiva · saradnja B2B', sq: 'Lente me recetë · bashkëpunim B2B', en: 'Prescription lenses · B2B partnerships' } },
  '/gjej-kornizen': {
    icon: Glasses,
    // (still-life is the offer promo's picture — the finder gets the frame line-up)
    image: '/images/misc/sun-collection.webp',
    sub: { me: 'Kratak kviz — tri okvira koja vam pristaju', sq: 'Kuiz i shkurtër — tri korniza që ju shkojnë', en: 'A short quiz — three frames that suit you' },
  },
  '/lentet': {
    icon: Layers,
    image: '/images/s/lab-blank.webp',
    sub: { me: 'Koja sočiva i koji indeks za vaš recept', sq: 'Cilat lente dhe cili indeks për recetën tuaj', en: 'Which lenses and index for your prescription' },
  },
  '/gjurmo-porosine': { icon: PackageSearch, sub: { me: 'Gde je vaša porudžbina', sq: 'Ku ndodhet porosia juaj', en: 'See where your order is' } },
  '/provo-virtualisht': { icon: ScanFace, sub: { me: 'Kamera, fotografija ili 3D', sq: 'Kamera, foto ose 3D', en: 'Camera, photo or 3D' } },
  '/matja-pd': { icon: Ruler, sub: { me: 'Razmak zenica za nekoliko sekundi', sq: 'Distanca pupilare për pak sekonda', en: 'Your pupillary distance in a few seconds' } },
  '/syze-inteligjente': {
    icon: Aperture,
    image: '/images/cat/smart.webp',
    sub: { me: 'Kamera, zvuk i asistent — probajte ih u optici', sq: 'Kamerë, audio dhe asistent — provojini në optikë', en: 'Camera, audio and assistant — try them in store' },
  },
};
const hintFor = (to: string, external: boolean) => (external ? undefined : PAGE_HINTS[to.split(/[?#]/)[0]]);

const toItem = (n: NavNode, l: (v: L10n) => string): NavItem => {
  const hint = n.entity?.image ? undefined : hintFor(n.to, n.external);
  return {
    id: n.id,
    label: l(n.label),
    to: n.to,
    external: n.external,
    type: n.type,
    image: n.entity?.image ?? hint?.image,
    tile: !!hint?.image,
    sub: n.entity?.subtitle ? l(n.entity.subtitle) || undefined : hint ? l(hint.sub) : undefined,
    icon: n.entity?.image || hint?.image ? undefined : hint?.icon,
    children: n.children.map((c) => toItem(c, l)),
  };
};

/** Image tile in the mega menu / mobile grid (category, collection, product, offer — or a page with a hint picture). */
const isTile = (n: NavItem) => !!n.image && (n.tile || (n.type !== 'url' && n.type !== 'page')) && !isPromo(n);

/** Header main menu: the CMS menu when it has visible links, otherwise the built-in navigation. */
function useMainNav(): { items: NavItem[]; fallback: boolean } {
  const nodes = useNavMenu('main');
  const cats = useCategories();
  const l = useL();
  const t = useDict(site);
  const saleTo = useSaleHref();
  return useMemo(() => {
    if (nodes.length) return { items: nodes.map((n) => toItem(n, l)), fallback: false };
    const link = (id: string, to: string, label: string): NavItem => {
      const h = hintFor(to, false);
      return { id, label, to, external: false, type: 'url', sub: h ? l(h.sub) : undefined, icon: h?.image ? undefined : h?.icon, image: h?.image, tile: !!h?.image, children: [] };
    };
    return {
      fallback: true,
      items: [
        {
          ...link('nav-products', '/produktet', t('nav_products')),
          children: [
            // smart glasses have their own top-level item (below), not a tile here
            ...cats
              .filter((c) => c.id !== 'cat-smart')
              .map((c): NavItem => ({ id: c.id, label: l(c.name), to: `/produktet/${c.slug}`, external: false, type: 'category', image: c.image, sub: l(c.tagline), children: [] })),
            link('nav-finder', '/gjej-kornizen', t('nav_finder')),
            link('nav-lens-guide', '/lentet', t('nav_lensGuide')),
            ...(saleTo ? [link('nav-sale', saleTo, t('sale'))] : []),
          ],
        },
        link('nav-smart', SMART, t('nav_smart')),
        link('nav-tryon', TRYON, t('nav_tryon')),
        {
          ...link('nav-services', '/sherbimet', t('nav_services')),
          children: [
            link('nav-services-all', '/sherbimet', t('nav_ourServices')),
            link('nav-book', '/rezervo', t('nav_book')),
            link('nav-clinic', '/klinika', 'Klinika Miftari'),
            link('nav-lab', '/optical-lab', 'Optical Lab'),
          ],
        },
        link('nav-projects', '/lookbook', t('nav_projects')),
        link('nav-about', '/rreth-nesh', t('nav_about')),
        link('nav-blog', '/keshilla', t('nav_blog')),
        link('nav-contact', '/kontakt', t('nav_contact')),
      ],
    };
  }, [nodes, cats, l, t, saleTo]);
}

const pathOf = (to: string) => to.split(/[?#]/)[0];

/** Virtual try-on page — highlighted in the menu wherever it appears (CMS menu or built-in). */
const TRYON = '/provo-virtualisht';
const isTryOn = (n: Pick<NavItem, 'to' | 'external'>) => !n.external && pathOf(n.to) === TRYON;

/** Smart glasses landing page — a top-level item of its own with a dark, glowing "new" capsule. */
const SMART = '/syze-inteligjente';
const isSmart = (n: Pick<NavItem, 'to' | 'external' | 'children'>) => !n.external && !n.children.length && pathOf(n.to) === SMART;

/** Image tiles that are real shop entities (categories, collections…) — page tiles (finder, lens guide) are links on phones. */
const isEntityTile = (n: NavItem) => isTile(n) && !n.tile;

/** Short label for the smart-glasses capsule where the header is tight (lg–xl). */
const SMART_SHORT: L10n = { me: 'Smart', sq: 'Smart', en: 'Smart' };

/** Gold dot of the smart-glasses capsule. */
function GoldDot() {
  return (
    <span aria-hidden className="relative flex h-2 w-2 shrink-0">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d4af37] opacity-60 [animation-duration:2.4s]" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#d4af37] shadow-[0_0_8px_2px_rgb(212_175_55/0.7)]" />
    </span>
  );
}

/** Highlight a dropdown parent while the shopper is inside its section. */
function inSection(n: NavItem, pathname: string) {
  const shop = n.children.some((c) => c.type === 'category' || c.type === 'product' || c.type === 'collection');
  if (shop && (pathname.startsWith('/produkt') || pathname.startsWith('/koleksioni'))) return true;
  return [n, ...n.children].some((x) => {
    const p = pathOf(x.to);
    return !x.external && p.length > 1 && (pathname === p || pathname.startsWith(`${p}/`));
  });
}

/** Router link, external link or plain block (heading without a target). */
function NavTarget({ item, className, onClick, children }: { item: NavItem; className?: string; onClick?: () => void; children: ReactNode }) {
  if (!item.to) return <div className={className}>{children}</div>;
  if (isBookingHref(item.to))
    return (
      <button
        type="button"
        onClick={() => {
          onClick?.();
          openBooking();
        }}
        className={cn('text-left', className)}
      >
        {children}
      </button>
    );
  if (item.external)
    return (
      <a href={item.to} target="_blank" rel="noreferrer" onClick={onClick} className={className}>
        {children}
      </a>
    );
  return (
    <Link to={item.to} onClick={onClick} className={className}>
      {children}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Announcement bar — live "bar" placements, settings as fallback       */
/* ------------------------------------------------------------------ */
function AnnouncementBar() {
  const settings = useSettings();
  const bar = usePlacements('bar');
  const l = useL();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  // it holds still while someone is pointing at it or tabbing through it, so that a link in it can be reached
  const [held, setHeld] = useState(false);
  const items = useMemo(() => {
    // any language filled counts (the Serbian text is optional; l() falls back to the others)
    const live = bar.filter((p) => [p.title.sq, p.title.en, p.title.me].some((v) => v?.trim())).map((p) => ({ id: p.id, text: p.title, href: p.cta?.href?.trim() ?? '' }));
    return live.length ? live : settings.announcements.map((text, n) => ({ id: `a${n}`, text, href: '' }));
  }, [bar, settings.announcements]);
  useEffect(() => {
    if (items.length < 2 || held) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 4500);
    return () => clearInterval(t);
  }, [items.length, held]);
  if (!items.length) return null;
  const cur = items[i % items.length];
  const textCls = 'block h-9 max-w-full truncate font-medium leading-9';
  return (
    <div className="relative z-50 bg-ink text-paper">
      <div className="container-x flex h-9 items-center justify-between gap-4 text-[12.5px]">
        <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="tap hidden items-center gap-1.5 text-paper/75 hover:text-white md:flex">
          <Phone className="h-3.5 w-3.5" /> {settings.phone}
        </a>
        <div
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          className="relative h-full flex-1 overflow-hidden text-center md:max-w-[60%]"
        >
          <AnimatePresence mode="wait">
            <motion.p
              key={cur.id}
              // A clipped ticker slide, no fade: the text is never shown at low contrast mid-transition. As a whole `transform`,
              // which the browser plays by itself: this runs on every page, every few seconds, and must not cost a scroll a frame.
              initial={{ transform: 'translateY(100%)' }}
              animate={{ transform: 'translateY(0%)' }}
              exit={{ transform: 'translateY(-100%)' }}
              transition={{ duration: reduce ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 flex items-center justify-center truncate font-medium"
            >
              {!cur.href ? (
                l(cur.text)
              ) : isBookingHref(cur.href) ? (
                <button type="button" onClick={() => openBooking()} className={cn(textCls, 'decoration-paper/40 underline-offset-4 hover:underline')}>
                  {l(cur.text)}
                </button>
              ) : /^(?:https?:|mailto:|tel:)/i.test(cur.href) ? (
                <a href={cur.href} target="_blank" rel="noreferrer" className={cn(textCls, 'decoration-paper/40 underline-offset-4 hover:underline')}>
                  {l(cur.text)}
                </a>
              ) : (
                <Link to={cur.href} className={cn(textCls, 'decoration-paper/40 underline-offset-4 hover:underline')}>
                  {l(cur.text)}
                </Link>
              )}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="hidden md:block">
          <LangSwitcher tone="light" compact />
        </div>
      </div>
    </div>
  );
}

/**
 * Column spans (of 6) for a photo grid: rows of three, the last row filled by two halves or one full-width tile
 * (5 → 3 + 2, 4 → 2 + 2) so the grid never ends with a gap.
 */
function photoSpans(n: number): number[] {
  if (n === 4) return [3, 3, 3, 3];
  const spans = Array.from({ length: n }, () => 2);
  const rest = n % 3;
  if (rest === 2) spans.splice(n - 2, 2, 3, 3);
  if (rest === 1) spans.splice(n - 1, 1, 6);
  return spans;
}
const SPAN: Record<number, string> = { 2: 'col-span-2', 3: 'col-span-3', 6: 'col-span-6' };

function MegaMenu({ item, onClose, dark }: { item: NavItem; onClose: () => void; dark: boolean }) {
  const t = useDict(site);
  const l = useL();
  const promo = item.children.find((c) => isPromo(c));
  const figure = l(usePromoFigure(promo?.to));
  const tiles = item.children.filter((c) => c !== promo);
  // every link has a picture (Products: categories, frame finder, lens guide) → a photo grid
  const photos = tiles.length > 0 && tiles.every((c) => !!c.image);
  const spans = photoSpans(tiles.length);
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
      className={cn(
        'absolute inset-x-0 top-full border-t',
        dark ? 'border-white/10 bg-[#111111] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]' : 'border-line bg-paper shadow-[0_30px_60px_-30px_rgba(17,17,17,0.35)]',
      )}
    >
      <div className="container-x grid grid-cols-12 gap-8 py-8">
        {photos ? (
          <div className={cn('grid grid-cols-6 gap-3', promo ? 'col-span-9' : 'col-span-12')}>
            {tiles.map((c, i) => (
              <NavTarget key={c.id} item={c} onClick={onClose} className={cn('group relative h-[132px] overflow-hidden rounded-2xl bg-ink xl:h-[144px]', SPAN[spans[i]])}>
                <Img src={c.image} small alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-ink/5" />
                <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="font-semibold leading-tight text-white">{c.label}</div>
                  {c.sub && <div className="mt-0.5 line-clamp-1 text-[12.5px] leading-snug text-white/70">{c.sub}</div>}
                </div>
              </NavTarget>
            ))}
          </div>
        ) : (
          <div className={cn('grid gap-3', promo ? 'col-span-9 grid-cols-3' : 'col-span-12 grid-cols-4')}>
            {tiles.map((c) => (
              <NavTarget key={c.id} item={c} onClick={onClose} className={cn('group flex items-center gap-4 rounded-2xl p-2.5 transition-colors', dark ? 'hover:bg-white/[0.05]' : 'hover:bg-white')}>
                <div className={cn('h-20 w-20 shrink-0 overflow-hidden rounded-xl', dark ? 'bg-white/[0.05]' : 'bg-sand')}>
                  {c.image ? (
                    <Img src={c.image} small alt={c.label} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  ) : (
                    <span
                      className={cn(
                        'grid h-full w-full place-items-center transition-colors',
                        dark ? 'bg-white/[0.04] text-[#d4af37] group-hover:bg-white/[0.08]' : 'bg-brand-50 text-brand-700 group-hover:bg-brand-100',
                      )}
                    >
                      {c.icon ? <c.icon className="h-7 w-7" strokeWidth={1.5} /> : <ArrowUpRight className="h-5 w-5" />}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className={cn('font-semibold', dark ? 'text-white' : 'text-ink')}>{c.label}</div>
                  {c.sub && <div className={cn('mt-0.5 line-clamp-2 text-[13px] leading-snug', dark ? 'text-white/55' : 'text-muted')}>{c.sub}</div>}
                </div>
              </NavTarget>
            ))}
          </div>
        )}
        {promo && (
          <NavTarget item={promo} onClick={onClose} className="group relative col-span-3 overflow-hidden rounded-2xl bg-ink">
            <Img src={promo.image ?? '/images/misc/promo.webp'} small alt="" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
            <div className="relative flex h-full min-h-[180px] flex-col justify-end p-5 text-white">
              <span className="text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-brand-400">{promo.label}</span>
              {figure && <span className="mt-1 font-display text-2xl font-bold leading-tight">{figure}</span>}
              <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold">
                {t('seeAll')} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </NavTarget>
        )}
      </div>
    </motion.div>
  );
}

/**
 * How many of the menu's links fit in the header; the rest go into "More". An invisible copy of the row is measured before
 * the page is drawn, and again (still before the next picture) when the window, the texts or the fonts change, so no
 * link is ever seen jumping.
 */
function useFitting(count: number) {
  const room = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(count);
  useLayoutEffect(() => {
    const nav = room.current;
    const row = copy.current;
    if (!nav || !row) return;
    const measure = () => {
      const free = nav.clientWidth;
      if (!free) return; // below the wide layout the menu is behind the button
      const widths = [...row.children].map((e) => e.getBoundingClientRect().width);
      const more = widths.pop() ?? 0;
      let n = widths.length;
      if (widths.reduce((a, b) => a + b, 0) > free) {
        let used = more;
        for (n = 0; n < widths.length && used + widths[n] <= free; n++) used += widths[n];
      }
      setFits(n);
    };
    measure();
    const ro = new ResizeObserver(() => flushSync(measure));
    ro.observe(nav);
    ro.observe(row);
    return () => ro.disconnect();
  }, [count]);
  return { room, copy, fits };
}

/** The links that did not fit in the row, with their own links under them. */
function MoreMenu({ items, onClose, dark }: { items: NavItem[]; onClose: () => void; dark: boolean }) {
  const row = cn('flex w-full items-center gap-2.5 rounded-xl px-3.5 transition-colors', dark ? 'hover:bg-white/[0.06]' : 'hover:bg-ink/[0.05]');
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
      className={cn(
        'absolute right-0 top-[calc(100%+14px)] max-h-[calc(100svh-150px)] w-[270px] overflow-y-auto rounded-2xl border p-2',
        dark ? 'border-white/10 bg-[#111111] text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]' : 'border-line bg-paper text-ink shadow-[0_30px_60px_-30px_rgba(17,17,17,0.45)]',
      )}
    >
      {items.map((n) => (
        <div key={n.id}>
          <NavTarget item={n} onClick={onClose} className={cn(n.to ? row : 'px-3.5', 'py-2.5 text-[14.5px] font-semibold')}>
            {isSmart(n) && <GoldDot />}
            {isTryOn(n) && <ScanFace className={cn('h-4 w-4 shrink-0', dark ? 'text-brand-400' : 'text-brand-700')} />}
            {n.label}
          </NavTarget>
          {n.children.map((c) => (
            <NavTarget key={c.id} item={c} onClick={onClose} className={cn(row, 'py-2 pl-7! text-[13.5px] font-medium', isPromo(c) ? (dark ? 'text-brand-400' : 'text-brand-700') : dark ? 'text-white/75' : 'text-ink-soft')}>
              {c.label}
            </NavTarget>
          ))}
        </div>
      ))}
    </motion.div>
  );
}

/**
 * Site header. `transparentTop`: transparent over a full-bleed hero until the page scrolls. `dark`: the page itself is
 * dark (the smart-glasses launch page) — the header stays light-on-dark and turns into dark glass when solid.
 */
export function Header({ transparentTop = false, dark = false }: { transparentTop?: boolean; dark?: boolean }) {
  const t = useDict(site);
  const tc = useDict(common);
  const tm = useDict(M);
  const l = useL();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  /** The open menu: a link's id, or MORE. `pinned`: opened by a click, a tap or the keyboard, so pressing again closes it. */
  const [menu, setMenu] = useState<{ id: string; pinned: boolean } | null>(null);
  const mega = menu?.id ?? null;
  const setMega = (id: string | null) => setMenu(id === null ? null : { id, pinned: false });
  const head = useRef<HTMLElement>(null);
  const settings = useSettings();
  const cartCount = useUi((s) => s.cart.length);
  // saved products that were unpublished or deleted in the CMS are not on the wishlist page, so not in the count
  const wishlist = useUi((s) => s.wishlist);
  const activeProducts = useActiveProducts();
  const wishCount = useMemo(() => {
    const ids = new Set(activeProducts.map((p) => p.id));
    return wishlist.filter((id) => ids.has(id)).length;
  }, [wishlist, activeProducts]);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const setSearchOpen = useUi((s) => s.setSearchOpen);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { items: nav, fallback } = useMainNav();
  const wide = useMemo(() => nav.filter(inWideHeader), [nav]);
  const { room, copy, fits } = useFitting(wide.length);
  const rest = wide.slice(fits);

  // an open menu closes with Escape (back to its button) and with a press outside the header
  useEffect(() => {
    if (!mega) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (head.current?.contains(document.activeElement)) head.current.querySelector<HTMLElement>('nav [aria-expanded="true"]')?.focus();
      setMenu(null);
    };
    const press = (e: globalThis.PointerEvent) => {
      if (e.target instanceof Node && !head.current?.contains(e.target)) setMenu(null);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', press);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', press);
    };
  }, [mega]);

  useEffect(() => {
    // "scrolled past 24 px", without a scroll listener: reading scrollY on every scroll event forced a style and layout
    // pass each time (and re-rendered the header). A 25 px marker at the top of the page leaves view exactly then.
    const marker = document.createElement('div');
    marker.setAttribute('aria-hidden', 'true');
    marker.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:25px;pointer-events:none;visibility:hidden';
    document.body.prepend(marker);
    const io = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    io.observe(marker);
    return () => {
      io.disconnect();
      marker.remove();
    };
  }, []);

  useEffect(() => {
    setMega(null);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const megaItem = mega ? wide.find((n, i) => n.id === mega && n.children.length && i < fits) : undefined;
  const moreOpen = mega === MORE && rest.length > 0;
  const solid = !transparentTop || scrolled || !!megaItem || moreOpen;
  /** White text and icons: over a transparent hero, or on the dark page */
  const onDark = dark || !solid;
  const tone = onDark ? 'light' : 'dark';

  const linkCls = (active: boolean) =>
    cn(
      'relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-1.5 py-2 text-[13px] font-semibold transition-colors 2xl:px-2 2xl:text-[13.5px]',
      onDark ? (active ? 'text-white' : 'text-white/80 hover:text-white') : active ? 'text-ink' : 'text-ink-soft hover:text-ink',
    );

  /** Try-on link gets a face-scan icon and a soft "new" dot. */
  const tryOnIcon = <ScanFace className={cn('h-4 w-4 shrink-0', onDark ? 'text-brand-400' : 'text-brand-700')} />;
  const tryOnDot = (
    <span aria-hidden className="absolute right-0.5 top-1 flex h-2 w-2">
      <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 [animation-duration:2.4s]', onDark ? 'bg-brand-200' : 'bg-brand-400')} />
      <span className={cn('relative inline-flex h-2 w-2 rounded-full', onDark ? 'bg-brand-200' : 'bg-brand-500')} />
    </span>
  );

  /** Smart glasses: their own dark capsule with a gold dot and a small "new" badge on its corner. */
  const smartCls = (active: boolean) =>
    cn(
      'group relative mx-1 inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full pl-3 pr-3.5 text-[13px] font-semibold text-white transition-[background,box-shadow] duration-300 2xl:text-[13.5px]',
      onDark
        ? 'bg-white/[0.07] ring-1 ring-inset ring-white/15 hover:bg-white/[0.12]'
        : 'bg-[#0d0d0d] hover:bg-[#2b2b2b]',
      active && 'ring-1 ring-inset ring-[#d4af37]/55',
    );

  /** Pointing with a mouse opens a menu; a finger does not point, it presses (which would open and close it at once). */
  const point = (id: string | null) => (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && mega !== id) setMega(id);
  };
  const press = (id: string) => () => setMenu((m) => (m?.id === id && m.pinned ? null : { id, pinned: true }));

  const smartBody = (n: NavItem) => (
    <>
      <GoldDot />
      <span className="xl:hidden">{l(SMART_SHORT)}</span>
      <span className="hidden xl:inline">{n.label}</span>
    </>
  );
  const moreBody = (
    <>
      {tm('more')}
      <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-200', moreOpen && 'rotate-180')} />
    </>
  );

  const iconBtn = cn('relative grid h-10 w-10 place-items-center rounded-full transition-colors', onDark ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-ink/[0.06]');

  return (
    <>
      <AnnouncementBar />
      <header
        ref={head}
        className={cn(
          'sticky top-0 z-40 transition-[background,box-shadow,border-color] duration-300',
          !solid ? 'border-b border-transparent bg-transparent' : dark ? 'border-b border-white/10 bg-[#0d0d0d]/90 backdrop-blur-xl' : 'border-b border-line/80 bg-paper/95 backdrop-blur-xl',
          transparentTop && '-mb-[77px]',
        )}
        onMouseLeave={() => setMega(null)}
        onBlur={(e: FocusEvent) => {
          // the keyboard has moved on into the page (no target: a click on an empty spot, or another window)
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMega(null);
        }}
      >
        <div className="container-x flex h-[76px] items-center gap-3">
          <button className={cn(iconBtn, 'lg:hidden -ml-2')} onClick={() => setMobileOpen(true)} aria-label={t('menu')}>
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" aria-label={settings.companyName} className="min-w-0 lg:shrink-0">
            <SiteLogo header tone={tone} />
          </Link>

          <nav ref={room} className="ml-3 hidden min-w-0 flex-1 items-center gap-0 lg:flex 2xl:ml-4">
            {wide.slice(0, fits).map((n) => {
              return n.children.length ? (
                <button
                  key={n.id}
                  type="button"
                  onPointerEnter={point(n.id)}
                  onClick={press(n.id)}
                  className={linkCls(inSection(n, location.pathname) || mega === n.id)}
                  aria-expanded={mega === n.id}
                >
                  {n.label}
                </button>
              ) : isBookingHref(n.to) ? (
                <button key={n.id} type="button" onPointerEnter={point(null)} onClick={() => openBooking()} className={linkCls(false)}>
                  {n.label}
                </button>
              ) : n.external ? (
                <a key={n.id} href={n.to} target="_blank" rel="noreferrer" onPointerEnter={point(null)} className={linkCls(false)}>
                  {n.label}
                </a>
              ) : isSmart(n) ? (
                <NavLink key={n.id} to={n.to} onPointerEnter={point(null)} className={({ isActive }) => smartCls(isActive)}>
                  {smartBody(n)}
                  <span className="pointer-events-none absolute -right-2 -top-2 rounded-full bg-[#d4af37] px-1.5 py-[3px] text-[8.5px] font-mono font-medium uppercase leading-none tracking-[0.08em] text-[#111111]">{tc('badge_new')}</span>
                </NavLink>
              ) : (
                <NavLink key={n.id} to={n.to} onPointerEnter={point(null)} className={({ isActive }) => linkCls(isActive)}>
                  {isTryOn(n) && tryOnIcon}
                  {n.label}
                  {isTryOn(n) && tryOnDot}
                </NavLink>
              );
            })}
            {rest.length > 0 && (
              <div className="relative">
                <button type="button" onPointerEnter={point(MORE)} onClick={press(MORE)} aria-expanded={moreOpen} className={linkCls(moreOpen || rest.some((n) => inSection(n, location.pathname)))}>
                  {moreBody}
                </button>
                <AnimatePresence>{moreOpen && <MoreMenu items={rest} dark={dark} onClose={() => setMega(null)} />}</AnimatePresence>
              </div>
            )}
          </nav>
          {/* the same row, never seen: how wide each link is (see useFitting) */}
          <div aria-hidden className="pointer-events-none invisible absolute left-0 top-0 hidden h-0 overflow-hidden lg:block">
            <div ref={copy} className="flex w-max">
              {wide.map((n) => (
                <span key={n.id} className="flex">
                  <span className={isSmart(n) ? smartCls(false) : linkCls(false)}>
                    {isSmart(n) ? smartBody(n) : <>{isTryOn(n) && tryOnIcon}{n.label}</>}
                  </span>
                </span>
              ))}
              <span className="flex">
                <span className={linkCls(false)}>{moreBody}</span>
              </span>
            </div>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            <button className={iconBtn} onClick={() => setSearchOpen(true)} aria-label={t('searchPlaceholder')}>
              <Search className="h-[19px] w-[19px]" />
            </button>
            <Link to="/te-preferuarat" className={cn(iconBtn, 'hidden sm:grid')} aria-label={t('wishlist')}>
              <Heart className="h-[19px] w-[19px]" />
              {wishCount > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-on-brand">{wishCount}</span>}
            </Link>
            <button className={iconBtn} onClick={() => setCartOpen(true)} aria-label={cartCount > 0 ? `${t('cart')}: ${cartCount}` : t('cart')}>
              <ShoppingBag className="h-[19px] w-[19px]" />
              {cartCount > 0 && (
                <span key={cartCount} className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] animate-pop place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-on-brand">
                  {cartCount}
                </span>
              )}
            </button>
            {/* Wrapper carries the breakpoint: the button's own `inline-flex` would win over `hidden` (cn has no tailwind-merge). */}
            <span className="ml-2 hidden xl:inline-flex">
              <ButtonLink to="/rezervo" variant={onDark ? 'light' : 'primary'} size="sm" icon={<Eye className="h-4 w-4" />}>
                {t('freeMeasure')}
              </ButtonLink>
            </span>
          </div>
        </div>
        <AnimatePresence>{megaItem && <MegaMenu key={megaItem.id} item={megaItem} dark={dark} onClose={() => setMega(null)} />}</AnimatePresence>
      </header>
      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} nav={nav} fallback={fallback} wishCount={wishCount} />
    </>
  );
}

interface MobileRow {
  key: string;
  to: string;
  label: string;
  external: boolean;
  /** Indented sub-links shown under the row */
  sub: NavItem[];
}

function MobileMenu({ open, onClose, nav, fallback, wishCount }: { open: boolean; onClose: () => void; nav: NavItem[]; fallback: boolean; wishCount: number }) {
  const t = useDict(site);
  const tc = useDict(common);
  const settings = useSettings();
  // The first dropdown with category tiles (Produktet) drives the category grid; its link becomes "All products".
  const shop = nav.find((n) => n.children.some(isEntityTile));
  const tiles = shop ? shop.children.filter(isEntityTile) : [];
  // Smart glasses get their own dark card at the top instead of a plain row.
  const smart = nav.find(isSmart);
  const links: MobileRow[] = [
    { key: 'home', to: '/', label: t('home'), external: false, sub: [] },
    ...nav
      .filter((n) => n !== smart)
      .map((n) =>
        n === shop
          ? { key: n.id, to: n.to || '/produktet', label: n.to ? t('allProducts') : n.label, external: n.external, sub: fallback ? [] : n.children.filter((c) => !isEntityTile(c)) }
          : { key: n.id, to: n.to, label: n.label, external: n.external, sub: n.children },
      ),
  ];
  const rowCls = 'border-b border-line py-3.5 text-[17px] font-semibold';
  return (
    <Drawer open={open} onClose={onClose} side="left" title={<SiteLogo className="h-8" />} width="max-w-[380px]">
      <div className="px-5 py-5">
        {smart && (
          <NavTarget item={smart} onClick={onClose} className="group relative mb-6 flex min-h-[104px] items-center gap-4 overflow-hidden rounded-2xl bg-[#0d0d0d] p-4 pr-3 text-white ring-1 ring-inset ring-white/[0.06]">
            {smart.image && <Img src={smart.image} small alt="" className="absolute inset-y-0 right-0 h-full w-[46%] object-cover opacity-80 [mask-image:linear-gradient(to_right,transparent,#000_45%)]" />}
            <span aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 60% 90% at 0% 100%, rgb(255 255 255 / 0.1), transparent 70%)' }} />
            <span className="relative min-w-0 flex-1">
              <span className="inline-flex items-center gap-2 text-[10.5px] font-mono font-medium uppercase tracking-[0.08em] text-[#d4af37]">
                <GoldDot /> {tc('badge_new')}
              </span>
              <span className="mt-1.5 block text-[19px] font-semibold leading-tight tracking-[-0.02em]">{smart.label}</span>
              {smart.sub && <span className="mt-1 block max-w-[62%] text-[12.5px] leading-snug text-white/60">{smart.sub}</span>}
            </span>
            <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/15 backdrop-blur-md transition-colors group-hover:bg-[#d4af37] group-hover:text-[#111111]">
              <ArrowRight className="h-4 w-4" />
            </span>
          </NavTarget>
        )}
        {tiles.length > 0 && (
          <>
            <div className="mb-2 text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-muted">{t('categories')}</div>
            <div className="grid grid-cols-2 gap-2">
              {tiles.map((c, i) => (
                <NavTarget key={c.id} item={c} onClick={onClose} className={cn('group relative h-24 overflow-hidden rounded-xl bg-ink', tiles.length % 2 === 1 && i === 0 && 'col-span-2')}>
                  <Img src={c.image} small alt="" className="absolute inset-0 h-full w-full object-cover opacity-75" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                  <span className="absolute bottom-2 left-3 right-3 truncate text-sm font-semibold text-white">{c.label}</span>
                </NavTarget>
              ))}
            </div>
          </>
        )}
        <nav className={cn('flex flex-col', tiles.length > 0 && 'mt-6')}>
          {links.map((n) => (
            <div key={n.key} className="flex flex-col">
              {!n.to ? (
                <span className={cn(rowCls, 'text-ink')}>{n.label}</span>
              ) : isBookingHref(n.to) ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openBooking();
                  }}
                  className={cn(rowCls, 'text-left text-ink')}
                >
                  {n.label}
                </button>
              ) : n.external ? (
                <a href={n.to} target="_blank" rel="noreferrer" onClick={onClose} className={cn(rowCls, 'text-ink')}>
                  {n.label}
                </a>
              ) : isTryOn(n) ? (
                <NavLink to={n.to} onClick={onClose} className={({ isActive }) => cn(rowCls, 'flex items-center gap-2.5', isActive ? 'text-brand-700' : 'text-ink')}>
                  <ScanFace className="h-[18px] w-[18px] text-brand-600" />
                  {n.label}
                  <span className="ml-auto rounded-full bg-brand-50 px-2.5 py-1 text-[10.5px] font-mono font-medium uppercase tracking-[0.08em] text-brand-700 ring-1 ring-brand-100">{tc('badge_new')}</span>
                </NavLink>
              ) : (
                <NavLink to={n.to} end onClick={onClose} className={({ isActive }) => cn(rowCls, isActive ? 'text-brand-700' : 'text-ink')}>
                  {n.label}
                </NavLink>
              )}
              {n.sub.map((c) => (
                <NavTarget
                  key={c.id}
                  item={c}
                  onClick={onClose}
                  className={cn('border-b border-line py-3 pl-4 text-[15px]', isPromo(c) ? 'font-semibold text-brand-700' : 'font-medium text-ink-soft')}
                >
                  {c.label}
                </NavTarget>
              ))}
            </div>
          ))}
          {/* the header has no room for its heart on a phone */}
          <NavLink to="/te-preferuarat" onClick={onClose} className={({ isActive }) => cn(rowCls, 'flex items-center gap-2.5', isActive ? 'text-brand-700' : 'text-ink')}>
            <Heart className="h-[18px] w-[18px] text-brand-600" />
            {t('wishlist')}
            {wishCount > 0 && <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-brand-600 px-1.5 text-[12px] font-bold tabular-nums text-on-brand">{wishCount}</span>}
          </NavLink>
        </nav>
        <div className="mt-6 flex items-center justify-between">
          <LangSwitcher align="left" />
          <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
            <Phone className="h-4 w-4" /> {settings.phone}
          </a>
        </div>
        <ButtonLink to="/rezervo" onClick={onClose} className="mt-6 w-full" size="lg" icon={<Eye className="h-4 w-4" />}>
          {t('freeMeasure')}
        </ButtonLink>
      </div>
    </Drawer>
  );
}
