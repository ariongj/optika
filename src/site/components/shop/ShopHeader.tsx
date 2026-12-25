import { useEffect, useMemo, useRef } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, ArrowUpRight, CalendarCheck, FlaskConical, Glasses, LayoutGrid, Percent, ShieldPlus, Tag } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { Accent, Img } from '@/components/ui/misc';
import { Breadcrumbs } from '@/site/components/SectionHeading';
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
const shellSrc = typeof document === 'undefined' ? null : (document.querySelector('#root > .sh-hero.sh-cat img')?.getAttribute('src') ?? null);
const shellPhoto = shellSrc ? (shellSrc.startsWith(BASE) ? shellSrc : href(shellSrc)) : null;

/**
 * The photos the categories are delivered with. `wide`: the uncut photo of the same person or lens, for screens from 640 px,
 * where the upright one showed no more than a chin; `at`: its place in the banner; `tile`: the place of the upright one in the
 * low tiles over the list; `narrow`: its own shade on the narrowest phones (the small line stands on the bright lens there).
 * A photo chosen in the CMS is not in here and is shown as it is.
 */
const SMART = '/images/cat/smart.webp';
const OWN: Record<string, { wide?: string; at?: string; tile: string; narrow?: string }> = {
  '/images/cat/optike.webp': { wide: '/images/lookbook/optical-portrait.webp', at: 'sm:object-[50%_16%]', tile: '50% 21%' },
  '/images/cat/dielli.webp': { wide: '/images/lookbook/sun-portrait.webp', at: 'sm:object-[50%_16%]', tile: '50% 14%' },
  '/images/cat/lente.webp': { wide: '/images/misc/lens.webp', at: 'sm:object-[50%_30%]', tile: '50% 43%', narrow: 'max-[359px]:bg-[linear-gradient(0deg,rgb(17_17_17/.94)_36%,rgb(17_17_17/.76)_58%,rgb(17_17_17/.66)_71%,rgb(17_17_17/.12)_81%,rgb(17_17_17/.52)_88%,rgb(17_17_17/.6))]' },
  [SMART]: { tile: '50% 22%' },
};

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
  const pill = 'inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-white ring-1 ring-inset ring-white/15 backdrop-blur-md';
  const own = OWN[category.image];

  // Smart glasses (rendered category picture, sold on request): the dark launch-style banner.
  if (isRender(category.image)) return <SmartBanner category={category} products={products} />;

  return (
    <section className="relative isolate overflow-hidden bg-ink">
      <picture>
        {own?.wide && <source media="(min-width: 640px)" srcSet={href(own.wide)} />}
        <Img
          src={category.image}
          eager
          alt=""
          className={cn('absolute inset-0 -z-10 h-full w-full object-cover', own?.wide && 'object-bottom sm:left-auto sm:right-0 sm:w-[66%] sm:[mask-image:linear-gradient(90deg,transparent,#000_34%)]', own?.at)}
          style={shellPhoto && href(category.image) === shellPhoto ? undefined : { animation: 'kenburns 2.6s cubic-bezier(.16,1,.3,1) both' }}
        />
      </picture>
      {own?.wide ? (
        // the words stand under the glasses on phones and beside them from 640 px
        <div className={cn('absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(17_17_17/.94)_36%,rgb(17_17_17/.7)_58%,rgb(17_17_17/.52)_69%,rgb(17_17_17/.1)_79%,rgb(17_17_17/.52)_88%,rgb(17_17_17/.6))] sm:bg-[linear-gradient(90deg,#111_30%,rgb(17_17_17/.7)_58%,rgb(17_17_17/.1)_92%),linear-gradient(0deg,rgb(17_17_17/.6),transparent_55%)] xl:bg-[linear-gradient(90deg,#111_30%,rgb(17_17_17/.55)_52%,transparent_74%),linear-gradient(0deg,rgb(17_17_17/.35),transparent_40%)]', own.narrow)} />
      ) : (
        <>
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(17_17_17/0.9)_0%,rgb(17_17_17/0.62)_42%,rgb(17_17_17/0.12)_100%)]" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/70 via-transparent to-ink/30" />
        </>
      )}
      <div className={cn('container-x flex flex-col pt-7 sm:min-h-[460px] sm:pb-14 sm:pt-9', own?.wide ? 'min-h-[480px] pb-7 max-[359px]:min-h-[540px] max-[359px]:[&_.eyebrow]:tracking-[0.03em] max-[359px]:[&_.eyebrow]:before:w-3 max-[359px]:[&_.eyebrow]:before:mr-2 max-sm:[&_.eyebrow]:text-white/95 max-sm:[&_nav]:text-white' : 'min-h-[400px] pb-10')}>
        <Breadcrumbs tone="light" items={[{ label: ts('nav_products'), to: '/produktet' }, { label: l(category.name) }]} />
        <div className="mt-auto pt-14 animate-fade-up">
          <div className="eyebrow eyebrow-dark">{l(category.tagline)}</div>
          <h1 className={cn('display mt-3 leading-[0.95] text-white sm:text-[84px]', l(category.name).length > 12 ? 'text-[clamp(38px,12.4vw,50px)]' : 'text-[54px]')}>{l(category.name)}</h1>
          <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-paper/75 sm:mt-5 sm:max-w-md sm:text-[17px] xl:max-w-xl">{l(category.description)}</p>
          <div className="mt-6 flex flex-wrap gap-2 sm:mt-7">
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
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-3.5 py-1.5 text-[13px] font-bold text-on-brand">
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

