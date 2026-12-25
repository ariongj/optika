import { useLayoutEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { Link } from '@/lib/router-links';
import {
  ArrowRight, ArrowUpRight, Award, BadgeCheck, BadgePercent, CalendarCheck, Check, ChevronDown, Clock, Copy, CreditCard, Eye,
  FlaskConical, Gem, Gift, Glasses, HeartHandshake, Home as HomeIcon, Layers, Leaf, MapPin, Microscope, Package, Phone, RotateCcw,
  Ruler, ScanEye, ScanFace, ShieldCheck, Sparkles, Star, Stethoscope, Store, Sun, Timer, Truck, Users, Wrench,
} from 'lucide-react';
import type { HomeSection, Product } from '@/lib/types';
import { Accordion, Img } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/Button';
import { InstagramIcon } from '@/components/brand/Social';
import { ProductCard } from '@/site/components/ProductCard';
import { MeasureForm } from '@/site/components/MeasureForm';
import { PostCover } from '@/site/components/content/PostCard';
import { usePublishedPosts } from '@/site/components/content/posts';
import { copyCode } from '@/site/components/offers/parts';
import { BOOK_ID, CtaLink } from '@/site/components/utility/Booking';
import { pluralOne } from '@/site/components/utility/shared';
import { FaqAnswer, useExamPrice } from '@/site/components/booking/price';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { useDb } from '@/store/db';
import { useActiveProducts, useCategories, useSettings } from '@/store/hooks';
import { priceOnRequest } from '@/lib/pricing';
import { useOnSale } from '@/store/sale';
import type { SaleMap } from '@/lib/onSale';
import { date } from '@/lib/format';
import { cn, keepDash } from '@/lib/utils';
import { useNowAt } from '@/lib/useNowAt';
import { RenderChip, isRender } from '@/site/components/smart/render';
import { Arrows, BAND, Count, HomeHeading, Lines, MovingPicture, SEC, SNAP_ROW, useNear, useRow } from './parts';

type DataOf<T extends HomeSection['type']> = Extract<HomeSection, { type: T }>['data'];

const H = defineDict({
  me: {
    days: 'dana',
    hours: 'sati',
    minutes: 'min',
    seconds: 'sek',
    endsIn: 'Akcija ističe za',
    useCode: 'Kod za dodatni popust',
    copied: 'Kod je kopiran',
    copyFailed: 'Kopiranje nije uspelo — upišite kod sami',
    allProducts: 'Svi proizvodi',
    productsOne: '{n} proizvod',
    productsMany: '{n} proizvoda',
    tab_bestsellers: 'Najprodavanije',
    tab_sale: 'Na akciji',
    tab_new: 'Novo',
    tab_manual: 'Izdvojeno',
    allProjects: 'Ceo lookbook',
    readMore: 'Pročitaj',
    minRead: '{n} min čitanja',
    allPosts: 'Svi saveti',
    helpTitle: 'Niste pronašli odgovor?',
    helpText: 'Pozovite nas ili pošaljite poruku — odgovaramo istog dana.',
    follow: 'Zapratite nas',
    benefit2: 'Merenje PD-a i prilagođavanje besplatno',
    benefit3: 'Sočiva iz naše laboratorije za 2–7 radnih dana',
    learnMore: 'Sve usluge',
    serviceMore: 'Saznajte više',
  },
  sq: {
    days: 'ditë',
    hours: 'orë',
    minutes: 'min',
    seconds: 'sek',
    endsIn: 'Oferta përfundon për',
    useCode: 'Kodi për zbritje shtesë',
    copied: 'Kodi u kopjua',
    copyFailed: 'Kopjimi nuk funksionoi — shkruajeni kodin vetë',
    allProducts: 'Të gjitha produktet',
    productsOne: '{n} produkt',
    productsMany: '{n} produkte',
    tab_bestsellers: 'Më të shiturat',
    tab_sale: 'Në ofertë',
    tab_new: 'Të reja',
    tab_manual: 'Të veçuara',
    allProjects: 'I gjithë lookbook-u',
    readMore: 'Lexo',
    minRead: '{n} min lexim',
    allPosts: 'Të gjitha këshillat',
    helpTitle: 'Nuk e gjetët përgjigjen?',
    helpText: 'Na telefononi ose na shkruani — përgjigjemi të njëjtën ditë.',
    follow: 'Na ndiqni',
    benefit2: 'Matja e PD-së dhe përshtatja falas',
    benefit3: 'Lente nga laboratori ynë për 2–7 ditë pune',
    learnMore: 'Të gjitha shërbimet',
    serviceMore: 'Mësoni më shumë',
  },
  en: {
    days: 'days',
    hours: 'hrs',
    minutes: 'min',
    seconds: 'sec',
    endsIn: 'Sale ends in',
    useCode: 'Code for an extra discount',
    copied: 'Code copied',
    copyFailed: 'Copying did not work — please type the code in',
    allProducts: 'All products',
    productsOne: '{n} product',
    productsMany: '{n} products',
    tab_bestsellers: 'Bestsellers',
    tab_sale: 'On sale',
    tab_new: 'New in',
    tab_manual: 'Featured',
    allProjects: 'The full lookbook',
    readMore: 'Read',
    minRead: '{n} min read',
    allPosts: 'All advice',
    helpTitle: 'Didn’t find your answer?',
    helpText: 'Call us or send a message — we reply the same day.',
    follow: 'Follow us',
    benefit2: 'Free PD measurement and fitting',
    benefit3: 'Lenses from our own lab in 2–7 working days',
    learnMore: 'All services',
    serviceMore: 'Learn more',
  },
});

/**
 * Icons the CMS can pick for trust-strip items (by lucide name; keep in sync with the builder's TRUST_ICONS in
 * admin/components/builder/meta.ts). Unknown keys fall back to Sparkles.
 */
const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  Eye, ScanEye, ScanFace, Glasses, Sun, ShieldCheck, BadgeCheck, Truck, Package, FlaskConical, Microscope, Stethoscope, Clock, Timer,
  Sparkles, Award, Star, Gem, Phone, Wrench, Ruler, Store, MapPin, CalendarCheck, BadgePercent, Gift, RotateCcw, CreditCard,
  HeartHandshake, Users, Layers, Leaf, Home: HomeIcon,
};

