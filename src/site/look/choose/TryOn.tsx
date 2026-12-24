// One sentence over the whole width, and the whole band is the link: on black to the mirror ("Provojini në fytyrën tuaj"),
// to the two questions of the lens guide ("Cila lente ju duhet?") on black on a phone and on gold on a computer, where the
// photos of the lenses are dark enough already.
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { useDict } from '@/i18n';
import { tryOnPath } from '@/site/components/product/optical';
import { useWide } from '../ground';
import { Title } from '../Title';
import { CHOOSE } from './texts';

export function BigLink({ to, title, text, gold: wantsGold }: { to: string; title: string; text: string; gold?: boolean }) {
  const gold = useWide() && wantsGold;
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
