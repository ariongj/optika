import { useNavigate } from 'react-router';
import { Link } from '@/lib/router-links';
import { Trash2, ArrowRight } from 'lucide-react';
import { Drawer } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { Img, QtyStepper } from '@/components/ui/misc';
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
import { needsRx } from '@/site/components/product/optical';
import { maxOrderQty } from '@/lib/inventory';
import { EyePhoto } from '@/site/look/EyePhoto';
import { focusStyle } from '@/site/look/frameFocus';
import { PHOTOS } from '@/site/look/photos';

const D = defineDict({
  me: { carePer: '/ okvir', careHint: '12 meseci zaštite od loma i besplatna podešavanja', rxNote: 'Recept potvrđujemo nakon narudžbe', qty: 'Količina' },
  sq: { carePer: '/ kornizë', careHint: '12 muaj mbrojtje nga thyerja dhe rregullime falas', rxNote: 'Recetën e konfirmojmë pas porosisë', qty: 'Sasia' },
  en: { carePer: '/ frame', careHint: '12-month breakage cover and free adjustments', rxNote: 'We confirm your prescription after you order', qty: 'Quantity' },
});

export function FreeShippingBar({ remaining, threshold, reason, className }: { remaining: number; threshold: number | null; reason: string | null; className?: string }) {
  const t = useDict(site);
  const lang = useLang();
  // no live free-shipping rule (paused or deleted in the CMS) and no other reason: nothing to promise
  if (threshold == null && !reason) return null;
  const reached = !!reason || !threshold || remaining <= 0;
  const pct = reached ? 100 : Math.min(100, ((threshold - remaining) / threshold) * 100);
  // Care+ also makes delivery free — but once the threshold is met that is the clearer message
  const text = reason === 'installation' && remaining > 0 ? t('freeWithInstallation') : reached ? t('freeShippingReached') : t('freeShippingLeft', { amount: money(remaining, lang) });
  return (
    <div className={cn('lk-way', className)}>
      {text}
      <div>
        <div style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
    </div>
  );
}

export function CartLine({ line, compact }: { line: PricedLine; compact?: boolean }) {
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
  return (
    <div className="lk-item">
      <Link to={`/produkt/${p.slug}`} onClick={() => setCartOpen(false)} tabIndex={-1} aria-hidden className="lk-item-photo">
        <Img src={p.images[0]} small alt="" style={focusStyle(p.images[0])} />
      </Link>
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <Link to={`/produkt/${p.slug}`} onClick={() => setCartOpen(false)} className="-my-0.5 line-clamp-2 py-0.5 text-[16px] font-bold leading-snug text-ink underline-offset-4 hover:underline">
            {l(p.name)}
          </Link>
          {line.optionsLabel && <p className="mt-1 text-[14px] leading-snug text-muted">{line.optionsLabel}</p>}
          {rx && <p className="mt-1 text-[14px] font-medium leading-snug text-brand-700">{td('rxNote')}</p>}
        </div>
        <button onClick={() => remove(line.item.key)} className="-mr-3 -mt-2.5 grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink" aria-label={tc('remove')}>
          <Trash2 className="h-4.5 w-4.5" />
        </button>
      </div>
      <div className="lk-item-row">
        <div className="flex items-center gap-2.5">
          <QtyStepper value={line.item.qty} onChange={(v) => setQty(line.item.key, v)} max={maxQty} label={`${td('qty')} — ${l(p.name)}`} />
          <span className="text-[14px] text-muted">{isPack ? `${tc('packs')} · ${num(line.units, lang)} ${unitLabel('m2', lang)}` : unitLabel(p.unit, lang)}</span>
        </div>
        <span className="text-[20px] font-extrabold tracking-tight tabular-nums text-ink">{money(line.lineTotal, lang)}</span>
        <LineDiscounts line={line} className="w-full" />
      </div>
      {p.installation?.available && !compact && (
        <div className="lk-item-care" title={td('careHint')}>
          <span className="min-w-0 font-medium text-ink-soft">
            {t('withInstallation')}
            <span className="text-muted">
              {' '}
              ({money(p.installation.price, lang, { decimals: p.installation.price % 1 !== 0 })} {p.unit === 'm2' ? `/ ${unitLabel('m2', lang)}` : td('carePer')})
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {line.item.installation && <span className="font-semibold tabular-nums">{money(line.installationTotal, lang)}</span>}
            <Switch size="sm" checked={line.item.installation} onChange={(v) => setInstallation(line.item.key, v)} />
          </span>
        </div>
      )}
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

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title={
        <>
          {t('cart')}
          {!empty && <span className="lk-bag-count">{totals.lines.length}</span>}
        </>
      }
      footer={
        !empty && (
          <div>
            <div className="lk-sum">
              <div>
                <span>{tc('subtotal')}</span>
                <span>{money(totals.subtotal, lang)}</span>
              </div>
              {totals.installationTotal > 0 && (
                <div>
                  <span>{tc('installation')}</span>
                  <span>{money(totals.installationTotal, lang)}</span>
                </div>
              )}
              {totals.discount > 0 && (
                <div>
                  <span>{tc('discount')}</span>
                  <span data-gold="">−{money(totals.discount, lang)}</span>
                </div>
              )}
              <div>
                <span>{tc('shipping')}</span>
                <span>{totals.shipping === 0 ? tc('free') : `${totals.shippingEstimate ? tc('from') + ' ' : ''}${money(totals.shipping, lang)}`}</span>
              </div>
              <div className="lk-sum-all">
                <span>{tc('total')}</span>
                <span>{money(totals.total, lang)}</span>
              </div>
              <p className="text-right text-[14px] text-muted">{tc('vatIncluded', { rate: settings.vatRate })}</p>
            </div>
            <div className="mt-4 grid gap-2">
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
        <div className="lk-bag-empty">
          <EyePhoto photo={PHOTOS.stillLife} at={[0.5, 0.45]} />
          <div>
            <h3>{t('cartEmpty')}</h3>
            <p>{t('cartEmptyText')}</p>
            <Button
              variant="dark"
              size="lg"
              onClick={() => {
                setOpen(false);
                navigate('/produktet');
              }}
            >
              {t('continueShopping')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="px-5 pb-4 pt-5 sm:px-6">
          <FreeShippingBar remaining={totals.freeShippingRemaining} threshold={totals.freeShippingThreshold} reason={totals.freeShippingReason} />
          <div className="divide-y divide-line">
            {totals.lines.map((line) => (
              <CartLine key={line.item.key} line={line} />
            ))}
          </div>
        </div>
      )}
    </Drawer>
  );
}
