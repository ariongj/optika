// When a page or an article is public: one rule for the shop (lists, search, menus, footer, home page), the CMS and
// scripts/prerender-meta.mjs. The server repeats it in PHP (mv_content_state in server/api/lib/data.php): change both.

/** Stored visibility. `published: false` = draft; `published: true` + `hidden` = reachable only by direct link. */
export type Visibility = 'published' | 'hidden' | 'draft';
/** Visibility + time: a published record with a future publish date is `scheduled`. */
export type ContentState = Visibility | 'scheduled';

type Visible = { published: boolean; hidden?: boolean };
type Publishable = Visible & { publishedAt?: string };

export const visibilityOf = (r: Visible): Visibility => (!r.published ? 'draft' : r.hidden ? 'hidden' : 'published');

export function contentState(r: Visible, date?: string, now = Date.now()): ContentState {
  const v = visibilityOf(r);
  if (v === 'published' && date && new Date(date).getTime() > now) return 'scheduled';
  return v;
}

/** Listed for every visitor right now: lists, search, menus, footer, home page, sitemap. */
export const isLive = (r: Publishable, now?: number) => contentState(r, r.publishedAt, now) === 'published';

/** Opens by its own address right now: what is live, and what is hidden from the lists. */
export const isOpen = (r: Publishable, now?: number) => isLive(r, now) || visibilityOf(r) === 'hidden';
