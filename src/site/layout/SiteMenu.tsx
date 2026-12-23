// The menu: one layer over the whole screen, black on phones and white on computers. Every entry of the CMS menu "main" is a
// huge word; its links open in place under it. On computers a round window shows the photo of the word under the mouse or
// the keyboard.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router';
import { Phone, Plus } from 'lucide-react';
import { AnimatePresence, motion } from '@/lib/motion';
import { Link } from '@/lib/router-links';
import { WhatsAppIcon } from '@/components/brand/Social';
import { Guard, useLockBody, useWindowKeys } from '@/components/ui/Overlay';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { waDigits } from '@/lib/format';
import { isPromo } from '@/admin/components/menus/links';
import { usePromoFigure } from '@/admin/components/menus/useNav';
import { useSettings } from '@/store/hooks';
import { useUi } from '@/store/ui';
import { isBookingHref } from '@/site/components/utility/Booking';
import { useWide } from '@/site/look/ground';
import { useMenu } from '@/site/look/menu';
import { LK } from '@/site/look/texts';
import { useOpenLine } from '@/site/look/time';
import { cn } from '@/lib/utils';
import { BagMark, DockRow } from './Dock';
import { HeartLink } from './Header';
import { LangWords } from './LangWords';
import { inSection, NavTarget, pathOf, useMainNav, type NavItem } from './nav';
import { SiteLogo } from './SiteLogo';

const WIDE = '(min-width: 1024px)';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The links under a word: first the word's own page (unless one of them leads there), then the CMS's links without the offer. */
function linksOf(n: NavItem, all: string): NavItem[] {
  const rest = n.children.filter((c) => !isPromo(c));
  if (!n.to || rest.some((c) => !c.external && pathOf(c.to) === pathOf(n.to))) return rest;
  return [{ ...n, id: `${n.id}-own`, label: pathOf(n.to) === '/produktet' ? all : n.label, children: [] }, ...rest];
}

/** What a click on an entry does to the menu: the booking window and other sites take its place at once, a page when it is there. */
const leaving = (n: NavItem) => (n.external || isBookingHref(n.to) ? useMenu.getState().hide : useMenu.getState().leave);

/** An offer the CMS put into the menu: a gold line under its parent, always in sight. */
function Promo({ item }: { item: NavItem }) {
  const l = useL();
  const figure = l(usePromoFigure(item.to));
  return (
    <NavTarget item={item} onClick={leaving(item)} className="lk-menu-promo">
      {item.label}
      {figure && <b>{figure}</b>}
    </NavTarget>
  );
}

function Word({ item, open, onToggle, onPoint, here }: { item: NavItem; open: boolean; onToggle: () => void; onPoint: (n: NavItem) => void; here: boolean }) {
  const t = useDict(site);
  const id = `lk-menu-${item.id}`;
  const links = item.children.length ? linksOf(item, t('allProducts')) : [];
  const promos = item.children.filter((c) => isPromo(c));
  const point = () => onPoint(item);
  return (
    <li data-word={item.id}>
      {links.length ? (
        <button type="button" className="lk-menu-word" aria-expanded={open} aria-controls={id} onClick={onToggle} onPointerEnter={point} onFocus={point} data-here={here || undefined}>
          <span>{item.label}</span>
          <Plus aria-hidden className="lk-menu-plus" strokeWidth={1.75} />
        </button>
      ) : (
        <NavTarget item={item} current={here} onClick={leaving(item)} onPointerEnter={point} onFocus={point} className="lk-menu-word">
          <span>{item.label}</span>
        </NavTarget>
      )}
      {links.length > 0 && (
        <ul id={id} hidden={!open} className="lk-menu-links">
          {links.map((c) => (
            <li key={c.id}>
              <NavTarget item={c} onClick={leaving(c)} onPointerEnter={() => c.image && onPoint(c)} onFocus={() => c.image && onPoint(c)}>
                {c.label}
              </NavTarget>
            </li>
          ))}
        </ul>
      )}
      {promos.map((p) => (
        <Promo key={p.id} item={p} />
      ))}
    </li>
  );
}

/** The photo of the word pointed at: the new one comes in over the last one as soon as it is there. */
function RoundWindow({ src }: { src: string | undefined }) {
  const [shown, setShown] = useState<string[]>([]);
  useEffect(() => {
    if (!src) return;
    let on = true;
    const img = new Image();
    img.src = src;
    const put = () => on && setShown((s) => (s[s.length - 1] === src ? s : [...s.slice(-1), src]));
    if (img.complete) put();
    else img.onload = put;
    return () => {
      on = false;
    };
  }, [src]);
  return (
    <div aria-hidden className="lk-menu-window">
      {shown.map((s) => (
        <img key={s} src={s} alt="" />
      ))}
    </div>
  );
}

