import { Navigate, useLocation, useParams } from 'react-router';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { useCategories } from '@/store/hooks';
import { bySlug } from '@/lib/utils';
import { T } from '@/site/components/shop/dict';
import { AllProducts } from '@/site/look/wall/AllProducts';
import { CategoryPage, NoCategory, phoneFirst } from '@/site/look/wall/CategoryPage';
import { useShop } from '@/site/look/wall/useShop';
import '@/site/look/wall/wall.css';

/** /produktet and /produktet/<category>. What they show: look/wall (useShop holds the list, one opening per category). */
export default function Shop() {
  const { category } = useParams();
  const { search, hash } = useLocation();
  // the address a category had before it was changed in the CMS leads to the present one
  const found = bySlug(useCategories(), category);
  if (found && found.slug !== category) return <Navigate to={`/produktet/${found.slug}${search}${hash}`} replace />;
  // Remount per category so local filters (price, shapes, colours…) start fresh.
  return <ShopView key={category ?? '*'} slug={category} phone={phoneFirst(found)} />;
}

function ShopView({ slug, phone }: { slug?: string; phone?: number }) {
  const t = useDict(T);
  const ts = useDict(site);
  const l = useL();
  const list = useShop(slug, phone);
  const { category, sale } = list;
  usePageTitle(category ? l(category.name) : slug ? t('notFoundTitle') : sale ? ts('sale') : ts('allProducts'));
  if (!slug) return <AllProducts list={list} />;
  return category ? <CategoryPage list={list} category={category} /> : <NoCategory />;
}
