// The shop in two tones, for computers (1024 px and up). Phones look the same in both.
//   sand    the standard: warm sand grounds, a black line above the header and a black footer
//   white   the bright room: white and light grey grounds, line and footer light too
// A build has one of them (VITE_ROOM); the colours hang on <html data-room> (vite.config.ts sets it, look/room.css and
// scripts/openings/_frame.mjs read it). The demo on GitHub Pages is built twice, so that both can be open side by side:
// /optika/ is the sand one, /optika/2/ the white one (VITE_ROOMS=1 puts the switch into the announcement line).
import { BASE, FILES } from '@/lib/paths';

export type Room = 'sand' | 'white';
export const ROOM: Room = import.meta.env.VITE_ROOM === 'white' ? 'white' : 'sand';

/** Both versions are online next to each other (the demo only). */
export const TWO_ROOMS = import.meta.env.VITE_ROOMS === '1';
/** Where the two versions begin. */
export const ROOMS: { n: 1 | 2; base: string; here: boolean }[] = [
  { n: 1, base: FILES, here: BASE === FILES },
  { n: 2, base: `${FILES}2/`, here: BASE !== FILES },
];
