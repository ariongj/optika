// The site's main menu (CMS → Menus "main"), with the built-in links as fallback: what the header shows as words and the
// menu layer in full.
import { useMemo, type ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { useCategories } from '@/store/hooks';
import type { NavNode } from '@/admin/components/menus/links';
import { useNavMenu, useSaleHref } from '@/admin/components/menus/useNav';
import type { L10n } from '@/lib/types';
import { isBookingHref, openBooking } from '@/site/components/utility/Booking';

/** A menu link, already in the visitor's language. */
export interface NavItem {
  id: string;
  label: string;
  /** Router path or absolute URL; '' = heading without a link */
  to: string;
  external: boolean;
  type: NavNode['type'];
  /** The photo in the menu's round window */
  image?: string;
  children: NavItem[];
}

export const pathOf = (to: string) => to.split(/[?#]/)[0].replace(/(.)\/$/, '$1');

/** Built-in pages have no photo of their own in the CMS: this one shows in the round window of the menu. */
const PAGE_PHOTOS: Record<string, string> = {
  '/': '/images/hero/optical.webp',
  '/produktet': '/images/cat/optike.webp',
  '/sherbimet': '/images/s/kontrolli.webp',
  '/rezervo': '/images/s/pershtatja.webp',
  '/klinika': '/images/s/klinika.webp',
  '/optical-lab': '/images/s/lab-laser.webp',
  '/gjej-kornizen': '/images/misc/sun-collection.webp',
  '/lentet': '/images/s/lab-blank.webp',
  '/gjurmo-porosine': '/images/s/laboratori.webp',
  '/provo-virtualisht': '/images/lookbook/optical-portrait.webp',
  '/matja-pd': '/images/lookbook/editorial.webp',
  '/syze-inteligjente': '/images/cat/smart.webp',
  '/lookbook': '/images/lookbook/atelier-sun.webp',
  '/rreth-nesh': '/images/hero/family.webp',
  '/keshilla': '/images/lookbook/craft.webp',
  '/kontakt': '/images/misc/contact.webp',
};
const photoFor = (to: string, external: boolean) => (external || !to ? undefined : PAGE_PHOTOS[pathOf(to)]);

const toItem = (n: NavNode, l: (v: L10n) => string): NavItem => ({
  id: n.id,
  label: l(n.label),
  to: n.to,
  external: n.external,
  type: n.type,
  image: n.entity?.image || photoFor(n.to, n.external),
  children: n.children.map((c) => toItem(c, l)),
});

/** Smart glasses keep a visible place of their own in the header, whatever else fits. */
const SMART = '/syze-inteligjente';
export const isSmart = (n: Pick<NavItem, 'to' | 'external' | 'children'>) => !n.external && !n.children.length && pathOf(n.to) === SMART;

/** The CMS menu when it has visible links, otherwise the built-in navigation. */
export function useMainNav(): NavItem[] {
  const nodes = useNavMenu('main');
  const cats = useCategories();
  const l = useL();
  const t = useDict(site);
  const saleTo = useSaleHref();
  return useMemo(() => {
    if (nodes.length) return nodes.map((n) => toItem(n, l));
    const link = (id: string, to: string, label: string): NavItem => ({ id, label, to, external: false, type: 'url', image: photoFor(to, false), children: [] });
    return [
      {
        ...link('nav-products', '/produktet', t('nav_products')),
        children: [
          // smart glasses have their own top-level entry (below)
          ...cats
            .filter((c) => c.id !== 'cat-smart')
            .map((c): NavItem => ({ id: c.id, label: l(c.name), to: `/produktet/${c.slug}`, external: false, type: 'category', image: c.image, children: [] })),
          link('nav-finder', '/gjej-kornizen', t('nav_finder')),
          link('nav-lens-guide', '/lentet', t('nav_lensGuide')),
          ...(saleTo ? [link('nav-sale', saleTo, t('sale'))] : []),
        ],
      },
      link('nav-smart', SMART, t('nav_smart')),
      link('nav-tryon', '/provo-virtualisht', t('nav_tryon')),
      {
        ...link('nav-services', '/sherbimet', t('nav_services')),
        children: [
          link('nav-services-all', '/sherbimet', t('nav_ourServices')),
          link('nav-book', '/rezervo', t('nav_book')),
          link('nav-clinic', '/klinika', 'Klinika Miftari'),
          link('nav-lab', '/optical-lab', 'Optical Lab'),
        ],
      },
      link('nav-projects', '/lookbook', t('nav_projects')),
      link('nav-about', '/rreth-nesh', t('nav_about')),
      link('nav-blog', '/keshilla', t('nav_blog')),
      link('nav-contact', '/kontakt', t('nav_contact')),
    ];
  }, [nodes, cats, l, t, saleTo]);
}

/** Is the visitor inside this entry's part of the site? */
export function inSection(n: NavItem, pathname: string) {
  const at = pathname.replace(/(.)\/$/, '$1');
  const shop = n.children.some((c) => c.type === 'category' || c.type === 'product' || c.type === 'collection');
  if (shop && (at.startsWith('/produkt') || at.startsWith('/koleksioni'))) return true;
  return [n, ...n.children].some((x) => {
    const p = pathOf(x.to);
    return !x.external && p.length > 1 && (at === p || at.startsWith(`${p}/`));
  });
}

/** Router link, external link, the booking window, or plain text (a heading without a target). */
export function NavTarget({ item, className, onClick, current, children, ...rest }: { item: Pick<NavItem, 'to' | 'external'>; className?: string; onClick?: () => void; current?: boolean; children: ReactNode; onFocus?: () => void; onPointerEnter?: () => void }) {
  if (!item.to) return <span className={className}>{children}</span>;
  if (isBookingHref(item.to))
    return (
      <button
        type="button"
        onClick={() => {
          onClick?.();
          openBooking();
        }}
        className={className}
        {...rest}
      >
        {children}
      </button>
    );
  if (item.external)
    return (
      <a href={item.to} target="_blank" rel="noreferrer" onClick={onClick} className={className} {...rest}>
        {children}
      </a>
    );
  return (
    <Link to={item.to} onClick={onClick} className={className} aria-current={current ? 'page' : undefined} {...rest}>
      {children}
    </Link>
  );
}
