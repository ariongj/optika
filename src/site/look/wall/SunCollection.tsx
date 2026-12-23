// The end of the sunglasses: the photo of a collection of the CMS that holds nothing but sunglasses, and the way to it. While
// there is none, the photo the page came with.
import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { useDict, useL, useLang } from '@/i18n';
import { asset } from '@/lib/paths';
import { collectionProducts } from '@/lib/collections';
import { useDb } from '@/store/db';
import { CT, countLabel } from '@/site/components/collections/dict';
import { PhotoBand } from './PhotoBand';
import { coverOf } from './coverOf';

export function SunCollection({ text, products }: { text: string; products: Product[] }) {
  const t = useDict(CT);
  const l = useL();
  const lang = useLang();
  const collections = useDb((s) => s.collections);
  const found = useMemo(() => {
    const here = new Set(products.map((p) => p.id));
    for (const c of collections) {
      // (a photo of products on a plain ground stands on the wall already)
      if (!c.published || !c.image || ['pair', 'bright'].includes(coverOf(c.image).kind)) continue;
      const items = collectionProducts(c, products, { publicOnly: true });
      const all = collectionProducts(c, useDb.getState().products, { publicOnly: true });
      if (items.length > 2 && all.every((p) => here.has(p.id))) return { c, n: items.length };
    }
    return null;
  }, [collections, products]);
  if (!found) return <PhotoBand src={asset('/images/cat/sport.webp')} text={text} at={[0.66, 0.48]} atPhone={[0.5, 0.4]} className="lk-wall-photo-last" />;
  return (
    <PhotoBand src={found.c.image!} text={text} at={[0.6, 0.32]} atPhone={[0.34, 0.3]} className="lk-wall-photo-last">
      <Link to={`/koleksioni/${found.c.slug}`} className="lk-wall-photo-go">
        <span>
          {l(found.c.title)} <small>{countLabel(t, lang, found.n)}</small>
        </span>
        <ArrowRight aria-hidden />
      </Link>
    </PhotoBand>
  );
}
