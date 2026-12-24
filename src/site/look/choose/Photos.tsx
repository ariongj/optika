// The photos of a product: to the edges, the glasses always large and in the middle; swiped on a phone, with arrows and small
// photos on a computer. A tap opens them on the whole screen.
import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from '@/lib/motion';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { Img } from '@/components/ui/misc';
import { Modal } from '@/components/ui/Overlay';
import { useDict } from '@/i18n';
import { usePhotoAlt } from '@/store/hooks';
import { carriedPhoto } from '@/lib/photoTravel';
import { cn, scrollMotion, thumb } from '@/lib/utils';
import { PD } from '@/site/components/product/dict';
import { RenderChip, isRender } from '@/site/components/smart/render';
import { FrameGlyph } from '@/site/components/guides/FinderVisuals';
import { useWide } from '../ground';
import { pairStyle } from './pair';

/** One small photo that opens them all on the whole screen (a lens on a phone: its picture stands at the top already). */
export function SmallPhoto({ images, alt }: { images: string[]; alt: string }) {
  const t = useDict(PD);
  const [full, setFull] = useState(false);
  const [index, setIndex] = useState(0);
  if (!images[0]) return null;
  return (
    <>
      <button type="button" onClick={() => setFull(true)} aria-label={t('zoom')} className="lk-choose-small lk-small">
        <Img src={images[0]} small alt="" />
      </button>
      <Lightbox open={full} onClose={() => setFull(false)} images={images} index={index} onIndex={setIndex} alt={alt} />
    </>
  );
}

