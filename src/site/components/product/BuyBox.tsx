import { useState, type Ref } from 'react';
import { Link } from '@/lib/router-links';
import { toast } from 'sonner';
import { AnimatePresence, motion } from '@/lib/motion';
import {
  ArrowRight, CalendarCheck, Check, Clock, Eye, FileText, FlaskConical, Heart, Phone, ScanFace, Send, Share2, ShieldCheck, ShieldPlus, ShoppingBag, Smartphone, Truck, Wrench,
} from 'lucide-react';
import type { Category } from '@/lib/types';
import { WhatsAppIcon } from '@/components/brand/Social';
import { ProductBadges } from '@/site/components/ProductCard';
import { Price } from '@/site/components/Price';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { useUi } from '@/store/ui';
import { useFreeShippingFrom, useSettings } from '@/store/hooks';
import { basePrice, priceOnRequest } from '@/lib/pricing';
import { isTracked, sellableStock } from '@/lib/inventory';
import { daysText, money, num, perUnit, unitLabel, waDigits, yearsText } from '@/lib/format';
import { cn, round2 } from '@/lib/utils';
import { PD, eur, packWord } from './dict';
import { OptionPicker } from './OptionPicker';
import { QuantityPicker } from './QuantityPicker';
import { LENS_DAYS, isFrame, isLensPackage, labDays, needsRx, tryOnPath } from './optical';
import { useTweenedNumber, type Configurator } from './useConfigurator';

