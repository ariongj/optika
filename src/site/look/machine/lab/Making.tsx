// The opening of /optical-lab: a round glass on black, and a button that is held. While it is held the glass is measured,
// coated, centred, cut and set into its frame, in the five steps the shop publishes. First it is a photo of the lab in a
// round window; the live glass takes exactly its place when it is ready (Glass.tsx) and may stay away for good.
import { Suspense, lazy, useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { canWebGL, lightMode } from '@/site/components/smart/data';
import { LB } from '@/site/components/group/labDict';
import { useGround } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { accented, longestWord } from '@/site/look/Title';
import { thumb } from '@/lib/utils';
import { useDict } from '@/i18n';
import { MACHINE } from '../texts';
import { GLASS_PHOTOS, STEPS, stepAt, within, type GlassPhoto } from './steps';
import { createRun, type Run } from './run';
import type { LabEngine } from './three/engine';
import './making.css';

const Glass = lazy(() => import('./Glass'));

/** The photo as the round window shows it (three/paint.ts draws the same crop). */
const crop = (p: GlassPhoto): CSSProperties => ({ height: `${100 / p.size}%`, width: `${(100 * p.ratio) / p.size}%`, left: `${50 - (p.x * 100 * p.ratio) / p.size}%`, top: `${50 - (p.y * 100) / p.size}%` });

export function Making({ id, crumbs, after, children }: { id: string; crumbs: { label: string; to?: string }[]; /** where to go when the lens is finished */ after: { label: string; onClick: () => void }; children?: ReactNode }) {
  const t = useDict(LB);
  const tm = useDict(MACHINE);
  useGround('dark');
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [holding, setHolding] = useState(false);
  /** wait: photos only · build: the glass is on its way · live · none: photos for good */
  const [glass, setGlass] = useState<'wait' | 'build' | 'live' | 'none'>('wait');
  const win = useRef<HTMLDivElement>(null);
  const engine = useRef<LabEngine | null>(null);
  const ring = useRef<SVGCircleElement>(null);
  const bars = useRef<(HTMLElement | null)[]>([]);
  const run = useRef<Run | null>(null);
  const names = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    const r = createRun(
      (p) => {
        engine.current?.set(p);
        if (ring.current) ring.current.style.strokeDashoffset = String(1 - p);
        bars.current.forEach((b, i) => {
          if (b) b.style.transform = `scaleX(${within(p, i + 1)})`;
        });
        setStep(stepAt(p));
        setDone(p >= 0.999);
      },
      () => quiet.matches,
    );
    run.current = r;
    return () => {
      r.dispose();
      run.current = null;
    };
  }, []);

  // the live glass, once the page stands and nothing else is waiting
  useEffect(() => {
    let off = false;
    const go = () => {
      if (off) return;
      setGlass(!canWebGL() || lightMode() || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'build');
    };
    const idle = typeof window.requestIdleCallback === 'function';
    const h = idle ? window.requestIdleCallback(go, { timeout: 900 }) : setTimeout(go, 300);
    return () => {
      off = true;
      if (idle) window.cancelIdleCallback(h as number);
      else clearTimeout(h);
    };
  }, []);

  /* ---- the button: held, or pressed once ---- */
  const down = useRef(0);
  const release = useCallback(() => {
    if (!down.current) return;
    const held = performance.now() - down.current;
    down.current = 0;
    setHolding(false);
    // a short press is a press: one step
    if (held < 240) run.current?.next();
    else run.current?.release();
  }, []);
  useEffect(() => {
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, [release]);
  const arrows = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    run.current?.by(d);
  };

  // the photos of the later steps are only fetched where they are going to be seen
  const show = glass === 'none' || (step > 0 && glass !== 'live') ? GLASS_PHOTOS : GLASS_PHOTOS.slice(0, 1);
  return (
    <section id={id} className="lk-machine-lab on-dark" data-ground="dark" data-step={step} data-glass={glass} data-holding={holding || undefined}>
      <div className="lk-machine-lab-view" aria-hidden>
        <div ref={win} className="lk-machine-lab-window">
          {show.map((p, i) => (
            <img key={i} src={p.src} {...(i ? { srcSet: `${thumb(p.src)} 640w, ${p.src} 1600w`, sizes: '(min-width: 1024px) 1000px, 40vw' } : {})} alt="" decoding={i ? 'async' : 'sync'} fetchPriority={i ? 'low' : 'high'} data-on={i === step || undefined} style={crop(p)} />
          ))}
          <i />
          {/* the lines of steps 3 and 4 where the glass itself is a photo */}
          {glass === 'none' && (
            <svg viewBox="0 0 100 100">
              <g data-for="3">
                <path d="M50 22V46M50 54V78M22 50H46M54 50H78" />
                <circle cx="50" cy="50" r="4" />
                <path d="M9 66L43 53.2M57 46.8L91 34" />
              </g>
              <path data-for="4" pathLength={1} d="M18 40C18 28 28 23 46 22C66 21 83 25 85 39C87 56 76 76 53 77C31 78 18 60 18 40Z" />
            </svg>
          )}
        </div>
        {glass !== 'wait' && glass !== 'none' && (
          <Suspense fallback={null}>
            <Glass window={win} start={run.current?.p ?? 0} engine={engine} onReady={() => setGlass('live')} onGone={() => setGlass('none')} />
          </Suspense>
        )}
        <ul className="lk-machine-lab-marks">
          {t('p1k')
            .split(' · ')
            .map((m) => (
              <li key={m}>{m}</li>
            ))}
        </ul>
      </div>

      <div className="lk-machine-lab-in">
        <div className="lk-machine-lab-words">
          <div data-on={step === 0 || undefined}>
            <h1 style={{ '--n': longestWord(t('title')) } as CSSProperties}>{accented(t('title'))}</h1>
            <p>{t('procText')}</p>
          </div>
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.title} data-on={step === i + 1 || undefined}>
                <h2 style={{ '--n': longestWord(t(s.title)) } as CSSProperties}>{t(s.title)}</h2>
                <p>{t(s.text)}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="lk-machine-lab-control">
          <button
            type="button"
            className="lk-machine-hold"
            aria-describedby={`${id}-hint`}
            onPointerDown={(e) => {
              if (e.button) return;
              down.current = performance.now();
              setHolding(true);
              run.current?.hold();
            }}
            onClick={(e) => {
              // keyboard and screen readers: one step for every press
              if (e.detail === 0) run.current?.next();
            }}
            onKeyDown={arrows}
            onContextMenu={(e) => e.preventDefault()}
          >
            <svg viewBox="0 0 100 100" aria-hidden>
              <circle cx="50" cy="50" r="48" pathLength={1} />
              <circle ref={ring} cx="50" cy="50" r="48" pathLength={1} />
            </svg>
            <span>{done ? tm('again') : tm('hold')}</span>
          </button>
          <span id={`${id}-hint`} className="sr-only">
            {tm('holdHint')}
          </span>
          <div>
            <button type="button" className="lk-more" onClick={done ? after.onClick : () => run.current?.next()}>
              {done ? after.label : step ? tm('nextStep') : t('ctaProcess')} <ArrowRight aria-hidden />
            </button>
            {children}
          </div>
        </div>

        <ol className="lk-machine-lab-names" aria-label={t('procEyebrow')}>
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <button
                type="button"
                ref={(el) => {
                  names.current[i] = el;
                }}
                aria-current={step === i + 1 ? 'step' : undefined}
                onClick={() => run.current?.to(i + 1)}
                onKeyDown={arrows}
              >
                <i aria-hidden>
                  <b
                    ref={(el) => {
                      bars.current[i] = el;
                    }}
                  />
                </i>
                <span>{t(s.title)}</span>
              </button>
            </li>
          ))}
        </ol>
        <Crumbs items={crumbs} ground="dark" />
        <p className="sr-only" aria-live="polite">
          {step > 0 && `${t('stepOf', { n: step, total: STEPS.length })}: ${t(STEPS[step - 1].title)}`}
        </p>
      </div>
    </section>
  );
}
