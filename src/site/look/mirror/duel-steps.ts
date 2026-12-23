// "Better 1 or 2?": the way through the frame finder. Every press answers one of the five questions the finder already asks
// (finderData.ts) or a part of it, and scoreFrames decides the result as before. What to look for, the shape of the face and
// its width are one press each; the style and the material are found by comparing real frames: two pairs, then the winners.
// Everything here follows from the choices alone, so going back shows exactly the pairs that were there.
import type { Product } from '@/lib/types';
import { scoreFrames, type FrameMatch } from '@/site/components/guides/finderScore';
import { MATERIALS, STYLES, type Answers, type Face, type StepKey } from '@/site/components/guides/finderData';
import { resolveTryOnFrame, type FrameShape } from '@/site/tryon/frames';
import { isAngled, isPlain } from './angled';

export type Duelled = 'style' | 'material';
/** What was pressed in the comparisons, in their order: ids of styles, ids of materials */
export type Picks = Record<Duelled, string[]>;
export const NO_PICKS: Picks = { style: [], material: [] };

export type Step = { key: StepKey; round?: number };
export interface Side {
  id: string;
  product: Product;
}

const ORDER: Record<Duelled, readonly string[]> = {
  // each pair as different as possible
  style: ['classic', 'bold', 'minimal', 'sport'] satisfies (typeof STYLES)[number]['id'][],
  material: ['metal', 'dark', 'warm', 'clear'] satisfies (typeof MATERIALS)[number]['id'][],
};
/** A frame stands for an answer from this many points on (of 100, that answer alone), and only beside the best ones for it */
const LEAST = 70;
const NEAR = 12;
/** The colour a style is shown in, so that the two frames of a pair look different at once */
const SHOWN_IN: Record<string, Answers['material']> = { classic: 'dark', bold: 'warm', minimal: 'metal' };

/** What a pair of round windows shows has to be told apart at a glance: no frame with its sun clip on, and "dark" is dark. */
function clear(p: Product, key: Duelled, id: string, colourId?: string) {
  if (!p.images[0] || (p.categoryId === 'cat-optike' && /klip|clip/i.test(`${p.name.sq} ${p.name.en}`))) return false;
  if (key === 'style' || id === 'metal') return true;
  const hex = p.options.find((o) => o.type === 'swatch')?.values.find((v) => v.id === colourId)?.swatch;
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex ?? '');
  return id !== 'dark' || !m || Math.max(...m.slice(1).map((h) => parseInt(h, 16))) < 96;
}

/** The frames of the shop for what the visitor looks for, sorted by how well they stand for each style and material. */
export function rack(products: Product[], kind: Answers['kind']) {
  const of = (key: Duelled, id: string) => {
    const good = scoreFrames(products, { kind, [key]: id }).filter((m) => m.pct >= LEAST && clear(m.product, key, id, m.colourId));
    const near = good.filter((m) => m.pct >= good[0].pct - NEAR);
    // photos from the front without a price on the lens first; then at least from the front
    for (const fine of [isPlain, (src: string) => !isAngled(src)]) {
      const list = near.filter((m) => fine(m.product.images[0]));
      if (list.length > 2) return list;
    }
    return good;
  };
  const all = { style: new Map<string, FrameMatch[]>(), material: new Map<string, FrameMatch[]>() };
  for (const key of ['style', 'material'] as const)
    for (const id of ORDER[key]) {
      const list = of(key, id);
      // an answer without a frame in the shop is not offered here
      if (list.length > 1) all[key].set(id, list);
    }
  return all;
}
export type Rack = ReturnType<typeof rack>;

/** The two answers that meet in a round, or null when all rounds are over: 0–1, 2–3, then the winners; with three answers 0–1, winner–2. */
export function pairOf(ids: string[], picks: string[], round: number): [string, string] | null {
  const n = ids.length;
  if (n >= 4) return round === 0 ? [ids[0], ids[1]] : round === 1 ? [ids[2], ids[3]] : round === 2 && picks[0] && picks[1] ? [picks[0], picks[1]] : null;
  if (n === 3) return round === 0 ? [ids[0], ids[1]] : round === 1 && picks[0] ? [picks[0], ids[2]] : null;
  if (n === 2) return round === 0 ? [ids[0], ids[1]] : null;
  return null;
}
export const rounds = (n: number) => (n >= 4 ? 3 : Math.max(0, n - 1));

