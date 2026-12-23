// The text of an article. Every part (a heading of the text and what follows it) is a line of its own: its number as large as
// on the lens at the optician's, the heading beside it, then the text. A text without headings stays one plain column.
import type { Ref } from 'react';
import { Markdown } from '@/components/ui/Markdown';

/** The text cut before each heading ("## …"), the way Markdown and headingsOf see them; [0] is what stands before the first. */
function partsOf(source: string) {
  const parts: string[] = [''];
  for (const line of source.replace(/\r\n/g, '\n').split('\n')) {
    if (line.startsWith('## ')) parts.push(line);
    else parts[parts.length - 1] += `\n${line}`;
  }
  return parts;
}

export function Reading({ source, bodyRef }: { source: string; bodyRef?: Ref<HTMLDivElement> }) {
  const [first, ...parts] = partsOf(source);
  if (!parts.length)
    return (
      <div ref={bodyRef} className="mx-auto max-w-[680px]">
        <Markdown source={source} className="lk-mirror-read" />
      </div>
    );
  return (
    <div ref={bodyRef} className="lk-mirror-parts-read">
      {first.trim() && <Markdown source={first} className="lk-mirror-read lk-mirror-part-first" />}
      {parts.map((p, i) => (
        <section key={i} className="lk-mirror-part">
          {parts.length > 1 && (
            <span aria-hidden className="lk-mirror-part-no">
              {i + 1}
            </span>
          )}
          <Markdown source={p} className="lk-mirror-read" />
        </section>
      ))}
    </div>
  );
}
