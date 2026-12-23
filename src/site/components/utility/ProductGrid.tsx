import type { Product } from '@/lib/types';
import { Wall } from '@/site/look/Wall';

/** The product wall inside a `.container-x` (search results, suggestions). */
export function ProductGrid({ products, className }: { products: Product[]; className?: string }) {
  return <Wall products={products} bleed className={className} />;
}
