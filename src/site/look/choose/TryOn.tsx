// One sentence over the whole width, and the whole band is the link: to the mirror ("Provojini në fytyrën tuaj") and to the
// two questions of the lens guide ("Cila lente ju duhet?"). On black on a phone, on gold on a computer, where black over the
// whole width would be too much dark on a light page.
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { useDict } from '@/i18n';
import { tryOnPath } from '@/site/components/product/optical';
import { useWide } from '../ground';
import { Title } from '../Title';
import { CHOOSE } from './texts';

export function BigLink({ to, title, text }: { to: string; title: string; text: string }) {
  const gold = useWide();
  return (
    <section data-ground={gold ? 'grey' : 'dark'} className={gold ? 'lk-ground lk-choose-gold' : 'lk-ground on-dark'}>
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
