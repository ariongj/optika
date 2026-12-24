import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Img } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { cn } from '@/lib/utils';
import { PIECES } from './piecesTexts';
import './scene.css';

export type Scene = 'street' | 'drive' | 'desk';
/** What is seen sharp: everything, nothing (without glasses), or one distance only. */
export type Sharp = 'all' | 'none' | 'far' | 'mid' | 'near';

/** The colours a sun lens gives to what is seen through it. */
export const TINTS = {
  grey: '#5f6468',
  green: '#4f6a4d',
  brown: '#93663a',
  purple: '#6d5480',
  blue: '#3f6a94',
  other: '#8b6f55',
  /** the faint warm tone of a lens for screens */
  screen: '#ffeec9',
} as const;
export type Tint = keyof typeof TINTS;

/** How the lens is worn: looked at from the middle of the road, over the table, at the screen. */
const LOOK: Record<Scene, [number, number]> = { street: [0.5, 0.52], drive: [0.5, 0.42], desk: [0.56, 0.5] };

/**
 * One of the three pictures of the lens simulator (street, road, desk) as seen through a lens: with a colour, sharp or
 * blurred at each distance. Fills its box, which needs a height of its own. Nothing here is a measurement, so the word
 * "Ilustrim" goes with it: `label`, or written once by the page when two of them lie on top of each other.
 *
 *   <LensScene scene="drive" tint="brown" strength={0.8} label className="h-[86svh]" />
 *   <LensScene scene="street" sharp="far" />
 *
 * `strength`  0 (clear) to 1 (the whole colour); can follow a slider
 * `look`      the point of the picture that is brought to the middle of the box
 * `sizes`     how wide the picture is drawn, where the box is not as wide as the screen ("(min-width: 1024px) 57vw, 100vw"):
 *             without it the picture is fetched for the whole screen
 * `decor`     true for the copy that needs no description of its own
 */
export function LensScene({
  scene,
  tint,
  strength = 0.85,
  sharp = 'all',
  look = LOOK[scene],
  zoom = 1,
  sizes = `max(${Math.round(100 * zoom)}vw, ${Math.round(110 * zoom)}vh)`,
  label,
  decor,
  eager,
  className,
  children,
}: {
  scene: Scene;
  tint?: Tint | (string & {});
  strength?: number;
  sharp?: Sharp;
  look?: [number, number];
  zoom?: number;
  sizes?: string;
  label?: boolean;
  decor?: boolean;
  eager?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const t = useDict(PIECES);
  const src = `/images/sim/${scene}.webp`;
  const small = `/images/sim/${scene}-sm.webp`;
  const at = { '--er': 2048 / 1593, '--ex': look[0], '--ey': look[1], '--ax': 0.5, '--ay': 0.5, '--ez': zoom } as CSSProperties;
  // the blurred copies are made when one of them is first wanted
  const wanted = useRef(new Set<Sharp>());
  if (sharp !== 'all') wanted.current.add(sharp);
  const colour = tint ? (TINTS[tint as Tint] ?? tint) : null;

  return (
    <div className={cn('lk-eye lk-sight', className)} style={at} aria-hidden={decor || undefined}>
      <div className="lk-eye-in" {...(decor ? {} : { role: 'img', 'aria-label': t(`scene_${scene}`) })}>
        <Img src={small} srcSet={`${small} 1280w, ${src} 2048w`} sizes={sizes} alt="" eager={eager} className="absolute inset-0 h-full w-full" />
        {(['none', 'far', 'mid', 'near'] as const).map((s) => wanted.current.has(s) && <img key={s} src={small} alt="" className="lk-sight-soft" data-scene={scene} data-keeps={s} data-on={sharp === s || undefined} />)}
      </div>
      <Tinted colour={colour} strength={strength} />
      {children}
      {label && <span className="lk-illustration">{t('illustration')}</span>}
    </div>
  );
}

/** The colour of the lens. A new colour comes in over the old one (opacity only); the strength follows a slider at once. */
function Tinted({ colour, strength }: { colour: string | null; strength: number }) {
  const [two, setTwo] = useState<[string | null, string | null]>([colour, null]);
  const [now, setNow] = useState(0);
  const was = useRef(colour);
  useEffect(() => {
    if (was.current === colour) return;
    was.current = colour;
    setNow((n) => {
      const next = 1 - n;
      setTwo((v) => (next ? [v[0], colour] : [colour, v[1]]));
      return next;
    });
  }, [colour]);
  return (
    <>
      {two.map((c, i) => c && <div key={i} className="lk-tint" style={{ '--tint': c, '--on': now === i && colour ? strength : 0 } as CSSProperties} />)}
    </>
  );
}
