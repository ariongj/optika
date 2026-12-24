// The header: logo, and (from 1024 px) the first words of the CMS menu, search, wishlist, bag, booking and the menu. On
// phones and tablets search, bag and menu are in the black bar at the bottom (Dock.tsx); here stay the logo, the language
// and the heart. What lies under it, light or dark, the page says itself: look/ground.ts.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router';
import { Heart, Menu, Search } from 'lucide-react';
import { Link } from '@/lib/router-links';
import { LangSwitcher } from '@/components/LangSwitcher';
import { useDict, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { num } from '@/lib/format';
import { inWideHeader } from '@/admin/components/menus/links';
import { useActiveProducts, useSettings } from '@/store/hooks';
import { useUi } from '@/store/ui';
import { useGroundUnder, type PageGround } from '@/site/look/ground';
import { useDockWish } from '@/site/look/dock';
import { useMenu } from '@/site/look/menu';
import { LK } from '@/site/look/texts';
import { BagMark } from './Dock';
import { inSection, isSmart, NavTarget, useMainNav, type NavItem } from './nav';
import { SiteLogo } from './SiteLogo';

/** Saved products that were unpublished or deleted in the CMS are not on the wishlist page, so not in the count. */
export function useWishCount() {
  const wishlist = useUi((s) => s.wishlist);
  const products = useActiveProducts();
  return useMemo(() => {
    const ids = new Set(products.map((p) => p.id));
    return wishlist.filter((id) => ids.has(id)).length;
  }, [wishlist, products]);
}

/** The heart, with the number of saved products. */
export function HeartLink({ className, onClick, words }: { className?: string; onClick?: () => void; words?: boolean }) {
  const t = useDict(site);
  const lang = useLang();
  const n = useWishCount();
  return (
    <Link to="/te-preferuarat" className={className} onClick={onClick} aria-label={words ? undefined : t('wishlist')}>
      <Heart aria-hidden className="lk-ico" />
      {words && <span>{t('wishlist')}</span>}
      {n > 0 && <span className="lk-count">{num(n, lang)}</span>}
    </Link>
  );
}

/**
 * Which of the menu's words fit in the header, in the menu's order; the others are in the menu itself. An invisible copy of the
 * row is measured before the page is drawn, and again (still before the next picture) when the window, the texts or the fonts
 * change, so no word is ever seen jumping. `always`: this one keeps its place whatever the others need.
 */
function useFitting(count: number, always: number) {
  const room = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState<boolean[]>([]);
  useLayoutEffect(() => {
    const nav = room.current;
    const row = copy.current;
    if (!nav || !row) return;
    const measure = () => {
      let free = nav.clientWidth;
      if (!free) return; // below the wide layout the menu is in the bar
      const widths = [...row.children].map((e) => e.getBoundingClientRect().width);
      if (always >= 0) free -= widths[always];
      let full = false;
      const next = widths.map((w, i) => {
        if (i === always) return true;
        if (full || w > free) return !(full = true);
        free -= w;
        return true;
      });
      setFits((was) => (was.length === next.length && was.every((v, i) => v === next[i]) ? was : next));
    };
    measure();
    const ro = new ResizeObserver(() => flushSync(measure));
    ro.observe(nav);
    ro.observe(row);
    return () => ro.disconnect();
  }, [count, always]);
  return { room, copy, fits };
}

/** True once the page has been scrolled by 80 px. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    // without a scroll listener: reading scrollY on every scroll event forced a style and layout pass each time (and re-rendered
    // the header). A marker of 80 px at the top of the page leaves the screen exactly then.
    const marker = document.createElement('div');
    marker.setAttribute('aria-hidden', 'true');
    marker.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:80px;pointer-events:none;visibility:hidden';
    document.body.prepend(marker);
    const io = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    io.observe(marker);
    return () => {
      io.disconnect();
      marker.remove();
    };
  }, []);
  return scrolled;
}

/** `own`: the page has said itself what lies there (it stands on white; the former pages stand on #FAFAFA). */
export function Header({ ground: page, under, own }: PageGround & { own: boolean }) {
  // (a dark stage further down a light page takes the header along while it is under it, a light part of a dark page too)
  const ground = useGroundUnder() ?? page;
  const t = useDict(site);
  const tk = useDict(LK);
  const { pathname } = useLocation();
  const settings = useSettings();
  const scrolled = useScrolled();
  const setCartOpen = useUi((s) => s.setCartOpen);
  const setSearchOpen = useUi((s) => s.setSearchOpen);
  const showMenu = useMenu((s) => s.show);
  // over a camera picture or a simulator there is no black bar: the way to the menu (and in it to the search, the bag and the
  // languages) is up here for as long
  const barAway = useDockWish() === null;
  const nav = useMainNav();
  const wide = useMemo(() => nav.filter(inWideHeader), [nav]);
  const { room, copy, fits } = useFitting(wide.length, wide.findIndex(isSmart));
  const tone = ground === 'dark' ? 'light' : 'dark';

  const word = (n: NavItem) =>
    n.to ? (
      <NavTarget key={n.id} item={n} current={inSection(n, pathname)} className="lk-word">
        <span>{n.label}</span>
      </NavTarget>
    ) : (
      // a heading without a page of its own: its links are in the menu
      <button key={n.id} type="button" className="lk-word" aria-haspopup="dialog" onClick={() => showMenu(n.id)}>
        <span>{n.label}</span>
      </button>
    );

  return (
    <header className={ground === 'dark' ? 'lk-head on-dark' : 'lk-head'} data-ground={ground} data-own={own || undefined} data-under={under || undefined} data-solid={!under || scrolled || undefined} data-scrolled={scrolled || undefined}>
      <span aria-hidden className="lk-head-shade" />
      <span aria-hidden className="lk-head-solid" />
      <div className="lk-head-row">
        <Link to="/" aria-label={settings.companyName} className="lk-head-logo">
          <SiteLogo header tone={tone} />
        </Link>
        <nav ref={room} className="lk-head-nav">
          {wide.filter((_, i) => fits[i]).map(word)}
        </nav>
        {/* the same words, never seen: how wide each is (see useFitting) */}
        <div aria-hidden className="lk-head-copy">
          <div ref={copy}>
            {wide.map((n) => (
              <span key={n.id} className="lk-word">
                <span>{n.label}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="lk-head-end">
          {barAway ? (
            <button type="button" className="lk-icon lk-small" aria-haspopup="dialog" aria-label={tk('menu')} onClick={() => showMenu()}>
              <Menu aria-hidden className="lk-ico" />
            </button>
          ) : (
            <span className="lk-lang lk-small">
              <LangSwitcher tone={tone} compact />
            </span>
          )}
          <button type="button" className="lk-icon lk-large" onClick={() => setSearchOpen(true)} aria-label={t('searchPlaceholder')}>
            <Search aria-hidden className="lk-ico" />
          </button>
          <HeartLink className="lk-icon" />
          <button type="button" className="lk-icon lk-large" onClick={() => setCartOpen(true)} aria-label={t('cart')}>
            <BagMark />
          </button>
          <Link to="/rezervo" className="lk-word lk-book lk-large" aria-current={/^\/rezervo\/?$/.test(pathname) ? 'page' : undefined}>
            <span>{tk('book')}</span>
          </Link>
          <button type="button" className="lk-word lk-menu-open lk-large" aria-haspopup="dialog" onClick={() => showMenu()}>
            <span>{tk('menu')}</span>
            <i aria-hidden />
          </button>
        </div>
      </div>
    </header>
  );
}
