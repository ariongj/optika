// The words that open a page, and the title of a section: fitted by their longest word (so nothing is ever cut or hyphenated,
// in any language, down to 320 px), one weight, with the CMS's *accent*: gold on dark grounds, plain on light ones.
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Letters of the longest word (the *stars* of an accent are not letters). */
export const longestWord = (text: string) => Math.max(4, ...text.replace(/\*/g, '').split(/[\s\u00a0]+/).map((w) => [...w].length));

/** How wide a letter of the headline face is (Montserrat 800, tracking -0.04em), in em: near enough to tell which line is the longest. */
const letter = (c: string) =>
  /[\s.,:;!'’|ijlI]/.test(c) ? 0.27 : /[ftr1()–-]/.test(c) ? 0.42 : /[szđcçšžčćJ23?]/.test(c) ? 0.55 : /[wmMW—%]/.test(c) ? 0.98 : /[OQ]/.test(c) ? 0.81 : /[SFTLEËZY]/.test(c) ? 0.61 : /[A-ZÇČĆĐ]/.test(c) ? 0.74 : /[bdhnpqguko]/.test(c) ? 0.66 : 0.59;

/** The width in em of the longest line when the text stands in at most `lines` lines, broken where that line is shortest. */
export function lineWidth(text: string, lines: number): number {
  const words = text.replace(/\*/g, '').split(/\s+/).filter(Boolean).map((w) => [...w].reduce((n, c) => n + letter(c), 0));
  const from = (at: number, left: number): number => {
    let best = Infinity;
    for (let i = at, w = 0; i < words.length; i++) {
      w += words[i] + (i > at ? 0.27 : 0);
      if (w >= best) break;
      best = Math.min(best, Math.max(w, i === words.length - 1 ? 0 : left > 1 ? from(i + 1, left - 1) : Infinity));
    }
    return best;
  };
  return words.length ? from(0, Math.max(1, lines)) : 4;
}

/**
 * How the words of a photo stand on a phone: in as few lines as they can be read in (two if possible), so that the photo
 * above them stays free. `--w` is the width of the longest line in em, `--l` the number of lines (home.css).
 */
export function phoneLines(text: string): { '--w': number; '--l': number } {
  const n = text.trim().split(/\s+/).length;
  // (a phone of 390 x 844: 358 px for a line, 148 px for all of them)
  const size = (l: number) => Math.min(358 / lineWidth(text, l), 148 / l);
  let l = Math.min(2, n);
  // one line more only where it makes the words clearly larger
  while (l < Math.min(5, n) && size(l + 1) > size(l) * 1.2) l++;
  return { '--w': Math.round(lineWidth(text, l) * 102) / 100, '--l': l };
}

/** "Gjeni palën *tuaj*." with its accent as <em>; a line break in the text stays one. */
export function accented(text: string): ReactNode {
  // (a dash stays with the word before it)
  return text.replace(/ (?=[—–] )/g, '\u00a0').split(/(\*[^*]+\*)/g).map((part, i) => {
    const body = part.length > 2 && part.startsWith('*') && part.endsWith('*') ? <em>{part.slice(1, -1)}</em> : part;
    return <Fragment key={i}>{typeof body === 'string' ? body.split('\n').map((s, k) => (k ? <Fragment key={k}><br />{s}</Fragment> : s)) : body}</Fragment>;
  });
}

export function Title({
  text,
  as: Tag = 'h2',
  size = Tag === 'h1' ? 'opening' : Tag === 'h3' ? 'h3' : 'h2',
  max,
  id,
  className,
}: {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
  /** opening: 44–84 px on phones, 84–200 on computers · h2: 34–40 / 64–88 · h3: 22–28 / 30–44 */
  size?: 'opening' | 'h2' | 'h3';
  /** Largest size on a computer in px, for an opening whose words must leave room (phones keep their own) */
  max?: number;
  id?: string;
  className?: string;
}) {
  return (
    <Tag id={id} data-size={size} className={cn('lk-title', className)} style={{ '--n': longestWord(text), ...(max ? { '--max': `min(${max}px, 22vw)` } : {}) } as CSSProperties}>
      {accented(text)}
    </Tag>
  );
}
