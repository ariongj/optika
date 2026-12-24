// The optician's tray: frames under each other, every bridge on the same line, so that only the shapes differ.
// (/te-preferuarat)
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ArrowRight, Heart, Plus } from 'lucide-react';
import type { L10n, Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { canOrder, maxOrderQty } from '@/lib/inventory';
import { defaultOptions, isOnSale, priceOnRequest } from '@/lib/pricing';
import { cn, thumb } from '@/lib/utils';
import { Img } from '@/components/ui/misc';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { usePhotoAlt } from '@/store/hooks';
import { useUi } from '@/store/ui';
import { Price } from '@/site/components/Price';
import { isLensPackage } from '@/site/components/product/optical';
import { useCartFull } from '@/site/components/product/useCartFull';
import { isRender } from '@/site/components/smart/render';
import { frameFocus } from '../frameFocus';
import { CHOOSE } from './texts';
import './tray.css';

/** Goes into the bag as it is: ordered here, and sold by the piece. */
export const plain = (p: Product) => canOrder(p) && !priceOnRequest(p) && p.unit !== 'm2' && p.unit !== 'm';

const spec = (p: Product, re: RegExp): L10n | undefined => p.specs.find((s) => re.test(s.label.en))?.value;

/**
 * The photo so that the middle of the glasses stands in the middle of the strip, always equally large: at least as wide as
 * the strip, and wide enough to be moved there. (tray.css works out the rest from the size of the strip.)
 */
export function onLine(p: Product) {
  // (a lens has no bridge: its photo fills the strip)
  const f = isLensPackage(p) ? null : frameFocus(p.images[0]);
  if (!f) return undefined;
  return { '--x': f.x, '--y': f.y, '--s': Math.round(Math.max(1, 0.5 / f.x, 0.5 / (1 - f.x), 0.8 / f.w) * 1000) / 1000 } as React.CSSProperties;
}

function Strip({ product: p, first }: { product: Product; first: boolean }) {
  const t = useDict(site);
  const tc = useDict(CHOOSE);
  const tm = useDict(common);
  const l = useL();
  const altOf = usePhotoAlt();
  const toggle = useUi((s) => s.toggleWishlist);
  const addToCart = useUi((s) => s.addToCart);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const cartFull = useCartFull();
  const href = `/produkt/${p.slug}`;
  const name = l(p.name);
  const cut = name.lastIndexOf(' · ');
  const src = p.images[0];
  const place = onLine(p);
  const colour = spec(p, /colou?r$/i);
  const facts = [
    [tc('shape'), spec(p, /^shape$/i)],
    [tc('material'), spec(p, /^(frame )?material$/i)],
    [tc('colour'), colour],
  ].filter((f): f is [string, L10n] => !!f[1]);

  const add = () => {
    if (cartFull(addToCart({ productId: p.id, qty: 1, options: defaultOptions(p), installation: false }, maxOrderQty(p)), t('viewCart'))) return;
    toast.success(t('added'), { description: name, action: { label: t('viewCart'), onClick: () => setCartOpen(true) } });
  };

  return (
    <article className="lk-tray-one" data-id={p.id}>
      <Link to={href} data-photo={p.slug} tabIndex={-1} aria-hidden className={cn('lk-tray-photo', !place && 'lk-tray-any')} style={place}>
        {src && <Img src={thumb(src)} srcSet={thumb(src) !== src ? `${thumb(src)} 640w, ${src} 1536w` : undefined} sizes="(min-width: 1024px) 46vw, 108vw" eager={first} alt={altOf(src, name)} />}
      </Link>
      <div className="lk-tray-words">
        <h3 title={name}>
          <Link to={href}>
            <span>{cut < 0 ? name : name.slice(0, cut)}</span>
            {cut >= 0 && <small data-again={colour ? '' : undefined}>{name.slice(cut + 3)}</small>}
            {/* a drawn picture says so, wherever it is shown */}
            {isRender(src) && <small>{tm('render3d')}</small>}
          </Link>
        </h3>
        {facts.length > 0 && (
          <dl>
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{l(v)}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="lk-tray-price" data-sale={isOnSale(p) || undefined}>
          <Price product={p} size="md" />
        </div>
        {plain(p) ? (
          <button type="button" onClick={add} aria-label={`${t('addToCart')}: ${name}`} className="lk-tray-add">
            <Plus aria-hidden />
            <span aria-hidden>{tc('add')}</span>
          </button>
        ) : (
          <Link to={href} aria-label={`${t('chooseOptions')}: ${name}`} className="lk-tray-add">
            <ArrowRight aria-hidden />
            <span aria-hidden>{tc('open')}</span>
          </Link>
        )}
        <button type="button" onClick={() => toggle(p.id)} aria-pressed aria-label={`${t('wishlist')}: ${name}`} className="lk-tray-heart">
          <Heart aria-hidden />
        </button>
      </div>
    </article>
  );
}

/** Nothing saved yet, on a computer: the first strip of the tray with a real pair in it, and its heart is the one to press. */
export function FirstStrip({ product: p, children }: { product: Product; children: ReactNode }) {
  const t = useDict(site);
  const l = useL();
  const altOf = usePhotoAlt();
  const toggle = useUi((s) => s.toggleWishlist);
  const name = l(p.name);
  return (
    <div className="lk-tray-first">
      <div>
        <Link to={`/produkt/${p.slug}`} data-photo={p.slug} className="lk-tray-photo" style={onLine(p)}>
          <Img src={p.images[0]} eager alt={altOf(p.images[0], name)} />
        </Link>
        <button type="button" onClick={() => toggle(p.id)} aria-pressed={false} aria-label={`${t('wishlist')}: ${name}`} className="lk-tray-take">
          <Heart aria-hidden />
        </button>
      </div>
      <div>{children}</div>
    </div>
  );
}

export function Tray({ products }: { products: Product[] }) {
  const box = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<string, number>());
  // one is taken away: the others glide to their new places together
  useLayoutEffect(() => {
    const now = new Map<string, number>();
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const el of box.current?.querySelectorAll<HTMLElement>('[data-id]') ?? []) {
      now.set(el.dataset.id!, el.offsetTop);
      const was = tops.current.get(el.dataset.id!);
      const by = was === undefined ? 0 : was - el.offsetTop;
      if (by && !calm) el.animate?.([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
    tops.current = now;
  }, [products]);
  return (
    <div ref={box} className="lk-tray">
      {products.map((p, i) => (
        <Strip key={p.id} product={p} first={i < 4} />
      ))}
    </div>
  );
}
