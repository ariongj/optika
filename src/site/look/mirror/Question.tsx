// One question of the frame finder as large words on black: the shape of the face, its width; and all five of them for those
// who would rather choose for themselves. A radio group: one tab stop, arrow keys choose, Enter, Space or a press goes on.
import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { FaceGlyph, FaceWindow, FrameGlyph, MaterialSwatch, WidthGlyph } from '@/site/components/guides/FinderVisuals';
import { FF } from '@/site/components/guides/finderDict';
import { FIT_SIZE, OPTIONS, type Face, type Fit, type Material, type StepKey } from '@/site/components/guides/finderData';
import { useDict, useL } from '@/i18n';
import type { L10n } from '@/lib/types';
import { thumb } from '@/lib/utils';
import { focusStyle } from '../frameFocus';
import { longestWord } from '../Title';
import { MIRROR } from './texts';

/** The drawing for an answer, where the shop has no frame with a photo that shows it. */
function drawing(q: StepKey, id: string): ReactNode {
  if (q === 'face') return <FaceGlyph face={id as Face} />;
  if (q === 'fit') return <WidthGlyph fit={id as Fit} />;
  if (q === 'material') return <MaterialSwatch material={id as Material} />;
  if (q === 'style') return { classic: <FrameGlyph shape="rectangle" />, minimal: <FrameGlyph shape="round" build="metal" />, bold: <FrameGlyph shape="square" />, sport: <FrameGlyph shape="wrap" tint="sun" /> }[id];
  return <FrameGlyph shape={id === 'sun' ? 'square' : 'rectangle'} tint={id === 'sun' ? 'sun' : 'clear'} />;
}

const FACE_SIZES = '(max-width: 639.98px) 36vw, 300px';
const PHOTO_SIZES = '(max-width: 639.98px) 130px, 340px';
/** A frame in a round window. */
const Round = ({ src }: { src: string }) => (
  <span className="lk-mirror-choice-round">
    <img src={thumb(src)} srcSet={`${thumb(src)} 640w, ${src} 1536w`} sizes={PHOTO_SIZES} alt="" style={focusStyle(src, { ratio: 1, fill: 0.86 })} />
  </span>
);

function visual(q: StepKey, id: string, photoOf: PhotoOf): ReactNode {
  if (id === 'unknown') return <FaceGlyph face="unknown" />;
  if (q === 'kind' && id === 'both') {
    const [a, b] = [photoOf(q, 'optical'), photoOf(q, 'sun')];
    if (a && b)
      return (
        <span className="lk-mirror-both">
          <Round src={a} />
          <Round src={b} />
        </span>
      );
  }
  const src = photoOf(q, id);
  if (!src) return drawing(q, id);
  if (q === 'face') return <FaceWindow face={id as Exclude<Face, 'unknown'>} src={src} sizes={FACE_SIZES} eager />;
  if (q === 'fit') return <FaceWindow face="oval" src={src} sizes={FACE_SIZES} eager />;
  return <Round src={src} />;
}
/** A photo from the shop that stands for an answer */
export type PhotoOf = (q: StepKey, id: string) => string | undefined;

export function Question({
  head,
  q,
  value,
  photoOf,
  headingRef,
  onChange,
  onPick,
  above,
  below,
}: {
  head: ReactNode;
  q: StepKey;
  value?: string;
  photoOf: PhotoOf;
  headingRef: (el: HTMLHeadingElement | null) => void;
  onChange: (v: string) => void;
  onPick: (v: string) => void;
  above?: ReactNode;
  below: ReactNode;
}) {
  const t = useDict(FF);
  const l = useL();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const options = OPTIONS[q] as readonly { id: string; label: L10n; hint: L10n }[];
  const current = options.findIndex((o) => o.id === value);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = options.length;
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const k = (next + n) % n;
    onChange(options[k].id);
    refs.current[k]?.focus();
  };
  return (
    <div className="lk-mirror-question lk-wrap" data-steps={!!above || undefined}>
      {head}
      {above && <div className="lk-mirror-question-above">{above}</div>}
      <div className="lk-mirror-question-words">
        <h2 ref={headingRef} id={`ff-q-${q}`} tabIndex={-1} className="lk-title outline-none" data-size="h2" style={{ '--n': longestWord(t(`q_${q}`)) } as CSSProperties}>
          {t(`q_${q}`)}
        </h2>
        <p id={`ff-h-${q}`}>{t(`h_${q}`)}</p>
      </div>
      <div role="radiogroup" aria-labelledby={`ff-q-${q}`} aria-describedby={`ff-h-${q}`} className="lk-mirror-choices" data-n={options.length} data-q={q}>
        {options.map((o, i) => (
          <button
            key={o.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            data-id={o.id}
            aria-checked={o.id === value}
            tabIndex={o.id === value || (current < 0 && i === 0) ? 0 : -1}
            onClick={() => {
              onChange(o.id);
              onPick(o.id);
            }}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span aria-hidden className="lk-mirror-choice-picture">
              {visual(q, o.id, photoOf)}
            </span>
            <span className="min-w-0">
              <b>{l(o.label)}</b>
              <small>{l(o.hint)}</small>
            </span>
          </button>
        ))}
      </div>
      {q === 'fit' && (
        <WidthCalculator
          onUse={(v) => {
            onChange(v);
            onPick(v);
          }}
        />
      )}
      <div className="lk-mirror-quiz-foot">{below}</div>
    </div>
  );
}

/** The width of a frame from the numbers on the temple of the glasses the visitor has. */
function WidthCalculator({ onUse }: { onUse: (v: Fit) => void }) {
  const t = useDict(FF);
  const m = useDict(MIRROR);
  const l = useL();
  const [lens, setLens] = useState('');
  const [bridge, setBridge] = useState('');
  const a = Number(lens);
  const b = Number(bridge);
  const okLens = a >= 38 && a <= 64;
  const okBridge = b >= 12 && b <= 26;
  const ok = okLens && okBridge;
  // told as soon as two figures stand there, not while the first one is being typed
  const out = (lens.length > 1 && !okLens) || (bridge.length > 1 && !okBridge);
  const width = ok ? Math.round(2 * a + b + 16) : null;
  const fit: Fit | null = width == null ? null : width < 135 ? 'narrow' : width <= 140 ? 'medium' : 'wide';
  return (
    <div className="lk-mirror-calc">
      <p>
        <b>{t('calcTitle')}</b> {t('calcText')}
      </p>
      <div className="flex gap-6">
        <Input label={t('calcLens')} type="number" inputMode="numeric" min={38} max={64} placeholder="52" value={lens} aria-invalid={(lens.length > 1 && !okLens) || undefined} onChange={(e) => setLens(e.target.value)} wrapClassName="w-[120px]" />
        <Input label={t('calcBridge')} type="number" inputMode="numeric" min={12} max={26} placeholder="18" value={bridge} aria-invalid={(bridge.length > 1 && !okBridge) || undefined} onChange={(e) => setBridge(e.target.value)} wrapClassName="w-[120px]" />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3" aria-live="polite">
        {out && <span className="text-(--m-ink)">{m('calc_range')}</span>}
        {width != null && fit && (
          <>
            <span className="font-bold text-(--m-ink) tabular-nums">{t('calcResult', { width, size: l(FIT_SIZE[fit]) })}</span>
            <Button variant="outline" onClick={() => onUse(fit)}>
              {t('calcUse')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
