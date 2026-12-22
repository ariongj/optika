import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useDb } from '@/store/db';
import { useUi } from '@/store/ui';
import { contentState, isLive, isOpen } from '@/lib/publishing';
import type { CmsPage, Post } from '@/lib/types';
import { slugify } from '@/lib/utils';

/** Language-independent key for a post's tag (used in ?tag= filters). */
// Serbian first so the keys of existing ?tag= links stay the same; posts without a Serbian tag fall back to sq, then en
export const tagKey = (p: Pick<Post, 'tag'>) => slugify(p.tag.me?.trim() || p.tag.sq?.trim() || p.tag.en?.trim() || '');

export const postHref = (p: Post) => `/keshilla/${p.slug}`;

/** Pages or articles listed for visitors now. A scheduled one joins by itself when its time comes. */
export function useLive<T extends CmsPage | Post>(items: T[]): T[] {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const next = Math.min(...items.filter((r) => contentState(r, r.publishedAt) === 'scheduled').map((r) => new Date(r.publishedAt!).getTime()));
    if (!Number.isFinite(next)) return;
    // (a timer cannot wait longer than 2^31 ms, about 24 days: it is then set again)
    const id = setTimeout(() => setTick((n) => n + 1), Math.min(next - Date.now(), 2 ** 31 - 1));
    return () => clearTimeout(id);
  }, [items, tick]);
  // tick: the same items, later
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => items.filter((r) => isLive(r)), [items, tick]);
}

/** Live posts, newest first. */
export function usePublishedPosts() {
  const posts = useLive(useDb((s) => s.posts));
  return useMemo(() => [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)), [posts]);
}

/**
 * The page or article at an address, when visitors may open it now (hidden ones too: this is their direct link).
 * Staff signed in to the CMS also get a draft or a scheduled one, with ?preview=1.
 */
export function useOpenRecord<T extends CmsPage | Post>(items: T[], slug: string | undefined): { record: T | undefined; preview: boolean } {
  const [params] = useSearchParams();
  const adminAuthed = useUi((s) => s.adminAuthed);
  const found = items.find((r) => r.slug === slug);
  const preview = !!found && !isOpen(found) && params.get('preview') === '1' && adminAuthed;
  return { record: found && (preview || isOpen(found)) ? found : undefined, preview };
}

/** `## Heading` lines of a markdown body — used for the article table of contents. */
export function headingsOf(md: string) {
  return md
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => line.slice(3).replace(/\*\*?|\[|\]\([^)]*\)/g, '').trim());
}

/** "tel:" href from a human-formatted phone number. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** Copy text to the clipboard with a fallback for older / non-secure contexts. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
