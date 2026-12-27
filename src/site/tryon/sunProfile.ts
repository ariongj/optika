import type { Product } from '@/lib/types';
import type { FrameDims, FrameLook, TryOnFrame } from './frames';
import contours from './sunContours.json';
import { sunStyles, type SunStyle } from './sunStyles';

export interface SunProfile {
  id: number;
  outline: number[];
  style: SunStyle;
  dims: FrameDims;
  look: FrameLook;
}

/** Only the photographed colourway. CMS additions and optical frames keep the
 * parametric fallback. Never persist these visual estimates as shop measurements. */
export function sunProfile(product: Product | undefined, frame: TryOnFrame | null, color?: string): SunProfile | undefined {
  if (!product || frame?.kind !== 'sun' || (color && color !== 'c1')) return;
  const row = contours[product.id as keyof typeof contours];
  if (!Array.isArray(row)) return;
  const [id, w, h, gap, outline] = row as [number, number, number, number, number[]];
  const style = sunStyles[id];
  const metal = style.rim === 'wire' || style.rim === 'shield';
  // Boxing proportions from the photograph. Explicit measurements added later in the CMS take precedence.
  const measured = product.specs.some(s => /size|madh/i.test(s.label.en + s.label.sq) && /\d{2}\D+\d{2}\D+\d{3}/.test(s.value.en + s.value.sq));
  const lensWidth = measured ? frame.lensWidth : w;
  const bridgeWidth = measured ? frame.bridgeWidth : gap;
  const frameWidth = product.specs.some(s => /width|gjer/i.test(s.label.en + s.label.sq) && /\d{3}/.test(s.value.en + s.value.sq))
    ? frame.frameWidth : Math.max(137, 2 * lensWidth + bridgeWidth + (metal ? 9 : Math.ceil(2 * style.thick + 9)));
  return {
    id, style, outline,
    dims: { frameWidth, lensWidth, bridgeWidth, lensHeight: Math.round(h * lensWidth / w), templeLength: frame.templeLength },
    look: {
      frame: style.frame, hardware: style.accent,
      finish: metal ? 'metal' : style.finish === 'mirror' ? 'matte' : style.finish ?? 'gloss',
      lens: { color: style.lens, opacity: 0.85 },
    },
  };
}
