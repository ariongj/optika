import { useId, useMemo, type CSSProperties } from 'react';
import { useDict } from '@/i18n';
import { useSettings } from '@/store/hooks';
import { cn, rng } from '@/lib/utils';
import { More } from '@/site/look/Rows';
import { longestWord } from '@/site/look/Title';
import { useDay } from '@/site/look/visit/useDay';
import { C } from './dict';
import '@/site/look/visit/contact.css';

/* A drawn map of central Mitrovica, from edge to edge (no request to a map service): a rotated street grid, the Ibar
   running across the top with a tributary joining it, a bridge, two main roads crossing at the store, and the pin. The SVG
   uses `slice` scaling, so its centre (400,320) is always the centre of the picture: that's where the pin sits. */
const VW = 800;
const VH = 640;
const CELL = 80;

const MAIN_ROAD = 'M -40 418 C 170 372 300 336 400 320 C 520 301 650 262 840 196';
const CROSS_ROAD = 'M 366 -40 C 382 90 392 210 400 320 C 409 430 432 540 458 680';
const ROUTE = 'M 400 320 C 520 301 650 262 840 196';
/** Main river, west → east above the store */
const RIVER = 'M -40 92 C 90 70 190 128 300 116 C 420 102 520 58 640 74 C 720 84 780 110 860 100';
/** Tributary joining from the south-west */
const TRIBUTARY = 'M 40 700 C 70 560 20 470 70 380 C 112 300 92 220 150 120';
/** Riverside park along the bank */
const PARK = 'M 470 120 C 540 104 610 110 690 128 L 700 186 C 620 176 548 178 482 190 Z';

type Block = { x: number; y: number; w: number; h: number; o: number; park: boolean };

function useBlocks() {
  return useMemo(() => {
    const r = rng(11);
    const out: Block[] = [];
    for (let row = -3; row < 11; row++) {
      for (let col = -3; col < 13; col++) {
        const v = r();
        if (v < 0.07) continue; // empty lot
        const park = v > 0.93;
        const x = col * CELL + 12;
        const y = row * CELL + 12;
        const s = CELL - 24;
        const o = 0.55 + r() * 0.45;
        if (!park && r() > 0.62) {
          // two buildings in one block
          const half = (s - 6) / 2;
          out.push({ x, y, w: s, h: half, o, park });
          out.push({ x, y: y + half + 6, w: s, h: half, o: o * 0.9, park });
        } else out.push({ x, y, w: s, h: s, o, park });
      }
    }
    return out;
  }, []);
}

export function MapCard() {
  const c = useDict(C);
  const settings = useSettings();
  const blocks = useBlocks();
  const pathId = useId().replace(/:/g, '');
  const day = useDay();

  // (its colours are names in contact.css: a map at night on a phone, a paper one on a computer)
  return (
    <section data-ground={day.ground} className={cn('lk-visit-map', day.tone)}>
      <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <path id={`${pathId}-river`} d={RIVER} />
        </defs>
        <rect width={VW} height={VH} fill="var(--m-land)" />

        {/* City blocks + minor streets, slightly rotated for an organic feel */}
        <g transform={`rotate(-11 ${VW / 2} ${VH / 2})`}>
          {blocks.map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.park ? 'var(--m-park)' : 'var(--m-house)'} fillOpacity={b.park ? 1 : b.o} />
          ))}
          {Array.from({ length: 17 }, (_, k) => (k - 3) * CELL).map((p) => (
            <g key={p} stroke="var(--m-street)" strokeLinecap="round">
              <line x1={p} y1={-300} x2={p} y2={VH + 300} strokeWidth={(p / CELL) % 2 === 0 ? 7 : 4} />
              <line x1={-300} y1={p} x2={VW + 300} y2={p} strokeWidth={(p / CELL) % 2 === 0 ? 7 : 4} />
            </g>
          ))}
        </g>

        {/* Riverside park, rivers and a bridge */}
        <path d={PARK} fill="var(--m-park)" />
        <path d={TRIBUTARY} fill="none" stroke="var(--m-river)" strokeWidth={14} strokeLinecap="round" />
        <path d={RIVER} fill="none" stroke="var(--m-river)" strokeWidth={34} strokeLinecap="round" />
        <text dy={5}>
          <textPath href={`#${pathId}-river`} startOffset="12%">
            {c('map_river')}
          </textPath>
        </text>

        {/* Main roads, the bridge */}
        <path d={CROSS_ROAD} fill="none" stroke="var(--m-road)" strokeWidth={14} strokeLinecap="round" />
        <rect x={367} y={86} width={28} height={50} fill="var(--m-bridge)" transform="rotate(-6 381 111)" />
        <path d={MAIN_ROAD} fill="none" stroke="var(--m-road)" strokeWidth={22} strokeLinecap="round" />
        {/* The way to the store */}
        <path d={ROUTE} fill="none" stroke="var(--m-way, var(--lk-gold))" strokeWidth={6} strokeDasharray="0 12" strokeLinecap="round" />
      </svg>

      <span aria-hidden className="lk-visit-map-pin">
        <svg viewBox="0 0 40 52" className="absolute bottom-0 left-0 h-[88px] w-[68px] -translate-x-1/2 lg:h-[128px] lg:w-[98px]">
          <path d="M20 0C9 0 0 8.7 0 19.5 0 34 20 52 20 52s20-18 20-32.5C40 8.7 31 0 20 0Z" fill="var(--lk-gold)" />
          {/* a pair of glasses */}
          <g fill="none" stroke="#0d0d0d" strokeWidth={2.4} strokeLinecap="round">
            <circle cx="13.6" cy="20" r="5.2" />
            <circle cx="26.4" cy="20" r="5.2" />
            <path d="M18.6 19 Q20 17.4 21.4 19" />
          </g>
        </svg>
      </span>

      {/* the whole map leads to the real one */}
      <a href={settings.mapUrl} target="_blank" rel="noreferrer" aria-hidden tabIndex={-1} className="absolute inset-0 z-[2]" />
      <div className="lk-visit-map-in lk-wrap pointer-events-none">
        <h2 style={{ '--n': longestWord(settings.address), '--l': Math.max(12, settings.address.length) } as CSSProperties}>{settings.address}</h2>
        <p>
          {settings.city} · {settings.companyName}
        </p>
        <p className="pointer-events-auto justify-self-start">
          <More href={settings.mapUrl}>{c('map_open')}</More>
        </p>
      </div>
    </section>
  );
}
