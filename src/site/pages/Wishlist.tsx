import { useMemo } from 'react';
import { toast } from 'sonner';
import { Heart } from 'lucide-react';
import type { L10n, Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { maxOrderQty } from '@/lib/inventory';
import { defaultOptions } from '@/lib/pricing';
import { Button, ButtonLink } from '@/components/ui/Button';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { useUi } from '@/store/ui';
import { useActiveProducts } from '@/store/hooks';
import { useExamPrice } from '@/site/components/booking/price';
import { FrameGlyph } from '@/site/components/guides/FinderVisuals';
import { isFrame, tryOnPath } from '@/site/components/product/optical';
import { SHAPE_ORDER, shapeOf } from '@/site/components/shop/filters';
import { openBooking } from '@/site/components/utility/Booking';
import { diverseBestsellers, pluralOne } from '@/site/components/utility/shared';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { ProductRow } from '@/site/look/choose/ProductRow';
import { CHOOSE } from '@/site/look/choose/texts';
import { FirstStrip, onLine, plain, Tray } from '@/site/look/choose/Tray';
import { useDock } from '@/site/look/dock';
import { useGround, useWide } from '@/site/look/ground';
import { More, Row, Rows } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import type { FrameShape } from '@/site/tryon/frames';
import '@/site/look/choose/choose.css';

const T = defineDict({
  me: {
    pageTitle: 'Lista želja',
    productOne: '{n} proizvod',
    productMany: '{n} proizvoda',
    clearAll: 'Obriši sve',
    cleared: 'Lista želja je obrisana',
    undo: 'Poništi',
    emptyTitle: 'Vaša lista želja je *prazna*',
    emptyText: 'Kliknite na srce na bilo kojem proizvodu i sačuvajte ga ovde — tako ćete lako uporediti opcije pre kupovine.',
    emptyCta: 'Pogledajte proizvode',
    inspiration: 'Možda će vam se *dopasti*',
    helpCta: 'Zakažite pregled',
  },
  sq: {
    pageTitle: 'Të preferuarat',
    productOne: '{n} produkt',
    productMany: '{n} produkte',
    clearAll: 'Fshiji të gjitha',
    cleared: 'Lista e të preferuarave u pastrua',
    undo: 'Anulo',
    emptyTitle: 'Lista juaj është *bosh*',
    emptyText: 'Klikoni zemrën në çdo produkt për ta ruajtur këtu — kështu i krahasoni lehtë opsionet para blerjes.',
    emptyCta: 'Shikoni produktet',
    inspiration: 'Mund t’ju *pëlqejnë*',
    helpCta: 'Rezervo kontrollin',
  },
  en: {
    pageTitle: 'Wishlist',
    productOne: '{n} product',
    productMany: '{n} products',
    clearAll: 'Clear all',
    cleared: 'Wishlist cleared',
    undo: 'Undo',
    emptyTitle: 'Your wishlist is *empty*',
    emptyText: 'Tap the heart on any product to save it here — it makes comparing options before you buy easy.',
    emptyCta: 'Browse products',
    inspiration: 'You might *like*',
    helpCta: 'Book an eye exam',
  },
});

/** (the drawings know no oval and no browline) */
const DRAWN: Record<string, FrameShape> = { rectangle: 'rectangle', square: 'square', round: 'round', panto: 'panto', aviator: 'aviator', 'cat-eye': 'cat-eye', geometric: 'geometric', sport: 'wrap' };

/** The shapes the shop has, as drawings: each leads to its frames. */
function Shapes({ products }: { products: Product[] }) {
  const l = useL();
  const shapes = useMemo(() => {
    const found = new Map<string, L10n>();
    for (const p of products) {
      const s = isFrame(p) ? shapeOf(p) : null;
      if (s && !found.has(s.key)) found.set(s.key, s.label);
    }
    return SHAPE_ORDER.filter((k) => found.has(k) && DRAWN[k]).map((k) => [k, found.get(k)!] as const);
  }, [products]);
  if (!shapes.length) return null;
  return (
    <nav className="lk-tray-shapes no-scrollbar">
      {shapes.map(([key, label]) => (
        <Link key={key} to={`/produktet?forma=${key}`}>
          <FrameGlyph shape={DRAWN[key]} />
          {l(label)}
        </Link>
      ))}
    </nav>
  );
}

export default function Wishlist() {
  const t = useDict(T);
  const tn = useDict(CHOOSE);
  const lang = useLang();
  const exam = useExamPrice();
  const wishlist = useUi((s) => s.wishlist);
  const addToCart = useUi((s) => s.addToCart);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const products = useActiveProducts();
  const wide = useWide();
  usePageTitle(t('pageTitle'));
  useGround('light', { under: false });

  // Most recently saved first; ignore products that were unpublished or deleted in the CMS
  const items = useMemo(
    () => [...wishlist].reverse().map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p),
    [wishlist, products],
  );
  const suggestions = useMemo(
    // (the page speaks of frames: they come first)
    () => diverseBestsellers(products.filter((p) => !wishlist.includes(p.id)), 8).sort((a, b) => Number(isFrame(b)) - Number(isFrame(a))),
    [products, wishlist],
  );

  const clearAll = () => {
    const prev = useUi.getState().wishlist;
    useUi.setState({ wishlist: [] });
    toast(t('cleared'), { action: { label: t('undo'), onClick: () => useUi.setState({ wishlist: prev }) } });
  };

  // all of them into the bag, which opens and shows them; what is in there already is not put in twice
  const sold = items.filter(plain);
  const addAll = () => {
    const inBag = new Set(useUi.getState().cart.map((c) => c.productId));
    for (const p of sold) if (!inBag.has(p.id)) addToCart({ productId: p.id, qty: 1, options: defaultOptions(p), installation: false }, maxOrderQty(p));
    setCartOpen(true);
  };

  const face = items.find(isFrame);
  const empty = items.length === 0;
  useDock(
    empty ? { label: t('emptyCta'), to: '/produktet' }
    : face ? { label: tn('compare'), to: tryOnPath(face.slug) }
    : sold.length ? { label: tn('addAll'), onClick: addAll }
    : undefined,
  );

  if (empty) {
    // on a computer the strip holds a real pair whose heart can be pressed; a phone has its drawing
    const pair = wide ? suggestions.find((p) => isFrame(p) && onLine(p)) : undefined;
    const how = (
      <>
        <p className="lk-tray-press">{tn('pressHeart')}</p>
        <p>{t('emptyText')}</p>
        <ButtonLink to="/produktet" size="lg" className="lk-large mt-8">
          {t('emptyCta')}
        </ButtonLink>
      </>
    );
    return (
      <>
        <section className="lk-ground lk-tray-none">
          <div className="lk-wrap">
            <Title as="h1" text={t('emptyTitle')} />
          </div>
          {pair ? (
            <FirstStrip product={pair}>{how}</FirstStrip>
          ) : (
            <>
              <div className="lk-tray-empty">
                <FrameGlyph shape="round" build="metal" />
                <Heart aria-hidden />
              </div>
              <div className="lk-wrap">{how}</div>
            </>
          )}
          <Shapes products={products} />
        </section>
        <ProductRow title={t('inspiration')} products={suggestions.filter((p) => p !== pair)} />
      </>
    );
  }

  const all = items.every(isFrame);
  const one = pluralOne(items.length, lang);
  return (
    <section className="lk-ground">
      <div className="lk-wrap lk-tray-head">
        <Title as="h1" text={all ? tn(one ? 'frameOne' : 'frameMany', { n: items.length }) : t(one ? 'productOne' : 'productMany', { n: items.length })} />
        <div className="lk-large">
          {face && sold.length > 0 && <More onClick={addAll}>{tn('addAll')}</More>}
          {face ? (
            <ButtonLink to={tryOnPath(face.slug)} size="lg">
              {tn('compare')}
            </ButtonLink>
          ) : (
            sold.length > 0 && (
              <Button size="lg" onClick={addAll}>
                {tn('addAll')}
              </Button>
            )
          )}
        </div>
      </div>

      {/* (the frames below have third-level names) */}
      <h2 className="sr-only">{t('pageTitle')}</h2>
      <Tray products={items} />

      <div className="lk-wrap">
        <div className="lk-tray-end">
          {face && sold.length > 0 && (
            <span className="lk-small">
              <More onClick={addAll}>{tn('addAll')}</More>
            </span>
          )}
          <button type="button" className="lk-more" onClick={clearAll}>
            {t('clearAll')}
          </button>
        </div>
        <Rows>
          <Row title={t('helpCta')} note={exam('says')} onClick={() => openBooking('exam')} />
        </Rows>
      </div>
    </section>
  );
}
