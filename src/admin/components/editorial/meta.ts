// CMS v2 editorial model (PDF p.36 "Faqe dhe blog"): visibility draft / hidden / published + publish date,
// author, excerpt, photo, tags and SEO. The extra fields are optional and stored on the existing
// page / post records (older records simply lack them), so the storefront keeps working unchanged.
import type { CmsPage, L10n, Post } from '@/lib/types';
import type { Visibility } from '@/lib/publishing';
import { slugify } from '@/lib/utils';

export { contentState, isOpen, visibilityOf, type ContentState, type Visibility } from '@/lib/publishing';

export interface SeoMeta {
  title: L10n;
  description: L10n;
}

export interface PageMeta {
  author?: string;
  excerpt?: L10n;
  cover?: string;
  tags?: string[];
  seo?: SeoMeta;
}
export type PageX = CmsPage & PageMeta;

export interface PostMeta {
  tags?: string[];
  seo?: SeoMeta;
}
export type PostX = Post & PostMeta;

type Visible = { published: boolean; hidden?: boolean };

export function withVisibility<T extends Visible>(r: T, v: Visibility): T {
  return { ...r, published: v !== 'draft', hidden: v === 'hidden' };
}

/** Address for a copy: "<slug>-kopje", with a number when that one is taken. */
export function copySlug(slug: string, taken: { slug: string }[]): string {
  const used = new Set(taken.map((x) => x.slug));
  for (let n = 1; ; n++) {
    const end = n > 1 ? `-kopje-${n}` : '-kopje';
    const s = slugify(slug.slice(0, 80 - end.length)) + end;
    if (!used.has(s)) return s;
  }
}

export const emptySeo = (): SeoMeta => ({ title: { me: '', sq: '', en: '' }, description: { me: '', sq: '', en: '' } });

/** ISO ↔ <input type="datetime-local">, on the shop's clock */
export { toStoreInput as toLocalInput, fromStoreInput as fromLocalInput } from '@/admin/components/appointments/dates';
