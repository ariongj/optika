import { useId, useMemo } from 'react';
import { ArrowUpRight, Navigation } from 'lucide-react';
import { LogoMark } from '@/components/brand/Logo';
import { buttonClass } from '@/components/ui/Button';
import { useDict } from '@/i18n';
import { useSettings } from '@/store/hooks';
import { cn, rng } from '@/lib/utils';
import { C } from './dict';

/* Stylised, dependency-free "map" of central Mitrovica: a rotated street grid, the
   Ibar running across the top with a tributary joining it, a bridge, two main roads
   crossing at the store and the brand pin. A drawing: it gives no scale and no route, the
   real map opens behind it. The SVG uses `slice` scaling, so its centre (400,320) is always
   the card centre — that's where the pin sits. */
const VW = 800;
const VH = 640;
const CELL = 80;

const MAIN_ROAD = 'M -40 418 C 170 372 300 336 400 320 C 520 301 650 262 840 196';
const CROSS_ROAD = 'M 366 -40 C 382 90 392 210 400 320 C 409 430 432 540 458 680';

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

/** Street name for the road label: "Mbretëresha Teutë 182" → "Mbretëresha Teutë". */
const streetOf = (address: string) => address.replace(/\s+(bb|b\.b\.|\d+[a-z]?)$/i, '').trim();

export function MapCard({ className }: { className?: string }) {
  const c = useDict(C);
  const settings = useSettings();
  const blocks = useBlocks();
  const pathId = useId().replace(/:/g, '');
  const street = streetOf(settings.address);

  return (
    <div className={cn('flex flex-col overflow-hidden rounded-[20px] bg-white ring-1 ring-line sm:rounded-[24px]', className)}>
      <a
        href={settings.mapUrl}
        target="_blank"
        rel="noreferrer"
        aria-hidden
        tabIndex={-1}
        className="group relative block min-h-[300px] flex-1 overflow-hidden bg-[#f0f0f0] sm:min-h-[400px]"
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.02]" aria-hidden>
          <defs>
            <path id={`${pathId}-main`} d={MAIN_ROAD} />
            <path id={`${pathId}-river`} d={RIVER} />
          </defs>
          <rect width={VW} height={VH} fill="#f0f0f0" />

          {/* City blocks + minor streets, slightly rotated for an organic feel */}
          <g transform={`rotate(-11 ${VW / 2} ${VH / 2})`}>
            {blocks.map((b, i) => (
              <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={5} fill={b.park ? '#e9e9e9' : '#e2e2e2'} fillOpacity={b.park ? 1 : b.o} />
            ))}
            {Array.from({ length: 17 }, (_, k) => (k - 3) * CELL).map((p) => (
              <g key={p} stroke="#ffffff" strokeLinecap="round">
                <line x1={p} y1={-300} x2={p} y2={VH + 300} strokeWidth={(p / CELL) % 2 === 0 ? 9 : 5} />
                <line x1={-300} y1={p} x2={VW + 300} y2={p} strokeWidth={(p / CELL) % 2 === 0 ? 9 : 5} />
              </g>
            ))}
          </g>

          {/* Riverside park, rivers and a bridge */}
          <path d={PARK} fill="#e9e9e9" />
          <path d={TRIBUTARY} fill="none" stroke="#d6d6d6" strokeWidth={12} strokeLinecap="round" />
          <path d={RIVER} fill="none" stroke="#d6d6d6" strokeWidth={28} strokeLinecap="round" />
          <text fill="#6b6b6b" fontSize={11} fontWeight={700} letterSpacing={3} dy={4} style={{ fontFamily: 'var(--font-sans)', textTransform: 'uppercase' }}>
            <textPath href={`#${pathId}-river`} startOffset="14%">
              {c('map_river')}
            </textPath>
          </text>

          {/* Main roads */}
          <path d={CROSS_ROAD} fill="none" stroke="#dcdcdc" strokeWidth={19} strokeLinecap="round" />
          <path d={CROSS_ROAD} fill="none" stroke="#ffffff" strokeWidth={16} strokeLinecap="round" />
          {/* Bridge where the cross road meets the river */}
          <g>
            <rect x={366} y={88} width={30} height={46} rx={3} fill="#ffffff" stroke="#c4c4c4" strokeWidth={2} transform="rotate(-6 381 111)" />
          </g>
          <path d={MAIN_ROAD} fill="none" stroke="#d4d4d4" strokeWidth={26} strokeLinecap="round" />
          <path d={MAIN_ROAD} fill="none" stroke="#ffffff" strokeWidth={22} strokeLinecap="round" />
          <text fill="#6b6b6b" fontSize={11} fontWeight={700} letterSpacing={2.4} dy={4} style={{ fontFamily: 'var(--font-sans)', textTransform: 'uppercase' }}>
            <textPath href={`#${pathId}-main`} startOffset="19%">
              {street}
            </textPath>
          </text>
        </svg>

        {/* Pin */}
        <div className="pointer-events-none absolute left-1/2 top-1/2">
          <span className="absolute -left-8 -top-8 h-16 w-16 rounded-full bg-ink/[0.06] ring-1 ring-ink/15" />
          <span className="absolute -left-[5px] -top-[5px] h-2.5 w-2.5 rounded-full bg-ink ring-[3px] ring-white" />
          <svg viewBox="0 0 40 52" className="absolute bottom-[3px] left-0 h-[54px] w-[42px] -translate-x-1/2 drop-shadow-[0_8px_10px_rgb(17_17_17/0.25)] transition-transform duration-500 group-hover:-translate-y-1.5">
            <path d="M20 0C9 0 0 8.7 0 19.5 0 34 20 52 20 52s20-18 20-32.5C40 8.7 31 0 20 0Z" className="fill-brand-600" />
            <circle cx="20" cy="19.5" r="11" fill="#fff" />
            {/* a pair of glasses */}
            <circle cx="15.2" cy="20" r="3.7" fill="none" className="stroke-brand-600" strokeWidth={2.2} />
            <circle cx="24.8" cy="20" r="3.7" fill="none" className="stroke-brand-600" strokeWidth={2.2} />
            <path d="M18.6 19.2 Q20 17.9 21.4 19.2" fill="none" stroke="#111111" strokeWidth={1.6} strokeLinecap="round" />
          </svg>
          <div className="absolute bottom-[68px] left-0 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white py-1.5 pl-2.5 pr-3.5 text-[13px] font-bold text-ink shadow-float ring-1 ring-line">
            <LogoMark className="h-[14px]" />
            {settings.companyName}
          </div>
        </div>
      </a>

      <div className="flex flex-col gap-5 border-t border-line p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7 lg:max-xl:flex-col lg:max-xl:items-start">
        <div className="min-w-0">
          <div className="eyebrow">{c('map_eyebrow')}</div>
          <div className="display mt-2 text-[32px] leading-none text-ink sm:text-[36px]">{settings.city}</div>
          <div className="mt-2.5 text-[14.5px] text-muted">
            {settings.companyName} · {settings.address}
          </div>
        </div>
        <a href={settings.mapUrl} target="_blank" rel="noreferrer" className={buttonClass({ variant: 'dark', className: 'self-start sm:self-auto' })}>
          <Navigation className="h-4 w-4" />
          {c('map_open')}
          <ArrowUpRight className="h-4 w-4 opacity-60" />
        </a>
      </div>
    </div>
  );
}