/** The percentage a text names ("… deri −20% …"), or nothing. */
const percentIn = (...texts: string[]) => texts.join(' ').match(/[−–-]\s?\d{1,2}\s?%/)?.[0]?.replace(/^[–-]/, '−').replace(/\s/g, '') ?? '';

/**
 * Twelfths of the row for each item: up to four in a row, and never an empty place at the end (5 → 3 + 2, 7 → 4 + 3).
 */
function trustSpans(n: number): string[] {
  const out: string[] = [];
  while (out.length < n) {
    const left = n - out.length;
    const row = left === 5 || left === 6 ? 3 : Math.min(4, left);
    for (let k = 0; k < row; k++) out.push(['', 'lg:col-span-12', 'lg:col-span-6', 'lg:col-span-4', 'lg:col-span-3'][row]);
  }
  return out;
}

/* ------------------------------------------------------------------ */
export function TrustSection({ data, overlap }: { data: DataOf<'trust'>; overlap: boolean }) {
  const l = useL();
  const spans = trustSpans(data.items.length);
  return (
    <section className={cn('relative z-10 pb-3 lg:pb-6', overlap ? '-mt-[64px]' : 'pt-8 lg:pt-14')}>
      <div className="container-x">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-line shadow-card ring-1 ring-line sm:rounded-[24px] lg:grid-cols-12">
          {data.items.map((it, i) => {
            const Icon = ICONS[it.icon] ?? Sparkles;
            return (
              <div key={i} className={cn('flex flex-col gap-2.5 bg-white p-4 max-lg:odd:last:col-span-2 sm:flex-row sm:gap-4 sm:px-6 sm:py-5 lg:gap-3 lg:px-5', spans[i])}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sand text-ink sm:h-11 sm:w-11">
                  <Icon className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
                </span>
                <div>
                  <div className="text-[14px] font-bold leading-snug text-ink sm:text-[15px] lg:text-[14.5px]">{l(it.title)}</div>
                  <div className="mt-0.5 text-[12.5px] leading-snug text-muted sm:text-[13.5px]">{l(it.text)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/**
 * Where each tile goes when there are four. On a phone two columns whose tall and short tiles alternate; on a wide screen
 * one large picture, two small ones above each other and a tall one. The tiles stay in their order for the keyboard.
 */
const MOSAIC = [
  'col-start-1 row-[1/2] lg:row-[1/3]',
  'col-start-2 row-[1/3] lg:row-[1/2]',
  'col-start-1 row-[2/4] lg:col-start-3 lg:row-[1/3]',
  'col-start-2 row-[3/4] lg:row-[2/3]',
];

export function CategoriesSection({ data }: { data: DataOf<'categories'> }) {
  const l = useL();
  const lang = useLang();
  const h = useDict(H);
  const cats = useCategories();
  const products = useActiveProducts();
  const four = cats.length === 4;
  return (
    <section className={SEC}>
      <div className="container-x">
        <HomeHeading eyebrow={l(data.eyebrow)} title={l(data.title)} subtitle={l(data.subtitle)} link={{ to: '/produktet', label: h('allProducts') }} />
        <div
          className={cn(
            'mt-6 grid grid-cols-2 gap-3 lg:mt-11 lg:gap-5',
            four ? 'grid-rows-[188px_64px_188px] sm:grid-rows-[230px_90px_230px] lg:h-[clamp(540px,68vh,660px)] lg:grid-cols-[1.45fr_1fr_1.15fr] lg:grid-rows-2' : 'lg:grid-cols-3',
          )}
        >
          {cats.map((c, i) => {
            const n = products.filter((p) => p.categoryId === c.id).length;
            // the two large ones on a wide screen
            const large = four && (i === 0 || i === 2);
            const render = isRender(c.image);
            // the one without a tall photo: its words reach further up it
            const low = four && i === 3;
            return (
              <div key={c.id} className={four ? MOSAIC[i] : 'aspect-[4/5] max-lg:odd:last:col-span-2 max-lg:odd:last:aspect-[16/10]'}>
                <Link to={`/produktet/${c.slug}`} className="depth group relative block h-full overflow-hidden rounded-[20px] bg-ink sm:rounded-[24px]">
                  <MovingPicture src={c.image} alt={l(c.name)} className={cn('[transition-duration:.3s,1.2s,1.2s,.7s]! ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]', render ? 'object-[50%_27%] max-lg:animate-none!' : 'object-[50%_35%]')} />
                  <div
                    className={cn(
                      'absolute inset-0',
                      low ? 'bg-[linear-gradient(to_top,rgb(17_17_17/.92),rgb(17_17_17/.76)_62%,rgb(17_17_17/.1))]' : 'bg-[linear-gradient(to_top,rgb(17_17_17/.92),rgb(17_17_17/.62)_42%,transparent_80%)]',
                      low ? 'lg:bg-[linear-gradient(to_top,rgb(17_17_17/.9),rgb(17_17_17/.55)_45%,transparent_80%)]' : 'lg:bg-[linear-gradient(to_top,rgb(17_17_17/.9),rgb(17_17_17/.5)_26%,transparent_58%)]',
                    )}
                  />
                  {/* rendered picture (smart glasses) → an honest "3D render" chip */}
                  {render && <RenderChip tone="dark" className="absolute left-3 top-3 lg:left-auto lg:right-4 lg:top-4" />}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-3.5 sm:p-5 lg:p-6">
                    <div className="min-w-0">
                      <h3 className={cn('display leading-none text-white', 'text-[clamp(18px,6.2vw,25px)] sm:text-[34px]', large ? 'lg:text-[36px] xl:text-[46px]' : 'lg:text-[26px] xl:text-[34px]')}>{l(c.name)}</h3>
                      <p className="mt-1.5 text-[12.5px] leading-snug text-white/85 sm:text-[14px]">{l(c.tagline)}</p>
                      <p className="meta mt-1.5 text-white/80! sm:mt-2.5">{h(pluralOne(n, lang) ? 'productsOne' : 'productsMany', { n })}</p>
                    </div>
                    <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-ink transition-[rotate,background-color,color] duration-500 group-hover:-rotate-45 group-hover:bg-brand-600 group-hover:text-on-brand sm:grid">
                      <ArrowRight className="h-5 w-5" />
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
type FeatMode = DataOf<'featured'>['mode'];
const NONE: string[] = [];

function pickProducts(products: Product[], mode: FeatMode, ids: string[], onSale: SaleMap) {
  switch (mode) {
    case 'sale':
      return products.filter((p) => onSale.has(p.id)).sort((a, b) => b.sold - a.sold);
    case 'new':
      return [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'manual': {
      // the hand-picked products; without any, the ones marked "featured" (those without a price have their own page and spotlight)
      const chosen = ids.map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined);
      return chosen.length ? chosen : products.filter((p) => p.featured && !priceOnRequest(p));
    }
    default:
      return [...products].sort((a, b) => b.sold - a.sold);
  }
}

export function FeaturedSection({ data }: { data: DataOf<'featured'> }) {
  const l = useL();
  const h = useDict(H);
  const products = useActiveProducts();
  const onSale = useOnSale();
  const row = useRow();
  const [chosen, setMode] = useState<FeatMode>(data.mode);
  // with nothing on sale there is no such tab
  const mode: FeatMode = chosen === 'sale' && !onSale.size ? 'bestsellers' : chosen;
  const picked = data.mode === 'manual' ? data.productIds : NONE;
  const list = useMemo(() => pickProducts(products, mode, picked, onSale).slice(0, mode === 'manual' ? 20 : 10), [products, mode, picked, onSale]);
  const featured = data.mode === 'manual' || pickProducts(products, 'manual', NONE, onSale).length > 0;
  const tabs = (data.mode === 'manual' ? ['manual', 'bestsellers', 'sale', 'new'] : featured ? ['bestsellers', 'sale', 'new', 'manual'] : ['bestsellers', 'sale', 'new']).filter((m) => m !== 'sale' || onSale.size > 0) as FeatMode[];
  const choose = (m: FeatMode) => {
    setMode(m);
    row.ref.current?.scrollTo({ left: 0 });
  };
  return (
    <section className={SEC}>
      <div className="container-x">
        <div className="flex flex-col gap-x-10 gap-y-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="eyebrow">{l(data.eyebrow)}</div>
            <h2 className="display mt-2.5 text-[32px] leading-[1.06] sm:text-[44px] lg:mt-4 lg:text-[48px] lg:leading-[1.02] xl:text-[56px]">
              <Lines text={l(data.title)} />
            </h2>
          </div>
          <div className="flex min-w-0 items-center gap-5 lg:pb-1">
            {/* On a narrow phone the row scrolls sideways rather than breaking a label onto two lines. It runs to the
                screen's edge, so the tab that doesn't fit is seen cut off there: that is what says "there is more". */}
            <div className="no-scrollbar -mx-4 max-w-[calc(100%+2rem)] overflow-x-auto px-4 py-0.5 sm:mx-0 sm:max-w-full sm:px-px">
              <div className="flex w-max gap-1 rounded-full bg-white p-1 ring-1 ring-line">
                {tabs.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => choose(m)}
                    className={cn('min-h-11 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-semibold transition-colors sm:px-4', mode === m ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink')}
                  >
                    {h(`tab_${m}`)}
                  </button>
                ))}
              </div>
            </div>
            <Arrows by={row.by} />
          </div>
        </div>
        <div ref={row.ref} className={cn(SNAP_ROW, 'mt-5 pb-1 lg:mx-0 lg:mt-9 lg:gap-6 lg:px-0')}>
          {list.map((p) => (
            <div key={p.id} className="w-[58%] shrink-0 snap-start sm:w-[38%] lg:w-[calc((100%-72px)/4)]">
              <ProductCard product={p} inBag={mode === 'sale' ? onSale.get(p.id)?.cart : undefined} />
            </div>
          ))}
          {/* the end of the row leads on */}
          <Link to="/produktet" className="group/all flex aspect-[4/5] w-[44%] shrink-0 snap-start flex-col justify-between self-start rounded-[20px] bg-ink p-5 text-white sm:w-[30%] sm:rounded-[24px] lg:w-[calc((100%-72px)/4)] lg:p-7">
            <span className="display text-[24px] leading-[1.05] lg:text-[34px]">{h('allProducts')}</span>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink transition-[background-color,color,translate] duration-300 group-hover/all:translate-x-1.5 group-hover/all:bg-brand-600 group-hover/all:text-on-brand">
              <ArrowRight className="h-5 w-5" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/** What is left until the offer ends. It ticks only while it can be seen, and re-renders nothing but itself. */
function Countdown({ to }: { to: string }) {
  const h = useDict(H);
  const ref = useRef<HTMLDivElement>(null);
  const near = useNear(ref);
  const [now, setNow] = useState(() => Date.now());
  useLayoutEffect(() => {
    if (!near) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [near]);
  const left = Math.max(0, new Date(to).getTime() - now);
  const cells: [number, string][] = [
    [Math.floor(left / 86400000), h('days')],
    [Math.floor((left / 3600000) % 24), h('hours')],
    [Math.floor((left / 60000) % 60), h('minutes')],
    [Math.floor((left / 1000) % 60), h('seconds')],
  ];
  return (
    <div ref={ref} className="mt-6 lg:mt-8">
      <div className="meta">{h('endsIn')}</div>
      <div className="mt-2.5 flex items-start">
        {cells.map(([v, label], i) => (
          <div key={label} className={cn('min-w-[64px] pr-4 sm:pr-6', i > 0 && 'border-l border-ink/15 pl-4 sm:pl-6')}>
            <div className="display text-[38px] leading-none tabular-nums text-ink sm:text-[46px]">{String(v).padStart(2, '0')}</div>
            <div className="meta mt-1.5">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PromoSection({ data }: { data: DataOf<'promo'> }) {
  const l = useL();
  const h = useDict(H);
  const title = l(data.title);
  const pct = percentIn(title) ? '' : percentIn(l(data.eyebrow), l(data.text));
  const now = useNowAt([data.endsAt]);
  // the offer is over: the block goes with it, also on a page that is open at that moment
  if (data.endsAt && now >= new Date(data.endsAt).getTime()) return null;
  return (
    <section className={SEC}>
      {/* the picture runs off the right edge of a wide screen */}
      <div className="grid items-center gap-y-6 lg:min-h-[600px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-x-14">
        <div className="depth relative aspect-[16/11] overflow-hidden bg-sand max-lg:mx-4 max-lg:rounded-[20px] sm:max-lg:mx-6 sm:max-lg:rounded-[24px] lg:order-2 lg:aspect-auto lg:h-full lg:rounded-l-[32px]">
          <MovingPicture src={data.image} alt="" className="lg:object-[70%_50%]" />
          {pct && (
            <div className="absolute left-5 top-5 grid h-24 w-24 rotate-[-10deg] place-items-center rounded-full bg-brand-600 text-center text-on-brand sm:h-32 sm:w-32">
              <span className="display text-[32px] leading-none sm:text-[40px]">{pct}</span>
            </div>
          )}
        </div>
        <div className="px-4 sm:px-6 lg:py-8 lg:pl-[max(2rem,calc(50vw-660px+2rem))] lg:pr-0">
          <div className="eyebrow">{l(data.eyebrow)}</div>
          <h2 className="display mt-2.5 text-[clamp(50px,16vw,72px)] leading-[0.95] text-ink lg:mt-4 lg:text-[clamp(72px,7.4vw,116px)]">
            <Lines text={title} accentClassName="font-bold! text-brand-600" />
          </h2>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted sm:text-[16px] lg:mt-6">{keepDash(l(data.text))}</p>
          {data.endsAt && <Countdown to={data.endsAt} />}
          <div className="mt-6 flex flex-wrap items-center gap-3 lg:mt-8">
            {l(data.cta.label) && data.cta.href && (
              <CtaLink to={data.cta.href} variant="dark" size="lg" iconRight={<ArrowRight className="h-4 w-4" />} className="max-sm:w-full lg:max-xl:w-full">
                {l(data.cta.label)}
              </CtaLink>
            )}
            {data.code && (
              <button
                type="button"
                onClick={() => void copyCode(data.code, { copied: h('copied'), failed: h('copyFailed') })}
                className="group inline-flex h-13 max-w-full items-center justify-between gap-4 rounded-full border border-dashed border-ink/35 pl-6 pr-5 text-left text-ink transition-colors hover:border-ink max-sm:w-full lg:max-xl:w-full"
                title={h('useCode')}
              >
                <span className="min-w-0">
                  <span className="meta block text-[10.5px]! leading-tight tracking-[0.06em]!">{h('useCode')}</span>
                  <span className="block font-mono text-[14px] font-bold leading-tight tracking-wider">{data.code}</span>
                </span>
                <Copy className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-ink" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
export function ProcessSection({ data }: { data: DataOf<'process'> }) {
  const l = useL();
  return (
    <section className={cn('bg-sand/70', BAND)}>
      <div className="container-x">
        <HomeHeading eyebrow={l(data.eyebrow)} title={l(data.title)} />
        {/* the line above the step numbers sits beside the list (an <ol> may only hold <li>s) */}
        <div className="track relative mt-6 lg:mt-12">
          <div aria-hidden className="absolute inset-x-0 top-0 hidden h-px bg-ink/15 lg:block" />
          <div aria-hidden className="track-line absolute inset-x-0 top-[-1px] hidden h-[3px] rounded-full bg-brand-600 lg:block" />
          <ol className={cn(SNAP_ROW, 'lg:mx-0 lg:grid lg:snap-none lg:grid-cols-4 lg:gap-10 lg:overflow-visible lg:px-0')}>
            {data.steps.map((s, i) => (
              <li key={i} className="w-[76%] shrink-0 snap-start rounded-[20px] bg-white p-5 ring-1 ring-line sm:w-[44%] lg:w-auto lg:rounded-none lg:bg-transparent lg:p-0 lg:pt-8 lg:ring-0">
                <div aria-hidden className="display text-[48px] leading-none tracking-[-0.05em] text-ink lg:text-[64px]">
                  {i + 1}
                </div>
                <h3 className="mt-3 text-[18px] font-bold leading-snug text-ink lg:mt-5 lg:text-xl">{l(s.title)}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted lg:text-[15px]">{keepDash(l(s.text))}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/** Each homepage service links to its row on the services page (ids `sherbimi-1`…, see pages/Services). */
const serviceHref = (i: number) => `/sherbimet#sherbimi-${i + 1}`;
type Service = DataOf<'services'>['items'][number];

/** The pictures of the services above each other, the active one showing. The others are fetched as they come up. */
function ServicePicture({ items, active, className, small }: { items: Service[]; active: number; className: string; small?: boolean }) {
  const l = useL();
  const [seen, setSeen] = useState(() => new Set([active]));
  if (!seen.has(active)) setSeen(new Set([...seen, active]));
  return (
    <div className={cn('overflow-hidden bg-sand', className)}>
      {items.map((it, i) => seen.has(i) && <Img key={i} src={it.image} small={small} alt={l(it.title)} aria-hidden={i !== active} className={cn('absolute inset-0 h-full w-full object-cover [transition-duration:.35s,.5s,.5s,.5s]!', active === i ? 'scale-100 opacity-100!' : 'scale-[1.04] opacity-0!')} />)}
      <div className="absolute bottom-3 left-3 meta rounded-full bg-white px-3 py-1.5 tabular-nums text-ink! lg:bottom-5 lg:left-5">
        {String(active + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
      </div>
    </div>
  );
}

/** Phones and tablets: one picture and a list; a row opens with its text and the way to its page. */
function ServiceRows({ items }: { items: Service[] }) {
  const l = useL();
  const h = useDict(H);
  const [open, setOpen] = useState(0);
  const [shown, setShown] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const was = useRef<number[] | null>(null);
  const tops = () => [...(list.current?.children ?? [])].map((li) => (li as HTMLElement).offsetTop);
  const toggle = (i: number) => {
    was.current = tops();
    setOpen(open === i ? -1 : i);
    setShown(i);
  };
  // the rows are in their new places at once and slide there from the old ones (a transform, not an animated height)
  useLayoutEffect(() => {
    const before = was.current;
    was.current = null;
    if (!before || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const now = tops();
    [...(list.current?.children ?? [])].forEach((li, i) => {
      if (before[i] !== now[i]) li.animate([{ transform: `translateY(${before[i] - now[i]}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' });
    });
  }, [open]);
  return (
    <div className="mt-5 md:mt-8 md:grid md:grid-cols-2 md:items-start md:gap-8 lg:hidden">
      <ServicePicture items={items} active={shown} small className="relative aspect-[16/10] rounded-[20px] sm:rounded-[24px] md:sticky md:top-24 md:aspect-[4/5]" />
      <ul ref={list} className="mt-2 overflow-hidden md:mt-0">
        {items.map((it, i) => {
          const on = open === i;
          return (
            <li key={i} className="relative border-b border-line bg-paper">
              <h3>
                <button type="button" aria-expanded={on} onClick={() => toggle(i)} className="flex min-h-[54px] w-full items-center gap-3 py-2.5 text-left">
                  <span className={cn('w-7 shrink-0 font-mono text-[12px] tabular-nums', on ? 'text-brand-700' : 'text-muted')}>{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1 text-[17px] font-bold leading-snug tracking-[-0.02em] text-ink">{l(it.title)}</span>
                  <ChevronDown className={cn('h-5 w-5 shrink-0 text-ink transition-transform duration-300', on && 'rotate-180')} />
                </button>
              </h3>
              {on && (
                <div className="pb-3 pl-10 pr-2">
                  <p className="text-[14.5px] leading-relaxed text-muted">{keepDash(l(it.text))}</p>
                  <Link to={serviceHref(i)} className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-semibold text-ink">
                    {h('serviceMore')} <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ServicesSection({ data }: { data: DataOf<'services'> }) {
  const l = useL();
  const h = useDict(H);
  const [active, setActive] = useState(0);
  const items = data.items;
  return (
    <section className={SEC}>
      <div className="container-x">
        <HomeHeading eyebrow={l(data.eyebrow)} title={l(data.title)} subtitle={l(data.subtitle)} link={{ to: '/sherbimet', label: h('learnMore') }} />

        {/* Wide screens: pointing at a row brings its picture and text */}
        <div className="mt-11 hidden gap-16 lg:grid lg:grid-cols-[1.1fr_1fr]">
          <ul className="border-t border-line">
            {items.map((it, i) => (
              <li key={i}>
                <Link to={serviceHref(i)} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} className="group flex w-full items-start gap-6 border-b border-line py-[22px] text-left">
                  <span className={cn('mt-2.5 w-8 font-mono text-[13px] tabular-nums transition-colors', active === i ? 'text-brand-700' : 'text-muted')}>{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1">
                    <span className={cn('display block text-[25px] leading-[1.15] xl:text-[36px] xl:leading-[1.1] transition-colors duration-300', active === i ? 'text-ink' : 'text-ink/80')}>{l(it.title)}</span>
                    {active === i && <span className="mt-2 block max-w-[46ch] text-[15px] leading-relaxed text-muted">{keepDash(l(it.text))}</span>}
                  </span>
                  <ArrowUpRight className={cn('mt-2 h-7 w-7 transition-[color,rotate] duration-300', active === i ? 'rotate-45 text-brand-700' : 'text-ink/45')} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="relative">
            <ServicePicture items={items} active={active} className="sticky top-28 h-full max-h-[640px] rounded-[24px]" />
          </div>
        </div>

        <ServiceRows items={items} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/** The page's photo moment: a full-width row of large pictures, nearly a screen high. */
export function ProjectsSection({ data }: { data: DataOf<'projects'> }) {
  const l = useL();
  const h = useDict(H);
  const row = useRow();
  const all = useDb((s) => s.projects);
  const projects = useMemo(() => [...all].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 8), [all]);
  return (
    <section className={cn('relative bg-ink text-white', BAND)}>
      <div className="bg-grain pointer-events-none absolute inset-0" />
      <div className="container-x relative">
        <HomeHeading big eyebrow={l(data.eyebrow)} title={l(data.title)} subtitle={l(data.subtitle)} link={{ to: '/lookbook', label: h('allProjects') }} tone="light">
          <Arrows by={row.by} tone="light" />
        </HomeHeading>
      </div>
      <div ref={row.ref} className="no-scrollbar relative mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:mt-12 lg:scroll-px-[max(2rem,calc(50%-660px+2rem))] lg:gap-6 lg:px-[max(2rem,calc(50%-660px+2rem))]">
        {projects.map((p, i) => (
          <Link
            key={p.id}
            to={`/lookbook?p=${encodeURIComponent(p.id)}`}
            className={cn('pan group relative block aspect-[4/5] shrink-0 snap-start overflow-hidden rounded-[20px] bg-ink-soft sm:aspect-auto sm:h-[460px] sm:rounded-[24px] lg:h-[clamp(520px,76vh,780px)] lg:rounded-[32px]', i % 3 ? 'w-[82%] sm:w-[44%] lg:w-[40%]' : 'w-[82%] sm:w-[78%] lg:w-[80%]')}
          >
            <MovingPicture by="pan" src={p.image} alt={l(p.title)} className="object-[50%_28%] [transition-duration:.3s,1.2s,1.2s,.7s]! ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 via-40% to-transparent to-70%" />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 lg:p-10">
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((tg, k) => (
                  <span key={k} className="rounded-full bg-ink/45 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/20">
                    {l(tg)}
                  </span>
                ))}
              </div>
              <h3 className={cn('display mt-3 leading-[1.02] text-white', i % 3 ? 'text-[28px] lg:text-[38px]' : 'text-[28px] sm:text-[42px] lg:text-[64px]')}>{l(p.title)}</h3>
              <p className="mt-1.5 text-sm text-white/80 lg:mt-3 lg:text-base">{[p.location, p.year].filter(Boolean).join(' · ')}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/** The shop in numbers: the first one as large as the page has them, the workshop beside it. */
export function StatsSection({ data }: { data: DataOf<'stats'> }) {
  const l = useL();
  const [first, ...rest] = data.items;
  return (
    <section className={SEC}>
      <div className="grid items-center gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-x-16">
        <div className="depth relative aspect-[5/4] overflow-hidden bg-sand max-lg:mx-4 max-lg:rounded-[20px] sm:max-lg:mx-6 sm:max-lg:aspect-[2/1] sm:max-lg:rounded-[24px] lg:aspect-auto lg:h-[min(88vh,820px)] lg:min-h-[640px] lg:rounded-r-[32px]">
          <MovingPicture src={data.image} alt="" className="object-[50%_60%]" />
        </div>
        <div className="px-4 sm:px-6 lg:pl-0 lg:pr-[max(2rem,calc(50vw-660px+2rem))]">
          {first && (
            <div className="flex items-end gap-4 lg:gap-7">
              <div className="display -ml-[0.01em] shrink-0 text-[min(calc(150vw/var(--n)),200px)] leading-[0.8] tracking-[-0.07em] text-ink lg:text-[min(calc(46vw/var(--n)),360px)]" style={{ '--n': Math.max(2, first.value.length) } as CSSProperties}>
                <Count value={first.value} />
              </div>
              <p className="max-w-[12ch] pb-0.5 text-[17px] font-semibold leading-tight text-ink lg:pb-2 lg:text-[24px]">{l(first.label)}</p>
            </div>
          )}
          {l(data.quote) && <p className="display mt-6 max-w-[24ch] text-[24px] font-medium! leading-[1.2] text-ink sm:text-[28px] lg:mt-12 lg:text-[36px]">„{l(data.quote)}“</p>}
          {rest.length > 0 && (
            <div className={cn('mt-6 grid gap-x-4 gap-y-6 lg:mt-12 lg:gap-x-8', rest.length === 1 ? 'grid-cols-1' : rest.length === 2 || rest.length === 4 ? 'grid-cols-2' : 'grid-cols-3')}>
              {rest.map((s, i) => (
                <div key={i} className="border-t border-ink/20 pt-3 lg:pt-5">
                  <div className="display text-[44px] leading-none text-ink lg:text-[72px]">
                    <Count value={s.value} />
                  </div>
                  <p className="mt-2 text-[13px] leading-snug text-muted lg:text-[15px]">{l(s.label)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
export function BlogSection({ data }: { data: DataOf<'blog'> }) {
  const l = useL();
  const lang = useLang();
  const h = useDict(H);
  const posts = usePublishedPosts().slice(0, 3);
  if (!posts.length) return null;
  const three = posts.length === 3;
  return (
    <section className={cn('bg-sand/60', BAND)}>
      <div className="container-x">
        <HomeHeading eyebrow={l(data.eyebrow)} title={l(data.title)} link={{ to: '/keshilla', label: h('allPosts') }} />
        {/* a wide screen shows the newest one large and the next two beside it */}
        <div className={cn(SNAP_ROW, 'mt-6 lg:mx-0 lg:mt-11 lg:grid lg:snap-none lg:gap-x-10 lg:gap-y-8 lg:overflow-visible lg:px-0', three ? 'lg:grid-cols-[1.25fr_1fr] lg:grid-rows-2' : 'lg:grid-cols-2')}>
          {posts.map((p, i) => {
            const side = three && i > 0;
            return (
              <Link key={p.id} to={`/keshilla/${p.slug}`} className={cn('group block w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-auto', side ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-7' : three && 'lg:row-span-2')}>
                <div className={cn('aspect-[3/2] overflow-hidden rounded-[20px] bg-sand sm:rounded-[24px]', side ? 'lg:aspect-auto lg:h-full lg:min-h-[230px]' : 'lg:aspect-[16/10]')}>
                  <PostCover post={p} small={side} className="h-full w-full object-cover [transition-duration:.3s,1.2s,1.2s,.7s]! ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]" />
                </div>
                <div>
                  {/* beside a small picture: the subject on its own line, date and reading time together under it */}
                  <div className={cn('mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] font-medium text-muted', side && 'lg:mt-0 lg:flex-col lg:items-start lg:gap-y-2.5')}>
                    <span className="rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-ink ring-1 ring-line">{l(p.tag)}</span>
                    <span className="whitespace-nowrap">
                      {date(p.publishedAt, lang)} · {h('minRead', { n: p.readMinutes })}
                    </span>
                  </div>
                  <h3 className={cn('display mt-2.5 text-[23px] leading-[1.12] text-ink transition-colors group-hover:text-brand-700', side ? 'lg:text-[25px]' : 'lg:text-[40px]')}>{l(p.title)}</h3>
                  <p className={cn('mt-1.5 line-clamp-2 text-[14.5px] leading-relaxed text-muted', side ? '' : 'lg:mt-3 lg:max-w-[56ch] lg:text-[16px]')}>{l(p.excerpt)}</p>
                  <span className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                    {h('readMore')} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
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
export function FaqSection({ data }: { data: DataOf<'faq'> }) {
  const l = useL();
  const h = useDict(H);
  const t = useDict(site);
  const settings = useSettings();
  const phone = settings.phone.replace(/\s/g, '');
  return (
    <section className={SEC}>
      {/* on a phone the questions come first and the offer to help after them */}
      <div className="container-x grid gap-x-20 lg:grid-cols-[1fr_1.35fr] lg:grid-rows-[auto_1fr]">
        <HomeHeading eyebrow={l(data.eyebrow)} title={l(data.title)} />
        <Accordion defaultOpen={null} className="mt-5 lg:col-start-2 lg:row-[1/3] lg:mt-0 [&_button]:min-h-[54px] max-lg:[&_button]:py-3 max-lg:[&_button>span:first-child]:text-[16px]" items={data.items.map((it) => ({ title: l(it.q), content: <FaqAnswer text={l(it.a)} /> }))} />
        <div className="mt-5 self-start rounded-[20px] bg-white p-5 ring-1 ring-line sm:rounded-[24px] lg:mt-10 lg:max-w-[420px] lg:p-6">
          <h3 className="text-lg font-bold">{h('helpTitle')}</h3>
          <p className="mt-1 text-[14.5px] text-muted">{keepDash(h('helpText'))}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`tel:${phone}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper hover:bg-ink-soft">
              <Phone className="h-4 w-4" /> {settings.phone}
            </a>
            <ButtonLink to="/kontakt" variant="outline">
              {t('nav_contact')}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
export function InstagramSection({ data }: { data: DataOf<'instagram'> }) {
  const l = useL();
  const h = useDict(H);
  const settings = useSettings();
  const url = `https://www.instagram.com/${settings.instagram}/`;
  return (
    <section className={cn('overflow-x-clip', SEC)}>
      <div className="container-x grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 gap-y-2.5">
        <a href={url} target="_blank" rel="noreferrer" className="eyebrow col-span-2 -my-3 inline-flex min-h-11 items-center gap-2 justify-self-start">
          <InstagramIcon className="h-4 w-4" /> @{settings.instagram}
        </a>
        <h2 className="display min-w-0 text-[clamp(21px,7.2vw,28px)] leading-[1.06] sm:text-[44px] lg:text-[48px] xl:text-[56px]">
          <Lines text={l(data.title)} />
        </h2>
        <a href={url} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-ink-soft sm:px-5">
          <InstagramIcon className="h-4 w-4" /> {h('follow')}
        </a>
      </div>
      {/* a wide screen shows the pictures from edge to edge, drifting sideways with the page */}
      <div className="mt-5 px-4 sm:px-6 lg:mt-9 lg:px-0">
        <div className="strip grid grid-cols-3 gap-2 sm:gap-3 lg:flex lg:w-[108%] lg:gap-4 lg:pl-4 max-lg:animate-none!">
          {data.images.map((src, i) => (
            <a key={i} href={url} target="_blank" rel="noreferrer" aria-label={`Instagram @${settings.instagram} (${i + 1})`} className="group relative block aspect-square overflow-hidden rounded-2xl bg-sand lg:min-w-0 lg:flex-1 lg:rounded-3xl">
              <Img src={src} small alt="" className="h-full w-full object-cover duration-700 group-hover:scale-105" />
              <span className="absolute inset-0 grid place-items-center bg-ink/0 text-white opacity-0 transition group-hover:bg-ink/35 group-hover:opacity-100">
                <InstagramIcon className="h-7 w-7" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
export function CtaSection({ data }: { data: DataOf<'cta'> }) {
  const l = useL();
  const h = useDict(H);
  const exam = useExamPrice();
  return (
    <section id={BOOK_ID} className="scroll-mt-28 py-8 lg:pt-14">
      <div className="container-x">
        <div className="grid gap-2 rounded-[28px] bg-sand p-2 sm:gap-4 sm:rounded-[32px] sm:p-4 lg:grid-cols-[1fr_1.02fr]">
          <div className="depth relative min-h-[470px] overflow-hidden rounded-[20px] bg-ink">
            <MovingPicture src={data.image} alt="" />
            <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(17_17_17/.96),rgb(17_17_17/.86)_64%,rgb(17_17_17/.5)_84%,transparent)] xl:bg-[linear-gradient(to_top,rgb(17_17_17/.96),rgb(17_17_17/.8)_44%,rgb(17_17_17/.14)_74%,transparent)]" />
            <div className="relative flex h-full flex-col justify-end p-5 sm:p-10">
              <div className="eyebrow eyebrow-dark max-xl:text-white/90!">{l(data.eyebrow)}</div>
              <h2 className="display mt-2.5 text-[34px] leading-[1.02] text-white sm:text-5xl lg:text-[60px]">
                <Lines text={l(data.title)} accentClassName="text-brand-400!" />
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-paper/85 sm:text-[15.5px] lg:mt-4">{l(data.text)}</p>
              <ul className="mt-4 space-y-2 lg:mt-6 lg:space-y-2.5">
                {[exam('line'), h('benefit2'), h('benefit3')].map((b) => (
                  <li key={b} className="flex items-center gap-3 text-[14.5px] font-medium leading-snug text-white sm:text-[15px]">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-brand-400">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <MeasureForm type="measurement" className="rounded-[20px]! p-5! shadow-none ring-0! sm:p-8! lg:p-10!" />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/** Spotlight on a new range or page (smart glasses): a dark, wide "launch" card with the copy in the picture's dark side. */
export function SpotlightSection({ data }: { data: DataOf<'spotlight'> }) {
  const l = useL();
  const points = data.points.map((p) => l(p.text)).filter(Boolean);
  return (
    <section className={SEC}>
      <div className="container-x">
        <div className="depth on-dark relative isolate overflow-hidden rounded-[24px] bg-[#0d0d0d] text-white sm:rounded-[32px] lg:flex lg:min-h-[560px] lg:items-center">
          <div className="relative aspect-[3/2] overflow-hidden sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:aspect-auto lg:w-[72%] lg:max-xl:inset-y-[17%] lg:max-xl:[mask-image:linear-gradient(to_bottom,transparent,black_24%,black_78%,transparent)]">
            <MovingPicture src={data.image} alt="" className="object-[72%_50%] lg:object-[100%_50%]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d] to-transparent to-35% lg:bg-gradient-to-r lg:to-45%" />
          </div>
          {isRender(data.image) && <RenderChip tone="dark" className="absolute right-4 top-4 lg:right-7 lg:top-7" />}
          <div className="px-5 pb-6 sm:px-8 sm:pb-8 lg:w-[52%] lg:py-14 lg:pl-12 lg:pr-0 xl:w-[53%] xl:pl-16">
            <div className="eyebrow eyebrow-dark">{l(data.eyebrow)}</div>
            <h2 className="display mt-3 text-[31px] leading-[1.03] text-white sm:text-[46px] lg:mt-5 lg:text-[44px] xl:text-[50px] min-[1400px]:text-[56px]">
              <Lines text={l(data.title)} accentClassName="text-brand-400!" />
            </h2>
            {l(data.text) && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/75 sm:text-[16.5px] lg:mt-6 xl:max-w-[500px]">{keepDash(l(data.text))}</p>}
            {points.length > 0 && (
              <ul className="mt-4 flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:flex-wrap lg:mt-6">
                {points.map((pt) => (
                  <li key={pt} className="flex items-center gap-2.5 text-[14px] font-medium leading-snug text-white/90">
                    <Check className="h-4 w-4 shrink-0 text-[#d4af37]" />
                    {pt}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-2.5 lg:mt-9 lg:gap-3">
              {data.primary.href && l(data.primary.label) && (
                <CtaLink
                  to={data.primary.href}
                  variant="ghost"
                  size="lg"
                  iconRight={<ArrowRight className="h-4 w-4 max-[359px]:hidden" />}
                  className="bg-[#d4af37]! text-[#111111]! hover:bg-[#e3c766]! max-[359px]:px-4 max-[359px]:text-[14px]"
                >
                  {l(data.primary.label)}
                </CtaLink>
              )}
              {data.secondary.href && l(data.secondary.label) && (
                <CtaLink to={data.secondary.href} variant="outlineLight" size="lg" icon={<CalendarCheck className="h-4 w-4 text-[#d4af37]" />} className="border-white/30!">
                  {l(data.secondary.label)}
                </CtaLink>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
