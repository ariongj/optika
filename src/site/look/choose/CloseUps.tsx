// Three places of the frame as large as its photo is sharp: the front, its corner, the hinge. Cut out of the frame's own
// photos (pair.ts knows where), edge to edge; under each one fact of the product, in large words.
import { useRef, type CSSProperties } from 'react';
import type { Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { useDict, useL } from '@/i18n';
import { useArrival } from '../moving';
import { Title } from '../Title';
import { specOf } from './Bill';
import { closeUps } from './pair';
import { CHOOSE } from './texts';

export function CloseUps({ product: p }: { product: Product }) {
  const t = useDict(CHOOSE);
  const l = useL();
  const row = useRef<HTMLUListElement>(null);
  // they come into focus once, as they come up
  useArrival(row, () => row.current?.setAttribute('data-in', ''), { rootMargin: '0px 0px -12% 0px' });
  const facts = [specOf(p, /^material/i), specOf(p, /shape/i), specOf(p, /colou?r/i)].filter((s) => !!s);
  // one picture for each fact there is
  const spots = closeUps(p.images).slice(0, facts.length);
  if (spots.length < 2) return null;
  return (
    <section data-ground="soft" className="lk-ground lk-choose-close">
      <div className="lk-wrap">
        <Title text={t('closeUp')} />
      </div>
      {/* (on a phone it is swiped: it can be reached and moved with the keyboard as well) */}
      <ul ref={row} tabIndex={0} aria-label={t('closeUp')} className="no-scrollbar" data-of={spots.length}>
        {spots.map((s, i) => (
          <li key={i}>
            <span style={{ '--x': s.x / 100, '--y': s.y / 100 } as CSSProperties}>
              <Img src={s.src} alt={t('closeUpAlt', { name: l(p.name) })} />
            </span>
            <p>
              {l(facts[i]!.label)}
              <b>{l(facts[i]!.value)}</b>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
