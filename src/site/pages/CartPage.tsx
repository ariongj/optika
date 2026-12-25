import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useNavigate } from 'react-router';
import { Link } from '@/lib/router-links';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, CalendarCheck, Eye, Lock, ShoppingBag, Trash2 } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { openBooking } from '@/site/components/utility/Booking';
import { cartNeedsRx, isLensPackage } from '@/site/components/product/optical';
import { framesFirst } from '@/site/components/shop/filters';
import { useStickyVisibility } from '@/site/components/product/useStickyVisibility';
import { CartBar } from '@/site/components/checkout/CartBar';
import { BrandPattern } from '@/components/brand/Logo';
import { Accent, EmptyMark } from '@/components/ui/misc';
import { defineDict, useDict, useLang } from '@/i18n';
import { common } from '@/i18n/common';
import { useUi } from '@/store/ui';
import { useActiveProducts, useCart, usePayMethods } from '@/store/hooks';
import { money } from '@/lib/format';
import type { Product } from '@/lib/types';
import { CartLine, FreeShippingBar } from '@/site/layout/CartDrawer';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { Breadcrumbs, SectionHeading } from '@/site/components/SectionHeading';
import { ProductCard } from '@/site/components/ProductCard';
import { CheckoutSteps, CouponBox, TotalsRows, TrustNotes, useItemsLabel, useTotalsView } from '@/site/components/checkout/parts';

const T = defineDict({
  me: {
    pageTitle: 'Korpa',
    title: 'Vaša *korpa*',
    summary: 'Pregled narudžbe',
    toCheckout: 'Nastavi na plaćanje',
    continue: 'Nastavi kupovinu',
    clear: 'Isprazni korpu',
    cleared: 'Korpa je ispražnjena',
    undo: 'Vrati',
    examTitle: 'Treba vam novi recept?',
    examText: 'Zakažite pregled vida u optici — izmerićemo dioptriju i PD pre nego što laboratorija izradi vaša sočiva.',
    examTitleNoRx: 'Niste sigurni koja sočiva da izaberete?',
    examTextNoRx: 'Svratite na pregled vida — posavetovaćemo vas oko sočiva, okvira i veličine pre kupovine.',
    examCta: 'Zakaži pregled',
    emptyTitle: 'Vaša korpa je prazna',
    emptyText: 'Pogledajte dioptrijske okvire, naočare za sunce i sočiva iz naše laboratorije — ili zakažite pregled vida pa da zajedno izaberemo.',
    browse: 'Pogledaj proizvode',
    recoEyebrow: 'Preporuka',
    recoTitle: 'Možda vam se *dopadne*',
    recoTitleEmpty: 'Najprodavanije *ovog meseca*',
    viewAll: 'Svi proizvodi',
  },
  sq: {
    pageTitle: 'Shporta',
    title: 'Shporta *juaj*',
    summary: 'Përmbledhja e porosisë',
    toCheckout: 'Vazhdo te pagesa',
    continue: 'Vazhdo blerjen',
    clear: 'Zbraz shportën',
    cleared: 'Shporta u zbraz',
    undo: 'Kthe',
    examTitle: 'Ju duhet recetë e re?',
    examText: 'Rezervoni kontrollin e syve në optikë — ua masim dioptrinë dhe PD-në para se laboratori t’i punojë lentet tuaja.',
    examTitleNoRx: 'Nuk jeni të sigurt cilat lente t’i zgjidhni?',
    examTextNoRx: 'Kaloni për një kontroll të syve — ju këshillojmë për lentet, kornizën dhe madhësinë para blerjes.',
    examCta: 'Rezervo kontrollin',
    emptyTitle: 'Shporta juaj është bosh',
    emptyText: 'Shikoni syzet optike, syzet e diellit dhe lentet nga laboratori ynë — ose rezervoni kontrollin e syve dhe zgjedhim së bashku.',
    browse: 'Shiko produktet',
    recoEyebrow: 'Rekomandim',
    recoTitle: 'Mund t’ju *pëlqejnë*',
    recoTitleEmpty: 'Më të shiturat *këtë muaj*',
    viewAll: 'Të gjitha produktet',
  },
  en: {
    pageTitle: 'Bag',
    title: 'Your *bag*',
    summary: 'Order summary',
    toCheckout: 'Continue to payment',
    continue: 'Continue shopping',
    clear: 'Empty bag',
    cleared: 'Bag emptied',
    undo: 'Undo',
    examTitle: 'Need a new prescription?',
    examText: 'Book an eye exam at the store — we’ll check your prescription and PD before our lab makes your lenses.',
    examTitleNoRx: 'Not sure which lenses to choose?',
    examTextNoRx: 'Drop in for an eye exam — we’ll advise you on lenses, frame and size before you buy.',
    examCta: 'Book an eye exam',
    emptyTitle: 'Your bag is empty',
    emptyText: 'Browse optical frames, sunglasses and lenses from our own lab — or book an eye exam and we’ll choose together.',
    browse: 'Browse products',
    recoEyebrow: 'Recommended',
    recoTitle: 'You may also *like*',
    recoTitleEmpty: 'Bestsellers *this month*',
    viewAll: 'All products',
  },
});

