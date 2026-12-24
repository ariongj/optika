import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useDict, useLang } from '@/i18n';
import { money } from '@/lib/format';
import { T } from './dict';
import { nicePrice, priceScale } from './filters';

const STEPS = 1000;
const BINS = 28;
const SIGMA = 0.85;

/** Price filter: distribution histogram, dual-thumb slider and min/max inputs. */
export function PriceRange({
  bounds,
  value,
  onChange,
  prices,
}: {
  bounds: [number, number];
  value: [number, number] | null;
  onChange: (v: [number, number] | null) => void;
  prices: number[];
}) {
  const t = useDict(T);
  const lang = useLang();
  const [lo, hi] = bounds;
  const scale = useMemo(() => priceScale(lo, hi), [lo, hi]);
  const a = Math.min(Math.max(value?.[0] ?? lo, lo), hi);
  const b = Math.max(Math.min(value?.[1] ?? hi, hi), lo);
  const posA = Math.round(scale.toPos(a) * STEPS);
  const posB = Math.round(scale.toPos(b) * STEPS);

  const commit = (na: number, nb: number) => {
    const x = Math.max(lo, Math.min(na, nb));
    const y = Math.min(hi, Math.max(na, nb));
    // a handle at its end is no limit: what comes in later at 20 € belongs to "up to 100 €" too
    onChange(x <= lo && y >= hi ? null : [x <= lo ? 0 : x, y >= hi ? Infinity : y]);
  };

  const fromPos = (pos: number) => (pos <= 0 ? lo : pos >= STEPS ? hi : Math.min(hi, Math.max(lo, nicePrice(scale.toValue(pos / STEPS)))));

  // An arrow key moves the handle by a thousandth of the way, which the round price would take back again: with the keys it goes
  // on to the next round price in that direction. (Not with the pointer: the handle would run ahead of the finger.)
  const byKey = useRef(false);
  const keys = {
    onKeyDown: (e: KeyboardEvent) => void (byKey.current = /^(Arrow|Page)/.test(e.key)),
    onKeyUp: () => void (byKey.current = false),
    onPointerDown: () => void (byKey.current = false),
  };
  const moved = (pos: number, was: number, price: number) => {
    let v = fromPos(pos);
    const dir = Math.sign(pos - was);
    if (byKey.current && dir) for (let p = pos; v === price && p > 0 && p < STEPS; ) v = fromPos((p += dir));
    return v;
  };

  // Smoothed distribution (each product spreads over neighbouring bars) so
  // a handful of products reads as soft hills rather than a barcode.
  const bins = useMemo(() => {
    const out = new Array<number>(BINS).fill(0);
    for (const p of prices) {
      const x = scale.toPos(p) * BINS;
      for (let i = 0; i < BINS; i++) {
        const d = i + 0.5 - x;
        out[i] += Math.exp(-(d * d) / (2 * SIGMA * SIGMA));
      }
    }
    return out;
  }, [prices, scale]);
  const peak = Math.max(0.0001, ...bins);

  return (
    <div className="lk-wall-price">
      {/* Histogram: bars inside the selection are full, outside faded */}
      <div className="lk-wall-hills" aria-hidden>
        {bins.map((n, i) => {
          const mid = ((i + 0.5) / BINS) * STEPS;
          const r = n / peak;
          const empty = r < 0.04;
          return <i key={i} data-in={(!empty && mid >= posA && mid <= posB) || undefined} style={{ height: empty ? '4%' : `${8 + r * 92}%` }} />;
        })}
      </div>

      {/* Two native range inputs on one track: only their thumbs catch the pointer, so both stay draggable */}
      <div className="lk-wall-track" style={{ '--a': posA / STEPS, '--b': posB / STEPS } as CSSProperties}>
        <i />
        <input
          type="range"
          min={0}
          max={STEPS}
          value={posA}
          aria-label={t('priceMin')}
          aria-valuetext={money(a, lang, { decimals: false })}
          {...keys}
          onChange={(e) => commit(Math.min(moved(+e.target.value, posA, a), b), b)}
          style={{ zIndex: posA > STEPS - 40 ? 4 : 3 }}
        />
        <input
          type="range"
          min={0}
          max={STEPS}
          value={posB}
          aria-label={t('priceMax')}
          aria-valuetext={money(b, lang, { decimals: false })}
          {...keys}
          onChange={(e) => commit(a, Math.max(moved(+e.target.value, posB, b), a))}
          style={{ zIndex: 3 }}
        />
      </div>

      <div className="lk-wall-sums">
        <PriceBox label={t('priceMin')} value={a} onCommit={(v) => commit(Math.min(v, b), b)} />
        <PriceBox label={t('priceMax')} value={b} onCommit={(v) => commit(a, Math.max(v, a))} />
      </div>
    </div>
  );
}

function PriceBox({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const done = () => {
    if (draft !== null) {
      const n = parseInt(draft, 10);
      if (!Number.isNaN(n)) onCommit(n);
    }
    setDraft(null);
  };
  return (
    <label>
      <span>{label}</span>
      <span>
        <input
          inputMode="numeric"
          value={draft ?? String(Math.round(value))}
          onFocus={(e) => {
            setDraft(String(Math.round(value)));
            e.currentTarget.select();
          }}
          onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
          onBlur={done}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        €
      </span>
    </label>
  );
}
