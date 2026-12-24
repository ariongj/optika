// Home page section: a pair of glasses comes apart as the page is scrolled, every part says what it is for, the lens opens into
// its layers, and the pair closes again. The page scrolls as always; the scene only follows it. Visitors without WebGL, on a
// very slow or metered connection, or who asked for less motion read the same story in pictures (AnatomyStills.tsx), and
// scripts/prerender-meta.mjs writes a short one for a browser without JavaScript.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type RefObject } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Accent } from '@/components/ui/misc';
import { useDict, useL } from '@/i18n';
import { Link } from '@/lib/router-links';
import { RenderChip } from '@/site/components/smart/render';
import { useDockOver } from '@/site/look/dock';
import { usePart } from '@/site/look/ground';
import { LensEdge } from '@/site/look/LensEdge';
import AnatomyStage, { anatomyCanRun, type AnatomyHandle } from './AnatomyStage';
import { AnatomyStills } from './AnatomyStills';
import { Labels, type LabelsHandle } from './Labels';
import { Codes, NextSteps, type AnatomyData } from './parts';
import { ANATOMY, EXPLAINED, type AnatomyKey } from './texts';
import { STAGE_COLOR, STATIONS, at, bestProgress, stationRange, type AnatomyPoints, type Station } from './timeline';
import './anatomy.css';

/** The header stays on screen and takes this much off the top. */
const head = () => (window.matchMedia('(min-width: 1024px)').matches ? 76 : 60);
/** Scrolling, in screens, during which the closed pair stands still: the headline is read, the buttons at the end are used. */
const LEAD = 0.2;
const TAIL = 0.3;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Screens too small for the pinned version (a strongly zoomed page, a very low window): its texts would be cut off there. */
const SMALL = '(max-height: 336px), (max-width: 300px), (orientation: portrait) and (max-height: 480px)';
const canPin = () => anatomyCanRun() && !window.matchMedia(SMALL).matches;

/** When each station speaks. The gaps between them belong to the picture (above all the one before the burst's own words). */
const SAYS: Record<Station, [from: number, to: number]> = {
  whole: [0, at('whole', 0.8)],
  burst: [at('burst', 0.58), at('frame', 0.04)],
  frame: [at('frame', 0.3), at('hinge', 0.02)],
  hinge: [at('hinge', 0.24), at('pads', 0.02)],
  pads: [at('pads', 0.36), at('lens', 0.02)],
  lens: [at('lens', 0.26), at('hard', 0)],
  hard: [at('hard', 0.09), at('antireflex', 0)],
  antireflex: [at('antireflex', 0.05), at('water', 0)],
  water: [at('water', 0.08), at('water', 0.86)],
  centre: [at('centre', 0.32), at('close', 0.02)],
  close: [at('close', 0.3), 2],
};
const speaking = (p: number): Station | null => STATIONS.find(({ id }) => p >= SAYS[id][0] && p < SAYS[id][1])?.id ?? null;
/** Close-ups that run behind the text on wide screens: there the picture steps back a little. */
const SIDE = new Set<Station | null>(['hinge', 'pads']);

export function AnatomySection({ data }: { data: AnatomyData }) {
  // decided once, before the first paint: the two versions have different heights
  const [live, setLive] = useState(canPin);
  /** these texts do not fit the pinned version: the visitor's own text size is large, or the headline written in the CMS is long */
  const t = useDict(ANATOMY);
  const texts = useMemo(() => ({ data, t }), [data, t]);
  // (on a small phone the black bar steps aside first: 1 = without it; 2 = the version in pictures)
  const [crowded, setCrowded] = useState({ texts, step: 0 });
  const step = crowded.texts === texts ? crowded.step : 0;
  const onCrowded = useCallback(() => setCrowded({ texts, step: step + 1 }), [texts, step]);
  const section = useRef<HTMLElement>(null);
  // the one dark stage of the light page: the header goes dark with it, from the tip of its lens-shaped edge to the other
  usePart('dark', () => {
    const el = section.current;
    return el ? [el.previousElementSibling, el, el.nextElementSibling].filter((x) => x !== null) : [];
  });
  useEffect(() => {
    const on = () => setLive(canPin());
    const all = ['(prefers-reduced-motion: reduce)', SMALL].map((q) => window.matchMedia(q));
    all.forEach((q) => q.addEventListener('change', on));
    return () => all.forEach((q) => q.removeEventListener('change', on));
  }, []);
  const id = useId();
  return (
    <>
      <LensEdge way="in" stage={STAGE_COLOR} />
      <section ref={section} id="anatomia" aria-labelledby={id} className="anat on-dark text-white" data-clear={(live && step === 1) || undefined} style={{ backgroundColor: STAGE_COLOR }}>
        {live && step < 2 ? <Story data={data} titleId={id} onCrowded={onCrowded} /> : <AnatomyStills data={data} titleId={id} />}
        {live && step === 1 && <NoBar over={section} />}
      </section>
      <LensEdge way="out" stage={STAGE_COLOR} />
    </>
  );
}

