export const POSTER: { src: string; left: [number, number]; right: [number, number] };
export function hasPoster(image: string | undefined | null): boolean;
export function wordWidth(word: string): number;
export function posterWords(name: string): { words: string[]; em: number } | null;
export function titleWidth(text: string): number;