/** One bestseller per category already in the cart, then overall bestsellers; lens packages are chosen on a frame, not from a photo. */
function pickRecommendations(products: Product[], inCart: Set<string>, cats: string[], n = 4) {
  const pool = products.filter((p) => !inCart.has(p.id) && !p.quoteOnly && !isLensPackage(p)).sort((a, b) => b.sold - a.sold);
  const out: Product[] = [];
  for (const c of cats) {
    const p = pool.find((x) => x.categoryId === c && !out.includes(x));
    if (p) out.push(p);
  }
  for (const p of pool) {
    if (out.length >= n) break;
    if (!out.includes(p)) out.push(p);
  }
  return out.slice(0, n);
}

/** The bar needs the summary's button to be on the page: it goes in with the lines. */
function PayBar({ target, ...bar }: { target: RefObject<HTMLDivElement | null> } & Omit<Parameters<typeof CartBar>[0], 'visible'>) {
  const visible = useStickyVisibility(target);
  // --under: the bar covers the foot of the window (see app.css); above lg it is not there
  useEffect(() => {
    if (!visible || window.matchMedia('(min-width: 1024px)').matches) return;
    const root = document.documentElement.style;
    root.setProperty('--under', '80px');
    return () => void root.removeProperty('--under');
  }, [visible]);
  return <CartBar visible={visible} {...bar} />;
}

