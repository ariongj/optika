// The two questions of /lentet and their answer: one lens, one sentence, one price, one button.
import { memo, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import type { L10n, Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { canOrder, comboOff, maxOrderQty } from '@/lib/inventory';
import { defaultOptions, isOnSale, optionsLabel, priceOnRequest, regularUnitPrice, unitPrice } from '@/lib/pricing';
import { money } from '@/lib/format';
import { Img } from '@/components/ui/misc';
import { Button } from '@/components/ui/Button';
import { useDict, useL, useLang } from '@/i18n';
import { common } from '@/i18n/common';
import { useUi } from '@/store/ui';
import { scrollToId } from '@/site/components/company/data';
import { useExamPrice } from '@/site/components/booking/price';
import { labDays } from '@/site/components/product/optical';
import { useCartFull } from '@/site/components/product/useCartFull';
import { openBooking } from '@/site/components/utility/Booking';
import { useDockOver } from '@/site/look/dock';
import { useWide } from '@/site/look/ground';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import '@/site/look/choose/guide.css';
import { ChoiceGroup } from './ChoiceGroup';
import { LG } from './lensDict';
import {
  ALTERNATIVE,
  ALT_WHY,
  IDEAL_INDEX,
  PRIMARY,
  STRENGTHS,
  STRENGTH_WHY,
  THIN_ALT_WHY,
  THIN_ID,
  USES,
  USE_WHY,
  indexOf,
  specIndex,
  type LensUse,
  type Strength,
} from './lensData';

export interface LensRec {
  product: Product;
  options: Record<string, string>;
  /** suggested lens index (null = decided once we see the prescription) */
  index: number | null;
  /** the index is one of the product's options (price includes it) */
  indexIsOption: boolean;
  alt?: Product;
  altWhy: L10n;
  /** very strong prescription on a package that tops out below 1.74 */
  highNote: boolean;
}

/** Pick the lens package + index for an answer pair (pure — also used by tests / other pages). */
export function recommendLens(use: LensUse, strength: Strength, lenses: Product[]): LensRec | null {
  const byId = (id: string) => lenses.find((p) => p.id === id);
  let primaryId = PRIMARY[use];
  let altId = ALTERNATIVE[use];
  let altWhy = ALT_WHY[use];
  if (strength === 'vhigh' && (use === 'distance' || use === 'reading') && byId(THIN_ID)) {
    altId = primaryId;
    primaryId = THIN_ID;
    altWhy = THIN_ALT_WHY;
  }
  const product = byId(primaryId) ?? lenses[0];
  if (!product) return null;

  const options = defaultOptions(product);
  const ideal = strength === 'unknown' ? null : IDEAL_INDEX[strength];
  const indexOpt = product.options.find((o) => o.id === 'index');
  let index = specIndex(product);
  // a package with a fixed index (1.74) is priced with it, like an index option
  let indexIsOption = index != null;
  if (indexOpt) {
    const vals = indexOpt.values.map((v) => ({ id: v.id, n: indexOf(v.label) })).filter((v): v is { id: string; n: number } => v.n != null && !comboOff(product, { ...options, index: v.id }));
    if (vals.length) {
      const target = ideal ?? Math.min(...vals.map((v) => v.n));
      const fit = vals.filter((v) => v.n <= target + 1e-6).sort((a, b) => b.n - a.n)[0] ?? vals[0];
      options.index = fit.id;
      index = ideal == null ? null : fit.n;
      indexIsOption = true;
    }
  } else if (index == null) {
    index = ideal;
  }
  const alt = altId !== product.id ? byId(altId) : undefined;
  const highNote = strength === 'vhigh' && product.id !== THIN_ID && (index ?? 0) < 1.74;
  return { product, options, index, indexIsOption, alt, altWhy, highNote };
}

/** Opens a fold of the page and goes there. */
export function openFold(id: string) {
  const el = document.getElementById(id);
  if (el instanceof HTMLDetailsElement) el.open = true;
  scrollToId(id);
}

/** What one can press: the word, and what it means below it. */
const answer = (label: string, hint: string) => (
  <>
    <b>{label}</b>
    <small>{hint}</small>
  </>
);

export const LensChooser = memo(function LensChooser({
  use,
  strength,
  onUse,
  onStrength,
  lenses,
}: {
  use: LensUse | undefined;
  strength: Strength | undefined;
  onUse: (v: LensUse) => void;
  onStrength: (v: Strength) => void;
  lenses: Product[];
}) {
  const t = useDict(LG);
  const l = useL();
  const rec = useMemo(() => (use && strength ? recommendLens(use, strength, lenses) : null), [use, strength, lenses]);
  const day = useWide();
  const all = useRef<HTMLDivElement>(null);
  // the gold button of this part is the one in the answer
  useDockOver(all, false);

  /** On a phone the next step stands below the edge of the screen: a press on an answer brings it up. */
  const go = (id: string) => {
    if (!window.matchMedia('(max-width: 1023px)').matches) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top > window.innerHeight * 0.45) scrollToId(id);
    });
  };

  return (
    <div ref={all}>
      <div className="lk-wrap lk-lens-ask">
        <Title text={t('q1')} id="lg-q1" />
        <ChoiceGroup
          labelledBy="lg-q1"
          value={use}
          onChange={onUse}
          onPick={() => go('lg-q2')}
          variant="pill"
          className="lk-lens-answers"
          options={USES.map((u) => ({ id: u.id, label: answer(l(u.label), l(u.hint)) }))}
        />
      </div>

      <div className="lk-wrap lk-lens-ask">
        <Title text={t('q2')} id="lg-q2" />
        <p id="lg-q2-hint" className="lk-lens-hint">
          {t('q2hint')}{' '}
          <button type="button" onClick={() => openFold('receta')}>
            {t('howToRead')}
          </button>
        </p>
        <ChoiceGroup
          labelledBy="lg-q2"
          describedBy="lg-q2-hint"
          value={strength}
          onChange={onStrength}
          onPick={() => use && go('lg-answer')}
          variant="pill"
          className="lk-lens-answers lk-lens-powers"
          options={STRENGTHS.map((s) => ({ id: s.id, label: answer(l(s.label), l(s.hint)) }))}
        />
      </div>

      <div id="lg-answer" data-ground={day ? 'grey' : 'dark'} className={day ? 'lk-ground lk-lens-answer' : 'lk-ground on-dark lk-lens-answer'}>
        <p className="sr-only" aria-live="polite">
          {rec ? `${t('recEyebrow')}: ${l(rec.product.name)}` : ''}
        </p>
        {rec ? (
          <Recommendation key={`${rec.product.id}-${rec.options.index ?? ''}-${strength}`} rec={rec} use={use!} strength={strength!} />
        ) : (
          <div className="lk-wrap lk-lens-none">
            <Title text={t('recEmptyTitle')} as="p" />
          </div>
        )}
      </div>
    </div>
  );
});

