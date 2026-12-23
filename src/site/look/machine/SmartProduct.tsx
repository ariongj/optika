// The page of one model of smart glasses: listed without a price, so its next step is a request, never the bag.
// ProductPage sends every such product here. This is the plain version, built from the parts of the other product pages;
// the group "machine" replaces it with the pair in 3D (plan 10.3). Load anything in 3D lazily: this file travels with the
// page of every product.
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { ButtonLink } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { Modal } from '@/components/ui/Overlay';
import { Breadcrumbs } from '@/site/components/SectionHeading';
import { MeasureForm } from '@/site/components/MeasureForm';
import { BuyBox } from '@/site/components/product/BuyBox';
import { DetailTabs } from '@/site/components/product/DetailTabs';
import { Gallery } from '@/site/components/product/Gallery';
import { ProductRail } from '@/site/components/product/ProductRail';
import { PD } from '@/site/components/product/dict';
import { useConfigurator } from '@/site/components/product/useConfigurator';
import { openBooking } from '@/site/components/utility/Booking';
import { useDock } from '@/site/look/dock';
import { useDict, useL, useLang } from '@/i18n';
import { optionsLabel } from '@/lib/pricing';
import { useActiveProducts, useCategory } from '@/store/hooks';
import { useUi } from '@/store/ui';

/** Give it `key={product.id}`: the chosen colour and lenses start anew with another model. */
export function SmartProduct({ product }: { product: Product }) {
  const t = useDict(PD);
  const l = useL();
  const lang = useLang();
  const category = useCategory(product.categoryId);
  const all = useActiveProducts();
  const pushViewed = useUi((s) => s.pushViewed);
  const cfg = useConfigurator(product);
  const [asking, setAsking] = useState(false);
  const ask = () => setAsking(true);

  // remember the visit (recently viewed products, here and on other pages)
  const [seen] = useState(() => useUi.getState().recentlyViewed);
  useEffect(() => pushViewed(product.id), [product.id, pushViewed]);
  const related = useMemo(
    () => all.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).sort((a, b) => Number(b.featured) - Number(a.featured) || b.sold - a.sold).slice(0, 10),
    [all, product.categoryId, product.id],
  );
  const recent = useMemo(() => seen.flatMap((id) => all.find((p) => p.id === id && p.id !== product.id) ?? []).slice(0, 10), [seen, all, product.id]);

  useDock({ label: t('sg_requestShort'), aria: t('sg_request'), onClick: ask });

  const opts = optionsLabel(product, cfg.options, lang);
  // the request arrives in the CMS with the chosen options and its own tag
  const message = t('sg_msg', { name: l(product.name), opts: opts ? ` · ${opts}` : '' });

  return (
    <div className="lk-past-ink">
      <div className="container-x pt-6 sm:pt-8">
        <Breadcrumbs oneLine items={[...(category ? [{ label: l(category.name), to: `/produktet/${category.slug}` }] : []), { label: l(product.name) }]} />
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 sm:mt-8 lg:grid-cols-12 lg:gap-12 xl:gap-16">
          <div className="lg:col-span-7">
            <div className="lg:sticky lg:top-[calc(var(--head)+24px)]">
              <Gallery images={product.images} alt={l(product.name)} />
            </div>
          </div>
          <div className="lg:col-span-5">
            <BuyBox cfg={cfg} category={category} onAdd={ask} onQuote={ask} onBook={() => openBooking('exam')} />
          </div>
        </div>
      </div>

      <div className="container-x mt-20 sm:mt-28">
        <DetailTabs product={product} category={category} />
      </div>

      <ProductRail
        className="mt-24 sm:mt-32"
        eyebrow={t('relatedEyebrow')}
        title={t('relatedTitle')}
        products={related}
        action={
          category && (
            <ButtonLink to={`/produktet/${category.slug}`} variant="outline" size="sm" iconRight={<ArrowRight className="h-4 w-4" />} className="hidden sm:inline-flex">
              {t('seeCategory')}
            </ButtonLink>
          )
        }
      />
      <ProductRail className="mt-20 sm:mt-28" eyebrow={t('recentEyebrow')} title={t('recentTitle')} products={recent} />

      <Modal open={asking} onClose={() => setAsking(false)} title={t('sg_request')} description={t('sg_requestText')} size="lg">
        <div className="p-4 sm:p-6">
          <div className="mb-4 flex items-center gap-3 rounded-2xl bg-sand/60 p-3">
            <Img src={product.images[0]} small alt="" className="h-14 w-14 rounded-xl object-cover" />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-ink">{l(product.name)}</div>
              <div className="truncate text-[12.5px] text-muted">{opts || `${t('sku')}: ${product.sku}`}</div>
            </div>
          </div>
          <MeasureForm key={message} type="contact" productId={product.id} defaultService={t('sg_service')} defaultMessage={message} tags={['smart-glasses']} className="p-0! ring-0! sm:p-0!" />
        </div>
      </Modal>
    </div>
  );
}
