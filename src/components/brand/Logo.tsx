import { useId } from 'react';
import { cn } from '@/lib/utils';

/*
 * Miftari Vision identity (Brand Guidelines, edition 2026). The monogram is two mirrored lens arcs under one arch that
 * meets at a point of focus. Its outlines are those of the guideline PDF (p.1), in a 256 × 274 box; the wordmark is
 * Montserrat Bold converted to outlines, with the letter positions of the construction drawing (p.7). The marks are one
 * colour: deep charcoal on light grounds, soft white on dark ones (p.7–11). Gold belongs to the app icon (p.26).
 * scripts/prerender-meta.mjs reads ARCH, LENS_L, LENS_R and WORDMARK from this file for the static first screen.
 */
export const ARCH = 'M0 2.78C0 0.87 0.95 0 2.85 0.16C59 3.25 107.06 45.84 128 97.23C148.94 45.84 197 3.25 253.15 0.16C255.05 0 256 0.87 256 2.78L256 18C256 19.59 255.05 20.54 253.15 20.86C182.25 27.28 144.89 95.33 128 156.71C111.11 95.33 73.75 27.28 2.85 20.86C0.95 20.54 0 19.59 0 18L0 2.78Z';
export const LENS_L = 'M0 56.55C0 54.32 1.11 53.45 3.33 53.93A117.53 117.53 0 0 1 3.33 273.05C1.11 273.53 0 272.65 0 270.43L0 255.21C0 253.62 0.79 252.43 2.38 251.64A94.07 94.07 0 0 0 2.38 75.34C0.79 74.55 0 73.36 0 71.77Z';
export const LENS_R = 'M256 56.55C256 54.32 254.89 53.45 252.67 53.93A117.53 117.53 0 0 0 252.67 273.05C254.89 273.53 256 272.65 256 270.43L256 255.21C256 253.62 255.21 252.43 253.62 251.64A94.07 94.07 0 0 1 253.62 75.34C255.21 74.55 256 73.36 256 71.77Z';
const WORDMARK = 'M362.3 173.1V99.1H376.4L408 151.4H400.5L431.4 99.1H445.6L445.7 173.1H429.7L429.5 123.8H432.5L407.8 165.2H400.1L374.8 123.8H378.3V173.1ZM488.3 173.1V99.1H505.5V173.1ZM548 173.1V99.1H603.9V112.9H565.2V173.1ZM563.8 146.2V132.4H599.4V146.2ZM656.4 173.1V113.1H632.7V99.1H697.2V113.1H673.6V173.1ZM718 173.1 751 99.1H767.9L801 173.1H783.1L755.9 107.8H762.7L735.6 173.1ZM734.5 157.3 739 144.3H777.2L781.8 157.3ZM833.7 173.1V99.1H865.3Q880.8 99.1 889.4 106.2Q898 113.4 898 125.9Q898 134.2 894 140.1Q890.1 146.1 882.9 149.3Q875.7 152.5 865.7 152.5H843.2L850.9 145V173.1ZM880.9 173.1 862.3 146.2H880.6L899.3 173.1ZM850.9 146.9 843.2 138.8H864.9Q872.7 138.8 876.7 135.4Q880.6 132 880.6 125.9Q880.6 119.8 876.7 116.4Q872.7 113 864.9 113H843.2L850.9 104.9ZM936.5 173.1V99.1H953.7V173.1ZM1073.3 173.1 1041.3 99.1H1059.9L1087.7 164.7H1076.9L1105.2 99.1H1122.2L1090.3 173.1ZM1153.4 173.1V99.1H1170.6V173.1ZM1237.4 174.4Q1228.6 174.4 1220.4 172Q1212.2 169.6 1207.3 165.9L1213.1 152.9Q1217.8 156.3 1224.3 158.5Q1230.9 160.6 1237.5 160.6Q1242.6 160.6 1245.8 159.6Q1248.9 158.6 1250.3 156.8Q1251.8 155 1251.8 152.7Q1251.8 149.7 1249.4 148Q1247.1 146.2 1243.3 145.1Q1239.5 144 1234.9 143Q1230.3 142 1225.7 140.5Q1221.1 139.1 1217.3 136.8Q1213.4 134.4 1211.1 130.6Q1208.8 126.7 1208.8 120.8Q1208.8 114.5 1212.2 109.3Q1215.6 104.1 1222.5 101Q1229.4 97.8 1240 97.8Q1246.9 97.8 1253.7 99.5Q1260.5 101.1 1265.7 104.3L1260.3 117.3Q1255.2 114.4 1250 113Q1244.8 111.6 1239.8 111.6Q1234.8 111.6 1231.7 112.7Q1228.6 113.9 1227.1 115.7Q1225.7 117.6 1225.7 120Q1225.7 122.9 1228.1 124.7Q1230.4 126.4 1234.2 127.5Q1238.1 128.5 1242.7 129.5Q1247.3 130.5 1251.9 132Q1256.5 133.4 1260.3 135.7Q1264.1 138 1266.4 141.8Q1268.8 145.6 1268.8 151.4Q1268.8 157.6 1265.3 162.9Q1261.9 168.1 1254.9 171.2Q1248 174.4 1237.4 174.4ZM1305.6 173.1V99.1H1322.7V173.1ZM1401.2 174.4Q1392.4 174.4 1385 171.5Q1377.6 168.7 1372.1 163.5Q1366.7 158.3 1363.7 151.3Q1360.6 144.4 1360.6 136.1Q1360.6 127.8 1363.7 120.8Q1366.7 113.9 1372.1 108.7Q1377.6 103.5 1385 100.7Q1392.4 97.8 1401.1 97.8Q1409.9 97.8 1417.3 100.7Q1424.6 103.5 1430.1 108.7Q1435.5 113.8 1438.6 120.8Q1441.6 127.8 1441.6 136.1Q1441.6 144.4 1438.6 151.4Q1435.5 158.4 1430.1 163.5Q1424.6 168.7 1417.3 171.5Q1409.9 174.4 1401.2 174.4ZM1401.1 159.8Q1406.1 159.8 1410.3 158.1Q1414.5 156.4 1417.6 153.2Q1420.8 150.1 1422.5 145.7Q1424.3 141.4 1424.3 136.1Q1424.3 130.8 1422.5 126.5Q1420.8 122.1 1417.6 119Q1414.5 115.8 1410.3 114.1Q1406.1 112.3 1401.1 112.3Q1396.2 112.3 1392 114.1Q1387.7 115.8 1384.6 119Q1381.4 122.2 1379.7 126.5Q1378 130.8 1378 136.1Q1378 141.3 1379.7 145.7Q1381.4 150 1384.6 153.2Q1387.7 156.4 1391.9 158.1Q1396.2 159.8 1401.1 159.8ZM1479.5 173.1V99.1H1493.7L1537.4 152.4H1530.5V99.1H1547.5V173.1H1533.3L1489.6 119.8H1496.4V173.1Z';