export function Photos({ images, alt, lazy }: { images: string[]; alt: string; /** not what the page opens on */ lazy?: boolean }) {
  const t = useDict(PD);
  const altOf = usePhotoAlt();
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  // opened from a card: the card's small photo, there at once, until the large one has arrived over it
  const [carried] = useState(carriedPhoto);
  const track = useRef<HTMLDivElement>(null);
  const none = !images.length;
  const list = none ? [''] : images;
  const many = list.length > 1;

  const go = useCallback(
    (i: number, smooth = true) => {
      const n = (i + list.length) % list.length;
      setIndex(n);
      const el = track.current;
      if (el) el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? scrollMotion() : 'auto' });
    },
    [list.length],
  );

  // the number follows the finger
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index && i >= 0 && i < list.length) setIndex(i);
  };

  // The mouse goes over the photo like a magnifier. It starts when the mouse is really moved there: someone who opened the
  // page from a card has it resting on the photo.
  const entered = useRef<{ x: number; y: number } | null>(null);
  const zoomEnd = (e: MouseEvent<HTMLElement>) => {
    entered.current = null;
    delete e.currentTarget.dataset.zoom;
  };
  const zoomMove = (e: MouseEvent<HTMLElement>) => {
    const from = (entered.current ??= { x: e.clientX, y: e.clientY });
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) e.currentTarget.dataset.zoom = '';
    const box = e.currentTarget.getBoundingClientRect();
    const inner = e.currentTarget.firstElementChild as HTMLElement | null;
    if (inner) inner.style.transformOrigin = `${((e.clientX - box.left) / box.width) * 100}% ${((e.clientY - box.top) / box.height) * 100}%`;
  };

  return (
    <div className="lk-choose-photos group/gal">
      <div ref={track} data-photo-main onScroll={onScroll} className="lk-choose-track no-scrollbar">
        {list.map((src, i) => {
          const at = pairStyle(src);
          return (
            <button
              key={src + i}
              type="button"
              onClick={() => {
                setIndex(i);
                setFull(true);
              }}
              onMouseMove={zoomMove}
              onMouseLeave={zoomEnd}
              aria-label={t('zoom')}
              className="lk-choose-slide"
              disabled={none}
            >
              <span className="lk-choose-pair" style={at} data-plain={at ? undefined : ''}>
                {i === 0 && carried && <img src={carried} alt="" aria-hidden />}
                {/* the first photo is what the page opens on: fetched first, and decoded before it is shown so it never blinks */}
                {src && <Img src={src} eager={i === 0 && !lazy} fetchPriority={i === 0 && !lazy ? 'high' : undefined} decoding={i === 0 && !lazy ? 'sync' : 'async'} alt={altOf(src, i === 0 ? alt : '')} />}
              </span>
            </button>
          );
        })}
      </div>

      {none && <FrameGlyph shape="round" build="metal" />}
      {isRender(list[index]) && <RenderChip tone={/-dark\.webp$/.test(list[index] ?? '') ? 'dark' : 'light'} className="absolute left-4 top-4" />}
      {many && (
        <div className="lk-choose-minis lk-large">
          {list.map((src, i) => (
            <button key={src + i} type="button" onClick={() => go(i)} aria-label={`${i + 1} / ${list.length}`} aria-current={i === index}>
              <span className="lk-choose-pair" style={pairStyle(src)} data-plain={pairStyle(src) ? undefined : ''}>
                <Img src={src} small alt="" />
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="lk-choose-turn">
        {many && (
          <>
            <button type="button" onClick={() => go(index - 1)} aria-label={t('prev')} className="lk-large">
              <ChevronLeft />
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label={t('next')} className="lk-large">
              <ChevronRight />
            </button>
          </>
        )}
        {many && (
          <span className="lk-small">
            {index + 1} / {list.length}
          </span>
        )}
        {!none && (
          <button type="button" onClick={() => setFull(true)} aria-label={t('zoom')}>
            <Expand />
          </button>
        )}
      </div>

      <Lightbox open={full} onClose={() => setFull(false)} images={list} index={index} onIndex={(i) => go(i, false)} alt={alt} />
    </div>
  );
}

/** All photos on the whole screen: on a phone whole, on black; on a computer the glasses as large as the screen allows, in the light. */
function Lightbox({ open, onClose, images, index, onIndex, alt }: { open: boolean; onClose: () => void; images: string[]; index: number; onIndex: (i: number) => void; alt: string }) {
  const t = useDict(PD);
  const n = images.length;
  const wide = useWide();
  const at = wide ? pairStyle(images[index]) : undefined;
  const [dir, setDir] = useState(0);
  const step = useCallback(
    (d: number) => {
      setDir(d);
      onIndex((index + d + n) % n);
    },
    [index, n, onIndex],
  );

  useEffect(() => {
    if (!open || n < 2) return;
    const fn = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault(); // the photo strip behind would scroll along and count as a second step
      step(e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, n, step]);

  // Swipe: the picture follows the finger at a damped rate, then either the next one comes or it eases back.
  const swipeFrom = useRef<number | null>(null);
  const swipe = {
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      swipeFrom.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.transition = '';
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (swipeFrom.current !== null) e.currentTarget.style.transform = `translateX(${(e.clientX - swipeFrom.current) * 0.4}px)`;
    },
    onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (swipeFrom.current === null) return;
      const moved = e.clientX - swipeFrom.current;
      swipeFrom.current = null;
      e.currentTarget.style.transition = 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)';
      e.currentTarget.style.transform = '';
      if (moved < -60) step(1);
      else if (moved > 60) step(-1);
    },
    onPointerCancel: (e: ReactPointerEvent<HTMLDivElement>) => {
      swipeFrom.current = null;
      e.currentTarget.style.transform = '';
    },
  };

  return (
    <Modal open={open} onClose={onClose} size="full" className="lk-choose-window h-[100svh] max-lg:bg-ink! sm:h-[94svh]" label={alt}>
      <div data-ground={wide ? undefined : 'dark'} className="lk-choose-full">
        <div className="lk-choose-full-head">
          <span className="font-mono">
            {index + 1} / {n}
          </span>
          <b>{alt}</b>
          <button type="button" onClick={onClose} aria-label={t('close')}>
            <X />
          </button>
        </div>
        <div className="lk-choose-full-stage">
          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={index}
              custom={dir}
              initial={{ opacity: 0, x: dir * 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -60 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <div {...(n > 1 ? swipe : {})} className={cn('flex h-full touch-pan-y items-center justify-center', at && 'lk-choose-pair')} style={at}>
                {images[index] && <img src={images[index]} srcSet={thumb(images[index]) !== images[index] ? `${thumb(images[index])} 640w, ${images[index]} 1536w` : undefined} sizes="(min-width: 640px) 1200px, 200vw" alt={alt} draggable={false} className={cn('select-none', !at && 'max-h-full max-w-full object-contain')} />}
              </div>
            </motion.div>
          </AnimatePresence>
          {n > 1 && (
            <div className="lk-choose-full-turn">
              <button type="button" onClick={() => step(-1)} aria-label={t('prev')}>
                <ChevronLeft />
              </button>
              <button type="button" onClick={() => step(1)} aria-label={t('next')}>
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
        {n > 1 && (
          <div className={wide ? 'lk-choose-minis' : 'lk-choose-full-minis'}>
            {images.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => {
                  setDir(i > index ? 1 : -1);
                  onIndex(i);
                }}
                aria-label={`${i + 1} / ${n}`}
                aria-current={i === index}
                className={cn(!wide && i !== index && 'opacity-60')}
              >
                {wide ? (
                  <span className="lk-choose-pair" style={pairStyle(src)} data-plain={pairStyle(src) ? undefined : ''}>
                    <Img src={src} small alt="" />
                  </span>
                ) : (
                  <Img src={src} small alt="" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
