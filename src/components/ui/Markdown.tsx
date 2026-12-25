import type { ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { cn } from '@/lib/utils';

/** Short words with a hyphen ("e-mail", "PD-në") and times ("10:00–19:30") stay in one piece at the end of a line. */
const SHORT = /(?<![\p{L}\d–-])((?:[\p{L}]{1,5}-[\p{L}]{1,5}|\d[\d:.]*–\d[\d:.]*))(?![\p{L}\d–-])/u;
const words = (text: string, keyBase: string): ReactNode[] =>
  text.split(SHORT).map((x, i) =>
    i % 2 ? (
      <span key={`${keyBase}w${i}`} className="whitespace-nowrap">
        {x}
      </span>
    ) : (
      x
    ),
  );

/**
 * Tiny, safe markdown renderer for CMS content (no raw HTML).
 * Supports: ## / ### headings, paragraphs, - lists, 1. lists, > quotes, **bold**, *italic*, [links](url).
 */
function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(...words(text.slice(last, m.index), `${keyBase}-${i++}`));
    const tok = m[0];
    const k = `${keyBase}-${i++}`;
    if (tok.startsWith('**')) out.push(<strong key={k}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('[')) {
      const label = tok.slice(1, tok.indexOf(']'));
      const href = tok.slice(tok.indexOf('(') + 1, -1);
      out.push(
        href.startsWith('/') ? (
          <Link key={k} to={href}>
            {label}
          </Link>
        ) : (
          <a key={k} href={href} target="_blank" rel="noreferrer">
            {label}
          </a>
        ),
      );
    } else out.push(<em key={k}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(...words(text.slice(last), `${keyBase}-${i++}`));
  return out;
}

type Kind = 'h2' | 'h3' | 'ul' | 'ol' | 'quote' | 'p';
const kindOf = (line: string): Kind =>
  line.startsWith('### ') ? 'h3' : line.startsWith('## ') ? 'h2' : /^[-*] /.test(line) ? 'ul' : /^\d+[.)] /.test(line) ? 'ol' : line.startsWith('> ') ? 'quote' : 'p';

/** The text in blocks: at blank lines, and where a list, a quote or a heading starts right under a sentence. */
function blocksOf(source: string) {
  const out: { kind: Kind; lines: string[] }[] = [];
  for (const part of source.replace(/\r\n/g, '\n').split(/\n{2,}/)) {
    let cur: (typeof out)[number] | undefined;
    for (const line of part.split('\n').filter((l) => l.trim() !== '')) {
      let kind = kindOf(line);
      // a wrapped line that happens to begin with a number ("12. shtator …") is still text: a list under a sentence starts at 1
      if (kind === 'ol' && cur?.kind === 'p' && !/^1[.)] /.test(line)) kind = 'p';
      const list = cur && cur.kind !== 'p' && cur.kind !== 'h2' && cur.kind !== 'h3';
      if (cur && list && kind === 'p') cur.lines[cur.lines.length - 1] += ` ${line.trim()}`; // the entry goes on
      else if (cur && cur.kind === kind && (list || kind === 'p')) cur.lines.push(line);
      else out.push((cur = { kind, lines: [line] }));
    }
  }
  return out;
}

/** "**Mitrovicë** (…): 2 € · 1 ditë pune": the name, the price and what stands behind it. */
const PRICE_LINE = /^[-*] (.+): ((?:€ ?\d[\d.,]*|\d[\d.,]* ?€))(?: · (.+))?$/;

/** `prices`: a list in which every line ends with a price is set in rows, the price at the right. Any other list stays a list. */
export function Markdown({ source, className, prices }: { source: string; className?: string; prices?: boolean }) {
  return (
    <div className={cn('prose-cms', className)}>
      {blocksOf(source).map(({ kind, lines }, bi) => {
        if (kind === 'h3') return <h3 key={bi}>{inline(lines[0].slice(4), `h${bi}`)}</h3>;
        if (kind === 'h2') return <h2 key={bi}>{inline(lines[0].slice(3), `h${bi}`)}</h2>;
        const rows = prices && kind === 'ul' ? lines.map((l) => PRICE_LINE.exec(l)) : [];
        if (rows.length && rows.every((r) => !!r))
          return (
            <ul key={bi} data-prices className="divide-y divide-line border-y border-line">
              {rows.map((r, li) => (
                <li key={li} className="flex flex-col gap-x-8 gap-y-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between">
                  <span className="min-w-0">
                    {inline(r![1], `r${bi}${li}`)}
                    <span className="sr-only">:</span>
                  </span>{' '}
                  <span className="flex shrink-0 items-baseline whitespace-nowrap tabular-nums sm:justify-end">
                    <strong className="text-ink sm:text-right">{r![2]}</strong>
                    {r![3] && (
                      <>
                        <span className="px-2 text-muted sm:sr-only"> · </span>
                        <span className="text-muted sm:w-[8.5em] sm:text-right">{r![3]}</span>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          );
        if (kind === 'ul')
          return (
            <ul key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.slice(2), `u${bi}${li}`)}</li>
              ))}
            </ul>
          );
        if (kind === 'ol')
          return (
            <ol key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\d+[.)] /, ''), `o${bi}${li}`)}</li>
              ))}
            </ol>
          );
        if (kind === 'quote') return <blockquote key={bi}>{inline(lines.map((l) => l.slice(2)).join(' '), `q${bi}`)}</blockquote>;
        return <p key={bi}>{inline(lines.join(' '), `p${bi}`)}</p>;
      })}
    </div>
  );
}
