// Articles as the lines of an eye chart: every title one line, each smaller than the one above it, numbered at the right.
// The lines come into focus from the top to the bottom once. On a computer a round window beside the chart shows the photo
// of the line under the mouse or the keyboard, and glides along with it. On a phone the window stands above the first line, and
// the three large lines say what they are about and how long they take.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PostCover } from '@/site/components/content/PostCard';
import { C } from '@/site/components/content/dict';
import { postHref } from '@/site/components/content/posts';
import { plain } from '@/components/ui/misc';
import { useDict, useL, useLang } from '@/i18n';
import { date } from '@/lib/format';
import { Link } from '@/lib/router-links';
import type { Post } from '@/lib/types';
import { cn } from '@/lib/utils';
import { LensWindow } from '../LensWindow';
import { longestWord } from '../Title';
import './mirror.css';

/** The lines alone. `size`: all eight steps of the chart, or three of them (under an article). */
export function ChartLines({ posts, size = 'eight', as: H = 'h2', onLine }: { posts: Post[]; size?: 'eight' | 'three'; as?: 'h2' | 'h3'; onLine?: (i: number, row: HTMLElement) => void }) {
  const l = useL();
  const c = useDict(C);
  return (
    <ol className="lk-mirror-lines" data-size={size}>
      {posts.map((p, i) => {
        const title = plain(l(p.title));
        return (
          <li key={p.id} style={{ '--n': longestWord(title), '--i': Math.min(i, 9) } as CSSProperties} onPointerEnter={(e) => e.pointerType !== 'touch' && onLine?.(i, e.currentTarget)} onFocus={(e) => onLine?.(i, e.currentTarget)}>
            <H>
              <Link to={postHref(p)} data-text={title} className="after:hidden">
                <span>{title}</span>
              </Link>
            </H>
            {size === 'eight' && i < 3 && (
              <p className="lk-mirror-line-about lk-small">
                {l(p.tag)} · {c('minRead', { n: p.readMinutes })}
              </p>
            )}
            <p className="lk-mirror-line-no">
              <span className="lk-mirror-line-min">{c('minRead', { n: p.readMinutes })}</span>
              <span aria-hidden>{i + 1}</span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/** The whole chart: `head` (the title of the page) is its first and largest line. */
export function Chart({ posts, head }: { posts: Post[]; head?: ReactNode }) {
  const l = useL();
  const lang = useLang();
  const box = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ now: 0, before: 0 });
  const post = posts[at.now] ?? posts[0];
  const last = posts[at.before];

  const line = (i: number, row: HTMLElement) => {
    setAt((s) => (s.now === i ? s : { now: i, before: s.now }));
    const track = box.current;
    const el = lens.current;
    if (!track || !el || !track.clientHeight) return;
    const t = track.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    const y = r.top + r.height / 2 - t.top - el.offsetWidth / 2;
    el.style.transform = `translateY(${Math.max(0, Math.min(t.height - el.offsetHeight, y))}px)`;
  };
  // another topic: from the top again
  useLayoutEffect(() => {
    setAt({ now: 0, before: 0 });
    if (lens.current) lens.current.style.transform = '';
  }, [posts]);

  return (
    <div className="lk-mirror-chart">
      <div ref={box} className="lk-mirror-chart-lens lk-large" aria-hidden>
        <div ref={lens}>
          <LensWindow size="min(20vw, 320px)" className="bg-(--lk-paper)">
            {last && last !== post && <PostCover key={last.id} post={last} small className="absolute inset-0 h-full w-full object-cover" />}
            <PostCover key={post.id} post={post} small eager className={cn('absolute inset-0 h-full w-full object-cover', 'lk-mirror-in')} />
          </LensWindow>
          <p>
            {l(post.tag)}
            <span>{date(post.publishedAt, lang, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </p>
        </div>
      </div>
      <div className="lk-mirror-chart-sheet">
        {head}
        <Link to={postHref(post)} tabIndex={-1} aria-hidden className="lk-mirror-chart-photo lk-small">
          <LensWindow size="min(31vw, 200px)" className="bg-ink">
            <PostCover key={posts[0].id} post={posts[0]} small eager className="lk-mirror-in absolute inset-0 h-full w-full object-cover" />
          </LensWindow>
        </Link>
        <ChartLines key={posts[0]?.id + posts.length} posts={posts} onLine={line} />
      </div>
    </div>
  );
}
