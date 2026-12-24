import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, ScanFace, X } from 'lucide-react';
import type { Project } from '@/lib/types';
import { Modal } from '@/components/ui/Overlay';
import { ButtonLink } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { openBooking } from '@/site/components/utility/Booking';
import { More } from '@/site/look/Rows';
import { longestWord } from '@/site/look/Title';
import { storyPhoto } from '@/site/look/mirror/Story';
import { useWide } from '@/site/look/ground';
import { defineDict, useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { cn, scrollMotion } from '@/lib/utils';
import { C } from './Blocks';
import { pad2 } from './data';

const T = defineDict({
  me: {
    location: 'Lokacija',
    year: 'Godina',
    prev: 'Prethodna priča',
    next: 'Sledeća priča',
    close: 'Zatvori',
    similar: 'Sviđa vam se ovaj stil?',
    similarText: 'Isprobajte okvire virtuelno ili svratite u optiku — pomoći ćemo vam da pronađete svoj par.',
    shop: 'Pogledajte kolekciju',
    keys: 'Listajte strelicama ← →',
    more: 'Još priča',
  },
  sq: {
    location: 'Vendi',
    year: 'Viti',
    prev: 'Historia e mëparshme',
    next: 'Historia e radhës',
    close: 'Mbyll',
    similar: 'Ju pëlqen ky stil?',
    similarText: 'Provoni kornizat virtualisht ose ejani në optikë — ju ndihmojmë ta gjeni palën tuaj.',
    shop: 'Shikoni koleksionin',
    keys: 'Shfletoni me ← →',
    more: 'Më shumë histori',
  },
  en: {
    location: 'Location',
    year: 'Year',
    prev: 'Previous story',
    next: 'Next story',
    close: 'Close',
    similar: 'Like this look?',
    similarText: 'Try frames on virtually or drop by the store — we’ll help you find your pair.',
    shop: 'Shop the collection',
    keys: 'Browse with ← →',
    more: 'More stories',
  },
});

/** Full-screen lookbook viewer with prev/next, arrow keys, swipe and a thumbnail strip. */
export function ProjectLightbox({
  projects,
  index,
  open,
  onClose,
  onLeave = onClose,
  onIndex,
}: {
  projects: Project[];
  index: number;
  open: boolean;
  onClose: () => void;
  /** Closes it because something else opens over the page */
  onLeave?: () => void;
  onIndex: (i: number) => void;
}) {
  const t = useDict(T);
  const tc = useDict(C);
  const ts = useDict(site);
  const l = useL();
  const wide = useWide();
  const n = projects.length;
  const i = Math.min(index, Math.max(0, n - 1));
  const p = projects[i];
  // The open story stands in the page's address, which follows a moment later: quick presses count on from the story last asked for
  const asked = useRef<number | null>(null);
  useEffect(() => {
    if (!open || asked.current === i) asked.current = null;
  }, [open, i]);
  const show = useCallback(
    (k: number) => {
      asked.current = k;
      onIndex(k);
    },
    [onIndex],
  );
  const go = useCallback((d: number) => n > 1 && show(((asked.current ?? i) + d + n) % n), [i, n, show]);

  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, go]);

  // Warm the cache for the neighbours so prev/next feels instant
  useEffect(() => {
    if (!open || n < 2) return;
    [projects[(i + 1) % n], projects[(i - 1 + n) % n]].forEach((x) => {
      const img = new Image();
      img.src = x.image;
    });
  }, [open, i, n, projects]);

  // Keep the active thumbnail in view (only the strip moves: on a phone the whole story would jump down to it)
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const el = strip.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    if (el) strip.current?.scrollTo({ left: el.offsetLeft - (strip.current.clientWidth - el.clientWidth) / 2, behavior: scrollMotion() });
  }, [open, i]);

  const touchX = useRef<number | null>(null);

  const arrow = 'absolute top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/80 focus-visible:outline-white';

  return (
    <Modal open={open && !!p} onClose={onClose} size="full" label={l(p?.title)} className="lk-mirror-box shrink-0 bg-(--lk-black)! text-white lg:bg-(--lk-card,#fff)! lg:text-(--lk-ink)">
      {p && (
        // Phones: black all round. Computers: the photo as bright as it is, and its story beside it on light paper.
        <div data-ground={wide ? 'white' : 'dark'} className={cn('grid min-h-full grid-cols-1 lg:h-full lg:grid-cols-[1.7fr_1fr]', !wide && 'on-dark')}>
          {/* Image */}
          <div
            className="relative h-[58svh] overflow-hidden bg-(--lk-black) lg:h-full lg:bg-(--lk-grey)"
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            }}
          >
            <Img key={p.id} src={p.image} eager alt={l(p.title)} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${storyPhoto(p.image).photo.eyes[0].x * 100}% 35%` }} />
            {n > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={t('prev')} title={t('prev')} className={cn(arrow, 'left-4')}>
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={t('next')} title={t('next')} className={cn(arrow, 'right-4')}>
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {/* Details */}
          <div className="flex min-h-0 flex-col px-(--lk-gutter) pb-[calc(24px+env(safe-area-inset-bottom))] pt-6 lg:overflow-y-auto lg:p-12">
            <div className="flex min-h-11 items-center font-mono text-[15px] tabular-nums text-white/80 lg:text-(--lk-quiet)">
              {pad2(i + 1)} / {pad2(n)}
            </div>
            <div key={p.id} className="lk-mirror-in">
              <h2 className="lk-title mt-2 text-white lg:text-(--lk-ink)" data-size="h2" style={{ '--n': longestWord(l(p.title)), '--max': 'clamp(38px, 4.2vw, 64px)' } as CSSProperties}>
                {l(p.title)}
              </h2>
              <p className="mt-4 text-[16px] font-semibold text-white lg:text-(--lk-ink)">
                <span className="sr-only">{t('location')}: </span>
                {p.location || '—'} · <span className="sr-only">{t('year')}: </span>
                {p.year}
                {p.tags.length > 0 && ` · ${p.tags.map((tg) => l(tg)).join(', ')}`}
              </p>
              <p className="mt-5 max-w-[46ch] text-[18px] leading-normal text-white/85 lg:text-(--lk-text)">{l(p.summary)}</p>
            </div>

            <div className="mt-8 border-t border-white/20 pt-6 lg:border-(--lk-line)">
              <p className="text-[20px] font-bold tracking-tight">{t('similar')}</p>
              <p className="mt-1 max-w-[46ch] text-[16px] leading-normal text-white/80 lg:text-(--lk-quiet)">{t('similarText')}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ButtonLink to="/provo-virtualisht" icon={<ScanFace className="h-[18px] w-[18px]" />}>
                  {ts('nav_tryon')}
                </ButtonLink>
                <More
                  onClick={() => {
                    onLeave();
                    openBooking();
                  }}
                >
                  {tc('bookFree')}
                </More>
                <More to="/produktet">
                  {t('shop')}
                </More>
              </div>
            </div>

            {n > 1 && (
              <div className="mt-auto pt-8">
                <div className="mb-3 flex items-center justify-between gap-3 text-[15px]">
                  <span className="font-bold">{t('more')}</span>
                  <span className="hidden text-(--lk-quiet) lg:inline">{t('keys')}</span>
                </div>
                <div ref={strip} className="no-scrollbar relative -mx-1 flex gap-1 overflow-x-auto px-1 py-1">
                  {projects.map((x, k) => (
                    <button key={x.id} type="button" data-i={k} onClick={() => show(k)} aria-label={l(x.title)} aria-current={k === i} className={cn('relative h-16 w-20 shrink-0 overflow-hidden transition-opacity focus-visible:outline-white lg:focus-visible:outline-(--lk-ink)', k === i ? 'outline-3 -outline-offset-3 outline-(--lk-gold) lg:outline-offset-0 lg:outline-(--lk-ink)' : 'opacity-60 hover:opacity-100')}>
                      <Img src={x.image} small alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <button type="button" onClick={onClose} aria-label={t('close')} title={t('close')} className="absolute right-3 top-3 z-10 grid h-14 w-14 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/80 focus-visible:outline-white lg:right-5 lg:top-5 lg:bg-(--lk-ink) lg:hover:bg-[#333] lg:focus-visible:outline-(--lk-ink)">
        <X className="h-6 w-6" />
      </button>
    </Modal>
  );
}
