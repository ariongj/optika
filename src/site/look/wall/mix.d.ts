import type { Product } from '@/lib/types';

/** The first view of all products together: see mix.js. `list`: the most popular first. */
export function mixed(list: Product[], width?: (src: string) => number | undefined): Product[];
