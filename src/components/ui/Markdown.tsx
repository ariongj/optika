import type { ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { cn } from '@/lib/utils';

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
    if (m.index > last) out.push(text.slice(last, m.index));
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
  if (last < text.length) out.push(text.slice(last));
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

export function Markdown({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn('prose-cms', className)}>
      {blocksOf(source).map(({ kind, lines }, bi) => {
        if (kind === 'h3') return <h3 key={bi}>{inline(lines[0].slice(4), `h${bi}`)}</h3>;
        if (kind === 'h2') return <h2 key={bi}>{inline(lines[0].slice(3), `h${bi}`)}</h2>;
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
