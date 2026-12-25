import { useRef, useState, type PointerEvent } from 'react';
import { Link } from '@/lib/router-links';
import { toast } from 'sonner';
import { Heart, Plus, ArrowUpRight, CalendarCheck, Glasses, FlaskConical } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Badge, Img } from '@/components/ui/misc';
import { Price } from './Price';
import { ProductName } from './ProductName';
import { defineDict, useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { useUi } from '@/store/ui';
import { useDb } from '@/store/db';
import { usePhotoAlt } from '@/store/hooks';
import { defaultOptions, discountPct, priceOnRequest } from '@/lib/pricing';
import { cn } from '@/lib/utils';
import { isLensPackage, labDays, rxReady } from './product/optical';
import { RenderChip, isRender } from './smart/render';
import { maxOrderQty } from '@/lib/inventory';
import { useCartFull } from '@/site/components/product/useCartFull';

const C = defineDict({
  me: { inBag: '−{pct}% u korpi', rxReady: 'Moguće sa dioptrijom', labDays: 'Laboratorija: {days} dana', request: 'Proverite dostupnost', tryIn: 'Besplatna proba u optici' },
  sq: { inBag: '−{pct}% në shportë', rxReady: 'Gati për dioptri', labDays: 'Laboratori: {days} ditë', request: 'Kërko disponueshmërinë', tryIn: 'Provë falas në optikë' },
  en: { inBag: '−{pct}% in your bag', rxReady: 'Prescription-ready', labDays: 'Lab time: {days} days', request: 'Request availability', tryIn: 'Free try-on in store' },
});

export function ProductBadges({ product, className }: { product: Product; className?: string }) {
  const tc = useDict(common);
  const pct = discountPct(product);
  if (pct <= 0 && !product.badges.some((b) => b === 'new' || b === 'bestseller' || b === 'premium')) return null;
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {pct > 0 && <Badge tone="brand">−{pct}%</Badge>}
      {product.badges.includes('new') && <Badge tone="dark">{tc('badge_new')}</Badge>}
      {product.badges.includes('bestseller') && <Badge tone="light">{tc('badge_bestseller')}</Badge>}
      {product.badges.includes('premium') && !product.badges.includes('new') && <Badge tone="light">{tc('badge_premium')}</Badge>}
    </div>
  );
}

/**
 * The second photo while the mouse is over the card, while a finger rests on it, or while the keyboard is in it. Kept as
 * a state and not as :hover, which stays on after a tap on screens that take both a mouse and a finger.
 */
function usePeek() {
  const [by, setBy] = useState<'mouse' | 'touch' | 'key' | null>(null);
  // the second photo is fetched when it is first wanted
  const [wanted, setWanted] = useState(false);
  const hold = useRef(0);
  const show = (how: 'mouse' | 'touch' | 'key') => {
    setWanted(true);
    setBy(how);
  };
  const hide = () => {
    window.clearTimeout(hold.current);
    setBy(null);
  };
  /** the mouse is gone, but the keyboard may still be in the card: its button stays in sight */
  const leave = (e: PointerEvent) => {
    window.clearTimeout(hold.current);
    setBy(e.currentTarget.querySelector(':focus-visible') ? 'key' : null);
  };
  return {
    by,
    wanted,
    on: {
      onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && show('mouse'),
      onPointerLeave: leave,
      onPointerCancel: hide,
      onPointerUp: (e: PointerEvent) => e.pointerType !== 'mouse' && hide(),
      onPointerDown: (e: PointerEvent) => {
        window.clearTimeout(hold.current);
        if (e.pointerType !== 'mouse') hold.current = window.setTimeout(() => show('touch'), 160);
      },
      onFocus: (e: React.FocusEvent) => e.target.matches(':focus-visible') && show('key'),
      onBlur: () => setBy((b) => (b === 'key' ? null : b)),
    },
  };
}