/** Dark category banner for smart glasses (sold on request) — the same launch look as /syze-inteligjente. */
function SmartBanner({ category, products }: { category: Category; products: Product[] }) {
  const t = useDict(T);
  const ts = useDict(site);
  const tc = useDict(common);
  const l = useL();
  const lang = useLang();
  const onReq = products.length > 0 && products.every(priceOnRequest);
  const pill = 'inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3.5 py-1.5 text-[13px] font-semibold text-white/85 ring-1 ring-inset ring-white/12 backdrop-blur-md';
  return (
    <section className="relative isolate overflow-hidden bg-[#0d0d0d] text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ background: 'radial-gradient(ellipse 45% 70% at 78% 50%, rgb(255 255 255 / 0.09), transparent 75%)' }} />
      <div className="bg-grain pointer-events-none absolute inset-0 -z-10 opacity-40 mix-blend-overlay" />
      <div className="container-x grid items-center gap-8 pb-10 pt-7 sm:pb-12 sm:pt-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.62fr)] lg:gap-14">
        <div className="min-w-0 animate-fade-up">
          <Breadcrumbs tone="light" items={[{ label: ts('nav_products'), to: '/produktet' }, { label: l(category.name) }]} />
          <div className="relative mt-5 aspect-[2/1] overflow-hidden rounded-[20px] bg-[#111111] ring-1 ring-white/10 sm:hidden">
            <Img src={category.image} small eager alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_17%]" />
            <RenderChip tone="dark" className="absolute left-3 top-3" />
          </div>
          <div className="meta mt-7 inline-flex items-center gap-2.5 text-[#d4af37] sm:mt-10">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d4af37]" />
            {l(category.tagline)}
          </div>
          <h1 className="display mt-3 text-[44px] leading-[0.98] text-white sm:text-[68px]">{l(category.name)}</h1>
          <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-white/60 sm:text-[17px]">{l(category.description)}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className={pill}>
              <LayoutGrid className="h-3.5 w-3.5 text-[#d4af37]" /> {countLabel(t, lang, products.length)}
            </span>
            {onReq && (
              <span className={pill}>
                <Tag className="h-3.5 w-3.5 text-[#d4af37]" /> {tc('priceOnRequest')}
              </span>
            )}
            <span className={cn(pill, 'max-sm:hidden')}>
              <CalendarCheck className="h-3.5 w-3.5 text-[#d4af37]" /> {t('smartTry')}
            </span>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/syze-inteligjente"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#d4af37] px-5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#e3c766]"
            >
              {t('smartGuide')} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/rezervo?sherbimi=sv-smart"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.06] px-5 text-sm font-semibold text-white ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/[0.11]"
            >
              <CalendarCheck className="h-4 w-4 text-[#d4af37]" /> {t('smartBook')}
            </Link>
          </div>
        </div>
        <div className="relative hidden aspect-[4/3] overflow-hidden rounded-3xl bg-[#111111] ring-1 ring-white/10 sm:block">
          <Img src={category.image} eager alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
          <RenderChip tone="dark" className="absolute left-4 top-4" />
        </div>
      </div>
      <p className="container-x relative pb-5 text-[12px] leading-snug text-white/55">{t('smartNote')}</p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Calm header for the all-products / sale view                        */
