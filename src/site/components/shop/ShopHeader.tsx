import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, FlaskConical, Glasses, LayoutGrid, Percent, ShieldPlus, Tag } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/Button';
import { Breadcrumbs } from '@/site/components/SectionHeading';
import { EyePhoto } from '@/site/look/EyePhoto';
import { Crumbs } from '@/site/look/openings';
import { useWide } from '@/site/look/ground';
import { besideAt, dayPhoto, knownPhoto } from '@/site/look/photos';
import { longestWord, Title } from '@/site/look/Title';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { basePrice, priceOnRequest } from '@/lib/pricing';
import { maxSalePct, type SaleMap } from '@/lib/onSale';
import { money, perUnit } from '@/lib/format';
import { cn } from '@/lib/utils';
import { BASE, href } from '@/lib/paths';
import { isLensPackage, rxReady } from '@/site/components/product/optical';
import { T, countLabel } from './dict';
import { common } from '@/i18n/common';
import { RenderChip, isRender } from '@/site/components/smart/render';

/** Link to a category (or the all-products view) keeping ?akcija / ?sort. */
export function shopHref(slug: string | null, params: URLSearchParams, patch: Record<string, string | null> = {}) {
  const next = new URLSearchParams();
  for (const k of ['akcija', 'sort']) {
    const v = k in patch ? patch[k] : params.get(k);
    if (v) next.set(k, v);
  }
  const qs = next.toString();
  return `/produktet${slug ? `/${slug}` : ''}${qs ? `?${qs}` : ''}`;
}

/* ------------------------------------------------------------------ */
/* Category banner                                                      */
/* ------------------------------------------------------------------ */
// The category photo the static first screen already shows, standing still (scripts/prerender-meta.mjs). The app draws it
// still too, rather than zooming it in again once its script has arrived. (Read when this chunk loads: main.tsx waits for
// it before React replaces that first screen.)
const shellSrc = typeof document === 'undefined' ? null : (document.querySelector('#root > .sh-wall-cat img')?.getAttribute('src') ?? null);
const shellPhoto = shellSrc ? (shellSrc.startsWith(BASE) ? shellSrc : href(shellSrc)) : null;

