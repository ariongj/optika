import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowDown, CalendarCheck, Move3d } from 'lucide-react';
import { useDict } from '@/i18n';
import { cn, keepDash } from '@/lib/utils';
import { scrollToId } from '@/site/components/company/data';
import { SG, type SGT } from './dict';
import { BOOK_SMART, KINDS, PHONE_FRAMING, POSTER, POSTER_M, type Kind } from './data';
import { Stage, preload3D } from './Stage';
import { Hud, type Callout, type HudHandle, type PartPoints } from './Hud';
import { Backdrop, LiveDot, useMedia } from './ui';

type T = SGT;

/** Segmented "Kamerë · Audio · Ekran" switch (sliding white pill). */
export function KindSwitch({ value, onChange, labels, className }: { value: Kind; onChange: (k: Kind) => void; labels: Record<Kind, string>; className?: string }) {
  const t = useDict(SG);
  const box = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[aria-checked="true"]');
      if (!on) return;
      // fractions of a pixel, or the pill sits visibly off the label's button
      const r = on.getBoundingClientRect();
      setPill({ x: r.left - el.getBoundingClientRect().left, w: r.width });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value]);
  return (
    <div ref={box} role="radiogroup" aria-label={t('typeLabel')} className={cn('relative isolate inline-flex rounded-full bg-white/[0.08] p-1 ring-1 ring-inset ring-white/15 backdrop-blur-md', className)}>
      {pill && (
        <span
          aria-hidden
          style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
          className="absolute inset-y-1 left-0 -z-10 rounded-full bg-white transition-[transform,width] duration-300 ease-[cubic-bezier(0.3,1.25,0.5,1)] motion-reduce:transition-none"
        />
      )}
      {KINDS.map((k) => {
        const on = k === value;
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(k)}
            className={cn('relative isolate h-10 rounded-full px-4 text-[13px] font-semibold transition-colors sm:px-5', on ? 'text-[#111111]' : 'text-white/70 hover:text-white')}
          >
            {labels[k]}
          </button>
        );
      })}
    </div>
  );
}

export const kindLabels = (t: T): Record<Kind, string> => ({ camera: t('v_camera'), audio: t('v_audio'), display: t('v_display') });

/** HUD callouts per kind (facts as in the catalogue: Gen 3 camera, Audio battery & weight, Display in-lens screen). */
function calloutsFor(kind: Kind, t: T): Callout[] {
  if (kind === 'audio')
    return [
      { part: 'hinge', label: t('hud_weight') },
      { part: 'touch', label: t('hud_touch') },
      { part: 'battery', label: t('hud_batt12') },
      { part: 'speaker', label: t('hud_ear') },
    ];
  if (kind === 'display')
    return [
      { part: 'display', label: t('hud_display') },
      { part: 'mics', label: t('hud_voice') },
      { part: 'speaker', label: t('hud_ear') },
    ];
  return [
    { part: 'camera', label: t('hud_cam') },
    { part: 'mics', label: t('hud_mic') },
    { part: 'battery', label: t('hud_batt9') },
    { part: 'speaker', label: t('hud_ear') },
  ];
}