function Layer({ at, children }: { at: string | null; children?: ReactNode }) {
  const t = useDict(site);
  const tk = useDict(LK);
  const settings = useSettings();
  const { hide, leave } = useMenu();
  const setCartOpen = useUi((s) => s.setCartOpen);
  const count = useUi((s) => s.cart.length);
  const { pathname } = useLocation();
  const nav = useMainNav();
  const line = useOpenLine();
  const wa = waDigits(settings.whatsapp);
  const [open, setOpen] = useState<string | null>(at);
  const here = useMemo(() => nav.find((n) => inSection(n, pathname)), [nav, pathname]);
  const [photo, setPhoto] = useState<string | undefined>(() => (nav.find((n) => n.id === at) ?? here)?.image ?? nav.find((n) => n.image)?.image);
  const [wide] = useState(() => matchMedia(WIDE).matches);
  const day = useWide();

  // As large as the longest word allows, 40 px at most on a phone; on a computer all of them on one screen, between 40 and 88 px.
  const list = useRef<HTMLUListElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const ul = list.current;
    const box = scroll.current;
    if (!ul || !box) return;
    const fit = () => {
      const words = [...ul.querySelectorAll<HTMLElement>('.lk-menu-word')];
      if (!words.length) return;
      const px = parseFloat(getComputedStyle(words[0]).fontSize);
      const large = matchMedia(WIDE).matches;
      const room = ul.clientWidth - (large ? 16 : 0);
      // (the plus sign beside a word grows with it on a computer)
      const by = Math.min(...words.map((w) => (room - (!large && w.querySelector('svg') ? 36 : 0)) / (w.firstElementChild!.getBoundingClientRect().width / px + (large && w.querySelector('svg') ? 0.95 : 0))));
      const rows = (box.clientHeight - 24 - ul.querySelectorAll('.lk-menu-promo').length * 44) / words.length / 1.1;
      ul.style.setProperty('--word', `${Math.floor(large ? Math.max(40, Math.min(88, by, rows)) : Math.min(40, by))}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [nav]);

  // The links of a word take their room at once, and the words below glide from where they were: only a transform moves.
  const was = useRef(new Map<Element, number>());
  const toggle = (id: string) => () => {
    was.current = new Map([...(list.current?.children ?? [])].map((el) => [el, el.getBoundingClientRect().top]));
    setOpen((o) => (o === id ? null : id));
  };
  useLayoutEffect(() => {
    const before = was.current;
    was.current = new Map();
    if (!before.size || calm()) return;
    for (const el of list.current?.children ?? []) {
      const from = before.get(el);
      const by = from === undefined ? 0 : from - el.getBoundingClientRect().top;
      if (Math.abs(by) > 1) el.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
  }, [open]);

  return (
    <>
      <div className="lk-menu-top">
        <Link to="/" aria-label={settings.companyName} className="lk-head-logo" onClick={leave}>
          <SiteLogo header tone={day ? 'dark' : 'light'} />
        </Link>
        <LangWords className="lk-small" />
        <HeartLink className="lk-icon lk-small" onClick={leave} />
        <button type="button" className="lk-word lk-menu-open lk-large" data-open onClick={hide}>
          <span>{tk('closeMenu')}</span>
          <i aria-hidden />
        </button>
      </div>
      <div ref={scroll} className="lk-menu-scroll">
        <nav aria-label={tk('menu')}>
          <ul ref={list} className="lk-menu-list" data-open={open ? '' : undefined}>
            {nav.map((n) => (
              <Word key={n.id} item={n} open={open === n.id} here={n === here} onToggle={toggle(n.id)} onPoint={(x) => x.image && setPhoto(x.image)} />
            ))}
          </ul>
        </nav>
        <div className="lk-menu-say lk-small">
          <p>{line.text}</p>
          <a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}>
            <Phone aria-hidden className="lk-ico" /> {settings.phone}
          </a>
          {wa && (
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
              <WhatsAppIcon className="lk-ico" /> WhatsApp
            </a>
          )}
        </div>
      </div>
      {wide && <RoundWindow src={photo} />}
      <div className="lk-menu-foot lk-large">
        <p>{line.text}</p>
        <a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}>{settings.phone}</a>
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        )}
        <span className="lk-menu-foot-end">
          <LangWords />
          <HeartLink words onClick={leave} />
          <button
            type="button"
            onClick={() => {
              hide();
              setCartOpen(true);
            }}
          >
            <BagMark />
            <span>{count ? t('cart') : tk('bagEmpty')}</span>
          </button>
        </span>
      </div>
      {children}
    </>
  );
}

export function SiteMenu() {
  const tk = useDict(LK);
  const day = useWide();
  const { open, at, hide } = useMenu();
  const { pathname, search } = useLocation();
  useLockBody(open);
  const panel = useWindowKeys(open, hide);
  // a link (or back) that leads to another page closes it
  useEffect(() => hide(), [pathname, search, hide]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <div data-ground={day ? 'light' : 'dark'} className={cn('look lk-menu', !day && 'on-dark')}>
          <Guard panel={panel} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={tk('menu')}
            tabIndex={-1}
            className={cn('lk-menu-in')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Layer at={at}>
              <div className="lk-dock lk-small" data-in-menu>
                <DockRow inMenu />
              </div>
            </Layer>
          </motion.div>
          <Guard panel={panel} after />
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
