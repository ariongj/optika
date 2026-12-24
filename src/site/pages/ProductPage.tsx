import { useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router';
import { useDb } from '@/store/db';
import { toast } from 'sonner';
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { ButtonLink } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { Modal } from '@/components/ui/Overlay';
import { MeasureForm } from '@/site/components/MeasureForm';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useDock } from '@/site/look/dock';
import { useWide } from '@/site/look/ground';
import { Beside, Words } from '@/site/look/openings';
import { SmartProduct } from '@/site/look/machine/SmartProduct';
import { Bill, NameLine } from '@/site/look/choose/Bill';
import { CloseUps } from '@/site/look/choose/CloseUps';
import { Details } from '@/site/look/choose/Details';
import { Photos, SmallPhoto } from '@/site/look/choose/Photos';
import { ProductRow } from '@/site/look/choose/ProductRow';
import { BigLink, TryOn } from '@/site/look/choose/TryOn';
import { LensFacts } from '@/site/look/choose/LensFacts';
import { LensOpening, lensKind } from '@/site/look/choose/LensOpening';
import { CHOOSE } from '@/site/look/choose/texts';
import { useDict, useL, useLang } from '@/i18n';
import { useUi } from '@/store/ui';
import { useActiveProducts, useCategory, useProduct } from '@/store/hooks';
import { optionsLabel, priceOnRequest } from '@/lib/pricing';
import { canOrder, inShop } from '@/lib/inventory';
import { num } from '@/lib/format';
import { PD, eur } from '@/site/components/product/dict';
import { isFrame, isLensPackage, rxReady } from '@/site/components/product/optical';
import { useConfigurator } from '@/site/components/product/useConfigurator';
import { openBooking } from '@/site/components/utility/Booking';
import { diverseBestsellers } from '@/site/components/utility/shared';
import { useCartFull } from '@/site/components/product/useCartFull';
import { SMART_CATEGORY } from '@/site/components/smart/data';
import { common } from '@/i18n/common';
import '@/site/look/choose/choose.css';

export default function ProductPage() {
  const { slug } = useParams();
  const product = useProduct(slug);
  const t = useDict(PD);
  const visible = product && inShop(product) ? product : undefined;
  // a product whose address was changed in the CMS ("keep the old link working") answers on its old slug too
  // (copies made before duplicates stopped inheriting the list may carry it too: the oldest product wins)
  const moved = useDb((s) =>
    product || !slug
      ? undefined
      : s.products
          .filter((p) => inShop(p) && p.redirects?.includes(slug))
          .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))[0],
  );
  const { search, hash } = useLocation();
  const l = useL();
  usePageTitle(visible ? l(visible.name) : t('notFoundTitle'));

  if (moved) return <Navigate to={`/produkt/${moved.slug}${search}${hash}`} replace />;
  if (!visible) return <NotFoundProduct />;
  // smart glasses without an online price have a page of their own; key → options/quantity reset with another product
  const View = visible.categoryId === SMART_CATEGORY && priceOnRequest(visible) ? SmartProduct : ProductView;
  return <View key={visible.id} product={visible} />;
}

/** Nothing (any more) under this address: a sentence, the two ways on, and on a computer (where there is room) what others buy. */
function NotFoundProduct() {
  const t = useDict(PD);
  const wide = useWide();
  const all = useActiveProducts();
  const others = useMemo(() => (wide ? diverseBestsellers(all, 8) : []), [all, wide]);
  useDock({ label: t('browse'), to: '/produktet' });
  return (
    <>
      <Words title={t('notFoundTitle')} lead={t('notFoundText')} max={110} className="lk-choose-none">
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/produktet" iconRight={<ArrowRight className="h-4 w-4" />} className="lk-large">
            {t('browse')}
          </ButtonLink>
          <ButtonLink to="/" variant="outline">
            {t('backHome')}
          </ButtonLink>
        </div>
      </Words>
      <ProductRow title={t('relatedTitle')} products={others} />
    </>
  );
}

/** "COMO Cat-eye · ari rozë": the name large, its colour small under it (the *accent* of a title; one heading, one sentence). */
const twoParts = (name: string) => {
  const cut = name.lastIndexOf(' · ');
  return cut < 0 ? name : `${name.slice(0, cut)} *${name.slice(cut + 1)}*`;
};

const shapeOf = (p: Product) => p.specs.find((s) => /shape/i.test(s.label.en))?.value.en;

