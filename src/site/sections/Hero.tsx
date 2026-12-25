import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from '@/lib/router-links';
import { AnimatePresence, motion, useReducedMotion } from '@/lib/motion';
import { ArrowRight, ChevronLeft, ChevronRight, Eye, ScanFace } from 'lucide-react';
import type { HeroSlide, L10n } from '@/lib/types';
import { objectPos, type Focal, type PlacementX } from '@/lib/focal';
import { readTheme } from '@/admin/components/store/theme';
import { Accent } from '@/components/ui/misc';
import { CtaLink, isBookingHref } from '@/site/components/utility/Booking';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { usePlacements, useSettings } from '@/store/hooks';
import { cn } from '@/lib/utils';
import { Shade } from './Shade';

/** What a slide from "Slideshow & banners" has on top of the home page builder's own ones. */
interface Slide extends HeroSlide {
  alt?: L10n;
  imageMobile?: string;
  focal?: Focal;
  focalMobile?: Focal;
  center?: boolean;
  overlay?: number;
}

const NONE: L10n = { me: '', sq: '', en: '' };
const slideOf = (p: PlacementX): Slide => ({
  id: p.id, eyebrow: p.eyebrow, title: p.title, subtitle: p.subtitle, primary: p.cta, secondary: p.secondary ?? { label: NONE, href: '' },
  image: p.image, alt: p.alt, imageMobile: p.imageMobile, focal: p.focal, focalMobile: p.focalMobile, center: p.textAlign === 'center', overlay: p.overlay,
});
const moved = (f?: Focal) => !!f && (f.x !== 50 || f.y !== 50);

