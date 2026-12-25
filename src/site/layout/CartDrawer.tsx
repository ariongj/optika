import { useNavigate } from 'react-router';
import { Link } from '@/lib/router-links';
import { Check, ShoppingBag, Trash2, Truck, ShieldPlus, ArrowRight, FileText } from 'lucide-react';
import { motion, useReducedMotion } from '@/lib/motion';
import { Drawer } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { EmptyState, Img, QtyStepper } from '@/components/ui/misc';
import { Switch } from '@/components/ui/Field';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { useUi } from '@/store/ui';
import { useCart, useSettings } from '@/store/hooks';
import { money, num, unitLabel } from '@/lib/format';
import type { PricedLine } from '@/lib/pricing';
import { cn } from '@/lib/utils';
import { LineDiscounts } from '@/site/components/checkout/parts';
import { ProductName } from '@/site/components/ProductName';
import { needsRx } from '@/site/components/product/optical';
import { maxOrderQty } from '@/lib/inventory';

const D = defineDict({
  me: { carePer: '/ okvir', careHint: '12 meseci zaštite od loma i besplatna podešavanja', rxNote: 'Recept potvrđujemo nakon narudžbe', qty: 'Količina' },
  sq: { carePer: '/ kornizë', careHint: '12 muaj mbrojtje nga thyerja dhe rregullime falas', rxNote: 'Recetën e konfirmojmë pas porosisë', qty: 'Sasia' },
  en: { carePer: '/ frame', careHint: '12-month breakage cover and free adjustments', rxNote: 'We confirm your prescription after you order', qty: 'Quantity' },
});

