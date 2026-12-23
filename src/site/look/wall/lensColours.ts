import type { LensFamily } from '@/site/components/shop/filters';
import { TINTS } from '@/site/look/LensScene';

/** What a lens of each family does to the road. "Other" promises no colour: the road stays as it is. */
export const LENS_LOOK: Record<LensFamily, string | undefined> = {
  grey: TINTS.grey,
  green: TINTS.green,
  brown: TINTS.brown,
  purple: TINTS.purple,
  blue: TINTS.blue,
  rose: '#b8646f',
  mirror: '#7d868e',
  other: undefined,
};

/** The lens itself, small, as something to press. */
export const LENS_SWATCH: Record<LensFamily, string> = {
  grey: TINTS.grey,
  green: TINTS.green,
  brown: TINTS.brown,
  purple: TINTS.purple,
  blue: TINTS.blue,
  rose: '#b8646f',
  mirror: 'linear-gradient(165deg, #8e989f, #eef2f4 34%, #a4adb3 52%, #5d666c 56%, #c9d0d4)',
  other: 'linear-gradient(135deg, #f1f4f5, #aab3b8)',
};
