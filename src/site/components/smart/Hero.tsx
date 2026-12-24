// The opening of /syze-inteligjente: one word across the whole window, SEE, HEAR or SHOW, and the live glasses in front of it.
// Scrolling on, gold runs over the black and the glasses come apart on it (Story.tsx); one pinned stage for both.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { scrollMotion } from '@/lib/utils';
import { useDict } from '@/i18n';
import { scrollToId } from '@/site/components/company/data';
import { useGround } from '@/site/look/ground';
import { More } from '@/site/look/Rows';
import { accented } from '@/site/look/Title';
import { MACHINE } from '@/site/look/machine/texts';
import { wordWidth } from '@/site/look/machine/words';
import { SG, type SGKey, type SGT } from './dict';
import { BOOK_SMART, KINDS, STORY_PARTS, type Kind } from './data';
import { Inside, YAW } from './Story';
import { REST, Stage, framingAt, placeIn, preload3D, type Place, type StageState } from './Stage';
import type { EngineProps, SmartEngine, SmartPartPoints } from './three/SmartGlasses3D';

export const kindLabels = (t: SGT): Record<Kind, string> => ({ camera: t('v_camera'), audio: t('v_audio'), display: t('v_display') });
export const STAND_IN: Record<Kind, string> = { camera: '/images/smart/stand-camera.webp', audio: '/images/smart/stand-audio.webp', display: '/images/smart/stand-display.webp' };
const TEXT: Record<Kind, SGKey> = { camera: 'type1Text', audio: 'type2Text', display: 'type3Text' };
/** The glasses each word is said with (the colours of the still pictures). */
const LOOK: Record<Kind, Pick<EngineProps, 'variant' | 'colorway'>> = {
  camera: { variant: 'camera', colorway: 'black' },
  audio: { variant: 'audio', colorway: 'tortoise' },
  display: { variant: 'display', colorway: 'black' },
};

