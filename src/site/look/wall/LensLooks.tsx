// What is seen through each lens of the shop, in the round window of /produktet/lente-me-recete. Pictures, not measurements:
// the window carries the word "Ilustrim". A lens the CMS adds shows its own photo.
import type { CSSProperties, ReactNode } from 'react';
import type { Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { useDict } from '@/i18n';
import { LensScene, TINTS } from '@/site/look/LensScene';
import { focusStyle } from '@/site/look/frameFocus';
import { WALL } from './texts';

const fill = 'absolute! inset-0';

const LOOKS: Record<string, () => ReactNode> = {
  // one distance: the street, far away
  'p-lens-single': () => <LensScene scene="street" look={[0.46, 0.27]} zoom={1.75} eager className={fill} />,
  // three at once: the street, the phone on the table, the page in front of it
  'p-lens-progressive': () => <LensScene scene="street" look={[0.47, 0.56]} eager className={fill} />,
  'p-lens-screen': () => <LensScene scene="desk" look={[0.6, 0.36]} zoom={1.4} tint="screen" className={fill} />,
  // the same street indoors and in the sun
  'p-lens-photochromic': () => (
    <LensScene scene="street" look={[0.46, 0.27]} zoom={1.75} className={fill}>
      <div className="lk-tint lk-wall-half" style={{ '--tint': TINTS.grey, '--on': 1 } as CSSProperties} />
    </LensScene>
  ),
  'p-lens-sun-rx': () => <LensScene scene="drive" look={[0.44, 0.3]} zoom={1.35} tint="brown" className={fill} />,
  'p-lens-thin': () => <Edges />,
};

export function LensLook({ product }: { product: Product }) {
  const Look = LOOKS[product.id];
  if (Look) return Look();
  const src = product.images[0];
  return src ? <Img src={src} alt="" style={focusStyle(src, { ratio: 1, fill: 0.9 })} /> : null;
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
  return { edge, d: `M${x + f.h} ${-HALF}A${f.r} ${f.r} 0 0 0 ${x + f.h} ${HALF}H${x + f.h + edge}A${b.r} ${b.r} 0 0 1 ${x + f.h + edge} ${-HALF}Z` };
}

function Edges() {
  const w = useDict(WALL);
  const thick = cut(1.5, -16);
  const thin = cut(1.74, 8);
  return (
    <div className="lk-wall-edges">
      <svg viewBox="-31 -33 62 62" role="img" aria-label={`${w('thick')}, ${w('thin')}`}>
        <defs>
          <linearGradient id="lk-wall-pane" x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.92" />
            <stop offset="0.3" stopColor="#bcd2d6" stopOpacity="0.5" />
            <stop offset="0.7" stopColor="#8fb0b6" stopOpacity="0.36" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.86" />
          </linearGradient>
        </defs>
        <path d={thick.d} fill="url(#lk-wall-pane)" stroke="#fff" strokeWidth="0.35" />
        <path d={thin.d} fill="url(#lk-wall-pane)" strokeWidth="0.6" style={{ stroke: 'var(--lk-gold)' }} />
      </svg>
      <p aria-hidden>
        <span>1.50</span>
        <span data-gold>1.74</span>
      </p>
    </div>
  );
}
