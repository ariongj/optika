import clsx, { type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/**
 * Smooth-scroll to a section. Long pages leave off-screen sections unrendered (`.below-fold`) with estimated heights,
 * which would land the jump in the wrong place, so the ones on the way are rendered first.
 */
/** For a scroll someone asked for: a glide, unless they asked for less motion. */
export const scrollMotion = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

export function scrollToSection(el: Element) {
  for (const s of document.querySelectorAll<HTMLElement>('.below-fold')) {
    if (s !== el && !(s.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
    s.style.contentVisibility = 'visible';
  }
  el.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
}

/**
 * No line of a headline begins with a dash or a dot: the space in front of " — " and " · " does not break, so the sign
 * stays at the end of the line before (also where an *accent* starts with it).
 */
export const keepDash = (s: string) => s.replace(/ (\*?)([—·]) /g, '\u00a0$1$2 ');

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

const MAP: Record<string, string> = {
  č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj', ë: 'e', ç: 'c', ś: 's', ź: 'z',
  Č: 'c', Ć: 'c', Š: 's', Ž: 'z', Đ: 'dj', Ë: 'e', Ç: 'c',
};

export function slugify(input: string) {
  return input
    .split('')
    .map((ch) => MAP[ch] ?? ch)
    .join('')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

type Addressed = { slug: string; redirects?: string[] };
/** The entry an address belongs to: the one that has it now, else the one that had it before it was renamed. */
export function bySlug<T extends Addressed>(list: T[], slug: string | null | undefined): T | undefined {
  return slug ? (list.find((x) => x.slug === slug) ?? list.find((x) => x.redirects?.includes(slug))) : undefined;
}

/** A changed address keeps the former one as a redirect (a new entry starts without any). */
export function keepOldSlug<T extends Addressed>(next: T, prev: Addressed | undefined): T {
  if (prev?.slug === next.slug) return next;
  const old = prev ? [...new Set([...(prev.redirects ?? []), prev.slug])].filter((s) => s && s !== next.slug) : [];
  return { ...next, redirects: old.length ? old : undefined };
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Sort comparator for ISO timestamps — plain string order, far cheaper than localeCompare (ICU collation). */
export function cmpIso(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Deterministic PRNG (mulberry32) — demo data is stable for a given seed. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(arr: readonly T[], r: () => number): T {
  return arr[Math.floor(r() * arr.length)];
}

export function weighted<T>(items: readonly (readonly [T, number])[], r: () => number): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [v, w] of items) {
    x -= w;
    if (x <= 0) return v;
  }
  return items[items.length - 1][0];
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

/** Swap a local /images/x.webp path for its 640px sibling (/images/x-sm.webp). */
export function thumb(src: string | undefined) {
  if (!src) return '';
  if (src.startsWith('/images/') && src.endsWith('.webp') && !src.endsWith('-sm.webp')) {
    return src.replace(/\.webp$/, '-sm.webp');
  }
  return src;
}

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function download(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A business detail that is actually filled in — not empty and not a seed placeholder like "81XXXXXXX". */
export function isFilled(value: string | undefined | null): value is string {
  return !!value && !!value.trim() && !/X{3,}/i.test(value);
}