/** Screens of scrolling in which the glasses open, and how long they then stay before the page goes on. */
const OPEN = 0.75;
const STAY = 0.15;
/** The pictures of the open glasses (16:10) leave more room at the sides than those of the closed ones. */
const APART = 0.76 / 0.92;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** `onReady`: the live glasses are there, or it is clear that they won't come. */
export function SmartHero({ onReady }: { onReady?: () => void }) {
  const t = useDict(SG);
  const tm = useDict(MACHINE);
  useGround('dark');
  const [kind, setKind] = useState<Kind>('camera');
  const [last, setLast] = useState<Kind | null>(null);
  const [state, setState] = useState<StageState>('still');
  /** the glasses are open, and the part that is shown (0: all of them) */
  const [open, setOpen] = useState(false);
  const [part, setPart] = useState(0);
  const labels = kindLabels(t);

  const track = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const boxA = useRef<HTMLDivElement>(null);
  const boxB = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const engine = useRef<SmartEngine | null>(null);
  /** what the glasses show: how far the page has come (0 closed, 1 open), and what is chosen */
  const now = useRef({ p: 0, kind, part, swing: 0, w: 1, h: 1, a: null as Place | null, b: null as Place | null });
  now.current.kind = kind;
  now.current.part = part;

  const view = useCallback((): EngineProps => {
    const { p, kind, part, swing, w, h, a, b } = now.current;
    const name = p > 0.9 && part ? STORY_PARTS[part - 1] : null;
    // a part that the chosen kind does not have is shown on the glasses that have it
    const of: Kind = name === 'display' ? 'display' : name === 'camera' || name === 'led' ? 'camera' : name && kind === 'display' ? 'camera' : kind;
    const e = smooth(0.1, 1, p);
    // (closer up, a part is shown a little lower: the title of the whole is gone, there is room)
    const at = a && b ? { x: mix(a.x, b.x, e), y: mix(a.y, b.y, e) + (name && w >= 1024 ? h * (name === 'display' || name === 'battery' ? 0.05 : 0.01) : 0), w: mix(a.w, b.w, e) } : { x: w / 2, y: h / 2, w: w * 0.6 };
    return {
      ...LOOK[of],
      exploded: e,
      spread: 1.35,
      // (a window that is hardly wider than high would cut the frame: it stays a little further away)
      zoom: name ? (innerWidth >= 1024 && innerWidth < innerHeight * 1.5 ? 0.46 : 0.68) : 0,
      rotation: p < 0.01 ? null : { yaw: mix(REST.restYaw, name ? YAW[name] : -0.62, name ? 1 : e), pitch: mix(REST.restPitch, 0.14, e) },
      greet: true,
      interactive: true,
      activePart: name,
      showDisplayHud: of === 'display',
      background: 'transparent',
      framing: framingAt(w, h, at),
      wantParts: true,
      prepare: [LOOK.audio, LOOK.display],
      swing,
    };
  }, []);
  const show = useCallback(() => engine.current?.set(view()), [view]);
  useEffect(show, [show, kind, part, open]);

  // the scroll position opens the glasses; nothing else of the page moves with it
  useEffect(() => {
    let raf = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const measure = () => {
      const s = screen.current;
      if (!s || !boxA.current || !boxB.current) return;
      const n = now.current;
      n.w = s.clientWidth;
      n.h = s.clientHeight;
      n.a = placeIn(s, boxA.current);
      const b = placeIn(s, boxB.current);
      n.b = { ...b, w: b.w * APART };
      // the gold is a circle around the glasses that reaches the farthest corner
      const r = Math.hypot(Math.max(n.a.x, n.w - n.a.x), Math.max(n.a.y, n.h - n.a.y)) + 4;
      const d = disc.current;
      if (d) Object.assign(d.style, { left: `${n.a.x - r}px`, top: `${n.a.y - r}px`, width: `${2 * r}px`, height: `${2 * r}px` });
      update();
    };
    const update = () => {
      raf = 0;
      const n = now.current;
      if (!track.current) return;
      const raw = clamp01(-track.current.getBoundingClientRect().top / (OPEN * n.h));
      // reduced motion: closed or open, nothing in between
      const p = still.matches ? Number(raw > 0.45) : raw;
      if (disc.current) disc.current.style.transform = `scale(${still.matches ? 1 : Math.round(smooth(0.06, 0.8, p) ** 1.4 * 1000) / 1000})`;
      if (p === n.p && raf === 0 && engine.current) {
        show();
        return;
      }
      n.p = p;
      if (track.current) {
        track.current.dataset.far = p > 0.1 ? (p > 0.7 ? 'open' : 'on') : '';
      }
      setOpen(p > 0.7);
      show();
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (screen.current) ro.observe(screen.current);
    window.addEventListener('scroll', schedule, { passive: true });
    still.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', schedule);
      still.removeEventListener('change', schedule);
    };
  }, [show]);

  // fetch three.js early: the glasses are the first thing on screen
  useEffect(() => {
    void preload3D();
  }, []);

  const choose = (k: Kind) => {
    if (k === kind) return;
    now.current.swing++;
    setLast(kind);
    setKind(k);
  };
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const i = (KINDS.indexOf(kind) + d + KINDS.length) % KINDS.length;
    choose(KINDS[i]);
    (e.currentTarget.children[i] as HTMLElement).focus();
  };
  const goInside = () => {
    const el = track.current;
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + now.current.h * (OPEN + STAY * 0.5), behavior: scrollMotion() });
  };

  // a ring around the part that is shown
  const onParts = useCallback((pts: SmartPartPoints) => {
    const el = mark.current;
    if (!el) return;
    const n = now.current;
    const at = n.p > 0.9 && n.part ? pts[STORY_PARTS[n.part - 1]] : undefined;
    el.toggleAttribute('data-on', !!at);
    if (at) el.style.transform = `translate(${Math.round(at.x * n.w * 10) / 10}px, ${Math.round(at.y * n.h * 10) / 10}px)`;
  }, []);

  const words = useMemo<Record<Kind, string>>(() => ({ camera: tm('wordSee'), audio: tm('wordHear'), display: tm('wordShow') }), [tm]);
  return (
    <section ref={track} className="sg-words on-dark" data-ground="dark" data-3d-state={state} style={{ height: `calc(${(1 + OPEN + STAY) * 100}svh)` }}>
      <div ref={screen} className="sg-words-screen">
        <div aria-hidden className="sg-words-back">
          {last && (
            <b key={`out-${last}`} data-out style={{ '--w': wordWidth(words[last]) } as CSSProperties}>
              {words[last]}
            </b>
          )}
          <b key={kind} data-in={last ? '' : undefined} style={{ '--w': wordWidth(words[kind]) } as CSSProperties}>
            {words[kind]}
          </b>
        </div>
        <div ref={disc} aria-hidden className="sg-words-gold" />

        {/* the glasses: a picture of them first; the live ones lie exactly over it */}
        <div ref={boxA} aria-hidden className="sg-words-stand">
          {KINDS.map((k) => (k === kind || k === last || state === 'none' ? <img key={k} src={STAND_IN[k]} alt="" width={1400} height={700} data-on={k === kind || undefined} fetchPriority={k === 'camera' ? 'high' : 'auto'} decoding={k === 'camera' ? 'sync' : 'async'} /> : null))}
        </div>
        <div ref={boxB} aria-hidden className="sg-words-apart">
          {(state === 'none' || (open && state === 'still')) &&
            [0, ...STORY_PARTS.map((_, i) => i + 1)].map((i) => (state === 'none' || i === part ? <img key={i} src={`/images/smart/inside-${i}.webp`} alt="" width={1280} height={800} loading="lazy" decoding="async" data-on={i === part || undefined} /> : null))}
        </div>
        <Stage
          first={view}
          engine={engine}
          onState={(s) => {
            setState(s);
            onReady?.();
          }}
          onParts={onParts}
          className="sg-words-live"
        />
        <div ref={mark} aria-hidden className="sg-words-mark">
          <i />
        </div>

        <div className="sg-words-in" inert={open}>
          <h1>{accented(t('title'))}</h1>
          <div className="sg-words-kinds">
            <div role="radiogroup" aria-label={t('typeLabel')} onKeyDown={keys}>
              {KINDS.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={k === kind} tabIndex={k === kind ? 0 : -1} onClick={() => choose(k)} className="lk-chip">
                  {labels[k]}
                </button>
              ))}
            </div>
            {state !== 'none' && <small className="lk-large">{t('drag')}</small>}
          </div>
          <div className="sg-words-next">
            <p aria-live="polite">{t(TEXT[kind])}</p>
            <div>
              <Button variant="light" size="lg" className="lk-large" onClick={() => scrollToId('modelet')}>
                {t('ctaModels')}
              </Button>
              <More to={BOOK_SMART} arrow={false}>
                {t('ctaBook')}
              </More>
              <button type="button" className="lk-more" onClick={goInside}>
                {t('storyEyebrow')} <ArrowDown aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <Inside open={open} part={part} onPart={setPart} />
      </div>
      <span id="brenda" aria-hidden className="sg-words-anchor" style={{ top: `${(OPEN + STAY * 0.4) * 100}svh` }} />
    </section>
  );
}
