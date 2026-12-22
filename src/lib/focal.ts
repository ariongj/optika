import type { Placement } from './types';

/** Focal point of a slide or banner photo, 0–100 %: the part that stays visible in every crop. */
export type Focal = { x: number; y: number };
/** The shared Placement type has no focal point; the CMS editor stores it on the placement itself. */
export type PlacementX = Placement & { focal?: Focal; focalMobile?: Focal };
/** CSS object-position of a focal point (the middle when there is none). */
export const objectPos = (f?: Focal) => `${Math.round(f?.x ?? 50)}% ${Math.round(f?.y ?? 50)}%`;
