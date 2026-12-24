// The bill of a product page: what is chosen adds up line by line, and the total rolls to its new figure. The lenses are
// chosen in place, under their own line. On phones the gold button is the one of the black bar (ProductPage.tsx); on
// computers it stands under the total.
import { Fragment, useId, useState, type CSSProperties, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Heart, Minus, Plus, Share2 } from 'lucide-react';
import { Link } from '@/lib/router-links';
import type { Category, Product, ProductOption, ProductOptionValue } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Checkbox, Input } from '@/components/ui/Field';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { daysText, money, num, perUnit, unitLabel, waDigits, yearsText } from '@/lib/format';
import { comboOff, isTracked, sellableStock } from '@/lib/inventory';
import { basePrice, priceOnRequest } from '@/lib/pricing';
import { cn, round2 } from '@/lib/utils';
import { useFreeShippingFrom, useSettings } from '@/store/hooks';
import { useOnSale } from '@/store/sale';
import { useUi } from '@/store/ui';
import { Price } from '@/site/components/Price';
import { ProductBadges } from '@/site/components/ProductCard';
import { PD, eur, packWord } from '@/site/components/product/dict';
import { LENS_DAYS, LENS_INFO, RX_LENS_VALUES, isLensPackage, labDays, needsRx } from '@/site/components/product/optical';
import type { Configurator } from '@/site/components/product/useConfigurator';
import { Roll } from '../Roll';
import { More } from '../Rows';
import { CHOOSE } from './texts';

const cents = (v: number) => ({ decimals: v % 1 !== 0 });