/** All steps in their order. Which there are depends on the frames the shop has. */
export function stepsOf(r: Rack): Step[] {
  return [
    { key: 'kind' },
    { key: 'face' },
    { key: 'fit' },
    ...(['style', 'material'] as const).flatMap((key) => Array.from({ length: Math.max(1, rounds(r[key].size)) }, (_, round) => ({ key, round }))),
  ];
}

const known = (picks: Picks, key: Duelled, ids: string[]) => (picks[key] ?? []).filter((id) => ids.includes(id));

/** The two frames of a round: for each answer the frame that suits the visitor best, and that has not been shown before. */
export function duelAt(r: Rack, products: Product[], answers: Answers, picks: Picks, step: Step): [Side, Side] | null {
  const { kind, face, fit } = answers;
  const shown = new Set(kindPair(products)?.map((s) => s.product.id));
  let last: [Side, Side] | null = null;
  for (const key of ['style', 'material'] as const) {
    if (key === 'material' && step.key === 'style') break;
    const ids = [...r[key].keys()];
    const done = known(picks, key, ids);
    const until = key === step.key ? (step.round ?? 0) : rounds(ids.length) - 1;
    for (let round = 0; round <= until; round++) {
      const pair = pairOf(ids, done, round);
      if (!pair) {
        last = null;
        break;
      }
      const style = key === 'material' ? answers.style : undefined;
      const sides = pair.map((id) => {
        const fits = new Set(r[key].get(id)!.map((m) => m.product.id));
        const best = scoreFrames(products, { kind, face, fit, ...(key === 'style' ? { style: id as Answers['style'], material: SHOWN_IN[id] } : { style, material: id as Answers['material'] }) });
        const m = best.find((x) => fits.has(x.product.id) && !shown.has(x.product.id)) ?? r[key].get(id)![0];
        shown.add(m.product.id);
        return { id, product: m.product };
      });
      last = [sides[0], sides[1]];
    }
  }
  return last;
}

/** For the very first question: an optical frame against a pair of sunglasses. The screen everybody sees first: dark
    tortoise against thin metal, as far as the shop has them. */
export function kindPair(products: Product[]): [Side, Side] | null {
  const best = (a: Answers) => scoreFrames(products, a).find((m) => clear(m.product, 'style', '') && isPlain(m.product.images[0]))?.product;
  const a = best({ kind: 'optical', style: 'bold', material: 'warm' });
  const b = best({ kind: 'sun', style: 'minimal', material: 'metal' });
  return a && b ? [{ id: 'optical', product: a }, { id: 'sun', product: b }] : null;
}

/** A frame of the shop to stand for an answer that is chosen in words: the best one with a photo that shows it well. */
export function frameFor(r: Rack, key: StepKey, id: string, products: Product[]): Product | undefined {
  if (key === 'kind') return kindPair(products)?.find((s) => s.id === id)?.product;
  return key === 'style' || key === 'material' ? r[key].get(id)?.[0].product : undefined;
}

/** For the guide to the shapes of a face: a frame of each shape that suits the face, from the shop, no frame twice. */
export function framesOnFaces(products: Product[], faces: readonly { face: Exclude<Face, 'unknown'>; shapes: readonly FrameShape[] }[]) {
  const taken = new Set<string>();
  const out = new Map<string, Product>();
  // the first shape of every face first: those are seen before anybody presses anything
  for (let i = 0; i < 3; i++)
    for (const { face, shapes } of faces) {
      const shape = shapes[i];
      if (!shape) continue;
      const list = scoreFrames(products, { face }).filter((m) => resolveTryOnFrame(m.product)?.shape === shape && clear(m.product, 'style', '') && isPlain(m.product.images[0]));
      const p = (list.find((m) => !taken.has(m.product.id)) ?? list[0])?.product;
      if (!p) continue;
      taken.add(p.id);
      out.set(`${face} ${shape}`, p);
    }
  return out;
}
