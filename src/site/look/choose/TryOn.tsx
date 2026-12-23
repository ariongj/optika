// "Try them on your own face": one sentence over the whole width, and the whole band is the link to the mirror.
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { useDict } from '@/i18n';
import { tryOnPath } from '@/site/components/product/optical';
import { Title } from '../Title';
import { CHOOSE } from './texts';

export function TryOn({ product }: { product: Product }) {
  const t = useDict(CHOOSE);
  return (
    <section data-ground="dark" className="lk-ground on-dark">
      <Link to={tryOnPath(product.slug)} className="lk-choose-try lk-wrap">
        <Title text={t('tryTitle')} max={132} />
        <span>
          {t('tryText')}
          <i>
            <ArrowRight aria-hidden />
          </i>
        </span>
      </Link>
    </section>
  );
}