/* ------------------------------------------------------------------ */
export function AllHeader({ products, categories, sale, onSale, params }: { products: Product[]; categories: Category[]; sale: boolean; onSale: SaleMap; params: URLSearchParams }) {
  const t = useDict(T);
  const ts = useDict(site);
  const l = useL();
  const lang = useLang();
  const reduced = useMemo(() => products.filter((p) => onSale.has(p.id)), [products, onSale]);
  const maxPct = maxSalePct(reduced, onSale);
  const inBag = reduced.some((p) => onSale.get(p.id)!.cart > 0);
  const shown = sale ? reduced : products;

  return (
    <section className="relative overflow-hidden border-b border-line bg-paper">
      <div className="bg-grain pointer-events-none absolute inset-0 opacity-70" />
      <div className="container-x relative py-7 sm:py-9">
        <Breadcrumbs items={sale ? [{ label: ts('nav_products'), to: '/produktet' }, { label: ts('sale') }] : [{ label: ts('nav_products') }]} />
        <div className="mt-5 grid gap-8 animate-fade-up sm:mt-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="eyebrow">{sale ? t('saleEyebrow') : t('catalog')}</div>
            <h1 className="display mt-3 text-[46px] leading-[1] text-ink sm:text-[68px]">
              <Accent text={sale ? t('saleTitle') : t('allTitle')} />
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-muted sm:text-[17px]">{sale ? (maxPct > 0 ? t(inBag ? 'saleSubtitleBag' : 'saleSubtitle', { pct: maxPct }) : t('saleSubtitleNone')) : t('allSubtitle')}</p>
          </div>
          {sale ? (
            maxPct > 0 && (
            <div className="hidden h-28 w-28 place-items-center rounded-full bg-brand-600 text-center text-on-brand lg:grid">
              <div>
                <div className="meta text-on-brand lg:text-[11px]">{t('upTo')}</div>
                <div className="display mt-0.5 text-[34px] leading-none">−{maxPct}%</div>
              </div>
            </div>
            )
          ) : (
            <dl className="hidden gap-10 lg:flex">
              {[
                [products.length, t('statProducts')],
                [categories.length, t('statCategories')],
                [reduced.length, t('statSale')],
              ]
                // "0 on sale" is not worth a headline
                .filter(([v]) => (v as number) > 0)
                .map(([v, label]) => (
                <div key={label as string} className="text-right">
                  <dt className="sr-only">{label}</dt>
                  <dd className="display text-[44px] leading-none text-ink">{v}</dd>
                  <dd className="meta mt-2">{label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {/* Category tiles */}
        <div className={cn('mt-8 hidden gap-3 sm:grid lg:gap-4', categories.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3', categories.length > 4 && 'lg:grid-cols-6')}>
          {categories.map((c, i) => {
            const n = shown.filter((p) => p.categoryId === c.id).length;
            return (
              <Link
                key={c.id}
                to={shopHref(c.slug, params)}
                className={cn('group relative block overflow-hidden rounded-[20px] bg-ink animate-fade-up lg:rounded-[24px]', categories.length > 4 ? 'aspect-[5/4]' : 'aspect-[16/9] lg:aspect-[3/2] xl:aspect-[16/9]', sale && n === 0 && 'opacity-50')}
                style={{ animationDelay: `${120 + i * 60}ms` }}
              >
                <Img src={c.image} small alt="" style={{ objectPosition: OWN[c.image]?.tile }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-105" />
                <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(17_17_17/.88),rgb(17_17_17/.6)_34%,transparent_66%)]" />
                <span className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink opacity-0 transition-all duration-300 group-hover:opacity-100">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
                <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                  <div className={cn('font-semibold leading-tight text-white', categories.length > 4 ? 'text-[15px]' : 'text-[17px]')}>{l(c.name)}</div>
                  <div className="mt-0.5 text-[12.5px] text-white/80">{sale ? t('saleCount', { n }) : countLabel(t, lang, n)}</div>
                </div>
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
      on ? 'border-ink bg-ink text-paper' : 'border-line bg-white text-ink-soft hover:border-ink/30 hover:text-ink',
    );

  return (
    <div className="border-b border-line bg-paper">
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
                <span className={cn('h-8 w-8 overflow-hidden rounded-full bg-ink', on && 'ring-2 ring-white/25')}>
                  <Img src={c.image} small alt="" style={{ objectPosition: OWN[c.image]?.tile }} className={cn('h-full w-full object-cover', c.image === SMART && 'origin-[50%_36%] scale-[1.35]')} />
                </span>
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
                  'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-[14px] font-semibold transition-all duration-200',
                  sale
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-white text-ink hover:border-ink/30',
                )}
              >
                <Percent className="h-4 w-4 text-brand-600" />
                {ts('sale')}
                <span className={cn('text-[12px] font-semibold tabular-nums', sale ? 'text-white/70' : 'text-muted')}>{saleN}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
