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
import { ListHead, Nothing, ProductWall, useFilterPanel } from './List';
import { LensPage } from './LensPage';
import { PhotoBand } from './PhotoBand';
import { Poster, ShapeRow } from './Poster';
import { SmartPage } from './SmartPage';
import { SunPage } from './SunPage';
import { About, useFacts } from './facts';
import { hasPoster } from './lensWords';
import { lyingPhoto } from './samePhoto';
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
  // nothing in it yet (just made in the CMS): the page says so, there is nothing to filter
  const empty = list.scope.length === 0;
  useDock(empty ? undefined : wish);
  const poster = hasPoster(category.image);
  const words = { title: l(category.name), lead: l(category.tagline), crumbs: [{ label: ts('nav_products'), to: '/produktet' }, { label: l(category.name) }] };
  return (
    <div className="lk-wall-page">
      {poster ? (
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
      {empty ? (
        <Nothing list={list} />
      ) : (
        <>
          <ShapeRow list={list} to="lista" />
          <ListHead list={list} onFilters={show} />
          <ProductWall list={list} onFilters={show} />
        </>
      )}
      {/* the poster shows a pair of the shop: the photo the CMS gives this category closes the page, with its text */}
      {poster ? <PhotoBand src={category.image} wide={lyingPhoto(category.image)} text={l(category.description)} at={[0.68, 0.36]} atPhone={[0.5, 0.34]} className="lk-wall-photo-last" /> : <About category={category} />}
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
