// The writing on the model: fine lines from a part to its name, and two measures drawn across the front. The scene tells once per
// drawn frame where the parts are; the labels are moved with it by transform, without React.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { useDict } from '@/i18n';
import { at, type AnatomyPoint, type AnatomyPoints } from './timeline';
import { ANATOMY, type AnatomyKey } from './texts';

export interface LabelsHandle {
  update(points: AnatomyPoints, progress: number): void;
}

interface Tag {
  on: AnatomyPoint;
  text: AnatomyKey;
  from: number;
  to: number;
  /** from the part to the name (px on a stage of 1440 × 823); tall stages (px at 390 wide): their own, or none */
  wide: [number, number];
  tall?: [number, number];
}

const burst = (n: number): Pick<Tag, 'from' | 'to'> => ({ from: at('burst', 0.62 + n * 0.035), to: at('frame', 0.05) });
const TAGS: Tag[] = [
  { on: 'frame', text: 'tag_frame', ...burst(0), wide: [58, 104], tall: [-30, -46] },
  { on: 'lens', text: 'tag_lens', ...burst(1), wide: [146, 92], tall: [40, 26] },
  { on: 'temple', text: 'tag_temple', ...burst(2), wide: [40, -64], tall: [-34, -40] },
  { on: 'freeHinge', text: 'tag_hinge', ...burst(3), wide: [-44, 34], tall: [-22, -34] },
  { on: 'freeScrew', text: 'tag_screw', ...burst(4), wide: [-40, -26] },
  { on: 'pad', text: 'tag_pad', ...burst(5), wide: [30, -50], tall: [30, 13] },
  { on: 'tip', text: 'tag_tip', ...burst(6), wide: [-40, 34], tall: [8, 66] },

  { on: 'screw', text: 'tag_screw', from: at('hinge', 0.2), to: at('hinge', 0.74), wide: [62, 24], tall: [44, -26] },
  { on: 'hinge', text: 'tag_hinge', from: at('hinge', 0.5), to: at('pads', 0), wide: [-64, 150], tall: [34, 112] },
  { on: 'pad', text: 'tag_pad', from: at('pads', 0.26), to: at('lens', 0), wide: [46, 204], tall: [10, 102] },
  { on: 'padArm', text: 'tag_padArm', from: at('pads', 0.36), to: at('lens', 0), wide: [-56, -84], tall: [-24, -56] },
  { on: 'body', text: 'tag_body', from: at('lens', 0.62), to: at('hard', 0.02), wide: [-14, 74], tall: [54, 12] },
  { on: 'hard', text: 'hard_name', from: at('hard', 0.24), to: at('antireflex', 0), wide: [-46, -58], tall: [-46, -40] },
  { on: 'bounce', text: 'tag_bounce', from: at('antireflex', 0.26), to: at('antireflex', 0.5), wide: [44, -52], tall: [8, 74] },
  { on: 'antireflex', text: 'tag_antireflex', from: at('antireflex', 0.66), to: at('water', 0), wide: [-30, -70], tall: [-40, -46] },
  { on: 'water', text: 'tag_water', from: at('water', 0.24), to: at('water', 0.9), wide: [-50, -58], tall: [-40, -40] },
  { on: 'centreLeft', text: 'tag_centre', from: at('centre', 0.62), to: at('close', 0.02), wide: [44, -168], tall: [12, -84] },
  { on: 'pd', text: 'tag_pd', from: at('centre', 0.6), to: at('close', 0.02), wide: [34, 160], tall: [18, 84] },
];

/** The three numbers inside the temple, two of them drawn where they belong. */
const SIZES: { a: AnatomyPoint; b: AnatomyPoint; mm: string }[] = [
  { a: 'openInner', b: 'openOuter', mm: '48' },
  { a: 'openOther', b: 'openInner', mm: '19' },
];
const SIZES_FROM = at('frame', 0.36);
const SIZES_TO = at('frame', 0.97);
/** px kept free between a name and the edge of the stage */
const EDGE = 10;

