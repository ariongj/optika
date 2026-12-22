import type { Category, Lang, Product } from './types';

const FOLD: Record<string, string> = { č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj', ë: 'e', ç: 'c' };

/** Lower-case and strip diacritics so "šipka", "sipka" and "ŠIPKA" all match. */
export function fold(s: string) {
  return s
    .toLowerCase()
    .replace(/[čćšžđëç]/g, (c) => FOLD[c] ?? c)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '');
}

export function searchProducts(products: Product[], categories: Category[], query: string, lang: Lang): Product[] {
  const q = fold(query.trim());
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const scored: { p: Product; score: number }[] = [];
  for (const p of products) {
    const cat = categories.find((c) => c.id === p.categoryId);
    // every language's name counts ("dielli" on the English site, "sunglasses" on the Albanian one)
    const name = fold(`${p.name[lang]} ${p.name.sq} ${p.name.en} ${p.name.me}`);
    // names typed as one word ("rayban", "tomford")
    const joined = name.replace(/[^\p{L}\p{N}]/gu, '');
    const hay = fold(`${name} ${p.short[lang]} ${p.sku} ${cat ? `${cat.name.sq} ${cat.name.en} ${cat.name.me}` : ''}`);
    let score = 0;
    let all = true;
    for (const term of terms) {
      if (name.includes(term)) score += name.startsWith(term) ? 6 : 4;
      else if (hay.includes(term)) score += 1.5;
      else if (term.length > 4 && joined.includes(term.replace(/[^\p{L}\p{N}]/gu, '') || term)) score += 4;
      else all = false;
    }
    if (all && score > 0) scored.push({ p, score: score + Math.log10(p.sold + 10) * 0.3 });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.p);
}
