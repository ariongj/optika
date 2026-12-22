import { useRef, useState, type PointerEvent } from 'react';
import { Link } from '@/lib/router-links';
import { toast } from 'sonner';
import { ArrowUpRight, Heart, Plus } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { Price } from '@/site/components/Price';
import { defineDict, useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { useUi } from '@/store/ui';
import { usePhotoAlt } from '@/store/hooks';
import { defaultOptions, discountPct, priceOnRequest } from '@/lib/pricing';
import { cn, thumb } from '@/lib/utils';
import { isRender } from '@/site/components/smart/render';
import { maxOrderQty } from '@/lib/inventory';
import { useCartFull } from '@/site/components/product/useCartFull';
import { focusStyle } from './frameFocus';
import './tokens.css';
import './wall.css';

const C = defineDict({
  me: { inBag: '−{pct}% u korpi', request: 'Proverite dostupnost' },
  sq: { inBag: '−{pct}% në shportë', request: 'Kërko disponueshmërinë' },
  en: { inBag: '−{pct}% in your bag', request: 'Request availability' },
});

/** What is special about a product, as plain words: "−20%", "New", "Bestseller", "Premium". */
function useWords(product: Product) {
  const tc = useDict(common);
  const pct = discountPct(product);
  const isNew = product.badges.includes('new');
  return [
    pct > 0 && { text: `−${pct}%`, gold: true },
    isNew && { text: tc('badge_new') },
    product.badges.includes('bestseller') && { text: tc('badge_bestseller') },
    product.badges.includes('premium') && !isNew && { text: tc('badge_premium') },
  ].filter((w): w is { text: string; gold?: boolean } => !!w);
}

const Words = ({ words, className }: { words: { text: string; gold?: boolean }[]; className?: string }) =>
  words.length > 0 && (
    <span className={cn('lk-words', className)}>
      {words.map((w) => (
        <span key={w.text} data-gold={w.gold || undefined}>
          {w.text}
        </span>
      ))}
    </span>
  );

/** "Syze dielli cat-eye · e zezë me shkëlqim": when there is no room for one line, the colour goes to the second as a whole. */
function Name({ text }: { text: string }) {
  const cut = text.lastIndexOf(' · ');
  if (cut < 0) return text;
  // (the dot stays with the word before it)
  const last = text.lastIndexOf(' ', cut - 1) + 1;
  return (
    <>
      {text.slice(0, last)}
      <span className="whitespace-nowrap">{text.slice(last, cut + 2)}</span> <span className="inline-block">{text.slice(cut + 3)}</span>
    </>
  );
}

export function ProductBadges({ product, className }: { product: Product; className?: string }) {
  return <Words words={useWords(product)} className={className} />;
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

/**
 * One product in a list: its photo cropped to the glasses (always equally large, on one line across the row), under it
 * one line with the name and the price. Edge to edge in a `Wall`, or on its own in a row that is swiped.
 *
 * `inBag`  % an automatic discount takes off in the bag, for lists of products on sale (the shown price is before it)
 * `large`  one of a few, wide on the screen: larger type and the large photo
 * `sizes`  how wide it stands on the screen (as for an <img>), when that is not one of 2, 3 or 4 across
 */
export function Tile({ product, className, priority, inBag, large, sizes }: { product: Product; className?: string; priority?: boolean; inBag?: number; large?: boolean; sizes?: string }) {
  const t = useDict(site);
  const tc = useDict(common);
  const tp = useDict(C);
  const l = useL();
  const altOf = usePhotoAlt();
  const wish = useUi((s) => s.wishlist.includes(product.id));
  const toggleWishlist = useUi((s) => s.toggleWishlist);
  const addToCart = useUi((s) => s.addToCart);
  const cartFull = useCartFull();
  const peek = usePeek();
  const words = useWords(product);
  const [first, second] = product.images;
  const setCartOpen = useUi((s) => s.setCartOpen);
  const href = `/produkt/${product.slug}`;
  const simple = !product.quoteOnly && product.options.length === 0 && product.unit !== 'm2' && product.unit !== 'm';
  const onReq = priceOnRequest(product);
  // a drawn picture says so, wherever it is shown
  if (isRender(first)) words.push({ text: tc('render3d') });
  if (inBag) words.unshift({ text: tp('inBag', { pct: inBag }), gold: true });

  // the small photo (640 px) wherever it is sharp enough, the large one on wide tiles and fine screens
  const photo = (src: string) => {
    const sm = thumb(src);
    const by = sizes ?? (large ? '(min-width: 1024px) 34vw, (min-width: 640px) 50vw, 100vw' : '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 46vw');
    return { src: sm, style: focusStyle(src), ...(sm !== src ? { srcSet: `${sm} 640w, ${src} 1536w`, sizes: by } : {}) };
  };

  const quickAdd = () => {
    if (cartFull(addToCart({ productId: product.id, qty: 1, options: defaultOptions(product), installation: false }, maxOrderQty(product)), t('viewCart'))) return;
    toast.success(t('added'), { description: l(product.name), action: { label: t('viewCart'), onClick: () => setCartOpen(true) } });
  };

  return (
    <article {...peek.on} data-peek={peek.by ?? undefined} data-large={large || undefined} className={cn('lk-tile group', className)}>
      <div className="lk-tile-photo">
        {/* (this box is what travels to the product page: lib/photoTravel.ts) */}
        <Link to={href} aria-label={l(product.name)} data-photo={product.slug} className="lk-tile-open">
          {first && <Img {...photo(first)} eager={priority} alt={altOf(first, l(product.name))} />}
          {second && peek.wanted && <Img {...photo(second)} eager alt="" data-second className={cn('duration-450!', !peek.by && 'opacity-0!')} />}
        </Link>
        <button type="button" onClick={() => toggleWishlist(product.id)} aria-label={t('wishlist')} aria-pressed={wish} className="lk-tile-heart">
          <Heart />
        </button>
        <div className="lk-tile-quick">
          {simple ? (
            <button type="button" onClick={quickAdd}>
              <Plus /> {t('addToCart')}
            </button>
          ) : (
            <Link to={href}>
              {onReq ? tp('request') : product.quoteOnly ? t('requestQuote') : t('chooseOptions')} <ArrowUpRight />
            </Link>
          )}
        </div>
      </div>
      {/* the name's link covers the text below the photo, price included */}
      <div className="lk-tile-text">
        <h3 className="line-clamp-2">
          <Link to={href} title={l(product.name)} className="after:absolute after:inset-0">
            <Name text={l(product.name)} />
          </Link>
        </h3>
        <div className="lk-tile-facts">
          <Price product={product} size="sm" />
          <Words words={words} />
        </div>
      </div>
    </article>
  );
}