export function CategoryBanner({ category, products, sale, onSale }: { category: Category; products: Product[]; sale: boolean; onSale: SaleMap }) {
  const t = useDict(T);
  const ts = useDict(site);
  const l = useL();
  const lang = useLang();
  const cheapest = useMemo(() => products.filter((p) => !priceOnRequest(p)).sort((a, b) => basePrice(a) - basePrice(b))[0], [products]);
  const care = products.some((p) => p.installation?.available);
  const lab = products.length > 0 && products.every(isLensPackage);
  const rx = !lab && products.some(rxReady);
  const maxPct = maxSalePct(products, onSale);
  const photo = knownPhoto(category.image);
  const pill = 'inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-white ring-1 ring-inset ring-white/15 backdrop-blur-md';

  // Smart glasses (rendered category picture, sold on request): the dark launch-style banner.
  if (isRender(category.image)) return <SmartBanner category={category} products={products} />;

  return (
    // (from 1024 px the photo stands beside the words, in its own light: light.css)
    <section className="lk-cat lk-day relative isolate overflow-hidden bg-ink">
      <div className="lk-cat-photo absolute inset-0 -z-10 overflow-hidden" style={photo && ({ '--at-w': besideAt(photo) } as CSSProperties)}>
        <Img src={category.image} eager alt="" className="h-full w-full object-cover object-[50%_24%]" style={shellPhoto && href(category.image) === shellPhoto ? undefined : { animation: 'kenburns 2.6s cubic-bezier(.16,1,.3,1) both' }} />
      </div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(17_17_17/0.9)_0%,rgb(17_17_17/0.62)_42%,rgb(17_17_17/0.12)_100%)] lg:hidden" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/70 via-transparent to-ink/30 lg:hidden" />
      <div className="lk-cat-in container-x flex min-h-[560px] flex-col pb-10 pt-[calc(var(--head)+16px)] sm:min-h-[530px] sm:pb-14 sm:pt-[calc(var(--head)+24px)]">
        <Breadcrumbs tone="light" items={[{ label: ts('nav_products'), to: '/produktet' }, { label: l(category.name) }]} />
        <div className="mt-auto pt-14 animate-fade-up">
          <div className="eyebrow eyebrow-dark">{l(category.tagline)}</div>
          <h1 className="lk-cat-name display mt-3 text-[56px] leading-[0.95] text-white sm:text-[84px]" style={{ '--n': Math.max(longestWord(l(category.name)), l(category.name).split(' ').length > 2 ? 8.4 : 0) } as CSSProperties}>
            {l(category.name)}
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-paper/75 sm:text-[17px]">{l(category.description)}</p>
          <div className="mt-7 flex flex-wrap gap-2">
            <span className={pill}>
              <LayoutGrid className="h-3.5 w-3.5 text-brand-400" /> {countLabel(t, lang, products.length)}
            </span>
            {cheapest && !cheapest.quoteOnly && (
              <span className={pill}>
                <Tag className="h-3.5 w-3.5 text-brand-400" />
                {t('fromPrice', { price: money(basePrice(cheapest), lang, { decimals: basePrice(cheapest) % 1 !== 0 }) })}
                {cheapest.unit !== 'kom' ? ` ${perUnit(cheapest.unit, lang)}` : ''}
              </span>
            )}
            {lab && (
              <span className={pill}>
                <FlaskConical className="h-3.5 w-3.5 text-brand-400" /> {t('labMade')}
              </span>
            )}
            {rx && (
              <span className={cn(pill, 'max-sm:hidden')}>
                <Glasses className="h-3.5 w-3.5 text-brand-400" /> {t('rxAvail')}
              </span>
            )}
            {care && (
              <span className={cn(pill, 'max-md:hidden')}>
                <ShieldPlus className="h-3.5 w-3.5 text-brand-400" /> {t('careAvail')}
              </span>
            )}
            {sale && (
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-3.5 py-1.5 text-[13px] font-bold text-on-brand shadow-lg">
                <Percent className="h-3.5 w-3.5" /> {ts('sale')}
                {maxPct > 0 && ` · ${t('upTo')} −${maxPct}%`}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Category banner for smart glasses (sold on request): the pair on black, without a frame around it; on computers on light grey. */
function SmartBanner({ category, products }: { category: Category; products: Product[] }) {
  const t = useDict(T);
  const ts = useDict(site);
  const tc = useDict(common);
  const l = useL();
  const lang = useLang();
  const onReq = products.length > 0 && products.every(priceOnRequest);
  const facts = [countLabel(t, lang, products.length), onReq && tc('priceOnRequest'), t('smartTry')].filter(Boolean);
  const known = knownPhoto(category.image);
  const day = useWide();
  const photo = known && (day ? dayPhoto(known) : known);
  return (
    <section className={cn('lk-smart-top lk-day', !day && 'on-dark')}>
      <div className="lk-smart-pair" aria-hidden>
        {photo ? <EyePhoto photo={photo} at={[0.54, 0.46]} zoom={1.08} eager className="h-full w-full" /> : <Img src={category.image} eager alt="" className="h-full w-full object-contain" />}
      </div>
      <div className="lk-wrap lk-smart-in">
        <div className="lk-smart-words">
          <Title as="h1" text={l(category.name)} max={104} />
          <p className="lk-lead">
            <b>{l(category.tagline).replace(/[.:]?\s*$/, '. ')}</b>
            {l(category.description)}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <ButtonLink to="/syze-inteligjente" size="lg" variant={day ? 'primary' : 'light'} iconRight={<ArrowRight className="h-4 w-4" />}>
              {t('smartGuide')}
            </ButtonLink>
            <Link to="/rezervo?sherbimi=sv-smart" className="lk-more">
              {t('smartBook')}
            </Link>
          </div>
          <p className="lk-past-facts">{facts.join(' · ')}</p>
        </div>
        <RenderChip tone={day ? 'light' : 'dark'} className="mb-2 self-start" />
        <Crumbs ground={day ? 'light' : 'dark'} items={[{ label: ts('nav_products'), to: '/produktet' }, { label: l(category.name) }]} />
        <p className="pb-5 text-[14px] leading-snug text-white/75">
          {t('smartNote')}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Calm header for the all-products / sale view                        */
/* ------------------------------------------------------------------ */
export function AllHeader({ products, categories, sale, onSale, params }: { products: Product[]; categories: Category[]; sale: boolean; onSale: SaleMap; params: URLSearchParams }) {
  const t = useDict(T);
  const l = useL();
  const lang = useLang();
  const reduced = useMemo(() => products.filter((p) => onSale.has(p.id)), [products, onSale]);
  const maxPct = maxSalePct(reduced, onSale);
  const inBag = reduced.some((p) => onSale.get(p.id)!.cart > 0);
  const shown = sale ? reduced : products;

  return (
    <section className="lk-all-top">
      <div className="lk-wrap">
        <div className="lk-all-words">
          <Title as="h1" text={sale ? t('saleTitle') : t('allTitle')} max={96} />
          <p>{sale ? (maxPct > 0 ? t(inBag ? 'saleSubtitleBag' : 'saleSubtitle', { pct: maxPct }) : t('saleSubtitleNone')) : t('allSubtitle')}</p>
        </div>

        {/* The categories as pictures (on phones they are the row of round choices below) */}
        <div className="lk-all-cats" style={{ '--c': categories.length } as CSSProperties}>
          {categories.map((c) => {
            const n = shown.filter((p) => p.categoryId === c.id).length;
            const known = knownPhoto(c.image);
            const photo = known && dayPhoto(known);
            return (
              <Link key={c.id} to={shopHref(c.slug, params)} data-none={(sale && n === 0) || undefined}>
                {photo ? <EyePhoto photo={photo} at={photo !== known ? [0.5, 0.36] : [0.5, 0.4]} zoom={1.02} className="absolute inset-0" /> : <Img src={c.image} small alt="" className="absolute inset-0 h-full w-full object-cover" />}
                <span>
                  <b>{l(c.name)}</b> {sale ? t('saleCount', { n }) : countLabel(t, lang, n)}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Chip row: all categories + Akcija                                   */
/* ------------------------------------------------------------------ */
export function CategoryChips({
  categories,
  products,
  active,
  sale,
  onSale,
  params,
  onToggleSale,
}: {
  categories: Category[];
  products: Product[];
  active: string | null;
  sale: boolean;
  onSale: SaleMap;
  params: URLSearchParams;
  onToggleSale: () => void;
}) {
  const t = useDict(T);
  const ts = useDict(site);
  const l = useL();
  const counted = sale ? products.filter((p) => onSale.has(p.id)) : products;
  const saleN = products.filter((p) => onSale.has(p.id) && (!active || p.categoryId === active)).length;
  // phones: bring the active chip into view (horizontal only — never scroll the page)
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // on the next frame: measuring straight after the render would make the browser lay the whole page out twice
    const frame = requestAnimationFrame(() => {
      const box = row.current;
      const el = box?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!box || !el) return;
      const r = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (r.right > b.right) box.scrollLeft += r.left - b.left - 16;
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);
  const chip = (on: boolean) =>
    cn(
      'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border text-[14px] font-semibold transition-all duration-200',
      on ? 'border-ink bg-ink text-paper shadow-[0_8px_20px_-12px_rgb(17_17_17/0.7)]' : 'border-line bg-white text-ink-soft hover:border-ink/30 hover:text-ink',
    );

  return (
    // (all products: from 1024 px the pictures above are the choice)
    <div className={cn('border-b border-line bg-paper', !active && 'lg:hidden')}>
      <div className="container-x">
        <div ref={row} className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          <Link to={shopHref(null, params)} className={cn(chip(!active), 'px-4')} aria-current={!active ? 'page' : undefined}>
            <LayoutGrid className="h-4 w-4 opacity-70" />
            {t('all')}
            <span className={cn('text-[12px] font-medium tabular-nums', !active ? 'text-paper/55' : 'text-muted')}>{counted.length}</span>
          </Link>
          {categories.map((c) => {
            const on = active === c.id;
            const n = counted.filter((p) => p.categoryId === c.id).length;
            return (
              <Link key={c.id} to={shopHref(c.slug, params)} className={cn(chip(on), 'pl-1.5 pr-4')} aria-current={on ? 'page' : undefined}>
                <Img src={c.image} small alt="" className={cn('h-8 w-8 rounded-full object-cover', on && 'ring-2 ring-white/25')} />
                {l(c.name)}
                <span className={cn('text-[12px] font-medium tabular-nums', on ? 'text-paper/55' : 'text-muted')}>{n}</span>
              </Link>
            );
          })}
          {/* no such choice while nothing here is on sale */}
          {(saleN > 0 || sale) && (
            <>
              <span className="mx-1 h-6 w-px shrink-0 bg-line" aria-hidden />
              <button
                type="button"
                onClick={onToggleSale}
                aria-pressed={sale}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-[14px] font-bold transition-all duration-200',
                  sale
                    ? 'border-ink bg-ink text-paper shadow-[0_10px_24px_-12px_rgb(17 17 17/0.6)]'
                    : 'border-brand-200 bg-brand-50 text-brand-700 hover:border-brand-400 hover:bg-brand-100',
                )}
              >
                <Percent className="h-4 w-4" />
                {ts('sale')}
                <span className={cn('text-[12px] font-semibold tabular-nums', sale ? 'text-white/70' : 'text-brand-700')}>{saleN}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
