// Home page section: a pair of glasses comes apart as the page is scrolled, every part says what it is for, the lens opens into
// its layers, and the pair closes again. The page scrolls as always; the scene only follows it. Visitors without WebGL, on a
// very slow or metered connection, or who asked for less motion read the same story in pictures (AnatomyStills.tsx), and
// scripts/prerender-meta.mjs writes a short one for a browser without JavaScript.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Accent } from '@/components/ui/misc';
import { useDict, useL } from '@/i18n';
import { Link } from '@/lib/router-links';
import { RenderChip } from '@/site/components/smart/render';
import AnatomyStage, { anatomyCanRun, type AnatomyHandle } from './AnatomyStage';
import { AnatomyStills } from './AnatomyStills';
import { Labels, type LabelsHandle } from './Labels';
import { Codes, NextSteps, type AnatomyData } from './parts';
import { ANATOMY, EXPLAINED, type AnatomyKey } from './texts';
import { STAGE_COLOR, STATIONS, at, bestProgress, stationRange, type AnatomyPoints, type Station } from './timeline';
import './anatomy.css';

/** The header stays on screen and takes this much off the top (also in anatomy.css). */
const HEAD = 77;
/** Scrolling, in screens, during which the closed pair stands still: the headline is read, the buttons at the end are used. */
const LEAD = 0.4;
const TAIL = 0.3;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** When each station speaks. The gaps between them belong to the picture (above all the one before the burst's own words). */
const SAYS: Record<Station, [from: number, to: number]> = {
  whole: [0, at('whole', 0.8)],
  burst: [at('burst', 0.42), at('frame', 0.04)],
  frame: [at('frame', 0.14), at('hinge', 0.02)],
  hinge: [at('hinge', 0.12), at('pads', 0.02)],
  pads: [at('pads', 0.14), at('lens', 0.02)],
  lens: [at('lens', 0.18), at('hard', 0)],
  hard: [at('hard', 0.09), at('antireflex', 0)],
  antireflex: [at('antireflex', 0.05), at('water', 0)],
  water: [at('water', 0.08), at('centre', 0.02)],
  centre: [at('centre', 0.16), at('close', 0.02)],
  close: [at('close', 0.3), 2],
};
const speaking = (p: number): Station | null => STATIONS.find(({ id }) => p >= SAYS[id][0] && p < SAYS[id][1])?.id ?? null;
/** Close-ups that run behind the text on wide screens: there the picture steps back a little. */
const SIDE = new Set<Station | null>(['hinge', 'pads']);

export function AnatomySection({ data }: { data: AnatomyData }) {
  // decided once, before the first paint: the two versions have different heights
  const [live, setLive] = useState(anatomyCanRun);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setLive(anatomyCanRun());
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  const id = useId();
  return (
    <section id="anatomia" aria-labelledby={id} className="anat on-dark mb-24 text-white sm:mb-28" style={{ backgroundColor: STAGE_COLOR }}>
      {live ? <Story data={data} titleId={id} /> : <AnatomyStills data={data} titleId={id} />}
    </section>
  );
}

function Story({ data, titleId }: { data: AnatomyData; titleId: string }) {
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
    const top = track.current!.getBoundingClientRect().top - HEAD;
    const h = screen.current!.offsetHeight;
    const long = track.current!.offsetHeight - h;
    return { top, lead: LEAD * h, run: Math.max(1, long - (LEAD + TAIL) * h) };
  }, []);

  // who speaks and how full the line is are set on the elements themselves: scrolling causes no React render
  useLayoutEffect(() => {
    let raf = 0;
    const say = (next: Station | null) => {
      now.current = next;
      for (const el of screen.current!.querySelectorAll<HTMLElement>('[data-at]')) el.toggleAttribute('data-on', el.dataset.at === next);
      fade.current?.toggleAttribute('data-on', SIDE.has(next));
      skipper.current?.toggleAttribute('data-off', next === 'close');
    };
    const segments = [...(line.current?.children ?? [])] as HTMLElement[];
    const filled: number[] = [];
    const update = () => {
      raf = 0;
      if (!track.current || !screen.current) return;
      const { top, lead, run } = span();
      const p = clamp01((-top - lead) / run);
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

  /** All sentences are always in the page, but only one is seen: a link reached with the keyboard brings its station along. */
  const onFocus = (e: FocusEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-at]')?.dataset.at as Station | undefined;
    if (!id || id === now.current) return;
    const { top, lead, run } = span();
    window.scrollBy({ top: top + lead + bestProgress(id) * run, behavior: 'instant' });
  };
  const skip = () => {
    const el = end.current;
    if (!el) return;
    // straight there: gliding would play the whole story in fast motion
    window.scrollBy({ top: el.getBoundingClientRect().top - HEAD, behavior: 'instant' });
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
      <div ref={end} tabIndex={-1} className="outline-none" />
    </>
  );
}
