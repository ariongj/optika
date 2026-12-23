// What a lens is for, in one large sentence and three facts, and one honest line of what it does not do.
import type { Product } from '@/lib/types';
import { useDict, useL } from '@/i18n';
import { LG } from '@/site/components/guides/lensDict';
import { TYPES } from '@/site/components/guides/lensData';
import { Title } from '../Title';
import { specOf } from './Bill';

export function LensFacts({ product: p }: { product: Product }) {
  const t = useDict(LG);
  const l = useL();
  // what it is for, what is on it, how long it takes; the CMS may have named them otherwise: then its first three
  const best = [specOf(p, /best for|^use/i), specOf(p, /coating/i), specOf(p, /lead time/i)].filter((s) => !!s);
  const facts = best.length === 3 ? best : p.specs.slice(0, 3);
  const know = TYPES.find((x) => x.id === p.id)?.know;
  return (
    <section data-ground="grey" className="lk-ground lk-choose-facts-of">
      <div className="lk-wrap">
        <Title text={l(p.short).replace(/\.$/, '')} size="h2" />
        <dl>
          {facts.map((s, i) => (
            <div key={i}>
              <dt>{l(s!.label)}</dt>
              <dd>{l(s!.value)}</dd>
            </div>
          ))}
        </dl>
        {know && (
          <p>
            <b>{t('goodToKnow')}.</b> {l(know)}
          </p>
        )}
      </div>
    </section>
  );
}