function Recommendation({ rec, use, strength }: { rec: LensRec; use: LensUse; strength: Strength }) {
  const t = useDict(LG);
  const tc = useDict(common);
  const l = useL();
  const lang = useLang();
  const exam = useExamPrice();
  const addToCart = useUi((s) => s.addToCart);
  const cartFull = useCartFull();
  const setCartOpen = useUi((s) => s.setCartOpen);
  const { product: p, options } = rec;
  const price = unitPrice(p, options);
  const regular = regularUnitPrice(p, options);
  const coating = p.specs.find((s) => /coating|shtres/i.test(`${s.label.en} ${s.label.sq}`));
  const unknown = strength === 'unknown';
  const fmt = (n: number) => money(n, lang, { decimals: n % 1 !== 0 });
  const index = rec.index != null ? rec.index.toFixed(2) : null;

  const add = () => {
    if (cartFull(addToCart({ productId: p.id, qty: 1, options, installation: false }, maxOrderQty(p)), t('viewCart'))) return;
    const opts = optionsLabel(p, options, lang);
    toast.success(t('added'), {
      description: `${l(p.name)}${opts ? ` · ${opts}` : ''} · ${fmt(price)}`,
      action: { label: t('viewCart'), onClick: () => setCartOpen(true) },
    });
  };

  // the reason belongs to the suggested index, which can be lower than the ideal one (1.50 is only enough for a weak
  // prescription); "not sure" gets its own lines about the eye exam instead
  const why = (['low', 'mid', 'high', 'vhigh'] as const).find((s) => IDEAL_INDEX[s] === rec.index && (s !== 'low' || strength === 'low'));

  return (
    <div className="lk-lens-one">
      <Link to={`/produkt/${p.slug}`} className="lk-lens-photo" tabIndex={-1} aria-hidden>
        <Img src={p.images[0]} alt="" />
      </Link>
      <div className="lk-lens-say">
        <Title text={l(p.name)} />
        <p className="lk-lens-why">
          {l(USE_WHY[use])}.{why && ` ${l(STRENGTH_WHY[why])}.`}
        </p>
        <ul className="lk-lens-facts">
          <li>{index ? (rec.indexIsOption ? t('suggestedIndex', { index }) : t('indexConfirm', { index })) : t('indexAfterRx')}</li>
          {coating && <li>{t('included', { coating: l(coating.value) })}</li>}
          <li>{t('labReady', { days: labDays(p) })}</li>
          {rec.highNote && <li>{t('highNote')}</li>}
          {unknown && (
            <li>
              <b>{t('noRxTitle')}</b> {exam('says')} {t('noRxText')}
            </li>
          )}
        </ul>
        <div className="lk-lens-buy">
          <p>
            <b>{priceOnRequest(p) ? tc('priceOnRequest') : p.quoteOnly ? `${tc('from')} ${fmt(price)}` : fmt(price)}</b>
            {!priceOnRequest(p) && <span>/ {t('perPair')}</span>}
            {isOnSale(p) && <s>{fmt(regular)}</s>}
          </p>
          {unknown ? (
            <Button size="lg" onClick={() => openBooking('exam')}>
              {t('bookExam')}
            </Button>
          ) : (
            canOrder(p) && (
              <Button size="lg" onClick={add}>
                {t('addToCart')}
              </Button>
            )
          )}
          <More to={`/produkt/${p.slug}`}>{t('viewLens')}</More>
        </div>
        <div className="lk-lens-else">
          {rec.alt && (
            <p>
              {t('altLabel')}: <Link to={`/produkt/${rec.alt.slug}`}>{l(rec.alt.name)}</Link>, {l(rec.altWhy)}.
            </p>
          )}
          <p>
            {t('needFrame')} <Link to="/gjej-kornizen">{t('findFrame')}</Link>
          </p>
          <p>{t('disclaimer')}</p>
        </div>
      </div>
    </div>
  );
}