function ProductView({ product }: { product: Product }) {
  const t = useDict(PD);
  const tn = useDict(CHOOSE);
  const l = useL();
  const lang = useLang();
  const category = useCategory(product.categoryId);
  const all = useActiveProducts();
  const recentIds = useUi((s) => s.recentlyViewed);
  const pushViewed = useUi((s) => s.pushViewed);
  const addToCart = useUi((s) => s.addToCart);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const cartFull = useCartFull();
  const tc = useDict(common);
  const cfg = useConfigurator(product);
  const [quoteOpen, setQuoteOpen] = useState(false);

  // Remember the visit once per product (recentlyViewed shown below + on other pages)
  const [recentAtMount] = useState(recentIds);
  useEffect(() => {
    pushViewed(product.id);
  }, [product.id, pushViewed]);

  // the same shape first, then what the category sells best
  const shape = shapeOf(product);
  const related = useMemo(
    () =>
      all
        .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
        .sort((a, b) => Number(!!shape && shapeOf(b) === shape) - Number(!!shape && shapeOf(a) === shape) || Number(b.featured) - Number(a.featured) || b.sold - a.sold)
        .slice(0, 10),
    [all, product.categoryId, product.id, shape],
  );
  // a lens needs a frame: those that take it, sunglasses for a sun lens
  const kind = lensKind(product);
  const frames = useCategory(kind === 'sun' ? 'cat-dielli' : 'cat-optike')?.slug;
  const forLenses = useMemo(() => {
    if (!isLensPackage(product)) return null;
    const list = all.filter((p) => isFrame(p) && rxReady(p) && canOrder(p) && (p.categoryId === 'cat-dielli') === (kind === 'sun'));
    return list.length && frames ? list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.sold - a.sold).slice(0, 10) : null;
  }, [all, product, kind, frames]);
  const recent = useMemo(
    () => recentAtMount.filter((id) => id !== product.id).map((id) => all.find((p) => p.id === id)).filter((p): p is Product => !!p).slice(0, 10),
    [recentAtMount, all, product.id],
  );

  const add = () => {
    const added = addToCart({ productId: product.id, qty: cfg.qty, options: cfg.options, installation: cfg.installation }, cfg.maxQty);
    if (cartFull(added, t('viewCart'))) return;
    // the bag opens and shows what went in; a message only when part of the stock was already in the bag
    if (added < cfg.qty) toast.info(l(product.name), { description: tc('cartPartial', { n: num(added, lang) }) });
    setCartOpen(true);
  };

  const opts = optionsLabel(product, cfg.options, lang);
  // No online price: an availability request tagged for the CMS inbox instead of a price quote.
  const onReq = priceOnRequest(product);
  // the gold button of the black bar on phones: the next step for this product
  useDock(
    onReq || product.quoteOnly
      ? { label: t(onReq ? 'sg_requestShort' : 'requestQuote'), aria: onReq ? t('sg_request') : undefined, onClick: () => setQuoteOpen(true) }
      : cfg.notSold
        ? { label: t('optOff'), onClick: add, disabled: true }
        : // with the price of what is chosen: glasses, lenses, extras, pieces
          { label: `${t('addShort')} · ${eur(cfg.total, lang)}`, aria: `${t('addToCart')} · ${eur(cfg.total, lang)}`, onClick: add },
  );
  const quoteMessage = onReq
    ? t('sg_msg', { name: l(product.name), opts: opts ? ` · ${opts}` : '' })
    : t('quoteMsg', { name: l(product.name), opts: opts ? ` (${opts})` : '' });
  const crumbs = [...(category ? [{ label: l(category.name), to: `/produktet/${category.slug}` }] : []), { label: l(product.name) }];
  const bill = <Bill cfg={cfg} onAdd={add} onQuote={() => setQuoteOpen(true)} onBook={() => openBooking('exam')} photo={kind && <SmallPhoto images={product.images} alt={l(product.name)} />} />;
  const alike = !!shape && related.length > 0 && shapeOf(related[0]) === shape;

  return (
    <div className="lk-choose">
      {kind ? (
        <>
          <LensOpening kind={kind} product={product} options={cfg.options} crumbs={crumbs} />
          {/* the picture above is what the lens does; its own photo stands beside the bill */}
          <section data-ground="white" className="lk-ground lk-choose-buy">
            <div className="lk-beside" data-under="false">
              <div className="lk-beside-content">
                <NameLine product={product} category={category} />
                {bill}
              </div>
              <div className="lk-beside-figure">
                <Photos images={product.images} alt={l(product.name)} lazy />
              </div>
            </div>
          </section>
          <LensFacts product={product} />
        </>
      ) : (
      <Beside
        className={l(product.name).includes(' · ') ? 'lk-choose-opening lk-choose-colour' : 'lk-choose-opening'}
        figure={<Photos images={product.images} alt={l(product.name)} />}
        title={twoParts(l(product.name))}
        max={0}
        crumbs={crumbs}
      >
        <NameLine product={product} category={category} />
        {bill}
      </Beside>
      )}

      {isFrame(product) && <TryOn product={product} />}
      {!kind && <CloseUps product={product} />}
      <Details product={product} category={category} />
      {isLensPackage(product) && <BigLink gold to="/lentet#zgjedhesi" title={tn('whichTitle')} text={tn('whichText')} />}

      <ProductRow title={forLenses ? tn('forLenses') : alike ? tn('similar') : t('relatedTitle')} products={forLenses ?? related}>
        {category && (
          <ButtonLink to={`/produktet/${forLenses ? frames : category.slug}`} variant="outline" size="sm" className="lk-large">
            {t('seeCategory')}
          </ButtonLink>
        )}
      </ProductRow>
      <ProductRow small title={t('recentTitle')} products={recent} />

      <Modal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title={onReq ? t('sg_request') : t('quoteTitle')}
        description={onReq ? t('sg_requestText') : t('quoteText')}
        size="lg"
      >
        <div className="p-4 sm:p-6">
          <div className="mb-6 flex items-center gap-4">
            <Img src={product.images[0]} small alt="" className="h-16 w-20 object-cover" />
            <div className="min-w-0">
              <div className="truncate text-[17px] font-bold text-ink">{l(product.name)}</div>
              <div className="truncate text-[15px] text-muted">{opts || `${t('sku')}: ${product.sku}`}</div>
            </div>
          </div>
          {onReq ? (
            <MeasureForm
              key={quoteMessage}
              type="contact"
              productId={product.id}
              defaultService={t('sg_service')}
              defaultMessage={quoteMessage}
              tags={['smart-glasses']}
              className="p-0! ring-0! sm:p-0!"
            />
          ) : (
            <MeasureForm type="quote" productId={product.id} defaultMessage={quoteMessage} className="p-0! ring-0! sm:p-0!" />
          )}
        </div>
      </Modal>
    </div>
  );
}
