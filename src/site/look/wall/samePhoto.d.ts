export function samePhoto(src: string): string;
export function brightGround(src: string | undefined | null): string | null;
export function hasPeople(src: string | undefined | null): boolean;
export function isNear(src: string | undefined | null): boolean;
export function lyingPhoto(src: string): string;
/** Where the edge of a narrower frame goes in a photo without a face (`object-position`). */
export const sideOf: (src: string) => string | null;
