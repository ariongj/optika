// The categories. Each opens in its own way; below the opening stand the same sentence and the same wall. What the CMS says
// about a category (name, line, description, photo) is shown on every one of them. A category the CMS adds opens with its
// own photo, or with words alone while it has none.
import type { Category } from '@/lib/types';
import { ButtonLink } from '@/components/ui/Button';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { LENS_CATEGORY } from '@/site/components/product/optical';
import { T } from '@/site/components/shop/dict';
import { lensFamily } from '@/site/components/shop/filters';
import { SMART_CATEGORY } from '@/site/components/smart/data';
import { Cover, Words } from '@/site/look/openings';
import { useDock } from '@/site/look/dock';
import { ListHead, ProductWall, useFilterPanel } from './List';
import { LensPage } from './LensPage';
import { Poster, ShapeRow } from './Poster';
import { SmartPage } from './SmartPage';
import { SunPage } from './SunPage';
import { About, useFacts } from './facts';
import { hasPoster } from './lensWords';
import type { ShopList } from './useShop';

const SUN_CATEGORY = 'cat-dielli';

/** How many products a phone shows at first: pages that open with more than words give their wall a little less. */
export const phoneFirst = (category: Category | undefined) => (!category ? undefined : category.id === SUN_CATEGORY ? 12 : 16);

export function CategoryPage({ list, category }: { list: ShopList; category: Category }) {
  if (category.id === SUN_CATEGORY && list.scope.some(lensFamily)) return <SunPage list={list} category={category} />;
  if (category.id === LENS_CATEGORY && list.scope.length > 0) return <LensPage list={list} category={category} />;
  if (category.id === SMART_CATEGORY && list.scope.length > 0) return <SmartPage list={list} category={category} />;
  return <FramesPage list={list} category={category} />;
}

/** Optical frames (the poster), and every category without an opening of its own. */
function FramesPage({ list, category }: { list: ShopList; category: Category }) {
  const ts = useDict(site);
  const l = useL();
  const facts = useFacts(list);
  const { panel, show, wish } = useFilterPanel(list);
  useDock(wish);
  const words = { title: l(category.name), lead: l(category.tagline), crumbs: [{ label: ts('nav_products'), to: '/produktet' }, { label: l(category.name) }] };
  return (
    <div className="lk-wall-page">
      {hasPoster(category.image) ? (
        <Poster category={category} facts={facts} />
      ) : category.image ? (
        <Cover photo={category.image} {...words}>
          <p>{facts}</p>
        </Cover>
      ) : (
        <Words {...words}>
          <p>{facts}</p>
        </Words>
      )}
      <ShapeRow list={list} to="lista" />
      <ListHead list={list} onFilters={show} />
      <ProductWall list={list} onFilters={show} />
      <About category={category} />
      {panel}
    </div>
  );
}

/** The address names a category that does not exist. */
export function NoCategory() {
  const t = useDict(T);
  const ts = useDict(site);
  return (
    <Words title={t('notFoundTitle')} lead={t('notFoundText')} max={130}>
      <div>
        <ButtonLink to="/produktet" variant="primary">
          {ts('allProducts')}
        </ButtonLink>
      </div>
    </Words>
  );
}