/* ------------------------------------------------------------------ */
/* 1 — Hero: the 3D glasses, HUD callouts, headline, CTAs              */
/* ------------------------------------------------------------------ */
/** `onReady`: the live 3D has drawn its first frame. */
export function SmartHero({ onReady }: { onReady?: () => void } = {}) {
  const t = useDict(SG);
  const [kind, setKind] = useState<Kind>('camera');
  const hud = useRef<HudHandle>(null);
  const onParts = useCallback((pts: PartPoints) => hud.current?.update(pts), []);
  const callouts = useMemo(() => calloutsFor(kind, t), [kind, t]);
  const labels = kindLabels(t);
  const desktop = useMedia('(min-width: 1024px)');

  // fetch three.js early — the hero is the first thing on screen
  useEffect(() => {
    void preload3D();
  }, []);

  return (
    <section className="relative isolate overflow-hidden bg-[#0d0d0d] text-white">
      <Backdrop glow="right" />
      {/* fade into the next (dark) section */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#0d0d0d]" />

      <div className="container-x grid min-h-[calc(100svh-36px)] content-center gap-y-7 pb-14 pt-[104px] sm:pt-[116px] lg:grid-cols-12 lg:gap-y-0 lg:pb-24 lg:pt-[96px]">
        {/* kicker + headline */}
        <div className="relative z-10 lg:col-span-6">
          <div className="sg-mono inline-flex animate-fade-up items-center gap-2.5 rounded-full bg-white/[0.05] px-3 py-1.5 text-[11px] text-white/75 ring-1 ring-inset ring-white/10">
            <LiveDot /> {t('kicker')}
          </div>
          <h1 className="mt-6 animate-fade-up font-sans text-[44px] font-bold leading-[1] tracking-[-0.045em] text-white [animation-delay:80ms] sm:text-[64px] lg:text-[68px] xl:text-[84px]">
            <HeadlineWords text={t('title')} />
          </h1>
        </div>

        {/* the 3D stage: in the flow on phones, the right half of the hero from lg */}
        <div className="relative isolate -mx-4 sm:mx-auto sm:w-full sm:max-w-[560px] lg:absolute lg:inset-y-0 lg:right-0 lg:mx-0 lg:w-[54%] lg:max-w-none xl:w-[56%]">
          {/* the lit ground behind the glasses: their black stands out from it */}
          <div aria-hidden className="sg-ground pointer-events-none absolute inset-x-0 -inset-y-[12%] -z-10 lg:inset-y-0" />
          <Stage
            poster={POSTER}
            posterMobile={POSTER_M}
            posterClassName="object-[84%_50%] max-lg:object-center"
            variant={kind}
            showDisplayHud={kind === 'display'}
            autoRotate
            interactive
            onParts={onParts}
            eager
            onReady={onReady}
            margin="20% 0px"
            framing={desktop ? undefined : PHONE_FRAMING}
            className="aspect-[5/4] w-full touch-pan-y lg:aspect-auto lg:h-full"
          >
            <Hud ref={hud} callouts={callouts} />
          </Stage>
          {/* switch + drag hint, under the model */}
          <div className="relative z-10 mt-1 flex flex-col items-center gap-3 px-4 lg:absolute lg:inset-x-0 lg:bottom-24 lg:mt-0">
            <KindSwitch value={kind} onChange={setKind} labels={labels} />
            <span className="sg-mono hidden items-center gap-2 text-[11px] text-white/60 sm:inline-flex">
              <Move3d className="h-3.5 w-3.5" /> {t('drag')}
            </span>
          </div>
        </div>

        {/* copy + CTAs */}
        <div className="relative z-10 lg:col-start-1 lg:col-end-7 lg:mt-7 xl:col-end-6">
          <p className="max-w-[520px] animate-fade-up text-[16px] leading-relaxed text-white/75 [animation-delay:160ms] sm:text-[17.5px]">{keepDash(t('text'))}</p>
          <div className="mt-8 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:240ms]">
            <button
              type="button"
              onClick={() => scrollToId('modelet')}
              className="inline-flex h-13 items-center gap-2.5 rounded-full bg-[#d4af37] px-7 text-[15px] font-semibold text-[#111111] transition-[background,transform] duration-200 hover:bg-[#e3c766] active:scale-[0.98] max-sm:w-full max-sm:justify-center"
            >
              {t('ctaModels')} <ArrowDown className="h-4 w-4" />
            </button>
            <Link
              to={BOOK_SMART}
              className="inline-flex h-13 items-center gap-2.5 rounded-full px-7 text-[15px] font-semibold border border-white/30 text-white transition-colors hover:bg-white/10 max-sm:w-full max-sm:justify-center"
            >
              <CalendarCheck className="h-4 w-4 text-[#d4af37]" /> {t('ctaBook')}
            </Link>
          </div>
          {/* below xl: compact spec chips instead of the HUD labels */}
          <ul className="mt-7 flex flex-wrap gap-2 xl:hidden">
            {callouts.map((c) => (
              <li key={c.label} className="sg-mono rounded-md bg-white/[0.05] px-2.5 py-1.5 text-[11px] text-white/80 ring-1 ring-inset ring-white/10">
                {c.label}
              </li>
            ))}
          </ul>
          <p className="sg-mono mt-10 hidden text-[11px] leading-relaxed text-white/60 xl:block">Ray-Ban Meta · Oakley Meta · Meta Ray-Ban Display</p>
        </div>
      </div>

      {/* scroll cue */}
      <button
        type="button"
        onClick={() => scrollToId('specs')}
        className="sg-mono absolute bottom-7 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2.5 text-[11px] text-white/60 transition-colors hover:text-white lg:flex"
      >
        {t('scroll')}
        <span className="relative block h-10 w-px overflow-hidden bg-white/10">
          <span className="sg-cue absolute inset-0 bg-[#d4af37]" />
        </span>
      </button>
    </section>
  );
}

/** The h1 with its accent word (kept inline so the line breaks naturally). */
function HeadlineWords({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(\*[^*]+\*)/g)
        .filter(Boolean)
        .map((p, i) =>
          p.startsWith('*') ? (
            <em key={i} className="sg-accent">
              {p.slice(1, -1)}
            </em>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
    </>
  );
}
