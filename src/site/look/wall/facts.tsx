// What the CMS and the shop say about a category, in words every opening of this group uses.
import { useMemo } from 'react';
import type { Category } from '@/lib/types';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { money, perUnit } from '@/lib/format';
import { maxSalePct } from '@/lib/onSale';
import { basePrice, priceOnRequest } from '@/lib/pricing';
import { isLensPackage, rxReady } from '@/site/components/product/optical';
import { T, countLabel } from '@/site/components/shop/dict';
import type { ShopList } from './useShop';

/** "237 produkte · Që nga 28 € · Gati për dioptri · Kujdes+ për çdo kornizë": what the opening says in numbers. */
export function useFacts({ scope, sale, onSale }: ShopList) {
  const t = useDict(T);
  const ts = useDict(site);
  const lang = useLang();
  return useMemo(() => {
    const cheapest = scope.filter((p) => !priceOnRequest(p)).sort((a, b) => basePrice(a) - basePrice(b))[0];
    const lab = scope.length > 0 && scope.every(isLensPackage);
    const pct = maxSalePct(scope, onSale);
    return [
      countLabel(t, lang, scope.length),
      cheapest && !cheapest.quoteOnly && t('fromPrice', { price: money(basePrice(cheapest), lang, { decimals: basePrice(cheapest) % 1 !== 0 }) }) + (cheapest.unit !== 'kom' ? ` ${perUnit(cheapest.unit, lang)}` : ''),
      lab && t('labMade'),
      !lab && scope.some(rxReady) && t('rxAvail'),
      scope.some((p) => p.installation?.available) && t('careAvail'),
      sale && ts('sale') + (pct > 0 ? ` ${t('upTo')} −${pct}%` : ''),
    ]
      .filter(Boolean)
      .join(' · ');
  }, [scope, sale, onSale, t, ts, lang]);
}

/** The first sentence of a text and what comes after it. */
export function firstSentence(text: string): [string, string] {
  const end = /[.!?]\s+(?=\S)/.exec(text);
  return end ? [text.slice(0, end.index + 1), text.slice(end.index + end[0].length)] : [text, ''];
}

/** The CMS's description of the category, large, after the wall. */
export function About({ category }: { category: Category }) {
  const l = useL();
  const text = l(category.description);
  return text ? <p className="lk-wrap lk-wall-about">{text}</p> : null;
}
