// One sentence over the whole width, on black, and the whole band is the link: to the mirror ("Provojini në fytyrën tuaj"),
// to the two questions of the lens guide ("Cila lente ju duhet?").
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { useDict } from '@/i18n';
import { tryOnPath } from '@/site/components/product/optical';
import { Title } from '../Title';
import { CHOOSE } from './texts';

export function BigLink({ to, title, text }: { to: string; title: string; text: string }) {
  return (
    <section data-ground="dark" className="lk-ground on-dark">
      <Link to={to} className="lk-choose-try lk-wrap">
        <Title text={title} />
        <span>
          {text}
          <i>
            <ArrowRight aria-hidden />
          </i>
        </span>
      </Link>
    </section>
  );
}

export function TryOn({ product }: { product: Product }) {
  const t = useDict(CHOOSE);
  return <BigLink to={tryOnPath(product.slug)} title={t('tryTitle')} text={t('tryText')} />;
}