export function Labels({ ref, live }: { ref?: Ref<LabelsHandle>; live: boolean }) {
  const t = useDict(ANATOMY);
  const box = useRef<HTMLDivElement>(null);
  const tags = useRef<(HTMLDivElement | null)[]>([]);
  const sizes = useRef<(HTMLDivElement | null)[]>([]);
  const stage = useRef({ w: 0, h: 0 });
  /** where each name begins and ends, seen from its part, and by how much it is pushed back into the picture */
  const names = useRef<{ from: number; to: number; push: number }[]>([]);

  // the length and angle of the lines depend only on the size of the stage (the names' length on the language)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      stage.current = { w, h };
      const tall = w < h;
      // as large as the model is drawn (stage.ts: on a short phone it is smaller)
      const k = tall ? Math.min(1.6, w / 390 / Math.max(1, w / h / 0.5)) : Math.min(1.35, h / 823, w / 1440);
      const crowded = !tall && k < 0.55; // a phone held sideways: the burst's names would lie on top of each other
      TAGS.forEach((tag, i) => {
        const node = tags.current[i];
        if (!node) return;
        const d = tall ? tag.tall : crowded && tag.from < at('frame', 0) ? undefined : tag.wide;
        node.toggleAttribute('hidden', !d);
        if (!d) return;
        const [x, y] = [d[0] * k, d[1] * k];
        node.toggleAttribute('data-left', x < 0);
        node.style.setProperty('--turn', `${Math.atan2(y, x).toFixed(4)}rad`);
        (node.children[1] as HTMLElement).style.width = `${Math.hypot(x, y).toFixed(1)}px`;
        const name = node.children[2] as HTMLElement;
        name.style.left = `${x.toFixed(1)}px`;
        name.style.top = `${y.toFixed(1)}px`;
        name.style.translate = '';
        const long = name.offsetWidth;
        names.current[i] = { from: x < 0 ? x - long : x, to: x < 0 ? x : x + long, push: 0 };
      });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.addEventListener('loadingdone', fit);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener('loadingdone', fit);
    };
  }, [t]);

  useImperativeHandle(
    ref,
    () => ({
      update(points, p) {
        const { w, h } = stage.current;
        TAGS.forEach((tag, i) => {
          const node = tags.current[i];
          if (!node) return;
          const pt = points[tag.on];
          const on = !!pt?.visible && p >= tag.from && p < tag.to;
          if (on !== node.hasAttribute('data-on')) node.toggleAttribute('data-on', on);
          if (!on) return;
          const x = pt.x * w;
          node.style.transform = `translate3d(${x.toFixed(1)}px, ${(pt.y * h).toFixed(1)}px, 0)`;
          // a long name near the edge stays whole
          const n = names.current[i];
          if (!n) return;
          const push = Math.round(Math.max(EDGE - x - n.from, Math.min(0, w - EDGE - x - n.to)));
          if (push === n.push) return;
          n.push = push;
          (node.children[2] as HTMLElement).style.translate = push ? `${push}px` : '';
        });
        SIZES.forEach((s, i) => {
          const node = sizes.current[i];
          if (!node) return;
          const a = points[s.a];
          const b = points[s.b];
          const on = !!a?.visible && !!b?.visible && p >= SIZES_FROM && p < SIZES_TO;
          if (on !== node.hasAttribute('data-on')) node.toggleAttribute('data-on', on);
          if (!on) return;
          const [ax, ay, bx, by] = [a.x * w, a.y * h, b.x * w, b.y * h];
          const turn = `rotate(${Math.atan2(by - ay, bx - ax).toFixed(4)}rad)`;
          const to = (x: number, y: number, more = '') => `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${more}`;
          const [bar, one, two, num] = node.children as unknown as HTMLElement[];
          bar.style.transform = to(ax, ay, `${turn} scaleX(${(Math.hypot(bx - ax, by - ay) / 100).toFixed(4)})`);
          one.style.transform = to(ax, ay, turn);
          two.style.transform = to(bx, by, turn);
          num.style.transform = to((ax + bx) / 2, (ay + by) / 2);
        });
      },
    }),
    [],
  );

  // back to a still picture: nothing to point at
  useEffect(() => {
    if (live) return;
    for (const n of [...tags.current, ...sizes.current]) n?.removeAttribute('data-on');
  }, [live]);

  return (
    <div ref={box} aria-hidden className="anat-tags">
      {SIZES.map((s, i) => (
        <div key={s.mm} ref={(el) => void (sizes.current[i] = el)} className="anat-size">
          <i className="bar" />
          <i className="tick" />
          <i className="tick" />
          <i className="num not-italic">
            <span>{s.mm}</span>
          </i>
        </div>
      ))}
      {TAGS.map((tag, i) => (
        <div key={i} ref={(el) => void (tags.current[i] = el)} className="anat-tag" data-point={tag.on}>
          <i className="dot" />
          <i className="wire" />
          <span className="name">{t(tag.text)}</span>
        </div>
      ))}
    </div>
  );
}