type Tone = 'dark' | 'light';
const inkOf = (tone: Tone) => (tone === 'dark' ? 'var(--color-ink)' : '#f5f5f5');

/** The horizontal lock-up: monogram + MIFTARI VISION on one line. */
export function Logo({ className, tone = 'dark' }: { className?: string; tone?: Tone }) {
  return (
    <svg viewBox="0 0 1557 274" fill={inkOf(tone)} className={cn('h-8 w-auto', className)} role="img" aria-label="Miftari Vision">
      <path d={ARCH} />
      <path d={LENS_L} />
      <path d={LENS_R} />
      <path d={WORDMARK} />
    </svg>
  );
}

/** The primary stacked lock-up: the monogram above the name (p.11). For places with room: sign-in, maintenance, print. */
export function LogoStacked({ className, tone = 'dark' }: { className?: string; tone?: Tone }) {
  return (
    <svg viewBox="0 0 718 398" fill={inkOf(tone)} className={cn('h-24 w-auto', className)} role="img" aria-label="Miftari Vision">
      <g transform="translate(231 0)">
        <path d={ARCH} />
        <path d={LENS_L} />
        <path d={LENS_R} />
      </g>
      <path d={WORDMARK} transform="translate(-217 292.4) scale(0.6)" />
    </svg>
  );
}

/** The monogram alone. `accent`: gold arch over white lenses, as on the app icon. */
export function LogoMark({ className, tone = 'dark', accent }: { className?: string; tone?: Tone; accent?: boolean }) {
  return (
    <svg viewBox="0 0 256 274" fill={inkOf(tone)} className={cn('h-8 w-auto', className)} aria-hidden>
      <path d={ARCH} fill={accent ? '#d4af37' : undefined} />
      <path d={LENS_L} />
      <path d={LENS_R} />
    </svg>
  );
}

/** A company of the group: monogram, MIFTARI VISION and the division in JetBrains Mono (p.11). */
export function DivisionLockup({ division, className, tone = 'dark' }: { division: string; className?: string; tone?: Tone }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <LogoMark tone={tone} className="h-8 shrink-0" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className={cn('text-[12px] font-bold uppercase leading-none tracking-[0.14em]', tone === 'dark' ? 'text-ink' : 'text-[#f5f5f5]')}>Miftari Vision</span>
        <span className={cn('font-mono text-[10px] uppercase leading-tight tracking-[0.12em]', tone === 'dark' ? 'text-muted' : 'text-white/60')}>{division}</span>
      </span>
    </span>
  );
}

/** The cover ground of the guidelines (p.20): fluted ribs with a giant faint monogram running off the right edge. Dark sections only. */
export function CoverGround({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="bg-flute absolute inset-0 opacity-60" />
      <svg viewBox="0 0 256 274" fill="#ffffff" className="absolute -right-[12%] -top-[18%] h-[150%] w-auto opacity-[0.045]">
        <path d={ARCH} />
        <path d={LENS_L} />
        <path d={LENS_R} />
      </svg>
    </div>
  );
}

/** Brand pattern (p.19): the monogram tessellated in offset rows, with a single gold mark in the grid. */
export function BrandPattern({ className, tone = 'dark' }: { className?: string; tone?: Tone }) {
  const id = useId();
  const mark = (
    <>
      <path d={ARCH} />
      <path d={LENS_L} />
      <path d={LENS_R} />
    </>
  );
  // one tile = two rows, the second half a step to the right
  const W = 58;
  const H = 94;
  return (
    <svg aria-hidden className={cn('pointer-events-none block h-[94px] w-full', className)}>
      <defs>
        <pattern id={id} width={W} height={H} patternUnits="userSpaceOnUse" fill={tone === 'dark' ? '#dcdcdc' : 'rgb(255 255 255 / 0.1)'}>
          <g transform="translate(9 2) scale(0.156)">{mark}</g>
          <g transform="translate(-20 49) scale(0.156)">{mark}</g>
          <g transform="translate(38 49) scale(0.156)">{mark}</g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
      {/* the gold one covers its grey twin: fifth mark of the first row */}
      <g transform={`translate(${W * 4 + 9} 2) scale(0.156)`} fill={tone === 'dark' ? '#a67c00' : '#d4af37'}>
        {mark}
      </g>
    </svg>
  );
}
