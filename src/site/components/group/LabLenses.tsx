import { useMemo } from 'react';
import { Link } from '@/lib/router-links';
import { LENS_CATEGORY, labDays } from '@/site/components/product/optical';
import { LB } from '@/site/components/group/labDict';
import { Price } from '@/site/components/Price';
import { Band } from '@/site/look/Band';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { useDict, useL } from '@/i18n';
import { useActiveProducts, useCategories } from '@/store/hooks';

/** Working days a row shows, one round glass for each. */
const SCALE = 7;

/** "2–4" → [2, 4]; "~4" → [4, 4]. */
function range(days: string): [number, number] {
  const m = days.match(/(\d+)\D+(\d+)/);
  if (m) return [Number(m[1]), Number(m[2])];
  const n = Number(days.replace(/\D/g, '')) || SCALE;
  return [n, n];
}

/** What the lab makes: every prescription lens of the shop with its working days, a round glass for each day, and its price. */
export function LabLenses({ id }: { id?: string }) {
  const t = useDict(LB);
  const l = useL();
  const products = useActiveProducts();
  const cats = useCategories();
  const lenses = useMemo(() => products.filter((p) => p.categoryId === LENS_CATEGORY).map((p) => ({ p, days: labDays(p), r: range(labDays(p)) })), [products]);
  const category = cats.find((c) => c.id === LENS_CATEGORY);
  if (!lenses.length) return null;
  const scale = Math.max(SCALE, ...lenses.map((x) => x.r[1]));

  return (
    <Band id={id} className="lk-machine-days" ground="soft">
      <div className="lk-machine-days-head">
        {/* (2–7 stays in one piece) */}
        <Title text={t('leadTitle').replace(/(\d)–(\d)/, '$1\u2060–\u2060$2')} />
        <p>
          <span className="lk-large">{t('makeText')} </span>
          {t('leadText')}
        </p>
      </div>
      <div className="lk-machine-days-scale" aria-hidden>
        <span>{t('leadAxis')}</span>
        <ol>
          {Array.from({ length: scale }, (_, i) => (
            <li key={i}>{i + 1}</li>
          ))}
        </ol>
      </div>
      <ul>
        {lenses.map(({ p, days, r: [from, to] }) => (
          <li key={p.id}>
            <Link to={`/produkt/${p.slug}`} className="link-u">
              {l(p.name)}
            </Link>
            <span className="lk-machine-days-glass" role="img" aria-label={t('days', { days })}>
              {Array.from({ length: scale }, (_, i) => (
                <i key={i} data-on={(i + 1 >= from && i + 1 <= to) || undefined} />
              ))}
            </span>
            <span className="lk-machine-days-text" aria-hidden>
              <span className="lk-small">{days}</span>
              <span className="lk-large">{t('days', { days })}</span>
            </span>
            <Price product={p} size="md" />
          </li>
        ))}
      </ul>
      <div className="lk-machine-days-foot">
        <p>{t('leadNote')}</p>
        {category && <More to={`/produktet/${category.slug}`}>{t('allLenses')}</More>}
      </div>
    </Band>
  );
}
