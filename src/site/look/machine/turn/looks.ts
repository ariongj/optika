// The six pairs of smart glasses in 3D: which shape each one has, and which material stands for each colour of the shop.
import type { Product } from '@/lib/types';
import type { EngineProps } from '@/site/components/smart/three/SmartGlasses3D';

export interface TurnLook extends Pick<EngineProps, 'colorway' | 'finish'> {
  /** the still picture public/images/smart/turn-<model>-<name>.webp */
  name: 'black' | 'matte' | 'tortoise' | 'sand' | 'white' | 'clear' | 'gold' | 'silver';
  /** the colour of the shop it stands for */
  hex: string;
  /** the round light behind the glasses */
  light: string;
}

const LOOK = {
  black: { name: 'black', colorway: 'black', hex: '#1d1c1a', light: '#ece8df' },
  matte: { name: 'matte', colorway: 'black', finish: 'matte', hex: '#343434', light: '#a9a7a2' },
  tortoise: { name: 'tortoise', colorway: 'tortoise', hex: '#54351f', light: '#d98a3d' },
  sand: { name: 'sand', colorway: 'sand', hex: '#cdbb9f', light: '#f3e3c6' },
  brown: { name: 'sand', colorway: 'sand', hex: '#8a6a4f', light: '#efd3ae' },
  white: { name: 'white', colorway: 'white', hex: '#b9b6b0', light: '#77736c' },
  clear: { name: 'clear', colorway: 'clear', hex: '#d9d4c9', light: '#5f6a6d' },
  gold: { name: 'gold', colorway: 'black', finish: 'gold', hex: '#c9a457', light: '#d4af37' },
  mattewire: { name: 'matte', colorway: 'black', finish: 'black', hex: '#2f2f2f', light: '#a9a7a2' },
  silver: { name: 'silver', colorway: 'black', finish: 'silver', hex: '#c2c4c4', light: '#cfd6d9' },
} satisfies Record<string, TurnLook>;

export interface TurnModel extends Pick<EngineProps, 'variant'> {
  /** as in the names of its pictures */
  key: string;
  shape: NonNullable<EngineProps['shape']>;
  /** our own picture of it: with another first photo in the CMS the page shows that one instead */
  photo: string;
  /** the first one is what it stands in before a colour is chosen */
  looks: TurnLook[];
}
const MODELS: Record<string, TurnModel> = {
  'p-rayban-meta-wayfarer': { key: 'wayfarer', shape: 'wayfarer', variant: 'camera', photo: 'rb-wayfarer', looks: [LOOK.black, LOOK.matte, LOOK.tortoise] },
  'p-rayban-meta-aviator': { key: 'aviator', shape: 'aviator', variant: 'camera', photo: 'rb-aviator', looks: [LOOK.gold, LOOK.mattewire, LOOK.silver] },
  'p-rayban-meta-zena': { key: 'zena', shape: 'cateye', variant: 'camera', photo: 'rb-zena', looks: [LOOK.black, LOOK.tortoise, LOOK.brown] },
  'p-oakley-meta-hstn': { key: 'hstn', shape: 'wrap', variant: 'camera', photo: 'oakley-hstn', looks: [LOOK.black, LOOK.tortoise, LOOK.clear] },
  'p-rayban-meta-audio': { key: 'audio', shape: 'wayfarer', variant: 'audio', photo: 'rb-audio', looks: [LOOK.matte, LOOK.tortoise, LOOK.white] },
  'p-meta-rayban-display': { key: 'display', shape: 'wayfarer', variant: 'display', photo: 'rb-display', looks: [{ ...LOOK.black, light: '#74838a' }, { ...LOOK.sand, light: '#4f5d66' }] },
};

/** The pair in 3D, while the product still shows the glasses we drew. Null: a new model, or other photos from the CMS. */
export const turnModel = (p: Product): TurnModel | null => {
  const m = MODELS[p.id];
  return m && p.images[0]?.endsWith(`/images/smart/${m.photo}.webp`) ? m : null;
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The material nearest to a colour of the shop. Null: a colour that none of them can stand for (then its photo is shown). */
export function lookFor(m: TurnModel, swatch: string | undefined): TurnLook | null {
  if (!swatch) return m.looks[0];
  if (!/^#[\da-f]{6}$/i.test(swatch)) return null;
  const c = rgb(swatch);
  const far = (l: TurnLook) => Math.hypot(...rgb(l.hex).map((v, i) => v - c[i]));
  const best = m.looks.reduce((a, b) => (far(b) < far(a) ? b : a));
  return far(best) < 60 ? best : null;
}
export const turnPicture = (m: TurnModel, l: TurnLook) => `/images/smart/turn-${m.key}-${l.name}.webp`;