const isTryOnHref = (href: string) => href.trim().split(/[?#]/)[0] === '/provo-virtualisht';

/** Bundled hero photos have a 2:3 portrait crop for phones (`<name>-m.webp`); uploaded images don't. */
const portraitOf = (src: string) => (/\/images\/hero\/[^/]+\.webp$/.test(src) && !src.endsWith('-m.webp') ? src.replace(/\.webp$/, '-m.webp') : null);
/** Those with two people: a phone, narrower than the crop, shows one of them whole instead of two halves. */
const oneFace = (portrait: string | null) => !!portrait && /\/hero\/(sun|family)-m\.webp$/.test(portrait);

/**
 * The home page's slideshow: the running slides of "Slideshow & banners" (CMS), with its settings. `fallback`: the slides
 * stored with the home page itself, shown only while none of those is running.
 */
export function HeroSection({ fallback }: { fallback: HeroSlide[] }) {
  const live = usePlacements('home-hero') as PlacementX[];
  const slides = useMemo<Slide[]>(() => (live.length ? live.map(slideOf) : fallback), [live, fallback]);
  const { layout, controls, ...ss } = readTheme(useSettings()).slideshow;
  const reduce = useReducedMotion();
  const autoplay = ss.autoplay && !reduce;
  const duration = Math.max(3, Number(ss.interval) || 7) * 1000;
  const l = useL();
  const t = useDict(site);
  const tc = useDict(common);
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  // someone is working in it with the keyboard
  const [focus, setFocus] = useState(false);
  // scrolled past the hero: stop the slideshow (and its animations) instead of running it unseen
  const [offscreen, setOffscreen] = useState(false);
  const paused = hover || focus || offscreen;
  const ref = useRef<HTMLElement>(null);
  // the slideshow has moved on from its first slide
  const away = useRef(false);
  const count = slides.length;
  const go = useCallback((n: number) => setI(((n % count) + count) % count), [count]);
  // Only slides that are showing (or next up) get an image, so a phone downloads one photo first, not all of them.
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (i >= count) setI(0);
  }, [count, i]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [count]);

  useEffect(() => {
    if (i) away.current = true;
    setSeen((prev) => (prev.has(i) && prev.has((i + 1) % count) ? prev : new Set([...prev, i, (i + 1) % count])));
  }, [i, count]);

  if (!count) return null;
  const s = slides[Math.min(i, count - 1)];
  const clock: CSSProperties = { animation: `heroprogress ${duration}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' };

  return (
    <section
      ref={ref}
      data-layout={layout}
      className={cn(
        'hero-exit relative isolate min-h-[600px] max-h-[1000px] overflow-hidden bg-ink sm:min-h-[640px]',
        // (inset: under a solid header, see SiteLayout; computers: the four promises below stand whole in the first screen)
        layout === 'inset' ? 'mx-3 mt-3 h-[calc(100svh-136px)] rounded-[24px] sm:mx-6 sm:mt-5 sm:rounded-[32px]' : 'h-[calc(100svh-36px)] lg:h-[calc(100svh-94px)]',
      )}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setFocus(true)}
      onBlur={() => setFocus(false)}
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        touch.current = null;
        if (!start || count < 2) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(i + (dx < 0 ? 1 : -1));
      }}
    >
      {/* Images. They fall behind a little, and the frame closes in around them, as the visitor scrolls on (home.css). */}
      <div className="hero-pics absolute inset-0 -z-20">
      {slides.map((sl, k) => {
        const portrait = sl.imageMobile || (moved(sl.focal) || moved(sl.focalMobile) ? null : portraitOf(sl.image));
        const at = { '--at': objectPos(sl.focal), '--at-m': !sl.imageMobile && oneFace(portrait) ? '0% 50%' : objectPos(sl.imageMobile ? sl.focalMobile : (sl.focalMobile ?? sl.focal)) } as CSSProperties;
        return (
          <div key={sl.id} className={cn('absolute inset-0 transition-opacity duration-[1400ms] ease-out', k === i ? 'opacity-100' : 'opacity-0')} aria-hidden={k !== i}>
            {seen.has(k) && sl.image && (
              <picture>
                {portrait && <source media="(max-width: 767px)" srcSet={portrait} />}
                <img
                  src={sl.image}
                  alt={k === i && sl.alt ? l(sl.alt) : ''}
                  fetchPriority={k === 0 ? 'high' : 'low'}
                  decoding={k === 0 ? 'sync' : 'async'}
                  className={cn('h-full w-full object-cover will-change-transform [object-position:var(--at-m)] md:[object-position:var(--at)]', reduce ? '' : k === 0 && !(k === i && away.current) ? 'hero-open' : k === i ? 'animate-[kenburns_9s_ease-out_both]' : '')}
                  style={offscreen ? { ...at, animationPlayState: 'paused' } : at}
                />
              </picture>
            )}
            {seen.has(k) && <Shade on="hero" overlay={sl.overlay} center={sl.center} />}
          </div>
        );
      })}
      </div>
      {/* short phones (the browser's bars take their part): the headline reaches up to the bright face, the shade goes with it */}
      {layout !== 'layered' && <div aria-hidden className="absolute inset-0 -z-10 hidden bg-[linear-gradient(to_top,transparent_46%,rgb(17_17_17/.52)_60%,rgb(17_17_17/.52)_78%,transparent_97%)] max-sm:[@media(max-height:700px)]:block" />}
      <div aria-hidden className="hero-frame" />

      {/* (where the text reaches the indicators' side - tablets, centred text, the card - it stays above them) */}
      <div className={cn('container-x flex h-full flex-col justify-end pt-28 sm:pt-32', count < 2 || !controls ? 'pb-24 sm:pb-28' : cn('pb-36 sm:pb-48', !s.center && layout !== 'layered' && 'lg:pb-36'), s.center && 'items-center text-center')}>
        {/* initial={false}: the first slide's copy is on screen immediately (fast first paint); later slides animate in. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={s.id}
            initial="hidden"
            animate="show"
            exit="exit"
            className={cn('max-w-3xl lg:max-w-[min(56vw,1000px)]', layout === 'layered' && 'rounded-[28px] bg-ink/60 p-6 ring-1 ring-white/15 backdrop-blur-md sm:p-10')}
          >
            {l(s.eyebrow) && (
              <motion.div
                variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.1 } }, exit: { opacity: 0, y: -8, transition: { duration: 0.25 } } }}
                className="mb-5 max-sm:[@media(max-height:700px)]:mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-ink/45 px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-white backdrop-blur-md"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
                {l(s.eyebrow)}
              </motion.div>
            )}
            <motion.h1
              variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, delay: 0.18, ease: [0.16, 1, 0.3, 1] } }, exit: { opacity: 0, y: -10, transition: { duration: 0.25 } } }}
              className={cn('display text-shadow-soft leading-[0.98] text-white', layout === 'layered' ? 'text-[38px] sm:text-6xl lg:text-[68px]' : 'text-[clamp(42px,13.2vw,46px)] max-sm:[@media(max-height:700px)]:text-[40px] sm:text-7xl lg:text-[clamp(76px,min(7.6vw,12.2vh),128px)]')}
            >
              <Accent text={l(s.title)} accentClassName="text-brand-400!" />
            </motion.h1>
            <motion.p
              variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, delay: 0.3 } }, exit: { opacity: 0, transition: { duration: 0.2 } } }}
              className={cn('mt-6 max-w-xl text-[17px] leading-relaxed text-white/85 empty:hidden max-sm:[@media(max-height:700px)]:mt-4 max-sm:[@media(max-height:700px)]:text-[16px] max-sm:[@media(max-height:700px)]:leading-normal sm:text-lg', s.center && 'mx-auto')}
            >
              {l(s.subtitle)}
            </motion.p>
            <motion.div
              variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, delay: 0.42 } }, exit: { opacity: 0, transition: { duration: 0.2 } } }}
              className={cn('mt-9 flex flex-wrap gap-3 empty:hidden max-sm:[@media(max-height:700px)]:mt-6', s.center && 'justify-center')}
            >
              {l(s.primary.label) && s.primary.href && (
                <CtaLink to={s.primary.href} size="lg" icon={isBookingHref(s.primary.href) ? <Eye className="h-4 w-4" /> : undefined} iconRight={isBookingHref(s.primary.href) ? undefined : <ArrowRight className="h-4 w-4" />}>
                  {l(s.primary.label)}
                </CtaLink>
              )}
              {l(s.secondary.label) && s.secondary.href && (
                <CtaLink to={s.secondary.href} size="lg" variant="outlineLight" icon={isBookingHref(s.secondary.href) ? <Eye className="h-4 w-4" /> : isTryOnHref(s.secondary.href) ? <ScanFace className="h-4 w-4" /> : undefined}>
                  {l(s.secondary.label)}
                </CtaLink>
              )}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* without the indicators something else has to count the seconds */}
      {count > 1 && !controls && autoplay && <span key={s.id} aria-hidden className="pointer-events-none absolute h-px w-px opacity-0" style={clock} onAnimationEnd={() => go(i + 1)} />}

      {/* Controls (the empty part of their row lies over the slide's buttons and must let the mouse through) */}
      {count > 1 && controls && (
        <div className="pointer-events-none absolute bottom-[86px] right-0 w-full sm:bottom-32">
          <div className="container-x flex items-center justify-start gap-5 sm:justify-end">
            <span className="font-mono text-[12px] tabular-nums text-white/80">
              <span className="text-white">{String(i + 1).padStart(2, '0')}</span> / {String(count).padStart(2, '0')}
            </span>
            <div className="pointer-events-auto flex gap-1">
              {slides.map((sl, k) => (
                <button key={sl.id} onClick={() => go(k)} className="group grid h-11 w-12 place-items-center sm:w-14" aria-label={tc('slideN', { n: k + 1 })} aria-current={k === i}>
                  <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/25">
                    <span
                      className="absolute inset-0 origin-left rounded-full bg-white"
                      style={
                        k === i && autoplay
                          ? clock
                          : { transform: `scaleX(${k <= i ? 1 : 0})` }
                      }
                      onAnimationEnd={k === i && autoplay ? () => go(i + 1) : undefined}
                    />
                  </span>
                </button>
              ))}
            </div>
            <div className="pointer-events-auto hidden gap-2 md:flex">
              <button onClick={() => go(i - 1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-ink/25 text-white backdrop-blur transition hover:bg-white hover:text-ink" aria-label={tc('prev')}>
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button onClick={() => go(i + 1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-ink/25 text-white backdrop-blur transition hover:bg-white hover:text-ink" aria-label={tc('next')}>
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <Link to="/produktet" className="sr-only">
        {t('allProducts')}
      </Link>
    </section>
  );
}
