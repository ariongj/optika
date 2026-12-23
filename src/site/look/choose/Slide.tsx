// A slider for a finger: a thick line, a large round handle, and a word at each end. A real input underneath.
import type { CSSProperties } from 'react';
import './lens.css';

export function Slide({ value, min, max, step = 1, onChange, label, text, ends, className }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; label: string; /** what the value means, for people who do not see it */ text?: string; ends?: [string, string]; className?: string }) {
  return (
    <div className={className ? `lk-choose-slider ${className}` : 'lk-choose-slider'}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        aria-valuetext={text}
        style={{ '--at': `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
      />
      {ends && (
        <p aria-hidden>
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </p>
      )}
    </div>
  );
}
