// The line above the header: what the CMS announces, one line at a time. Black; in the white room (look/room.ts)
// it goes with the ground of the page on computers, light over a light one. It scrolls away with the page. On the demo
// build it also says that this is a demo shop (the shop's server never shows that: orders there are real).
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from '@/lib/motion';
import { Link } from '@/lib/router-links';
import { LangSwitcher } from '@/components/LangSwitcher';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { BACKEND } from '@/lib/backend/api';
import { isBookingHref, openBooking } from '@/site/components/utility/Booking';
import { usePlacements, useSettings } from '@/store/hooks';
import { useWide, type Ground } from '@/site/look/ground';
import { ROOM, TWO_ROOMS } from '@/site/look/room';
import { LK } from '@/site/look/texts';
import { RoomSwitch } from './RoomSwitch';

/** "This is a demo shop", with the way into the CMS. */
function DemoNote() {
  const t = useDict(site);
  const tk = useDict(LK);
  return (
    <Link to="/admin" className="lk-line-demo" aria-label={`${t('demoBanner')} ${t('demoBannerCta')}`} title={t('demoBanner')}>
      <span className="lk-line-long">{t('demoBanner')}</span>
      <span className="lk-line-short">{tk('demo')}</span>
      <span className="lk-line-tiny">Demo</span>
      <b>{t('demoBannerCta')}</b>
    </Link>
  );
}

/** One announcement: on phones and tablets in up to two small lines, so that all of it is there at once. One that needs more
 * than that glides to its end once, on a single line that fades at both edges (without movement it is pushed along by hand). */
function Say({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.closest('.lk-line-say');
    if (!el || !box) return;
    const long = el.offsetHeight > box.clientHeight + 2;
    if (long) el.dataset.long = '';
    const more = el.scrollWidth - box.clientWidth;
    if (more < 2) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      box.setAttribute('data-still', '');
      return () => {
        delete el.dataset.long;
        box.removeAttribute('data-still');
        box.scrollLeft = 0;
      };
    }
    const end = `translateX(${-more - 8}px)`;
    const run = el.animate([{ transform: 'none', offset: 0 }, { transform: 'none', offset: 0.3 }, { transform: end, offset: 0.66 }, { transform: end, offset: 1 }], { duration: 4500, easing: 'ease-in-out' });
    box.setAttribute('data-glides', '');
    return () => {
      run.cancel();
      delete el.dataset.long;
      box.removeAttribute('data-glides');
    };
  }, [children]);
  return (
    <span ref={ref} className="lk-line-text">
      {children}
    </span>
  );
}

export function AnnouncementLine({ ground }: { ground: Ground }) {
  const wide = useWide();
  const light = ROOM === 'white' && wide && ground === 'light';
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
  const demo = settings.demoBanner && !BACKEND;
  const none = !items.length && !demo && !TWO_ROOMS;
  // the openings of the pages are as tall as the screen without this line (--line in look/look.css)
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-no-line', none);
    return () => document.documentElement.removeAttribute('data-no-line');
  }, [none]);
  if (none) return null;
  const cur = items.length ? items[i % items.length] : null;
  return (
    <div data-ground={light ? 'light' : 'dark'} className={light ? 'lk-line z-50' : 'lk-line on-dark z-50'}>
      <div className="lk-line-say" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
        {cur && (
          <AnimatePresence mode="wait">
            <motion.p
              key={cur.id}
              // A clipped ticker slide, no fade: the text is never shown at low contrast mid-transition. As a whole `transform`,
              // which the browser plays by itself: this runs on every page, every few seconds, and must not cost a scroll a frame.
              initial={{ transform: 'translateY(100%)' }}
              animate={{ transform: 'translateY(0%)' }}
              exit={{ transform: 'translateY(-100%)' }}
              transition={{ duration: reduce ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              {!cur.href ? (
                <Say>{l(cur.text)}</Say>
              ) : isBookingHref(cur.href) ? (
                <button type="button" onClick={() => openBooking()}>
                  <Say>{l(cur.text)}</Say>
                </button>
              ) : /^(?:https?:|mailto:|tel:)/i.test(cur.href) ? (
                <a href={cur.href} target="_blank" rel="noreferrer">
                  <Say>{l(cur.text)}</Say>
                </a>
              ) : (
                <Link to={cur.href}>
                  <Say>{l(cur.text)}</Say>
                </Link>
              )}
            </motion.p>
          </AnimatePresence>
        )}
      </div>
      <div className="lk-line-side">
        {TWO_ROOMS && wide && <RoomSwitch />}
        {demo && <DemoNote />}
        <a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`} className="lk-large">
          {settings.phone}
        </a>
        <span className="lk-lang lk-large">
          <LangSwitcher tone={light ? 'dark' : 'light'} compact />
        </span>
      </div>
    </div>
  );
}
