// Pieces that move, for every page: the headline that arrives line by line, numbers that count up once, the picture that
// travels in its frame, the row that is swiped on a phone. The movement itself is in sections/home.css (always loaded).
import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Img } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { common } from '@/i18n/common';
import { cn, scrollMotion } from '@/lib/utils';

/** A row that is swiped, from edge to edge of the screen (it stands in no margins itself); the next card shows there is more. */
export const SWIPE = 'lk-swipe no-scrollbar flex snap-x snap-mandatory overflow-x-auto';
/** The same for a row inside `.lk-wrap` or `.container-x`: it runs out to the edges of the screen again. */
export const SNAP_ROW = 'no-scrollbar -mx-(--lk-gutter) flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-(--lk-gutter) px-(--lk-gutter) sm:gap-4';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Calls `then` once, when the element comes up from below the screen. Not when it was on screen (or above it) from the
 * start, as after "back": what was there already must not start moving.
 */
export function useArrival(ref: RefObject<HTMLElement | null>, then: () => void, options: IntersectionObserverInit) {
  const call = useRef(then);
  call.current = then;
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window) || calm()) return;
    let first = true;
    const io = new IntersectionObserver(([e]) => {
      const fromBelow = !first && e.isIntersecting && e.boundingClientRect.top > 0;
      if (e.isIntersecting || e.boundingClientRect.top < 0) io.disconnect();
      first = false;
      if (fromBelow) call.current();
    }, options);
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the options are constants
  }, [ref]);
}

/** True while the element is on screen or close to it. */
export function useNear(ref: RefObject<HTMLElement | null>, margin = '100px') {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) return setNear(true);
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return near;
}

/* ------------------------------------------------------------------ */
type Bit = { text: string; accent: boolean };

/** The words of a title ("Gjeni palën *tuaj*."), each with its accented and plain parts. */
function wordsOf(text: string): Bit[][] {
  const words: Bit[][] = [[]];
  for (const part of text.split(/(\*[^*]+\*)/g).filter(Boolean)) {
    const accent = part.length > 2 && part.startsWith('*') && part.endsWith('*');
    (accent ? part.slice(1, -1) : part).split(/[ \t\r\n]+/).forEach((w, i) => {
      if (i) words.push([]);
      if (w) words[words.length - 1].push({ text: w, accent });
    });
  }
  return words.filter((w) => w.length);
}

/**
 * A title (with its *accent*) whose lines rise into place one after the other as it comes on screen, once. Where a line
 * ends depends on the screen, so it is read from the page at that moment; before and after, it is ordinary text.
 */
export function Lines({ text, accentClassName }: { text: string; accentClassName?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const words = useMemo(() => wordsOf(text), [text]);
  useArrival(
    ref,
    () => {
      const el = ref.current;
      if (!el) return;
      const spans = [...el.children] as HTMLElement[];
      const tops = spans.map((s) => s.offsetTop);
      let line = 0;
      spans.forEach((s, i) => {
        if (i && tops[i] !== tops[i - 1]) line++;
        s.style.setProperty('--l', String(line));
      });
      el.dataset.run = '';
      window.setTimeout(() => delete el.dataset.run, 750 + line * 90);
    },
    // just before the first pixel shows
    { rootMargin: '0px 0px 24px 0px' },
  );
  return (
    <span ref={ref} className="lines">
      {words.map((bits, i) => (
        <WordAndSpace key={i} last={i === words.length - 1}>
          {bits.map((b, k) =>
            b.accent ? (
              <em key={k} className={cn('font-medium not-italic', accentClassName)}>
                {b.text}
              </em>
            ) : (
              b.text
            ),
          )}
        </WordAndSpace>
      ))}
    </span>
  );
}
const WordAndSpace = ({ children, last }: { children: ReactNode; last: boolean }) => (
  <>
    <span className="lines-w">
      <span>{children}</span>
    </span>
    {last ? '' : ' '}
  </>
);

/* ------------------------------------------------------------------ */
/** A number whose digits roll up from zero when it comes on screen, once. It is plain text before and after. */
export function Count({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [rolling, setRolling] = useState(false);
  useArrival(ref, () => /\d/.test(value) && setRolling(true), { rootMargin: '0px 0px -6% 0px' });
  useEffect(() => {
    if (!rolling) return;
    const t = window.setTimeout(() => setRolling(false), 1200 + value.length * 80);
    return () => window.clearTimeout(t);
  }, [rolling]);
  if (!rolling) return <span ref={ref}>{value}</span>;
  return (
    <span ref={ref}>
      <span className="sr-only">{value}</span>
      <span aria-hidden>
        {[...value].map((c, i) =>
          /\d/.test(c) ? (
            <span key={i} className="reel">
              {/* the digit itself keeps the width and the line, so nothing around it moves */}
              <i className="invisible not-italic">{c}</i>
              <span style={{ animationDelay: `${i * 80}ms` }}>
                {Array.from({ length: (Number(c) || 10) + 1 }, (_, n) => (
                  <span key={n}>{n % 10}</span>
                ))}
              </span>
            </span>
          ) : (
            c
          ),
        )}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/**
 * A picture that fills its frame and moves a little inside it as the page (`depth`) or its row (`pan`) goes by; the frame
 * carries the class of the same name (`depth` or `pan`), see home.css. Decoded together with the paint (sync): Chrome decodes large pictures
 * aside and then does not reliably repaint one that moves with the scroll position, which left its frame empty.
 */
export function MovingPicture({ by = 'depth', className, ...props }: ComponentProps<typeof Img> & { by?: 'depth' | 'pan' }) {
  return <Img decoding="sync" {...props} className={cn('absolute inset-0 h-full w-full object-cover', by === 'pan' ? 'pan-img' : 'depth-img', className)} />;
}

/* ------------------------------------------------------------------ */
/** A sideways row with its arrows (from 1024px; below that it is swiped). */
export function useRow() {
  const ref = useRef<HTMLDivElement>(null);
  const by = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: scrollMotion() });
  return { ref, by };
}

export function Arrows({ by, tone = 'dark', className }: { by: (dir: number) => void; tone?: 'dark' | 'light'; className?: string }) {
  const tc = useDict(common);
  const c = cn(
    'grid h-12 w-12 place-items-center rounded-full border transition-colors',
    tone === 'light' ? 'border-white/30 text-white hover:bg-white hover:text-ink' : 'border-ink/15 bg-white text-ink hover:border-ink hover:bg-ink hover:text-white',
  );
  return (
    <div className={cn('hidden gap-2 lg:flex', className)}>
      <button type="button" onClick={() => by(-1)} className={c} aria-label={tc('prev')}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button type="button" onClick={() => by(1)} className={c} aria-label={tc('next')}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
