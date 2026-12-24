import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { returnsToPlace } from '@/lib/scrollPlace';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { scrollToId } from '@/site/components/company/data';
import { SG } from '@/site/components/smart/dict';
import { useSmartProducts } from '@/site/components/smart/data';
import { SmartHero } from '@/site/components/smart/Hero';
import { SmartSpecs } from '@/site/components/smart/Specs';
import { SmartCompare } from '@/site/components/smart/Compare';
import { RequestSection, SmartModels, SmartQuestions, WhyOptician } from '@/site/components/smart/sections';
import { LensEdge } from '@/site/look/LensEdge';
import { useDock } from '@/site/look/dock';
import { usePart, useWide } from '@/site/look/ground';
import { useDict } from '@/i18n';
import '@/site/components/smart/smart.css';
import '@/site/look/machine/keys.css';
import '@/site/look/machine/day.css';

/** The sections below the opening, in page order. */
const SECTIONS = 6;

/**
 * The opening and its live glasses first. The other sections (all below the fold) join afterwards one per frame, once
 * the glasses are there or after 1.8 s at most, so that building the 3D does not wait behind one big render of the whole
 * page. A #section link, the visitor's first scroll / tap / key and a return to a place further down (back, forward,
 * reload) show them all at once.
 */
function useRestOfPage() {
  const location = useLocation();
  const type = useNavigationType();
  const [count, setCount] = useState(() => (location.hash.length > 1 || returnsToPlace(type, location) ? SECTIONS : 0));
  const [go, setGo] = useState(false);
  const all = useCallback(() => setCount(SECTIONS), []);
  const heroReady = useCallback(() => window.setTimeout(() => setGo(true), 450), []);
  useEffect(() => {
    if (count >= SECTIONS) return;
    const t = window.setTimeout(() => setGo(true), 1800);
    const events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    events.forEach((e) => window.addEventListener(e, all, { passive: true, once: true }));
    // a click alone (screen readers activate buttons that way): capture runs before the button's own handler, so
    // a "scroll to the models" button finds its section
    window.addEventListener('click', all, { capture: true, once: true });
    return () => {
      window.clearTimeout(t);
      events.forEach((e) => window.removeEventListener(e, all));
      window.removeEventListener('click', all, { capture: true });
    };
  }, [count, all]);
  useEffect(() => {
    if (!go || count >= SECTIONS) return;
    const id = requestAnimationFrame(() => startTransition(() => setCount((c) => Math.min(SECTIONS, c + 1))));
    return () => cancelAnimationFrame(id);
  }, [go, count]);
  return { count, heroReady };
}

/**
 * /syze-inteligjente, "three words": glasses that see, hear and show. The glasses stand live in front of their word, come
 * apart on gold as the page is scrolled, and then the page answers in large type: the numbers, which kind, which model,
 * why at an optician, the questions, and a request without a price. On computers only the opening is dark: the gold closes
 * as the lower edge of a lens, and everything below it stands on the ground of the room, under a light header.
 */
export default function SmartGlasses() {
  const t = useDict(SG);
  usePageTitle(t('pageTitle'));
  const { category, products } = useSmartProducts();
  const [pick, setPick] = useState('');
  const { count, heroReady } = useRestOfPage();
  const ask = useCallback((id: string) => {
    setPick(id);
    // after the form has re-rendered with the model preselected
    requestAnimationFrame(() => scrollToId('kerkesa'));
  }, []);

  // the bar of a phone: first the models, once they have been reached the request
  const models = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = models.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setPast(e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: '0px 0px -45% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [count]);
  useDock(past || !products.length ? { label: t('reqEyebrow'), aria: t('askAvail'), onClick: () => scrollToId('kerkesa') } : { label: t('ctaModels'), onClick: () => scrollToId('modelet') });

  const page = useRef<HTMLDivElement>(null);
  const wide = useWide();
  usePart('light', () => (wide ? [...(page.current?.querySelectorAll('.lk-band') ?? [])] : []), `${wide} ${count}`);

  return (
    <div ref={page} className="sg-page">
      <SmartHero onReady={heroReady} />
      <LensEdge way="out" stage="var(--lk-gold)" />
      {[
        <SmartSpecs key="specs" />,
        <SmartCompare key="compare" products={products} />,
        <div key="models" ref={models}>
          <SmartModels products={products} categorySlug={category?.slug} onAsk={ask} />
        </div>,
        <WhyOptician key="why" />,
        <SmartQuestions key="faq" />,
        <RequestSection key="request" products={products} pick={pick} onPick={setPick} />,
      ].slice(0, count)}
    </div>
  );
}
