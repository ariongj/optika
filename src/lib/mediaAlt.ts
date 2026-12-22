// Alternative texts written in the CMS media library. An entry starts with its file's name as the text; that describes
// nothing, so only a text someone wrote is used on the shop (the server sends visitors only those: mv_public_alts).
import type { MediaItem } from './types';

const words = (s: string) => s.toLowerCase().replace(/\.[a-z0-9]{2,5}$/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function writtenAlt(m: Pick<MediaItem, 'name' | 'alt'>): string {
  const alt = m.alt?.trim() ?? '';
  const file = words(m.name);
  return words(alt) !== file && words(alt) !== file.replace(/ \d$/, '') ? alt : '';
}

const cache = new WeakMap<MediaItem[], Map<string, string>>();
/** Photo address → written text (worked out once per version of the library). */
export function writtenAlts(media: MediaItem[]): Map<string, string> {
  let map = cache.get(media);
  if (!map) {
    map = new Map();
    for (const m of media) {
      const alt = writtenAlt(m);
      if (alt) map.set(m.url, alt);
    }
    cache.set(media, map);
  }
  return map;
}
