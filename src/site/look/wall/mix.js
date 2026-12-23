// The first view of all products together. "Most popular" puts the lens packages in front (they are what has been sold most
// often), and a wall that opens with lenses and laboratory photos does not look like a shop for glasses. So this view has an
// order of its own:
//   1. frames only (whatever has a shape), taken from every category in proportion to its size, so optical frames and
//      sunglasses stand side by side
//   2. inside a category the most popular first, but among the next few the one that differs most from its neighbours in
//      shape, colour and brand; photos taken from the front, on a plain ground, are preferred for the first screens
//   3. one pair of smart glasses in every 24 tiles
//   4. everything without a frame (the lens packages) at the end; it has its own page and stands in the sentence
// Plain JavaScript, because the static first screen is drawn with the same function (scripts/openings/wall.mjs).

import { busyGround } from './studio.js';

const AHEAD = 18;
/** For the first view it looks further: the most popular pairs were photographed before the plain ground was set up. */
const FAR = 48;
const SMART = /\/images\/smart\//;
const text = (v) => (v?.en ?? '').trim().toLowerCase();
const specOf = (p, re) => text(p.specs?.find((s) => re.test(text(s.label)))?.value);

/**
 * @param list   products, the most popular first
 * @param width  how much of its photo a pair takes (0 to 1; from the front about .85), or nothing when it is not known
 */
export function mixed(list, width = () => undefined) {
  const frames = new Map();
  const smart = [];
  const rest = [];
  for (const p of list) {
    const shape = specOf(p, /^shape$/);
    if (SMART.test(p.images?.[0] ?? '')) smart.push(p);
    else if (!shape) rest.push(p);
    else {
      const of = frames.get(p.categoryId) ?? [];
      of.push({ p, shape, colour: specOf(p, /colou?r/).split(/[ /]+/).pop() ?? '', brand: p.vendor ?? '', w: width(p.images[0]) ?? 0.8, busy: busyGround(p.images[0]) });
      frames.set(p.categoryId, of);
    }
  }
  const queues = [...frames.values()].map((of) => ({ of, size: of.length, given: 0 }));
  const total = queues.reduce((n, q) => n + q.size, 0);
  const out = [];
  const last = [];
  for (let n = 0; n < total; n++) {
    // whose turn is it: the category that is furthest behind its share
    let q = null;
    for (const x of queues) if (x.of.length && (!q || x.given / x.size < q.given / q.size)) q = x;
    let best = 0;
    let least = Infinity;
    const early = n < 24;
    for (let i = 0; i < Math.min(early ? FAR : AHEAD, q.of.length); i++) {
      const c = q.of[i];
      let cost = i * (early ? 0.07 : 0.12) + (n < 48 && c.w < 0.76 ? 4 : 0) + (c.busy ? (early ? 6 : 1) : 0);
      // the neighbours: next to it, and above it in walls of 2, 4 and 6 across
      for (const [back, weight] of [[1, 3], [2, 2], [4, 1.5], [6, 1.5]]) {
        const o = last[last.length - back];
        if (!o) continue;
        cost += weight * ((o.shape === c.shape ? 1 : 0) + (o.colour === c.colour ? 1 : 0) + (o.brand && o.brand === c.brand ? 0.6 : 0));
      }
      if (cost < least) (least = cost), (best = i);
    }
    const [c] = q.of.splice(best, 1);
    q.given++;
    last.push(c);
    out.push(c.p);
    if (out.length % 24 === 15 && smart.length) out.push(smart.shift());
  }
  return [...out, ...smart, ...rest];
}
