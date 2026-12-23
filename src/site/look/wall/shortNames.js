// The one word that tells a product from the others beside it: "Lente progresive" → "Progresive", "Lente ultra të holla
// 1.74" → "1.74". Read from the names of the CMS, so a new product gets its word too; all of them stand in the full name.

const SMALL = new Set(['për', 'per', 'me', 'të', 'te', 'e', 'i', 'dhe', 'ose', 'nga', 'ultra', 'for', 'with', 'and', 'or', 'the', 'of', 'from', 'za', 'sa', 'iz', 'od', 'ili', 'na']);
const wordsOf = (name) => name.replace(/[()[\],;:+]/g, ' ').split(/\s+/).filter(Boolean);

/**
 * @param names  the full names, in the order they stand in
 * @param group  what they all are ("Prescription lenses"): these words tell nothing here
 */
export function shortNames(names, group = '') {
  const low = (w) => w.toLocaleLowerCase();
  const lists = names.map(wordsOf);
  const known = new Set(wordsOf(group).map(low));
  const often = new Map();
  for (const l of lists) for (const w of new Set(l.map(low))) often.set(w, (often.get(w) ?? 0) + 1);
  const common = (w) => names.length > 2 && often.get(low(w)) > names.length / 2;
  return lists.map((l, i) => {
    const word = l.find((w) => /^\d+[.,]\d+$/.test(w)) ?? l.find((w) => !SMALL.has(low(w)) && !known.has(low(w)) && !common(w)) ?? l.find((w) => !common(w)) ?? names[i];
    return word.charAt(0).toLocaleUpperCase() + word.slice(1);
  });
}