function Tick() {
  return (
    <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-white">
      <Check className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

/** `slim`: one line of 40 px, for the window of the bag. */
export function FreeShippingBar({ remaining, threshold, reason, slim, className }: { remaining: number; threshold: number | null; reason: string | null; slim?: boolean; className?: string }) {
  const t = useDict(site);
  const lang = useLang();
  // no live free-shipping rule (paused or deleted in the CMS) and no other reason: nothing to promise
  if (threshold == null && !reason) return null;
  const reached = !!reason || !threshold || remaining <= 0;
  const part = reached ? 1 : Math.min(1, (threshold - remaining) / threshold);
  // Care+ also makes delivery free — but once the threshold is met that is the clearer message
  const text = reason === 'installation' && remaining > 0 ? t('freeWithInstallation') : reached ? t('freeShippingReached') : t('freeShippingLeft', { amount: money(remaining, lang) });
  return (
    <div className={cn('relative flex items-center gap-2.5 overflow-hidden bg-white text-[13px] font-semibold leading-snug text-ink ring-1 ring-line', slim ? 'min-h-10 rounded-xl px-3.5 py-1.5' : 'min-h-12 rounded-2xl px-4 py-2.5', className)}>
      {reached ? <Tick /> : <Truck className="h-[18px] w-[18px] shrink-0 text-brand-600" />}
      {text}
      {/* how far it still is, along the lower edge */}
      {!reached && (
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-line">
          <span className="block h-full origin-left bg-brand-600 transition-transform duration-700 ease-out" style={{ transform: `scaleX(${part})` }} />
        </span>
      )}
    </div>
  );
}

/** A line is about to go, and its button with it: the keyboard goes on from the next line, else the one before, else the window or the page. */
function focusBeside(button: HTMLElement) {
  const ground = button.closest('[role="dialog"]') ?? button.closest('main');
  const all = [...(ground?.querySelectorAll<HTMLElement>('[data-remove-line]') ?? [])];
  const at = all.indexOf(button);
  const next = all[at + 1] ?? all[at - 1];
  requestAnimationFrame(() => (next ?? ground?.querySelector<HTMLElement>('h1') ?? (ground as HTMLElement | null))?.focus({ preventScroll: true }));
}

/** `inDrawer`: narrow at every size, the row with quantity and price goes under photo and name. `added`: this line has just gone in. */
export function CartLine({ line, inDrawer, added }: { line: PricedLine; inDrawer?: boolean; added?: boolean }) {
  const t = useDict(site);
  const td = useDict(D);
  const tc = useDict(common);
  const l = useL();
  const lang = useLang();
  const setQty = useUi((s) => s.setQty);
  const remove = useUi((s) => s.removeFromCart);
  const setInstallation = useUi((s) => s.setInstallation);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const p = line.product;
  // stock is per product: the same frame on another line (other options) takes from it too
  const others = useUi((s) => s.cart.reduce((n, c) => (c.productId === line.item.productId && c.key !== line.item.key ? n + c.qty : n), 0));
  const maxQty = Math.max(1, maxOrderQty(p) - others);
  const isPack = p.unit === 'm2' && p.packSize;
  const rx = needsRx(p, line.item.options);
  const reduce = useReducedMotion();
  const care = !!line.item.installation;
  return (
    <div
      className={cn(
        'relative grid grid-cols-[104px_minmax(0,1fr)] gap-x-4 gap-y-3 py-5 max-[349px]:grid-cols-[88px_minmax(0,1fr)] max-[349px]:gap-x-3',
        inDrawer ? 'sm:grid-cols-[128px_minmax(0,1fr)]' : 'sm:grid-cols-[144px_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-5',
      )}
    >
      {added && !reduce && <motion.span aria-hidden className="absolute -inset-x-3 inset-y-1 rounded-2xl bg-ink/5" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.2, delay: 0.5, ease: 'easeOut' }} />}
      {/* (the name beside it is the same link) */}
      <Link to={`/produkt/${p.slug}`} onClick={() => setCartOpen(false)} tabIndex={-1} aria-hidden="true" className={cn('relative aspect-[4/3] self-start overflow-hidden rounded-xl bg-sand ring-1 ring-line', !inDrawer && 'sm:row-span-2')}>
        <Img src={p.images[0]} small alt="" className="h-full w-full object-cover" />
      </Link>
      <div className="relative min-w-0">
          <div>
            {added && (
              <p className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-ink">
                <Tick /> {t('added')}
              </p>
            )}
            <Link to={`/produkt/${p.slug}`} onClick={() => setCartOpen(false)} className="-my-0.5 mr-9 line-clamp-2 py-0.5 max-[349px]:line-clamp-3 text-[15px] font-semibold leading-snug text-ink hover:text-brand-700">
              <ProductName name={l(p.name)} as="card" />
            </Link>
            {line.optionsLabel && <p className="mt-1 text-[13px] leading-snug text-muted">{line.optionsLabel}</p>}
            {rx && (
              <p className="mt-1 flex items-start gap-1.5 text-[13px] font-medium leading-snug text-brand-700">
                <FileText className="mt-[3px] h-3.5 w-3.5 shrink-0" /> {td('rxNote')}
              </p>
            )}
          </div>
          <button
            data-remove-line
            onClick={(e) => {
              focusBeside(e.currentTarget);
              remove(line.item.key);
            }}
            className="absolute -right-3 -top-3 grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink"
            aria-label={tc('remove')}
          >
            <Trash2 className="h-4 w-4" />
          </button>
      </div>
      <div className={cn('relative min-w-0', inDrawer ? 'col-span-2' : 'max-sm:col-span-2 sm:self-end')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QtyStepper size="sm" value={line.item.qty} onChange={(v) => setQty(line.item.key, v)} max={maxQty} label={`${td('qty')} — ${l(p.name)}`} />
            <span className="text-[13px] text-muted">{isPack ? `${tc('packs')} · ${num(line.units, lang)} ${unitLabel('m2', lang)}` : unitLabel(p.unit, lang)}</span>
          </div>
          <span className="text-[15px] font-bold tabular-nums text-ink">{money(line.lineTotal, lang)}</span>
        </div>
        <LineDiscounts line={line} className="mt-2" />
        {p.installation?.available && (
          // the whole row presses the switch at its end
          <div
            className={cn('mt-3 flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-white px-3 ring-1 transition-shadow sm:min-h-11', care ? 'ring-ink/40' : 'ring-line hover:ring-ink/20')}
            title={td('careHint')}
            onClick={(e) => {
              if (!(e.target as HTMLElement).closest('label')) setInstallation(line.item.key, !care);
            }}
          >
            <span className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-ink-soft">
              <ShieldPlus className="h-4 w-4 shrink-0 text-brand-600 max-[349px]:hidden" />
              <span className="truncate">
                {t('withInstallation')}
                <span className="text-muted">
                  {' '}
                  ({money(p.installation.price, lang, { decimals: p.installation.price % 1 !== 0 })} {p.unit === 'm2' ? `/ ${unitLabel('m2', lang)}` : td('carePer')})
                </span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              {care && <span className={cn('text-[13px] font-semibold tabular-nums', inDrawer ? 'max-[379px]:hidden' : 'max-[429px]:hidden lg:max-xl:hidden')}>{money(line.installationTotal, lang)}</span>}
              <Switch size="sm" name={`${t('withInstallation')} — ${l(p.name)}`} checked={care} onChange={(v) => setInstallation(line.item.key, v)} />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function CartDrawer() {
  const t = useDict(site);
  const tc = useDict(common);
  const lang = useLang();
  const open = useUi((s) => s.cartOpen);
  const setOpen = useUi((s) => s.setCartOpen);
  const totals = useCart();
  const settings = useSettings();
  const navigate = useNavigate();
  const empty = totals.lines.length === 0;
  // what has just gone in stands first
  const lastAdded = useUi((s) => s.lastAdded?.key);
  const fresh = totals.lines.find((x) => x.item.key === lastAdded);
  const lines = fresh ? [fresh, ...totals.lines.filter((x) => x !== fresh)] : totals.lines;

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title={
        <span className="flex items-center gap-2.5">
          {t('cart')} <span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-xs text-paper">{totals.lines.length}</span>
        </span>
      }
      footer={
        !empty && (
          <div>
            <div className="text-sm">
              {/* on low phones the list needs the room more than the four sums above the total */}
              <div className="space-y-1.5 max-sm:[@media(max-height:700px)]:hidden">
              <div className="flex justify-between text-muted">
                <span>{tc('subtotal')}</span>
                <span className="tabular-nums text-ink">{money(totals.subtotal, lang)}</span>
              </div>
              {totals.installationTotal > 0 && (
                <div className="flex justify-between text-muted">
                  <span>{tc('installation')}</span>
                  <span className="tabular-nums text-ink">{money(totals.installationTotal, lang)}</span>
                </div>
              )}
              {totals.discount > 0 && (
                <div className="flex justify-between text-muted">
                  <span>{tc('discount')}</span>
                  <span className="tabular-nums text-emerald-700">−{money(totals.discount, lang)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>{tc('shipping')}</span>
                <span className="tabular-nums text-ink">{totals.shipping === 0 ? tc('free') : `${totals.shippingEstimate ? tc('from') + ' ' : ''}${money(totals.shipping, lang)}`}</span>
              </div>
              </div>
              <div className="flex items-baseline justify-between pt-2 text-[15px] font-bold max-sm:[@media(max-height:700px)]:pt-0">
                <span>{tc('total')}</span>
                <span className="text-xl tabular-nums">{money(totals.total, lang)}</span>
              </div>
              <p className="text-right text-[13px] text-muted">{tc('vatIncluded', { rate: settings.vatRate })}</p>
            </div>
            <div className="mt-3 grid gap-2">
              <Button
                size="lg"
                className="w-full"
                iconRight={<ArrowRight className="h-4 w-4" />}
                onClick={() => {
                  setOpen(false);
                  navigate('/pagesa');
                }}
              >
                {t('checkout')}
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setOpen(false);
                  navigate('/shporta');
                }}
              >
                {t('viewCart')}
              </Button>
            </div>
          </div>
        )
      }
    >
      {empty ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title={t('cartEmpty')}
          text={t('cartEmptyText')}
          action={
            <Button
              variant="dark"
              onClick={() => {
                setOpen(false);
                navigate('/produktet');
              }}
            >
              {t('continueShopping')}
            </Button>
          }
          className="py-24"
        />
      ) : (
        <div className="px-5 pb-4 pt-5 sm:px-6">
          <FreeShippingBar slim remaining={totals.freeShippingRemaining} threshold={totals.freeShippingThreshold} reason={totals.freeShippingReason} />
          <div className="divide-y divide-line">
            {lines.map((line) => (
              <CartLine key={line.item.key} line={line} inDrawer added={line === fresh} />
            ))}
          </div>
        </div>
      )}
    </Drawer>
  );
}
