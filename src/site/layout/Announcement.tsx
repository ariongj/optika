// The black line above the header: what the CMS announces, one line at a time. It scrolls away with the page. On the demo
// build it also says that this is a demo shop (the shop's server never shows that: orders there are real).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from '@/lib/motion';
import { Link } from '@/lib/router-links';
import { LangSwitcher } from '@/components/LangSwitcher';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { BACKEND } from '@/lib/backend/api';
import { isBookingHref, openBooking } from '@/site/components/utility/Booking';
import { usePlacements, useSettings } from '@/store/hooks';
import { LK } from '@/site/look/texts';

/** "This is a demo shop", with the way into the CMS. */
function DemoNote() {
  const t = useDict(site);
  const tk = useDict(LK);
  return (
    <Link to="/admin" className="lk-line-demo" aria-label={`${t('demoBanner')} ${t('demoBannerCta')}`} title={t('demoBanner')}>
      <span className="lk-line-long">{t('demoBanner')}</span>
      <span className="lk-line-short">{tk('demo')}</span>
      <b>{t('demoBannerCta')}</b>
    </Link>
  );
}

/** One announcement. Too long for a narrow screen, it glides to its end once (without movement it stands in two lines). */
function Say({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const more = el?.parentElement ? el.scrollWidth - el.parentElement.clientWidth : 0;
    if (!el || more < 2) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.dataset.two = '';
      return () => void delete el.dataset.two;
    }
    const end = `translateX(${-more - 8}px)`;
    const run = el.animate([{ transform: 'none', offset: 0 }, { transform: 'none', offset: 0.3 }, { transform: end, offset: 0.66 }, { transform: end, offset: 1 }], { duration: 4500, easing: 'ease-in-out' });
    return () => run.cancel();
  }, [children]);
  return (
    <span ref={ref} className="lk-line-text">
      {children}
    </span>
  );
}

export function AnnouncementLine() {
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
  if (!items.length && !demo) return null;
  const cur = items.length ? items[i % items.length] : null;
  return (
    <div className="lk-line on-dark z-50">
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
        {demo && <DemoNote />}
        <a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`} className="lk-large">
          {settings.phone}
        </a>
        <span className="lk-lang lk-large">
          <LangSwitcher tone="light" compact />
        </span>
      </div>
    </div>
  );
}
