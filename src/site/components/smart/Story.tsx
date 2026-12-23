// What is inside the glasses: seven parts to choose from, by name or by swiping their words; the camera flies to each (Hero.tsx).
import { useEffect, useRef, type CSSProperties } from 'react';
import { scrollMotion } from '@/lib/utils';
import { useDict } from '@/i18n';
import { Title, longestWord } from '@/site/look/Title';
import { useSwipeStop } from '@/site/look/machine/swipe';
import { MACHINE } from '@/site/look/machine/texts';
import { SG, type SGKey } from './dict';
import { STORY_PARTS } from './data';

/** The view each part is shown in (radians): three-quarter from the front for the front, side-on for the temple. */
export const YAW: Record<string, number> = { camera: -0.55, led: 0.55, speaker: -1.25, mics: -0.25, touch: -1.4, battery: -1.15, display: 0.2 };

export function Inside({ open, part, onPart }: { open: boolean; /** 0: the title, then the seven parts */ part: number; onPart: (n: number) => void }) {
  const t = useDict(SG);
  const tm = useDict(MACHINE);
  const row = useRef<HTMLOListElement>(null);
  const names = useRef<HTMLDivElement>(null);
  useSwipeStop(row);
  /** the row is on its way to a part that was chosen by name: what it passes does not count */
  const going = useRef(false);

  const choose = (n: number) => {
    const el = row.current;
    onPart(n);
    if (el && el.scrollWidth > el.clientWidth) {
      going.current = true;
      el.scrollTo({ left: n * el.clientWidth, behavior: scrollMotion() });
    }
  };
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    let quiet = 0;
    const on = () => {
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => (going.current = false), 120);
      if (!going.current && el.clientWidth) onPart(Math.min(STORY_PARTS.length, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))));
    };
    el.addEventListener('scroll', on, { passive: true });
    return () => {
      window.clearTimeout(quiet);
      el.removeEventListener('scroll', on);
    };
  }, [onPart]);
  // the name of the part stays in sight in its own row
  useEffect(() => {
    const box = names.current;
    const el = box?.children[Math.max(0, part - 1)] as HTMLElement | undefined;
    if (box && el && box.scrollWidth > box.clientWidth) box.scrollTo({ left: part ? el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2 : 0, behavior: scrollMotion() });
  }, [part]);

  return (
    <div className="sg-inside" inert={!open} data-open={open || undefined} data-part={part}>
      <ol ref={row} className="sg-inside-row no-scrollbar">
        <li data-on={part === 0 || undefined}>
          <Title text={t('storyTitle')} />
          <p>{tm('pickPart')}</p>
        </li>
        {STORY_PARTS.map((p, i) => (
          <li key={p} data-on={part === i + 1 || undefined}>
            <h3 style={{ '--n': longestWord(t(`hs_${p}` as SGKey)) } as CSSProperties}>{t(`hs_${p}` as SGKey)}</h3>
            <p>{t(`hs_${p}Text` as SGKey)}</p>
          </li>
        ))}
      </ol>
      <div ref={names} className="sg-inside-names no-scrollbar" role="group" aria-label={t('storyEyebrow')}>
        {STORY_PARTS.map((p, i) => (
          <button key={p} type="button" aria-pressed={part === i + 1} onClick={() => choose(part === i + 1 ? 0 : i + 1)}>
            {t(`hs_${p}` as SGKey)}
          </button>
        ))}
      </div>
      <small>{t('storyNote')}</small>
    </div>
  );
}