/** `inBag`: % an automatic discount takes off in the bag, for lists of products on sale (the shown price is before it). */
export function ProductCard({ product, className, priority, inBag }: { product: Product; className?: string; priority?: boolean; inBag?: number }) {
  const t = useDict(site);
  const tp = useDict(C);
  const l = useL();
  const altOf = usePhotoAlt();
  const category = useDb((s) => s.categories.find((c) => c.id === product.categoryId));
  const wish = useUi((s) => s.wishlist.includes(product.id));
  const toggleWishlist = useUi((s) => s.toggleWishlist);
  const addToCart = useUi((s) => s.addToCart);
  const cartFull = useCartFull();
  const peek = usePeek();
  const second = product.images[1];
  const setCartOpen = useUi((s) => s.setCartOpen);
  const href = `/produkt/${product.slug}`;
  const simple = !product.quoteOnly && product.options.length === 0 && product.unit !== 'm2' && product.unit !== 'm';
  // frame colour first; any other swatch option (e.g. a lens tint) as a fallback
  const swatches = product.options.find((o) => o.id === 'color') ?? product.options.find((o) => o.type === 'swatch');
  const lensPack = isLensPackage(product);
  const onReq = priceOnRequest(product);
  const rx = !lensPack && !onReq && rxReady(product);

  const quickAdd = () => {
    if (cartFull(addToCart({ productId: product.id, qty: 1, options: defaultOptions(product), installation: false }, maxOrderQty(product)), t('viewCart'))) return;
    toast.success(t('added'), { description: l(product.name), action: { label: t('viewCart'), onClick: () => setCartOpen(true) } });
  };

  return (
    <article {...peek.on} data-peek={peek.by ?? undefined} className={cn('group relative flex flex-col', className)}>
      {/* (the hairline lies on the photo's edge, not around it: a sideways row would cut it off; in ink, so that a dark photo has no light rim) */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-sand after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-ink/[0.07] sm:rounded-[24px]">
        {/* (this box, with its own round corners, is what travels to the product page: lib/photoTravel.ts) */}
        <Link to={href} aria-label={l(product.name)} data-photo={product.slug} className="absolute inset-0 overflow-hidden rounded-[inherit] bg-sand">
          <Img src={product.images[0]} small eager={priority} alt={altOf(product.images[0], l(product.name))} className={cn('absolute inset-0 h-full w-full object-cover', !second && 'group-data-[peek=mouse]:scale-[1.03]')} />
          {second && peek.wanted && <Img src={second} small eager alt="" data-second className={cn('absolute inset-0 h-full w-full object-cover', !peek.by && 'opacity-0!')} />}
        </Link>
        <ProductBadges
          product={product}
          className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-68px)] max-[359px]:left-2 max-[359px]:top-2 max-[359px]:max-w-[calc(100%-56px)] max-[359px]:[&>span]:h-6 max-[359px]:[&>span]:px-2 max-[359px]:[&>span]:text-[10px]"
        />
        {isRender(product.images[0]) && <RenderChip className="absolute bottom-3 left-3 transition-opacity duration-300 md:group-data-[peek]:opacity-0" />}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={t('wishlist')}
          aria-pressed={wish}
          className={cn(
            'absolute right-3 top-3 grid h-9 w-9 place-items-center max-[359px]:right-2 max-[359px]:top-2 rounded-full bg-white/90 shadow-sm backdrop-blur transition-colors after:absolute after:-inset-1 after:content-[""] hover:bg-white',
            wish ? 'text-brand-700' : 'text-ink/70 hover:text-ink',
          )}
        >
          <Heart className={cn('h-4 w-4', wish && 'fill-current')} />
        </button>
        <div className="pointer-events-none absolute inset-x-3 bottom-3 opacity-0 transition-opacity duration-300 group-data-[peek=key]:pointer-events-auto group-data-[peek=key]:opacity-100 group-data-[peek=mouse]:pointer-events-auto group-data-[peek=mouse]:opacity-100 max-md:hidden">
          {simple ? (
            <button type="button" onClick={quickAdd} className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white/95 text-sm font-semibold text-ink shadow-float backdrop-blur hover:bg-ink hover:text-white">
              <Plus className="h-4 w-4" /> {t('addToCart')}
            </button>
          ) : (
            <Link to={href} className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white/95 text-sm font-semibold text-ink shadow-float backdrop-blur hover:bg-ink hover:text-white">
              {onReq ? tp('request') : product.quoteOnly ? t('requestQuote') : t('chooseOptions')} <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
      {/* the name's link covers the text below the photo, price included */}
      <div className="relative flex flex-1 flex-col pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="meta truncate max-sm:tracking-[0.08em]">{category ? l(category.name) : ''}</span>
          {swatches && (
            <span className="relative z-[1] flex shrink-0 items-center -space-x-1" title={swatches.values.map((v) => l(v.label)).join(' · ')}>
              {swatches.values.slice(0, 4).map((v) => (
                <span key={v.id} className="h-3.5 w-3.5 rounded-full border-2 border-paper ring-1 ring-ink/10" style={{ background: v.swatch }} />
              ))}
              {swatches.values.length > 4 && <span className="pl-2 text-[11px] font-semibold tabular-nums text-muted">+{swatches.values.length - 4}</span>}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 text-[15.5px] font-semibold leading-snug text-ink">
          <Link to={href} className="link-u after:absolute after:inset-0 after:content-['']">
            <ProductName name={l(product.name)} />
          </Link>
        </h3>
        <div className="mt-auto pt-2.5">
          {product.quoteOnly && !onReq && <div className="mb-0.5 text-[12px] font-medium text-brand-700">{t('quoteOnly')}</div>}
          <Price product={product} size="sm" />
          {!!inBag && <div className="mt-0.5 text-[12.5px] font-semibold text-brand-700">{tp('inBag', { pct: inBag })}</div>}
          {onReq && (
            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
              <CalendarCheck className="h-3 w-3" />
              {tp('tryIn')}
            </div>
          )}
          {(rx || lensPack) && (
            <div className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
              {lensPack ? <FlaskConical className="h-3 w-3" /> : <Glasses className="h-3 w-3" />}
              {lensPack ? tp('labDays', { days: labDays(product) }) : tp('rxReady')}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