function NoBar({ over }: { over: RefObject<HTMLElement | null> }) {
  useDockOver(over, false);
  return null;
}

function Story({ data, titleId, onCrowded }: { data: AnatomyData; titleId: string; onCrowded: () => void }) {
  const t = useDict(ANATOMY);
  const l = useL();
  const track = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const skipper = useRef<HTMLButtonElement>(null);
  const stage = useRef<AnatomyHandle>(null);
  const labels = useRef<LabelsHandle>(null);
  const now = useRef<Station | null>(null);
  const [shown, setShown] = useState(false); // the scene is live (not a still)
  const onPoints = useCallback((points: AnatomyPoints, p: number) => labels.current?.update(points, p), []);

  /** How far the page has to be scrolled for a moment of the story, and back. */
  const span = useCallback(() => {
    const top = track.current!.getBoundingClientRect().top - head();
    const h = screen.current!.offsetHeight;
    const long = track.current!.offsetHeight - h;
    return { top, lead: LEAD * h, run: Math.max(1, long - (LEAD + TAIL) * h), tail: TAIL * h, w: screen.current!.offsetWidth, h };
  }, []);

  // every text must fit its place; with a much larger text size it would be cut off, and the version in pictures flows freely
  useLayoutEffect(() => {
    const check = () => {
      const box = screen.current;
      const tight = [...(box?.querySelectorAll<HTMLElement>('.anat-say') ?? [])].some((el) => {
        const last = el.lastElementChild as HTMLElement;
        const end = last.offsetTop + last.offsetHeight;
        const start = (el.firstElementChild as HTMLElement).offsetTop;
        // it reaches the chapter line at the foot or the header, or grows far out of its place (which is centred on wide screens)
        return el.offsetTop + end > box!.clientHeight - 26 || el.offsetTop + start < 3 || end - start > el.clientHeight + 30;
      });
      if (tight) onCrowded();
    };
    check();
    let gone = false;
    void document.fonts?.ready.then(() => !gone && check());
    return () => {
      gone = true;
    };
  }, [onCrowded]); // (new with every text)

  // who speaks and how full the line is are set on the elements themselves: scrolling causes no React render
  useLayoutEffect(() => {
    let raf = 0;
    const say = (next: Station | null) => {
      now.current = next;
      for (const el of screen.current!.querySelectorAll<HTMLElement>('[data-at]')) el.toggleAttribute('data-on', el.dataset.at === next);
      fade.current?.toggleAttribute('data-side', SIDE.has(next));
      fade.current?.toggleAttribute('data-say', next !== null);
      skipper.current?.toggleAttribute('data-off', next === 'close');
    };
    const segments = [...(line.current?.children ?? [])] as HTMLElement[];
    const filled: number[] = [];
    /** the place in the pinned part (−1..0 the lead, 0..1 the story, 1..2 the tail; null: not pinned) and the stage it was read on */
    let place: number | null = null;
    let size = '';
    const update = () => {
      raf = 0;
      if (!track.current || !screen.current) return;
      let s = span();
      if (size && size !== `${s.w} ${s.h}` && place !== null) {
        // the phone was turned or the window changed: the same moment of the story, not the same number of pixels
        const y = place < 0 ? (place + 1) * s.lead : place <= 1 ? s.lead + place * s.run : s.lead + s.run + (place - 1) * s.tail;
        window.scrollBy({ top: s.top + y, behavior: 'instant' });
        s = span();
      }
      const { top, lead, run, tail } = s;
      const y = -top;
      size = `${s.w} ${s.h}`;
      place = y < 0 || y > lead + run + tail ? null : y < lead ? y / lead - 1 : y <= lead + run ? (y - lead) / run : 1 + (y - lead - run) / tail;
      const p = clamp01((y - lead) / run);
      stage.current?.setProgress(p);
      const next = speaking(p);
      if (next !== now.current) say(next);
      STATIONS.forEach(({ id }, i) => {
        const { from, to } = stationRange(id);
        const f = Math.round(clamp01((p - from) / (to - from)) * 200) / 200;
        if (filled[i] === f) return;
        filled[i] = f;
        segments[i]?.style.setProperty('--f', String(f));
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // the page's scrolling concerns the story only while it is on screen
    let near = false;
    const io = new IntersectionObserver((entries) => {
      const is = entries[entries.length - 1].isIntersecting;
      if (is === near) return;
      near = is;
      if (is) window.addEventListener('scroll', schedule, { passive: true });
      else window.removeEventListener('scroll', schedule);
      schedule(); // on leaving, too: a jump may have skipped the last step
    });
    io.observe(track.current!);
    window.addEventListener('resize', schedule);
    say(null);
    update();
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [span]);

  /** what had the focus when the visitor went to another tab or window: on the way back the browser reports it as focused anew */
  const left = useRef<Element | null>(null);
  useEffect(() => {
    const away = () => (left.current = document.activeElement);
    window.addEventListener('blur', away);
    return () => window.removeEventListener('blur', away);
  }, []);
  /** All sentences are always in the page, but only one is seen: a link reached with the keyboard brings its station along. */
  const onFocus = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    const back = left.current === el;
    left.current = null;
    if (back || !el.matches(':focus-visible')) return;
    const id = el.closest<HTMLElement>('[data-at]')?.dataset.at as Station | undefined;
    if (!id || id === now.current) return;
    const { top, lead, run } = span();
    window.scrollBy({ top: top + lead + bestProgress(id) * run, behavior: 'instant' });
  };
  const skip = () => {
    const el = end.current;
    if (!el) return;
    // straight there: gliding would play the whole story in fast motion
    window.scrollBy({ top: el.getBoundingClientRect().bottom - head(), behavior: 'instant' });
    el.focus({ preventScroll: true });
  };

  const title = 'display text-white';
  const gold = 'text-brand-400!';

  return (
    <>
      <div ref={track} className="anat-track">
        <div ref={screen} className="anat-stage" onFocus={onFocus}>
          <AnatomyStage ref={stage} onPoints={onPoints} onLive={setShown} className="absolute inset-0" />
          <div ref={fade} aria-hidden className="anat-fade" />
          <Labels ref={labels} live={shown} />
          <RenderChip tone="dark" className="anat-chip backdrop-blur-none!" />
          <div className="anat-say" data-at="whole">
            {l(data.eyebrow) && <div className="eyebrow eyebrow-dark mb-4">{l(data.eyebrow)}</div>}
            <h2 id={titleId} className={title}>
              <Accent text={l(data.title)} accentClassName={gold} />
            </h2>
            {l(data.text) && <p className="anat-p">{l(data.text)}</p>}
          </div>
          <button ref={skipper} type="button" className="anat-skip" aria-label={t('skipLabel')} onClick={skip}>
            {t('skip')}
            <ArrowDown aria-hidden className="h-3.5 w-3.5" />
          </button>
          <div className="anat-say" data-at="burst">
            <h3 className={title}>
              <Accent text={t('burst_title')} accentClassName={gold} />
            </h3>
            <p className="anat-p">{t('burst_text')}</p>
          </div>
          <ol>
            {EXPLAINED.map(({ id, href }, i) => (
              <li key={id} className="anat-say" data-at={id}>
                <div className="anat-kick">
                  <b>{String(i + 1).padStart(2, '0')}</b>
                  <i aria-hidden />
                  {t(`${id}_name`)}
                </div>
                <h3 className={title}>{t(`${id}_title`)}</h3>
                <p className="anat-p">
                  <Codes text={t(`${id}_text`)} />
                </p>
                {href && (
                  <Link to={href} className="anat-more">
                    {t(`${id}_link` as AnatomyKey)}
                    <ArrowRight aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ol>
          <div className="anat-say" data-at="close">
            <h3 className={title}>
              <Accent text={t('close_title')} accentClassName={gold} />
            </h3>
            <p className="anat-p">{t('close_text')}</p>
            <NextSteps data={data} />
          </div>
          <div aria-hidden className="anat-foot">
            <div ref={line} className="anat-line">
              {STATIONS.map((s) => (
                <i key={s.id} style={{ flexGrow: s.length }} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div ref={end} tabIndex={-1} className="anat-end outline-none" />
    </>
  );
}
