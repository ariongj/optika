import type { Category } from '@/lib/types';
import { ButtonLink } from '@/components/ui/Button';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { T } from '@/site/components/shop/dict';
import { Cover, Words } from '@/site/look/openings';
import { useDock } from '@/site/look/dock';
import { ProductWall, useFilterPanel } from './List';
import { Sentence } from './Sentence';
import type { ShopList } from './useShop';

/** How many products a phone shows at first: the pages that open with more than words give the wall a little less. */
export const phoneFirst = (category: Category | undefined) => (category ? 18 : undefined);

export function CategoryPage({ list, category }: { list: ShopList; category: Category }) {
  const ts = useDict(site);
  const t = useDict(T);
  const l = useL();
  const { panel, show } = useFilterPanel(list);
  useDock({ label: t('filters'), onClick: show });
  return (
    <div className="lk-wall-page">
      <Cover photo={category.image} title={l(category.name)} lead={l(category.tagline)} crumbs={[{ label: ts('nav_products'), to: '/produktet' }, { label: l(category.name) }]} />
      <section className="lk-wrap pt-10">
        <Sentence as="h2" list={list} onMore={show} />
      </section>
      <ProductWall list={list} onFilters={show} />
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