export default function CartPage() {
  const t = useDict(T);
  const tc = useDict(common);
  const lang = useLang();
  const items = useItemsLabel();
  const navigate = useNavigate();
  const payMethods = usePayMethods();
  const totals = useCart();
  const view = useTotalsView(totals, { showEstimateHint: true });
  const cart = useUi((s) => s.cart);
  const codes = useUi((s) => s.codes);
  const clearCart = useUi((s) => s.clearCart);
  const products = useActiveProducts();
  const rx = useMemo(() => cartNeedsRx(cart, products), [cart, products]);
  usePageTitle(t('pageTitle'));

  const empty = totals.lines.length === 0;
  const goPay = () => navigate('/pagesa');
  const payRef = useRef<HTMLDivElement>(null);
  const recos = useMemo(() => {
    if (!cart.length) return framesFirst(products);
    const inCart = new Set(cart.map((c) => c.productId));
    const cats = [...new Set(totals.lines.map((l) => l.product.categoryId))];
    return pickRecommendations(products, inCart, cats);
  }, [cart, products, totals.lines]);

  const onClear = () => {
    const snapshot = { cart, codes, coupon: codes[0] ?? null };
    clearCart();
    toast(t('cleared'), {
      action: { label: t('undo'), onClick: () => useUi.setState(snapshot) },
    });
  };

  return (
    <div className="pb-4">
      <div className="container-x pt-7 sm:pt-9">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <Breadcrumbs items={[{ label: t('pageTitle') }]} />
          {!empty && <CheckoutSteps current={0} />}
        </div>

        {empty ? (
          <div className="mt-6 overflow-hidden rounded-[20px] bg-white ring-1 ring-line sm:mt-7 sm:rounded-[24px]">
            <div className="relative flex flex-col items-center px-6 pb-32 pt-14 text-center sm:pb-36 sm:pt-16">
              <BrandPattern className="absolute inset-x-0 bottom-0 opacity-70" />
              <EmptyMark>
                <ShoppingBag />
              </EmptyMark>
              <h1 tabIndex={-1} className="display relative mt-5 outline-none text-[30px] leading-tight text-ink sm:text-[42px]">{t('emptyTitle')}</h1>
              <p className="relative mt-3 max-w-lg text-[15px] leading-relaxed text-muted">{t('emptyText')}</p>
              <div className="relative mt-7 flex flex-wrap justify-center gap-3 max-sm:w-full max-sm:flex-col">
                <ButtonLink to="/produktet" size="lg" iconRight={<ArrowRight className="h-4 w-4" />}>
                  {t('browse')}
                </ButtonLink>
                <Button size="lg" variant="outline" icon={<CalendarCheck className="h-4 w-4" />} onClick={() => openBooking('exam')}>
                  {t('examCta')}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:mt-7">
              <div>
                <h1 className="display text-[38px] leading-[1.02] text-ink sm:text-[52px]">
                  <Accent text={t('title')} />
                </h1>
                <p className="mt-3 text-[15px] text-muted">
                  {items(totals.count)} · <span className="font-semibold text-ink">{money(totals.total, lang)}</span>
                </p>
              </div>
              <Link to="/produktet" className="tap group hidden items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink sm:inline-flex">
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                {t('continue')}
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 items-start gap-8 sm:mt-7 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_420px] xl:gap-14">
              {/* Lines */}
              <section className="min-w-0">
                <FreeShippingBar remaining={totals.freeShippingRemaining} threshold={totals.freeShippingThreshold} reason={totals.freeShippingReason} />
                <div className="mt-3 rounded-[20px] bg-white px-4 ring-1 ring-line sm:mt-4 sm:rounded-[24px] sm:px-6">
                  <div className="divide-y divide-line">
                    {totals.lines.map((line) => (
                      <CartLine key={line.item.key} line={line} />
                    ))}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 px-1 sm:justify-end">
                  <Link to="/produktet" className="tap group inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink sm:hidden">
                    <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                    {t('continue')}
                  </Link>
                  <button type="button" onClick={onClear} className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] sm:h-9 font-semibold text-muted transition-colors hover:bg-ink/5 hover:text-ink">
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('clear')}
                  </button>
                </div>

                {/* Eye-exam nudge */}
                <div className="relative mt-6 flex flex-col gap-4 overflow-hidden rounded-[20px] bg-ink p-6 text-paper sm:flex-row sm:items-center sm:rounded-[24px] sm:p-7">
                  <div className="bg-grain pointer-events-none absolute inset-0 opacity-50" />
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-brand-400">
                    <Eye className="h-5 w-5" />
                  </span>
                  <div className="relative min-w-0 flex-1">
                    <h2 className="font-display text-[20px] font-bold leading-tight tracking-[-0.02em] text-white">{rx ? t('examTitle') : t('examTitleNoRx')}</h2>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-paper/75">{rx ? t('examText') : t('examTextNoRx')}</p>
                  </div>
                  <Button variant="light" className="relative self-start sm:self-center" onClick={() => openBooking('exam')}>
                    {t('examCta')}
                  </Button>
                </div>
              </section>

              {/* Summary */}
              <aside className="lg:sticky lg:top-[100px]">
                <div className="rounded-[20px] bg-white p-5 ring-1 ring-line sm:rounded-[24px] sm:p-7">
                  <h2 className="text-[18px] font-bold text-ink">{t('summary')}</h2>
                  <CouponBox totals={totals} className="mt-5" />
                  <div className="my-5 h-px bg-line" />
                  <TotalsRows v={view} big />
                  <div ref={payRef} className="mt-6">
                    <Button size="lg" className="w-full" iconRight={<ArrowRight className="h-4 w-4" />} onClick={goPay}>
                      {t('toCheckout')}
                    </Button>
                  </div>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[13px] text-muted">
                    <Lock className="h-3.5 w-3.5" />
                    {payMethods.map((m) => tc(`pay_${m}`)).join(' · ')}
                  </p>
                </div>
                <TrustNotes className="mt-6 px-1" />
              </aside>
            </div>
            <PayBar target={payRef} total={money(totals.total, lang)} note={items(totals.count)} label={t('toCheckout')} onGo={goPay} />
          </>
        )}
      </div>

      {recos.length > 0 && (
        <section className="container-x mt-16 sm:mt-20 lg:mt-24">
          <SectionHeading
            eyebrow={t('recoEyebrow')}
            title={empty ? t('recoTitleEmpty') : t('recoTitle')}
            action={
              <Link to="/produktet" className="group inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-brand-700">
                {t('viewAll')} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            }
          />
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {recos.map((p) => (
              <ProductCard key={p.id} product={p} className="w-full" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
