// "Better 1 or 2?", the question every optician asks: two real frames in two round windows. Pressing one keeps it, the other
// leaves, and the next pair comes into focus. The keys 1 and 2 press them too.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { OPTIONS } from '@/site/components/guides/finderData';
import { FF } from '@/site/components/guides/finderDict';
import { useDict, useL } from '@/i18n';
import type { L10n, Product } from '@/lib/types';
import { thumb } from '@/lib/utils';
import { focusStyle } from '../frameFocus';
import { More } from '../Rows';
import type { Side, Step } from './duel-steps';
import { MIRROR } from './texts';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SIZES = '(max-width: 1023.98px) 74vw, 620px';

export function Duel({
  head,
  step,
  pair,
  chosen,
  at,
  total,
  ahead,
  onChoose,
  onBack,
  onOwn,
  onNext,
  headingRef,
}: {
  head: ReactNode;
  step: Step;
  pair: [Side, Side];
  /** pressed here before (the visitor came back) */
  chosen?: string;
  at: number;
  total: number;
  /** photos that may come next */
  ahead: string[];
  onChoose: (id: string) => void;
  onBack?: () => void;
  onOwn: () => void;
  onNext?: () => void;
  headingRef: (el: HTMLHeadingElement | null) => void;
}) {
  const t = useDict(FF);
  const m = useDict(MIRROR);
  const l = useL();
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // two names are too long to stand beside a window; an article stays with its word
  const label = (id: string) =>
    (id === 'minimal' ? m('style_minimal') : id === 'warm' ? m('material_warm') : l((OPTIONS[step.key] as readonly { id: string; label: L10n }[]).find((o) => o.id === id)?.label)).replace(/^(\S{1,2}) /, '$1\u00a0');
  // the longest piece that stays on one line: the size of the letters follows from it and from the room beside the window
  const longest = (id: string) => Math.max(...label(id).split(' ').map((w) => w.length));
  const press = (id: string) => {
    if (picked) return;
    if (calm()) return onChoose(id);
    setPicked(id);
    timer.current = window.setTimeout(() => {
      setPicked(null);
      onChoose(id);
    }, 460);
  };
  const latest = useRef(press);
  latest.current = press;
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.key !== '1' && e.key !== '2') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]') || document.querySelector('[role="dialog"]')) return;
      latest.current(pair[Number(e.key) - 1].id);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [pair]);

  useEffect(() => {
    for (const src of ahead) {
      const img = new Image();
      img.sizes = SIZES;
      img.srcset = `${thumb(src)} 640w, ${src} 1536w`;
    }
  }, [ahead]);

  return (
    <div className="lk-mirror-duel lk-wrap" data-picked={picked ? (picked === pair[0].id ? 1 : picked === pair[1].id ? 2 : 3) : undefined}>
      {head}
      <h2 ref={headingRef} tabIndex={-1} className="sr-only outline-none" aria-live="polite">
        {t('step', { n: at + 1, total })}. 1: {label(pair[0].id)}. 2: {label(pair[1].id)}.
      </h2>
      <div className="lk-mirror-duel-pair" role="group" aria-label={t(`q_${step.key}`)}>
        {pair.map(({ id, product }, i) => (
          <button key={i} type="button" className="lk-mirror-duel-side" data-side={i + 1} aria-pressed={chosen === id} aria-label={`${i + 1} ${label(id)}, ${l(product.name)}`} onClick={() => press(id)}>
            <Window product={product} eager={at === 0} />
            <span className="lk-mirror-duel-name">
              <b>{i + 1}</b>{' '}
              <span style={{ '--n': longest(id) } as React.CSSProperties}>{label(id)}</span>
            </span>
          </button>
        ))}
        {step.key === 'kind' && (
          <button type="button" className="lk-mirror-duel-both" aria-pressed={chosen === 'both'} onClick={() => press('both')}>
            {label('both')}
          </button>
        )}
      </div>
      <div className="lk-mirror-quiz-foot">
        {onBack ? (
          <More arrow={false} onClick={onBack}>
            {t('back')}
          </More>
        ) : (
          <More arrow={false} onClick={onOwn}>
            {m('duel_own')}
          </More>
        )}
        <span className="lk-large text-[16px] text-(--lk-quiet-dark)">{m('duel_keys')}</span>
        <span className="flex items-center gap-7">
          {onNext && (
            <More onClick={onNext} className="lk-large">
              {t('next')}
            </More>
          )}
          <span className="lk-mirror-dots" role="img" aria-label={t('step', { n: at + 1, total })}>
            {Array.from({ length: total }, (_, i) => (
              <i key={i} data-on={i <= at || undefined} />
            ))}
          </span>
        </span>
      </div>
    </div>
  );
}

/** A frame in a round window, always equally large; each new one comes out of a blur. */
function Window({ product, eager }: { product: Product; eager: boolean }) {
  const src = product.images[0];
  const style = focusStyle(src, { ratio: 1, fill: 0.84 });
  return (
    <span className="lk-mirror-duel-window">
      <span key={src} className="lk-mirror-duel-photo">
        <img src={thumb(src)} srcSet={`${thumb(src)} 640w, ${src} 1536w`} sizes={SIZES} alt="" style={style} fetchPriority={eager ? 'high' : undefined} />
        <img src={thumb(src)} alt="" style={style} className="lk-mirror-duel-soft" />
      </span>
    </span>
  );
}
