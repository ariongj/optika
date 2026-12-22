import { useCallback, useMemo } from 'react';
import { Link } from '@/lib/router-links';
import { defineDict, useDict, useLang } from '@/i18n';
import { money } from '@/lib/format';
import type { Service } from '@/lib/types';
import { useDb } from '@/store/db';
import { resolveService } from './availability';

/**
 * What the services cost, everywhere on the site from the saved service (CMS: Appointments → Services): an amount, free
 * (0), or no price — then it is confirmed by phone.
 */
const P = defineDict({
  me: {
    free: 'Besplatno',
    ask: 'Cena telefonom',
    tag: '{p} · besplatno uz okvir',
    cost: '{p} — besplatno uz kupovinu okvira',
    fact: 'Pregled {p} — besplatno uz okvir',
    line: 'Pregled {p} — besplatan uz kupovinu okvira',
    says: 'Pregled vida košta {p} — besplatan je uz kupovinu okvira.',
    lineFree: 'Pregled vida je besplatan',
    lineAsk: 'Pregled vida: cena telefonom, besplatno uz okvir',
    saysAsk: 'Cenu pregleda vida potvrđujemo telefonom — uz kupovinu okvira je besplatan.',
  },
  sq: {
    free: 'Falas',
    ask: 'Çmimi me telefon',
    tag: '{p} · falas me kornizë',
    cost: '{p} — falas me blerjen e kornizës',
    fact: 'Kontrolli {p} — falas me kornizë',
    line: 'Kontrolli {p} — falas me blerjen e kornizës',
    says: 'Kontrolli i syve kushton {p} — falas me blerjen e kornizës.',
    lineFree: 'Kontrolli i syve është falas',
    lineAsk: 'Kontrolli i syve: çmimi me telefon, falas me kornizë',
    saysAsk: 'Çmimin e kontrollit të syve jua konfirmojmë me telefon — me blerjen e kornizës është falas.',
  },
  en: {
    free: 'Free',
    ask: 'Price by phone',
    tag: '{p} · free with a frame',
    cost: '{p} — free with a frame purchase',
    fact: 'Eye exam {p} — free with a frame',
    line: 'Eye exam {p} — free with a frame purchase',
    says: 'An eye exam costs {p} — free when you buy a frame.',
    lineFree: 'The eye exam is free',
    lineAsk: 'Eye exam: price by phone, free with a frame',
    saysAsk: 'We confirm the price of the eye exam by phone — it is free when you buy a frame.',
  },
});

/** "15 €", "Falas" or "Çmimi me telefon" for a service. */
export function useServicePrice() {
  const t = useDict(P);
  const lang = useLang();
  return useCallback((s: Service | undefined) => (s?.price == null ? t('ask') : s.price > 0 ? money(s.price, lang, { decimals: s.price % 1 !== 0 }) : t('free')), [t, lang]);
}

/** The eye exam's price in a sentence: `tag` and `cost` start with the amount, `fact` and `line` with the exam, `says` is a whole sentence. */
export function useExamPrice() {
  const t = useDict(P);
  const price = useServicePrice();
  const services = useDb((s) => s.services);
  const exam = useMemo(() => resolveService('exam', services), [services]);
  return (form: 'tag' | 'cost' | 'fact' | 'line' | 'says') => {
    if (exam?.price) return t(form, { p: price(exam) });
    if (form === 'tag' || form === 'cost') return price(exam);
    if (exam?.price === 0) return form === 'says' ? `${t('lineFree')}.` : t('lineFree');
    return t(form === 'says' ? 'saysAsk' : 'lineAsk');
  };
}

/** An answer of a questions block: {kontrolli} becomes the sentence with the exam's price, [text](/page) a link. */
export function FaqAnswer({ text }: { text: string }) {
  const exam = useExamPrice();
  return text
    .replaceAll('{kontrolli}', exam('says'))
    .split(/(\[[^\]]+\]\(\/[^)\s]*\))/)
    .map((part, i) => {
      const [, label, to] = part.match(/^\[([^\]]+)\]\((.+)\)$/) ?? [];
      return to ? (
        <Link key={i} to={to} className="font-semibold text-brand-700 underline underline-offset-4">
          {label}
        </Link>
      ) : (
        part
      );
    });
}
