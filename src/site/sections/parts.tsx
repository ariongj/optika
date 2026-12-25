// What the sections of the home page share: their heading, the headline that arrives line by line, numbers that count up
// once, the row that is swiped on a phone, and the page's spacing. The movement itself is in home.css.
import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from '@/lib/router-links';
import { Img } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { common } from '@/i18n/common';
import { cn, keepDash, scrollMotion } from '@/lib/utils';

/** Room above and below a section on the page's own ground (two neighbours add up), and of one with a ground of its own. */
export const SEC = 'py-8 lg:py-14';
export const BAND = 'py-10 lg:py-22'; // (88 px; on the spacing scale, so that the density chosen in the CMS moves it)

/** A row that is swiped on a phone, running off the screen's edge so that the next card shows there is more. */
export const SNAP_ROW = 'no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 sm:-mx-6 sm:gap-4 sm:scroll-px-6 sm:px-6';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Calls `then` once, when the element comes up from below the screen. Not when it was on screen (or above it) from the
 * start, as after "back": what was there already must not start moving.
 */
function useArrival(ref: RefObject<HTMLElement | null>, then: () => void, options: IntersectionObserverInit) {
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
  for (const part of keepDash(text).split(/(\*[^*]+\*)/g).filter(Boolean)) {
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
              <em key={k} className={cn('not-italic', accentClassName)}>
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
 * carries the class of the same name, see home.css. Decoded together with the paint (sync): Chrome decodes large pictures
 * aside and then does not reliably repaint one that moves with the scroll position, which left its frame empty.
 */
export function MovingPicture({ by = 'depth', className, ...props }: ComponentProps<typeof Img> & { by?: 'depth' | 'pan' }) {
  return <Img decoding="sync" {...props} className={cn('absolute inset-0 h-full w-full object-cover', by === 'pan' ? 'pan-img' : 'depth-img', className)} />;
}

/* ------------------------------------------------------------------ */
/**
 * Label, headline, and beside them the introduction and the way on. On a phone the link sits in the label's row, so that
 * it takes no room of its own.
 */
export function HomeHeading({
  eyebrow,
  title,
  subtitle,
  link,
  tone = 'dark',
  big,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  link?: { to: string; label: string };
  tone?: 'dark' | 'light';
  /** One of the page's large moments */
  big?: boolean;
  /** Controls for the right-hand side on a wide screen (arrows, tabs) */
  children?: ReactNode;
  className?: string;
}) {
  const light = tone === 'light';
  return (
    <div className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 lg:gap-x-12 xl:grid-rows-[1fr_auto]', className)}>
      <div className={cn('eyebrow col-start-1 row-start-1 max-lg:self-center', light && 'eyebrow-dark')}>{eyebrow}</div>
      <h2
        className={cn(
          'display col-span-2 col-start-1 row-start-2 mt-2.5 lg:mt-4',
          !big && 'lg:col-span-1',
          big ? 'text-[46px] leading-[0.98] sm:text-[72px] lg:text-[clamp(88px,8.6vw,136px)] lg:leading-[0.94]' : 'max-w-3xl text-[32px] leading-[1.06] sm:text-[44px] lg:text-[48px] lg:leading-[1.02] xl:text-[56px]',
          light ? 'text-white' : 'text-ink',
        )}
      >
        <Lines text={title} accentClassName={light ? 'text-brand-400!' : undefined} />
      </h2>
      {/* on a wide screen one row on the headline's last line, ending at the right edge (1024: the introduction under the
          headline, the way on beside it); on a phone the parts take their own places in the grid */}
      <div className={cn('contents', big ? 'lg:col-span-2 lg:mt-8 lg:flex lg:items-center lg:gap-5' : 'xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:flex xl:items-end xl:gap-8 xl:pb-1.5')}>
        {subtitle && <p className={cn('col-span-2 mt-3 max-w-xl text-[15px] leading-relaxed sm:text-[16px]', big ? 'lg:mt-0 lg:mr-auto lg:text-[18px]' : 'lg:col-span-1 lg:col-start-1 lg:row-start-3 lg:mt-4 xl:mt-0 xl:max-w-[340px] xl:text-[15px]', light ? 'text-paper/75' : 'text-muted')}>{keepDash(subtitle)}</p>}
        {link && (
          <Link
            to={link.to}
            className={cn(
              'group/more relative col-start-2 row-start-1 -my-3 inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-[13.5px] font-semibold lg:my-0 lg:shrink-0 lg:rounded-full lg:border lg:px-5 lg:text-sm lg:transition-colors',
              !big && 'lg:row-start-2',
              light ? 'text-white lg:border-white/45 lg:hover:bg-white lg:hover:text-ink' : 'text-ink lg:border-ink/20 lg:hover:border-ink lg:hover:bg-ink lg:hover:text-paper',
            )}
          >
            {link.label} <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/more:translate-x-1" />
          </Link>
        )}
        {children}
      </div>
    </div>
  );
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