/** "+45 €", "−5 €", and "0 €" for what costs nothing more. */
function usePlus() {
  const lang = useLang();
  return (v = 0) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${money(Math.abs(v), lang, cents(v))}`;
}

/* ------------------------------------------------------------------ */
/** Under the name: what it is, in one line, and at its end the heart and "share". */
export function NameLine({ product: p, category }: { product: Product; category?: Category }) {
  const t = useDict(PD);
  const tc = useDict(CHOOSE);
  const l = useL();
  const wish = useUi((s) => s.wishlist.includes(p.id));
  const toggle = useUi((s) => s.toggleWishlist);
  const off = useOnSale().get(p.id)?.cart;
  const words = [specOf(p, /shape/i), specOf(p, /^for$|audience/i)].filter((s) => !!s).map((s) => l(s!.value));

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: l(p.name), url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(t('linkCopied'));
      }
    } catch {
      /* dismissed or blocked: nothing to do */
    }
  };

  return (
    <div className="lk-choose-line">
      <p>
        {category && <Link to={`/produktet/${category.slug}`}>{l(category.name)}</Link>}
        {words.map((w) => (
          <span key={w}>{w}</span>
        ))}
        {off ? <b>{tc('inBag', { pct: off })}</b> : null}
        <ProductBadges product={p} />
      </p>
      <button type="button" onClick={share} aria-label={t('share')} title={t('share')}>
        <Share2 />
      </button>
      <button
        type="button"
        onClick={() => {
          toggle(p.id);
          toast(wish ? t('wishRemoved') : t('wishAdded'), { icon: <Heart className="h-4 w-4 fill-brand-600 text-brand-600" /> });
        }}
        aria-pressed={wish}
        aria-label={wish ? t('wishRemove') : t('wishAdd')}
        title={wish ? t('wishRemove') : t('wishAdd')}
        className="lk-choose-heart"
      >
        <Heart />
      </button>
    </div>
  );
}

export const specOf = (p: Product, label: RegExp) => p.specs.find((s) => label.test(s.label.en));

/* ------------------------------------------------------------------ */
/** One line of the bill. */
function Line({ lead, title, note, value, children, className }: { /** before the words: a small photo */ lead?: ReactNode; title: ReactNode; note?: ReactNode; value?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cn('lk-choose-row', className)}>
      <div className="lk-choose-row-in">
        {lead}
        <span>
          <b>{title}</b>
          {note && <small>{note}</small>}
        </span>
        {value != null && <span className="lk-choose-sum">{value}</span>}
      </div>
      {children}
    </div>
  );
}

const Dot = ({ colour }: { colour?: string }) => (colour ? <i aria-hidden className="lk-choose-dot" style={{ background: colour }} /> : null);

/** Which values of an option can be had: gone = in no combination on sale, off = not together with the other choices. */
function useSold({ options, variants }: Pick<Product, 'options' | 'variants'>, value: Record<string, string>) {
  const some = variants?.some((x) => !x.enabled);
  const gone = (o: ProductOption, v: ProductOptionValue) => !!some && !variants!.some((x) => x.enabled && x.values[o.id] === v.id);
  const off = (o: ProductOption, v: ProductOptionValue) => !!some && (gone(o, v) || comboOff({ options, variants }, { ...value, [o.id]: v.id }));
  return { gone, off };
}

/** Colour, index, polarised or any other option the CMS gives a product: its choices as round buttons, if there is a choice. */
function Choices({ option: o, cfg, onRequest }: { option: ProductOption; cfg: Configurator; onRequest?: boolean }) {
  const t = useDict(PD);
  const l = useL();
  const plus = usePlus();
  const { gone, off } = useSold(cfg.product, cfg.options);
  if (o.values.length < 2) return null;
  return (
    <div role="group" aria-label={l(o.name)} className="lk-choose-chips">
      {o.values.map((v) => {
        const no = off(o, v);
        const more = !onRequest && v.priceDelta ? plus(v.priceDelta) : null;
        return (
          <button key={v.id} type="button" onClick={() => cfg.setOption(o.id, v.id)} disabled={gone(o, v)} title={no ? t('optOff') : undefined} aria-label={no ? `${l(v.label)}, ${t('optOff')}` : undefined} aria-pressed={v.id === cfg.options[o.id]} data-off={no || undefined} className="lk-chip">
            {o.type === 'swatch' && <Dot colour={v.swatch} />}
            {l(v.label)}
            {more && <span className="font-mono">{more}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** The lenses of a frame: closed one line with what is chosen, open the choices as large rows with their price and days. */
function LensLine({ option: o, cfg, onBook, onRequest }: { option: ProductOption; cfg: Configurator; onBook: () => void; onRequest?: boolean }) {
  const t = useDict(PD);
  const tc = useDict(CHOOSE);
  const l = useL();
  const lang = useLang();
  const plus = usePlus();
  const id = useId();
  const [open, setOpen] = useState(false);
  const { gone, off } = useSold(cfg.product, cfg.options);
  const chosen = o.values.find((v) => v.id === cfg.options[o.id]);
  const rx = o.values.filter((v) => RX_LENS_VALUES.includes(v.id) && !gone(o, v));
  // what there is to win, as long as nothing is chosen: "with your prescription from +45 €"
  const from = !onRequest && rx.length && !rx.some((v) => v === chosen) ? Math.min(...rx.map((v) => v.priceDelta ?? 0)) : 0;
  return (
    <div className="lk-choose-row">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="lk-choose-row-in lk-choose-open">
        <span>
          <b>{l(o.name)}</b>
          <small>{chosen ? l(chosen.label) : '—'}</small>
          {from > 0 && !open && <small className="lk-choose-hint">{tc('lensesFrom', { price: money(from, lang, cents(from)) })}</small>}
        </span>
        {!onRequest && (
          <span className="lk-choose-sum">
            <Roll value={plus(chosen?.priceDelta)} />
          </span>
        )}
        <i aria-hidden className="lk-choose-plus" />
      </button>
      <div id={id} hidden={!open} className="lk-choose-lenses">
        <div role="radiogroup" aria-label={l(o.name)}>
          {o.values.map((v) => {
            const info = LENS_INFO[v.id];
            const days = LENS_DAYS[v.id];
            const no = off(o, v);
            return (
              <button key={v.id} type="button" role="radio" aria-checked={v === chosen} disabled={gone(o, v)} data-off={no || undefined} onClick={() => cfg.setOption(o.id, v.id)}>
                <i aria-hidden />
                <span>
                  <b>{l(v.label)}</b>
                  {info && <small>{l(info)}</small>}
                </span>
                <span className="lk-choose-sum">
                  {no ? <em>{t('optOff')}</em> : !onRequest && (v.priceDelta ? plus(v.priceDelta) : <em>{t('lensIncluded')}</em>)}
                  {days && !no && <small>{daysText(days, lang, true)}</small>}
                </span>
              </button>
            );
          })}
        </div>
        {onRequest ? <p>{t('sg_lensHint')}</p> : rx.length > 0 && !needsRx(cfg.product, cfg.options) && <p>{t('lensesHint')}</p>}
      </div>
      {!onRequest && needsRx(cfg.product, cfg.options) && <Prescription cfg={cfg} onBook={onBook} />}
    </div>
  );
}

/** Lenses to a prescription: how it reaches us, and the ways to get one. */
function Prescription({ cfg, onBook }: { cfg: Configurator; onBook: () => void }) {
  const t = useDict(PD);
  const ts = useDict(site);
  const lang = useLang();
  const p = cfg.product;
  const days = LENS_DAYS[cfg.options.lenses ?? ''] ?? (isLensPackage(p) ? labDays(p) : '2–7');
  return (
    <div className="lk-choose-rx">
      <b>{t('rxTitle')}</b>
      <p>
        {t('rxText')} {t('rxDays', { days: daysText(days, lang, true) })}.
      </p>
      <div>
        <More onClick={onBook} arrow={false}>
          {t('rxBook')}
        </More>
        <More to="/faqe/receta-dhe-pd" arrow={false}>
          {t('rxLink')}
        </More>
        <More to="/matja-pd" arrow={false}>
          {ts('nav_pd')}
        </More>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/** The lines of a product: the frame with its colour, the lenses, everything else that can be chosen, Care+. */
function Lines({ cfg, onBook, onRequest, photo }: { cfg: Configurator; onBook: () => void; onRequest?: boolean; photo?: ReactNode }) {
  const t = useDict(PD);
  const tc = useDict(CHOOSE);
  const l = useL();
  const lang = useLang();
  const plus = usePlus();
  const p = cfg.product;
  const lens = isLensPackage(p);
  const frame = !lens && p.options.some((o) => o.id === 'lenses');
  const others = p.options.filter((o) => o.id !== 'lenses');
  const lenses = p.options.find((o) => o.id === 'lenses');
  // the colour of a frame stands with the frame itself: "Korniza · E zezë"
  const own = frame && others[0]?.type === 'swatch' ? others[0] : undefined;
  const colour = own?.values.find((v) => v.id === cfg.options[own.id]);
  const base = basePrice(p) + (colour?.priceDelta ?? 0);
  const was = base < p.price + (colour?.priceDelta ?? 0) ? round2(p.price + (colour?.priceDelta ?? 0)) : 0;
  const care = p.installation;
  const unit = p.unit === 'kom' ? '' : perUnit(p.unit, lang);
  const days = lens ? labDays(p) : '';
  return (
    <>
      <Line
        lead={photo}
        title={frame ? tc('frame') : lens ? t('unit_set') : t('goods')}
        note={
          colour ? (
            <>
              <Dot colour={colour.swatch} />
              {l(colour.label)}
            </>
          ) : lens ? (
            t('lensDays', { days: daysText(days, lang, true) })
          ) : undefined
        }
        value={
          onRequest ? undefined : (
            <>
              {was > 0 && <s>{money(was, lang, cents(was))}</s>}
              <Roll value={money(base, lang, cents(base))} />
              {unit && !lens && <small>{unit}</small>}
              {was > 0 && <small>{t('save', { amount: money(round2(was - base), lang, cents(round2(was - base))) })}</small>}
            </>
          )
        }
      >
        {own && <Choices option={own} cfg={cfg} onRequest={onRequest} />}
      </Line>
      {others
        .filter((o) => o !== own)
        .map((o) => {
          const v = o.values.find((x) => x.id === cfg.options[o.id]);
          return (
            <Line
              key={o.id}
              title={l(o.name)}
              note={
                v && (
                  <>
                    <Dot colour={o.type === 'swatch' ? v.swatch : undefined} />
                    {l(v.label)}
                  </>
                )
              }
              value={onRequest ? undefined : <Roll value={plus(v?.priceDelta)} />}
            >
              <Choices option={o} cfg={cfg} onRequest={onRequest} />
            </Line>
          );
        })}
      {lenses && <LensLine option={lenses} cfg={cfg} onBook={onBook} onRequest={onRequest} />}
      {lens && !onRequest && (
        <div className="lk-choose-row">
          <Prescription cfg={cfg} onBook={onBook} />
        </div>
      )}
      {cfg.canInstall && care && !onRequest && !p.quoteOnly && (
        <label className="lk-choose-row lk-choose-care">
          <input type="checkbox" role="switch" checked={cfg.installation} onChange={(e) => cfg.setInstallation(e.target.checked)} />
          <span className="lk-choose-row-in">
            <span>
              <b>{t('careTitle')}</b>
              <small>{t('careLong')}</small>
            </span>
            <span className="lk-choose-sum">
              +{money(care.price, lang, cents(care.price))}
              {p.unit === 'm2' && <small>{perUnit('m2', lang)}</small>}
            </span>
            <i aria-hidden className="lk-choose-switch" />
          </span>
        </label>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/** How many: two round buttons with the number between them. The number can be typed. */
function Quantity({ cfg, label }: { cfg: Configurator; label: string }) {
  const [typed, setTyped] = useState<string | null>(null);
  const set = (n: number) => cfg.setQty(Math.min(cfg.maxQty, Math.max(1, n)));
  return (
    <span className="lk-choose-qty">
      <button type="button" aria-label={`${label} −`} disabled={cfg.qty <= 1} onClick={() => set(cfg.qty - 1)}>
        <Minus />
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        value={typed ?? cfg.qty}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          setTyped(Number.isNaN(n) || Math.min(cfg.maxQty, Math.max(1, n)) === n ? e.target.value : null);
          if (!Number.isNaN(n)) set(n);
        }}
        onBlur={() => setTyped(null)}
      />
      <button type="button" aria-label={`${label} +`} disabled={cfg.qty >= cfg.maxQty} onClick={() => set(cfg.qty + 1)}>
        <Plus />
      </button>
    </span>
  );
}

/** Goods sold by the square metre: how much is needed, and how many packs that makes. */
function Area({ cfg }: { cfg: Configurator }) {
  const t = useDict(PD);
  const lang = useLang();
  const unit = unitLabel('m2', lang);
  const size = cfg.product.packSize ?? 1;
  const covered = round2(cfg.qty * size);
  const area = num(cfg.areaNum, lang);
  const word = packWord(cfg.qty, lang, t('pack_one'), t('pack_many'));
  return (
    <Line title={t('calcTitle')} note={t('calcText')}>
      <div className="lk-choose-area">
        <Input label={t('area')} type="number" inputMode="decimal" min={0} step="0.5" value={cfg.area} placeholder={t('areaPh')} onChange={(e) => cfg.setArea(e.target.value)} trailing={unit} />
        <Checkbox checked={cfg.waste} onChange={cfg.setWaste} label={t('waste')} description={t('wasteHint')} />
        <p>
          <b>
            {cfg.qty} {word} = {num(covered, lang)} {unit}
          </b>{' '}
          {cfg.areaNum > 0
            ? covered < cfg.areaNum
              ? t('tooFew', { area, unit })
              : `${cfg.waste ? t('covers', { area, unit }) : t('coversNoWaste', { area, unit })}${cfg.qty !== cfg.suggestedPacks ? ` · ${t('manual')}` : ''}`
            : `${num(size, lang)} ${unit} / ${t('pack_one')}`}
        </p>
      </div>
    </Line>
  );
}

/** In stock or made to order, and when it is there: one sentence, no signal colours. */
function useStockText(p: Product) {
  const t = useDict(PD);
  const lang = useLang();
  const days = p.leadDays ?? 0;
  const stock = sellableStock(p);
  if (!isTracked(p) || stock <= 0) return isLensPackage(p) ? t('lensDays', { days: daysText(labDays(p), lang, true) }) : t('madeToOrder', { days: daysText(days, lang, true) });
  return [stock <= 5 ? t('lowStock', { n: stock }) : t('inStock'), days > 0 && t('delivery', { days: daysText(days, lang) })].filter(Boolean).join(' · ');
}

/* ------------------------------------------------------------------ */
export function Bill({ cfg, onAdd, onQuote, onBook, photo }: { cfg: Configurator; onAdd: () => void; onQuote: () => void; onBook: () => void; /** a small photo at the first line */ photo?: ReactNode }) {
  const p = cfg.product;
  if (priceOnRequest(p)) return <OnRequest cfg={cfg} onRequest={onQuote} onBook={onBook} photo={photo} />;
  if (p.quoteOnly) return <Quote cfg={cfg} onQuote={onQuote} onBook={onBook} photo={photo} />;
  return <Buy cfg={cfg} onAdd={onAdd} onBook={onBook} photo={photo} />;
}

function Buy({ cfg, onAdd, onBook, photo }: { cfg: Configurator; onAdd: () => void; onBook: () => void; photo?: ReactNode }) {
  const t = useDict(PD);
  const lang = useLang();
  const p = cfg.product;
  const packs = p.unit === 'm2' && !!p.packSize;
  const label = packs ? t('packsLabel') : p.unit === 'm' ? t('length') : p.unit === 'set' ? t('quantityPairs') : t('quantity');
  const stock = useStockText(p);
  const count = packs
    ? `${cfg.qty} ${packWord(cfg.qty, lang, t('pack_one'), t('pack_many'))} · ${num(cfg.units, lang)} ${unitLabel('m2', lang)} × ${eur(cfg.unitPrice, lang)}`
    : `${num(cfg.qty, lang)} ${unitLabel(p.unit, lang)} × ${eur(round2(cfg.unitPrice + cfg.installationUnit), lang)}`;
  return (
    <div className="lk-choose-bill">
      <div className="lk-choose-sheet">
        <Lines cfg={cfg} onBook={onBook} photo={photo} />
        {packs && <Area cfg={cfg} />}
        {/* on computers it stays at the foot of the screen while the lenses are being chosen */}
        <div className="lk-choose-pay">
          <div className="lk-choose-total">
            <span>
              <b>{t('total')}</b>
              <Quantity cfg={cfg} label={label} />
            </span>
            {/* (a long sum gets smaller, so that it stays on its line) */}
            <strong aria-live="polite" style={{ '--n': Math.max(5, eur(cfg.total, lang).length) } as CSSProperties}>
              <Roll value={eur(cfg.total, lang)} />
            </strong>
            <small>
              {(cfg.qty > 1 || packs) && <span>{count}</span>}
              <span>{t('vatIncl')}</span>
              {packs && <span>{t('perPack', { price: money(round2(cfg.unitPrice * p.packSize!), lang), size: num(p.packSize!, lang), unit: unitLabel('m2', lang) })}</span>}
              {p.unit === 'm' && <span>{t('lengthHint')}</span>}
            </small>
          </div>
          {cfg.notSold && (
            <p role="status" className="lk-choose-off">
              {t('comboOff')}
            </p>
          )}
          <Button size="lg" className="lk-large w-full" onClick={onAdd} disabled={cfg.notSold}>
            {cfg.notSold ? t('optOff') : `${t('addToCart')} · ${eur(cfg.total, lang)}`}
          </Button>
        </div>
      </div>
      <p className="lk-choose-stock">
        {/* (how long the lab takes stands at the first line of a lens already) */}
        {!(isLensPackage(p) && stock === t('lensDays', { days: daysText(labDays(p), lang, true) })) && <b>{stock}</b>}
        {p.unit === 'set' && <span>{t('pairNote')}</span>}
      </p>
      <Promises product={p} onBook={onBook} />
    </div>
  );
}

/** One quiet line each: what the shop promises with every product, and who to ask. */
function Promises({ product: p, onBook }: { product: Product; onBook: () => void }) {
  const t = useDict(PD);
  const lang = useLang();
  const settings = useSettings();
  const wa = waDigits(settings.whatsapp);
  const freeFrom = useFreeShippingFrom();
  const lines = [
    p.warrantyYears ? t('trust_warranty', { n: p.warrantyYears, years: yearsText(p.warrantyYears, lang) }) : '',
    freeFrom != null ? `${t('trust_delivery')}: ${t('trust_deliveryText', { amount: money(freeFrom, lang, { decimals: false }) })}` : t('trust_deliveryPlain'),
    t('trust_fit'),
  ].filter(Boolean);
  return (
    <div className="lk-choose-promises">
      {/* (on the page of a lens, on a phone: only in the folds) */}
      <ul className={isLensPackage(p) ? 'lk-large' : undefined}>
        {lines.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p>
        <b>{t('help')}</b>
        <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a>
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        )}
        {/* (with a lens it stands at the prescription already) */}
        {!isLensPackage(p) && (
          <button type="button" onClick={onBook}>
            {t('rxBook')}
          </button>
        )}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
const Steps = ({ steps }: { steps: string[] }) => (
  <ol className="lk-choose-steps">
    {steps.map((s) => (
      <li key={s}>{s}</li>
    ))}
  </ol>
);

/** Priced to the prescription: the price it starts at, and a request instead of the bag. */
function Quote({ cfg, onQuote, onBook, photo }: { cfg: Configurator; onQuote: () => void; onBook: () => void; photo?: ReactNode }) {
  const t = useDict(PD);
  const lang = useLang();
  const p = cfg.product;
  return (
    <div className="lk-choose-bill">
      <div className="lk-choose-sheet">
        <Lines cfg={cfg} onBook={onBook} photo={photo} />
        <div className="lk-choose-total">
          <span>
            <b>{t('quoteOnly')}</b>
          </span>
          <strong>
            <Price product={p} size="xl" />
          </strong>
          <small>
            <span>{t('vatIncl')}</span>
            {p.unit === 'set' && <span>{t('pairNote')}</span>}
          </small>
        </div>
        <p className="lk-choose-say">{t('quoteLead')}</p>
        <Steps steps={[t('quoteStep1'), t('quoteStep2'), t('quoteStep3')]} />
        <Button size="lg" className="lk-large w-full" onClick={onQuote} title={t('quoteFrom', { price: money(basePrice(p), lang, { decimals: false }) })}>
          {t('requestQuote')}
        </Button>
      </div>
      <Promises product={p} onBook={onBook} />
    </div>
  );
}

/** Listed without a price: the choices are a wish, the next step is a question to the shop. */
function OnRequest({ cfg, onRequest, onBook, photo }: { cfg: Configurator; onRequest: () => void; onBook: () => void; photo?: ReactNode }) {
  const t = useDict(PD);
  const p = cfg.product;
  return (
    <div className="lk-choose-bill">
      <div className="lk-choose-sheet">
        {p.options.length > 0 && <Lines cfg={cfg} onBook={onBook} photo={photo} onRequest />}
        <div className="lk-choose-total">
          <span>
            <b>{t('sg_eyebrow')}</b>
          </span>
          <strong>
            <Price product={p} size="xl" />
          </strong>
          <small>
            <span>{t('sg_priceNote')}</span>
          </small>
        </div>
        <Steps steps={[t('sg_step1'), t('sg_step2'), t('sg_step3')]} />
        <Button size="lg" className="lk-large w-full" onClick={onRequest}>
          {t('sg_request')}
        </Button>
      </div>
      <p className="lk-choose-more">
        {[
          { to: '/rezervo?sherbimi=sv-smart', text: t('sg_book') },
          { to: '/syze-inteligjente', text: t('sg_guide') },
        ].map((x) => (
          <Fragment key={x.to}>
            <More to={x.to}>{x.text}</More>
          </Fragment>
        ))}
      </p>
      <Promises product={p} onBook={onBook} />
    </div>
  );
}
