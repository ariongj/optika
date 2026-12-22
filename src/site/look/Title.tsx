// The words that open a page, and the title of a section: fitted by their longest word (so nothing is ever cut or hyphenated,
// in any language, down to 320 px), one weight, with the CMS's *accent*: gold on dark grounds, plain on light ones.
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Letters of the longest word (the *stars* of an accent are not letters). */
export const longestWord = (text: string) => Math.max(4, ...text.replace(/\*/g, '').split(/[\s\u00a0]+/).map((w) => [...w].length));

/** "Gjeni palën *tuaj*." with its accent as <em>; a line break in the text stays one. */
export function accented(text: string): ReactNode {
  return text.split(/(\*[^*]+\*)/g).map((part, i) => {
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
