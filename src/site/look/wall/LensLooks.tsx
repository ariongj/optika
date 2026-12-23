// What is seen through each lens of the shop, in the round window of /produktet/lente-me-recete. Pictures, not measurements:
// the window carries the word "Ilustrim". A lens the CMS adds shows its own photo.
import type { CSSProperties, ReactNode } from 'react';
import type { Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { thumb } from '@/lib/utils';
import { TINTS, type Scene, type Tint } from '@/site/look/LensScene';
import { focusStyle } from '@/site/look/frameFocus';
import { PIECES } from '@/site/look/piecesTexts';
import { WALL } from './texts';
import photochromic from './looks/photochromic.webp';
import progressive from './looks/progressive.webp';
import screen from './looks/screen.webp';
import single from './looks/single.webp';
import sun from './looks/sun-rx.webp';
import thin from './looks/thin.webp';

/** The small round pictures of the row: the window itself, made small (176 px). A lens without one shows its photo. */
const PICKS: Record<string, string> = {
  'p-lens-single': single,
  'p-lens-progressive': progressive,
  'p-lens-screen': screen,
  'p-lens-photochromic': photochromic,
  'p-lens-sun-rx': sun,
  'p-lens-thin': thin,
};

/**
 * A picture of the lens simulator behind the round window. The same as LensScene, which asks for a picture as large as the
 * screen: the window is a third of it, so phones get by with the small file. The street stands in the static first screen
 * too (scripts/openings/wall.mjs, .sh-wall-b): the same place there.
 */
function View({ scene, look, zoom = 1, tint, eager, children }: { scene: Scene; look: [number, number]; zoom?: number; tint?: Tint; eager?: boolean; children?: ReactNode }) {
  const t = useDict(PIECES);
  // (each address a text of its own: only at the start of one does the build put the folder of the site before it)
  const small = `/images/sim/${scene}-sm.webp`;
  const large = `/images/sim/${scene}.webp`;
  return (
    <div className="lk-eye lk-sight absolute! inset-0" style={{ '--er': 2048 / 1593, '--ex': look[0], '--ey': look[1], '--ax': 0.5, '--ay': 0.5, '--ez': zoom } as CSSProperties}>
      <div className="lk-eye-in" role="img" aria-label={t(`scene_${scene}`)}>
        <Img
          src={small}
          srcSet={`${small} 1280w, ${large} 2048w`}
          sizes={`(min-width: 1024px) calc(min(44vw, 62vh, 760px) * ${(1.286 * zoom).toFixed(2)}), 420px`}
          alt=""
          eager={eager}
          fetchPriority={eager ? 'high' : undefined}
          className="absolute inset-0 h-full w-full"
        />
      </div>
      {tint && <div className="lk-tint" style={{ '--tint': TINTS[tint], '--on': 0.85 } as CSSProperties} />}
      {children}
    </div>
  );
}

const LOOKS: Record<string, () => ReactNode> = {
  // one distance: the street, far away
  'p-lens-single': () => <View scene="street" look={[0.46, 0.27]} zoom={1.75} eager />,
  // three at once: the street, the phone on the table, the page in front of it
  'p-lens-progressive': () => <View scene="street" look={[0.47, 0.56]} eager />,
  'p-lens-screen': () => <View scene="desk" look={[0.6, 0.36]} zoom={1.4} tint="screen" />,
  // the same street indoors and in the sun
  'p-lens-photochromic': () => (
    <View scene="street" look={[0.46, 0.27]} zoom={1.75}>
      <div className="lk-tint lk-wall-half" style={{ '--tint': TINTS.grey, '--on': 1 } as CSSProperties} />
    </View>
  ),
  'p-lens-sun-rx': () => <View scene="drive" look={[0.44, 0.3]} zoom={1.35} tint="brown" />,
  'p-lens-thin': () => <Edges />,
};

export function LensLook({ product }: { product: Product }) {
  const Look = LOOKS[product.id];
  if (Look) return Look();
  const src = product.images[0];
  return src ? <Img src={src} srcSet={thumb(src) !== src ? `${thumb(src)} 640w, ${src} 1536w` : undefined} sizes="(min-width: 1024px) 60vh, 420px" alt="" style={focusStyle(src, { ratio: 1, fill: 0.9 })} /> : null;
}

/** The same picture, small, for the row to press. */
export function LensPick({ product }: { product: Product }) {
  const own = PICKS[product.id];
  if (own) return <img src={own} alt="" width={176} height={176} decoding="async" />;
  const src = product.images[0];
  return src ? <Img src={thumb(src)} alt="" eager style={focusStyle(src, { ratio: 1, fill: 1.1, max: 1.7 })} /> : null;
}

/* ---- two edges: the same strength in 1.50 and in 1.74 ---- */
const POWER = 6;
const HALF = 26; // half of the lens, in mm
const FRONT = 3; // the front curve of both, in dioptres
/** Height of a curve of `f` dioptres in material `n` at `HALF` mm from its middle (mm). */
const sag = (f: number, n: number) => {
  const r = ((n - 1) * 1000) / f;
  return { r, h: r - Math.sqrt(r * r - HALF * HALF) };
};
/** The cut through a minus lens standing on its edge: the front to the left, the hollow back to the right. */
function cut(n: number, x: number) {
  const f = sag(FRONT, n);
  const b = sag(FRONT + POWER, n);
  const middle = 1.6;
  const edge = middle + b.h - f.h;
  const from = x + f.h;
  return { n, from, to: from + edge, d: `M${from} ${-HALF}A${f.r} ${f.r} 0 0 0 ${from} ${HALF}H${from + edge}A${b.r} ${b.r} 0 0 1 ${from + edge} ${-HALF}Z` };
}
const THICK = cut(1.5, -17);
const THIN = cut(1.74, 9);

/** Both lenses, below each the width of its edge between two marks, and its number under that: one drawing, so it always fits. */
function Edges() {
  const w = useDict(WALL);
  return (
    <div className="lk-wall-edges">
      <svg viewBox="-42 -42 84 84" role="img" aria-label={`${w('thick')}, ${w('thin')}`}>
        <defs>
          <linearGradient id="lk-wall-pane" x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.92" />
            <stop offset="0.3" stopColor="#bcd2d6" stopOpacity="0.5" />
            <stop offset="0.7" stopColor="#8fb0b6" stopOpacity="0.36" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.86" />
          </linearGradient>
        </defs>
        {[THICK, THIN].map((x) => (
          <g key={x.n} data-thin={x === THIN || undefined}>
            <path d={x.d} transform="translate(1 -8)" fill="url(#lk-wall-pane)" />
            <path d={`M${x.from + 1} 20.4v2.4H${x.to + 1}v-2.4`} fill="none" />
            <text x={(x.from + x.to) / 2 + 1} y="29.8" textAnchor="middle">
              {x.n.toFixed(2)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