export function BuyBox({
  cfg,
  category,
  onAdd,
  onQuote,
  onBook,
  ctaRef,
}: {
  cfg: Configurator;
  category?: Category;
  onAdd: () => void;
  onQuote: () => void;
  /** Opens the eye-exam booking modal */
  onBook: () => void;
  ctaRef?: Ref<HTMLDivElement>;
}) {
  const t = useDict(PD);
  const l = useL();
  const p = cfg.product;

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: l(p.name), url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(t('linkCopied'));
      }
    } catch {
      /* dismissed or blocked — nothing to do */
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        {category ? (
          <Link to={`/produktet/${category.slug}`} className="eyebrow hover:text-brand-800">
            {l(category.name)}
          </Link>
        ) : (
          <span />
        )}
        <button type="button" onClick={share} className="-mr-2 inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-muted pointer-fine:min-h-0 transition-colors hover:bg-ink/[0.05] hover:text-ink">
          <Share2 className="h-3.5 w-3.5" /> {t('share')}
        </button>
      </div>
      <h1 className="display mt-3 text-[34px] leading-[1.04] text-ink sm:text-[42px] xl:text-[46px]">{l(p.name)}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <ProductBadges product={p} />
        <span className="text-[12.5px] font-medium text-muted">
          {t('sku')}: <span className="font-semibold tabular-nums text-ink-soft">{p.sku}</span>
        </span>
      </div>

      <PriceBlock cfg={cfg} />

      {l(p.short) && <p className="mt-5 text-[15.5px] leading-relaxed text-ink-soft">{l(p.short)}</p>}
      <StockLine cfg={cfg} />

      <div className="my-7 h-px bg-line" />

      {priceOnRequest(p) ? (
        <SmartPanel cfg={cfg} onRequest={onQuote} ctaRef={ctaRef} />
      ) : p.quoteOnly ? (
        <QuotePanel cfg={cfg} onQuote={onQuote} ctaRef={ctaRef} />
      ) : (
        <div className="space-y-6">
          <OptionPicker options={p.options} variants={p.variants} value={cfg.options} onChange={cfg.setOption} />
          <RxNote cfg={cfg} onBook={onBook} />
          <QuantityPicker cfg={cfg} />
          {cfg.canInstall && <CareCard cfg={cfg} />}
          <Summary cfg={cfg} onAdd={onAdd} ctaRef={ctaRef} />
        </div>
      )}

      <HelpLine />
      {priceOnRequest(p) ? <SmartTrustRow /> : <TrustRow warrantyYears={p.warrantyYears} onBook={onBook} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
function PriceBlock({ cfg }: { cfg: Configurator }) {
  const t = useDict(PD);
  const lang = useLang();
  const p = cfg.product;
  const price = useTweenedNumber(cfg.unitPrice, 0.45);
  const sale = cfg.regularUnitPrice > cfg.unitPrice;
  const perPack = p.unit === 'm2' && p.packSize ? round2(cfg.unitPrice * p.packSize) : 0;

  if (priceOnRequest(p)) {
    return (
      <div className="mt-6">
        <div className="text-[12px] font-mono font-medium uppercase tracking-[0.08em] text-brand-700">{t('sg_eyebrow')}</div>
        <Price product={p} size="xl" className="mt-2" />
        <div className="mt-2 text-[12.5px] text-muted">{t('sg_priceNote')}</div>
      </div>
    );
  }

  if (p.quoteOnly) {
    return (
      <div className="mt-6">
        <div className="text-[12px] font-mono font-medium uppercase tracking-[0.08em] text-brand-700">{t('quoteOnly')}</div>
        <Price product={p} size="xl" className="mt-2" />
        <div className="mt-2 text-[12.5px] text-muted">{t('vatIncl')}</div>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span className={cn('text-[34px] font-bold leading-none tracking-tight tabular-nums', sale ? 'text-brand-700' : 'text-ink')}>{eur(price, lang, cfg.unitPrice)}</span>
        {p.unit !== 'kom' && <span className="text-[14px] font-medium text-muted">{perUnit(p.unit, lang)}</span>}
        {sale && <span className="text-[15px] font-medium text-muted line-through tabular-nums">{money(cfg.regularUnitPrice, lang, { decimals: cfg.regularUnitPrice % 1 !== 0 })}</span>}
        {sale && (
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[12px] font-bold text-brand-700">
            {t('save', { amount: money(round2(cfg.regularUnitPrice - cfg.unitPrice), lang) })}
            {p.unit === 'm2' ? ` ${perUnit('m2', lang)}` : ''}
          </span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-1.5 text-[12.5px] text-muted">
        <span>{t('vatIncl')}</span>
        {perPack > 0 && <span>· {t('perPack', { price: money(perPack, lang), size: num(p.packSize!, lang), unit: unitLabel('m2', lang) })}</span>}
      </div>
      {p.unit === 'set' && <p className="mt-1 text-[12.5px] text-muted">{t('pairNote')}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
function StockLine({ cfg }: { cfg: Configurator }) {
  const t = useDict(PD);
  const lang = useLang();
  const p = cfg.product;
  const days = p.leadDays ?? 0;
  const stock = sellableStock(p);
  const toOrder = !isTracked(p) || stock <= 0;
  const low = !toOrder && stock <= 5;
  // with prescription lenses the lab's time counts, not the frame's way to the door (the same words as in RxNote)
  const lab = needsRx(p, cfg.options) ? (LENS_DAYS[cfg.options.lenses ?? ''] ?? '2–7') : undefined;
  if (priceOnRequest(p))
    return (
      <div className="mt-5 flex items-center gap-2 text-[13.5px] font-semibold text-brand-700">
        <CalendarCheck className="h-4 w-4 shrink-0" />
        {t('sg_stock')}
      </div>
    );
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13.5px] font-semibold">
      {toOrder ? (
        <span className="inline-flex items-center gap-2 text-brand-700">
          <FlaskConical className="h-4 w-4" />
          {isLensPackage(p) ? t('lensDays', { days: daysText(labDays(p), lang, true) }) : t('madeToOrder', { days: daysText(days, lang, true) })}
        </span>
      ) : (
        <>
          <span className={cn('inline-flex items-center gap-2', low ? 'text-amber-700' : 'text-emerald-700')}>
            <span className="relative flex h-2.5 w-2.5">
              <span className={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', low ? 'bg-amber-400' : 'bg-emerald-400')} />
              <span className={cn('relative inline-flex h-2.5 w-2.5 rounded-full', low ? 'bg-amber-500' : 'bg-emerald-500')} />
            </span>
            {low ? t('lowStock', { n: stock }) : t('inStock')}
          </span>
          {(lab || days > 0) && (
            <span className="inline-flex items-center gap-1.5 font-medium text-muted">
              {lab ? <FlaskConical className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
              {lab ? t('rxDays', { days: daysText(lab, lang, true) }) : t('delivery', { days: daysText(days, lang) })}
            </span>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** Prescription lens chosen → how the prescription reaches us, plus a shortcut to book an eye exam. */
function RxNote({ cfg, onBook }: { cfg: Configurator; onBook: () => void }) {
  const t = useDict(PD);
  const lang = useLang();
  const ts = useDict(site);
  const p = cfg.product;
  const show = needsRx(p, cfg.options);
  const days = LENS_DAYS[cfg.options.lenses ?? ''] ?? (isLensPackage(p) ? labDays(p) : '2–7');
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <div className="flex gap-3.5 rounded-2xl bg-sand/70 p-4 ring-1 ring-inset ring-line sm:p-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-brand-600 ring-1 ring-line">
              <FileText className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="text-[14.5px] font-bold text-ink">{t('rxTitle')}</span>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-700">
                  <Clock className="h-3.5 w-3.5" /> {t('rxDays', { days: daysText(days, lang, true) })}
                </span>
              </div>
              <p className="mt-1 text-[13px] leading-snug text-ink-soft">{t('rxText')}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  onClick={onBook}
                  className="inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-[13px] font-semibold text-paper transition-colors hover:bg-ink-soft"
                >
                  <CalendarCheck className="h-4 w-4" /> {t('rxBook')}
                </button>
                <Link to="/faqe/receta-dhe-pd" className="link-u text-[12.5px] font-semibold text-ink-soft hover:text-ink">
                  {t('rxLink')}
                </Link>
                <Link to="/matja-pd" className="link-u text-[12.5px] font-semibold text-ink-soft hover:text-ink">
                  {ts('nav_pd')}
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/** Care+ — 12-month breakage cover + free adjustments, priced per frame (stored in the `installation` add-on). */
function CareCard({ cfg }: { cfg: Configurator }) {
  const t = useDict(PD);
  const lang = useLang();
  const p = cfg.product;
  const price = p.installation!.price;
  const on = cfg.installation;
  return (
    <label
      className={cn(
        'relative flex cursor-pointer gap-3.5 rounded-2xl border p-4 transition-all duration-300 select-none sm:p-5',
        on ? 'border-brand-600 bg-brand-50/70 shadow-[0_0_0_1px_var(--color-brand-600)]' : 'border-line bg-white hover:border-ink/25',
      )}
    >
      <input type="checkbox" className="peer sr-only" checked={on} onChange={(e) => cfg.setInstallation(e.target.checked)} />
      <span
        aria-hidden
        className={cn(
          'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-brand-600/20',
          on ? 'border-ink bg-ink text-paper' : 'border-ink/25 bg-white',
        )}
      >
        <Check className={cn('h-3.5 w-3.5 transition-transform', on ? 'scale-100' : 'scale-0')} strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span className="inline-flex items-center gap-2 text-[15px] font-bold text-ink">
            <ShieldPlus className="h-4 w-4 text-brand-600" />
            {t('careTitle')}
          </span>
          <span className="text-[13.5px] font-semibold tabular-nums text-ink">
            +{money(price, lang, { decimals: price % 1 !== 0 })} <span className="font-medium text-muted">{p.unit === 'm2' ? perUnit('m2', lang) : t('carePer')}</span>
          </span>
        </span>
        <span className="mt-1 block text-[13px] leading-snug text-muted">{t('careLong')}</span>
        <span className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
            <Wrench className="h-3.5 w-3.5" /> {t('careNote')}
          </span>
          <AnimatePresence>
            {on && (
              <motion.span initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} className="text-[13.5px] font-bold tabular-nums text-brand-700">
                {p.unit === 'm2' ? `${num(cfg.units, lang)} ${unitLabel('m2', lang)} · ` : cfg.qty > 1 ? `${cfg.qty} × ` : ''}+{eur(cfg.installationTotal, lang)}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </span>
    </label>
  );
}

/* ------------------------------------------------------------------ */
function Summary({ cfg, onAdd, ctaRef }: { cfg: Configurator; onAdd: () => void; ctaRef?: Ref<HTMLDivElement> }) {
  const t = useDict(PD);
  const lang = useLang();
  const p = cfg.product;
  const total = useTweenedNumber(cfg.total);
  const [justAdded, setJustAdded] = useState(false);

  const qtyText =
    p.unit === 'm2' && p.packSize
      ? `${cfg.qty} ${packWord(cfg.qty, lang, t('pack_one'), t('pack_many'))} · ${num(cfg.units, lang)} ${unitLabel('m2', lang)} × ${eur(cfg.unitPrice, lang)}`
      : `${num(cfg.qty, lang)} ${unitLabel(p.unit, lang)} × ${eur(cfg.unitPrice, lang)}`;

  const add = () => {
    onAdd();
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="rounded-3xl bg-ink p-5 text-paper shadow-[0_30px_60px_-30px_rgba(17,17,17,0.55)] sm:p-6">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-paper/55">{t('total')}</div>
          <div className="mt-1.5 text-[13px] leading-snug text-paper/70">
            <div className="tabular-nums">{qtyText}</div>
            <AnimatePresence initial={false}>
              {cfg.installation && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden tabular-nums">
                  + {t('installation')} {eur(cfg.installationTotal, lang)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className="shrink-0 text-right text-[30px] font-bold leading-none tracking-tight tabular-nums sm:text-[34px]">{eur(total, lang, cfg.total)}</div>
      </div>
      <div ref={ctaRef} className="mt-5 flex gap-2.5">
        <button
          type="button"
          onClick={add}
          disabled={cfg.notSold}
          className="relative inline-flex h-14 flex-1 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full bg-brand-600 px-3 text-[14px] font-bold text-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] transition-[background,transform] duration-200 enabled:hover:bg-brand-500 enabled:active:scale-[0.98] disabled:bg-white/15 disabled:text-paper/70 min-[360px]:gap-2.5 min-[360px]:px-6 min-[360px]:text-[15.5px]"
        >
          <AnimatePresence mode="wait" initial={false}>
            {justAdded ? (
              <motion.span key="ok" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} className="inline-flex items-center gap-2.5">
                <Check className="h-5 w-5" strokeWidth={2.6} /> {t('addedShort')}
              </motion.span>
            ) : (
              <motion.span key="add" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} className="inline-flex items-center gap-2.5">
                {cfg.notSold ? t('optOff') : <><ShoppingBag className="h-5 w-5" /> {t('addToCart')}</>}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
        <WishButton productId={p.id} />
      </div>
      {cfg.notSold && <p role="status" className="mt-3 text-[13px] leading-snug text-paper/75">{t('comboOff')}</p>}
      {isFrame(p) && (
        <Link
          to={tryOnPath(p.slug)}
          title={t('tryOnHint')}
          className="group mt-3 flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white/15 px-5 py-2 text-[14px] font-semibold text-paper/90 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
        >
          <ScanFace className="h-[18px] w-[18px] text-brand-400 transition-transform group-hover:scale-110" />
          {t('tryOn')}
        </Link>
      )}
    </div>
  );
}

export function WishButton({ productId, tone = 'dark', className }: { productId: string; tone?: 'dark' | 'light'; className?: string }) {
  const t = useDict(PD);
  const wish = useUi((s) => s.wishlist.includes(productId));
  const toggle = useUi((s) => s.toggleWishlist);
  return (
    <button
      type="button"
      onClick={() => {
        toggle(productId);
        toast(wish ? t('wishRemoved') : t('wishAdded'), { icon: <Heart className="h-4 w-4 fill-brand-600 text-brand-600" /> });
      }}
      aria-pressed={wish}
      aria-label={wish ? t('wishRemove') : t('wishAdd')}
      title={wish ? t('wishRemove') : t('wishAdd')}
      className={cn(
        'grid h-14 w-14 shrink-0 place-items-center rounded-full transition-all duration-200 active:scale-95',
        tone === 'dark' ? 'bg-white/10 text-white hover:bg-white/20' : 'border border-line bg-white text-ink hover:border-ink/30',
        wish && (tone === 'dark' ? 'bg-white text-brand-700 hover:bg-white' : 'border-brand-200 bg-brand-50 text-brand-700'),
        className,
      )}
    >
      <motion.span key={String(wish)} initial={{ scale: wish ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>
        <Heart className={cn('h-5 w-5', wish && 'fill-current')} />
      </motion.span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
function QuotePanel({ cfg, onQuote, ctaRef }: { cfg: Configurator; onQuote: () => void; ctaRef?: Ref<HTMLDivElement> }) {
  const t = useDict(PD);
  const lang = useLang();
  const settings = useSettings();
  const p = cfg.product;
  const steps = [t('quoteStep1'), t('quoteStep2'), t('quoteStep3')];
  return (
    <div className="space-y-6">
      <OptionPicker options={p.options} variants={p.variants} value={cfg.options} onChange={cfg.setOption} />
      <div className="rounded-3xl bg-ink p-5 text-paper shadow-[0_30px_60px_-30px_rgba(17,17,17,0.55)] sm:p-6">
        <div className="text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-brand-400">{t('quoteFrom', { price: money(basePrice(p), lang, { decimals: false }) })}</div>
        <p className="mt-2.5 text-[14px] leading-relaxed text-paper/75">{t('quoteLead')}</p>
        <ol className="mt-5 space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-3 text-[14px] font-semibold">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-[12px] font-bold tabular-nums text-brand-400">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <div ref={ctaRef} className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={onQuote}
            className="inline-flex h-14 flex-1 items-center justify-center gap-2.5 rounded-full bg-brand-600 px-6 text-[15.5px] font-bold text-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] transition-[background,transform] duration-200 hover:bg-brand-500 active:scale-[0.98]"
          >
            <FileText className="h-5 w-5" /> {t('quoteTitle')}
          </button>
          <WishButton productId={p.id} />
        </div>
        <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 text-[14px] font-semibold text-paper/90 transition-colors hover:bg-white/10">
          <Phone className="h-4 w-4" /> {settings.phone}
        </a>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** Smart glasses (no online price): options as a preference, then "request availability" + "book a try-on". */
function SmartPanel({ cfg, onRequest, ctaRef }: { cfg: Configurator; onRequest: () => void; ctaRef?: Ref<HTMLDivElement> }) {
  const t = useDict(PD);
  const p = cfg.product;
  const steps = [t('sg_step1'), t('sg_step2'), t('sg_step3')];
  return (
    <div className="space-y-6">
      <OptionPicker options={p.options} variants={p.variants} value={cfg.options} onChange={cfg.setOption} onRequest />
      <div className="rounded-3xl bg-ink p-5 text-paper shadow-[0_30px_60px_-30px_rgba(17,17,17,0.55)] sm:p-6">
        <div className="text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-brand-400">{t('sg_eyebrow')}</div>
        <p className="mt-2.5 text-[14px] leading-relaxed text-paper/75">{t('sg_lead')}</p>
        <ol className="mt-5 space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-3 text-[14px] font-semibold">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-[12px] font-bold tabular-nums text-brand-400">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        <div ref={ctaRef} className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={onRequest}
            className="inline-flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-brand-600 px-4 text-[14px] font-bold text-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] transition-[background,transform] duration-200 hover:bg-brand-500 active:scale-[0.98] sm:gap-2.5 sm:px-6 sm:text-[15.5px]"
          >
            {/* the narrowest phones get the short wording, so the label is never cut */}
            <Send className="hidden h-5 w-5 shrink-0 min-[380px]:block" /> <span className="truncate min-[350px]:hidden">{t('sg_requestShort')}</span>
            <span className="truncate max-[349px]:hidden">{t('sg_request')}</span>
          </button>
          <WishButton productId={p.id} />
        </div>
        <Link
          to="/rezervo?sherbimi=sv-smart"
          className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/15 px-5 py-2 text-center text-[14px] font-semibold text-paper/90 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
        >
          <CalendarCheck className="h-4 w-4 shrink-0 text-brand-400" /> {t('sg_book')}
        </Link>
        <Link to="/syze-inteligjente" className="group mt-4 flex min-h-10 items-center justify-center gap-1.5 text-[13px] font-semibold text-paper/70 hover:text-white">
          {t('sg_guide')} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}

function SmartTrustRow() {
  const t = useDict(PD);
  const items = [
    { icon: CalendarCheck, title: t('sg_trust_try'), text: t('sg_trust_tryText'), to: '/rezervo?sherbimi=sv-smart' },
    { icon: FlaskConical, title: t('sg_trust_lab'), text: t('sg_trust_labText'), to: '/optical-lab' },
    { icon: Smartphone, title: t('sg_trust_setup'), text: t('sg_trust_setupText') },
    { icon: Wrench, title: t('sg_trust_service'), text: t('sg_trust_serviceText') },
  ];
  return (
    <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line">
      {items.map(({ icon: Icon, title, text, to }) => {
        const inner = (
          <>
            <Icon className="h-5 w-5 shrink-0 text-brand-600" />
            <span className="min-w-0">
              <span className="block text-[13px] font-bold leading-tight text-ink">{title}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-muted">{text}</span>
            </span>
          </>
        );
        const cls = 'flex items-start gap-3 bg-white p-3.5 text-left sm:p-4';
        return to ? (
          <Link key={title} to={to} className={cn(cls, 'transition-colors hover:bg-paper')}>
            {inner}
          </Link>
        ) : (
          <div key={title} className={cls}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
function HelpLine() {
  const t = useDict(PD);
  const settings = useSettings();
  const wa = waDigits(settings.whatsapp);
  return (
    <div className="mt-5 flex items-center justify-between gap-3 px-1">
      <span className="min-w-0 text-[13px] leading-snug">
        <span className="block font-bold text-ink">{t('help')}</span>
        <span className="block text-muted">{t('helpText')}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2 text-[13px]">
        <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 font-semibold text-ink transition-colors hover:border-ink/30">
          <Phone className="h-3.5 w-3.5" /> {settings.phone}
        </a>
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="grid h-9 w-9 place-items-center rounded-full bg-[#25d366] text-white transition-transform hover:scale-105">
            <WhatsAppIcon className="h-[18px] w-[18px]" />
          </a>
        )}
      </span>
    </div>
  );
}

function TrustRow({ warrantyYears, onBook }: { warrantyYears?: number; onBook: () => void }) {
  const t = useDict(PD);
  const lang = useLang();
  const freeFrom = useFreeShippingFrom();
  const items: { icon: typeof Eye; title: string; text: string; onClick?: () => void }[] = [
    { icon: Eye, title: t('trust_exam'), text: t('trust_examText'), onClick: onBook },
    ...(warrantyYears ? [{ icon: ShieldCheck, title: t('trust_warranty', { n: warrantyYears, years: yearsText(warrantyYears, lang) }), text: t('trust_warrantyText') }] : []),
    // "free from …" only while a free-shipping rule is live
    { icon: Truck, title: t('trust_delivery'), text: freeFrom != null ? t('trust_deliveryText', { amount: money(freeFrom, lang, { decimals: false }) }) : t('trust_deliveryPlain') },
    { icon: Wrench, title: t('trust_fit'), text: t('trust_fitText') },
  ];
  return (
    <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line">
      {items.map((it, i) => {
        const Icon = it.icon;
        const inner = (
          <>
            <Icon className="h-5 w-5 shrink-0 text-brand-600" />
            <span className="min-w-0">
              <span className="block text-[13px] font-bold leading-tight text-ink">{it.title}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-muted">{it.text}</span>
            </span>
          </>
        );
        const cls = cn('flex items-start gap-3 bg-white p-3.5 text-left sm:p-4', items.length % 2 === 1 && i === items.length - 1 && 'col-span-2');
        return it.onClick ? (
          <button key={i} type="button" onClick={it.onClick} className={cn(cls, 'transition-colors hover:bg-paper')}>
            {inner}
          </button>
        ) : (
          <div key={i} className={cls}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
