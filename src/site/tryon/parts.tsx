import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Check, ChevronDown, Copy, Download, Glasses, Ruler, ScanFace, RotateCcw, Trash2, X } from 'lucide-react';
import type { Category, Product, ProductOption } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { focusStyle } from '@/site/look/frameFocus';
import { useWide } from '@/site/look/ground';
import { useDict, useL, useLang } from '@/i18n';
import { basePrice, isOnSale } from '@/lib/pricing';
import { money } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { FrameDims } from './frames';
import { MIRROR } from '@/site/look/mirror/texts';
import { TRY } from './dict';

/* ------------------------------------------------------------------ */
/* Words on the mirror (permission, fallbacks, errors, photo prompt)    */
/* ------------------------------------------------------------------ */
export function StageCard({
  icon,
  title,
  text,
  detail,
  note,
  children,
  tone = 'default',
}: {
  icon: ReactNode;
  title: string;
  text?: ReactNode;
  /** Small technical detail under the friendly message (error name / message). */
  detail?: string | null;
  /** Extra note under the actions (e.g. the in-app browser hint). */
  note?: ReactNode;
  children?: ReactNode;
  tone?: 'default' | 'alert';
}) {
  const t = useDict(TRY);
  const wide = useWide();
  return (
    <div className={cn('lk-try-message', !wide && 'on-dark')} data-ground={wide ? 'white' : 'dark'}>
      {/* m-auto centres the words but, unlike place-items, never pushes a long message out of reach above the top */}
      <div className="lk-mirror-in m-auto w-full max-w-[520px]">
        <span className={cn('lk-try-sign', tone === 'alert' && 'text-(--lk-gold) lg:text-(--lk-error)')}>{icon}</span>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {detail && (
          <p className="break-words font-mono text-[14px]! leading-snug! text-(--lk-quiet-dark) lg:text-(--lk-quiet)">
            <span className="sr-only">{t('techDetail')}: </span>
            {detail}
          </p>
        )}
        {children && <div className="lk-try-choices">{children}</div>}
        {note}
      </div>
    </div>
  );
}

/** "Open in Safari / Chrome" hint for in-app browsers (Instagram, Facebook, TikTok…), with a copy-link button. */
export function InAppNote({ onCopy }: { onCopy: () => void }) {
  const t = useDict(TRY);
  return (
    <div className="mt-6 grid justify-items-start gap-2 border-t border-current/25 pt-4">
      <p>{t('inAppNote')}</p>
      <button type="button" onClick={onCopy} className="lk-more max-lg:text-white">
        <Copy /> {t('copyLink')}
      </button>
    </div>
  );
}

/** A round button on the mirror. */
export function StageIconButton({ label, onClick, children, buttonRef, ...rest }: { label: string; onClick: () => void; children: ReactNode; buttonRef?: Ref<HTMLButtonElement>; 'aria-pressed'?: boolean; 'aria-expanded'?: boolean; 'aria-controls'?: string; 'data-hint'?: boolean }) {
  return (
    <button ref={buttonRef} type="button" onClick={onClick} aria-label={label} title={label} className="lk-try-round" {...rest}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Range field                                                         */
/* ------------------------------------------------------------------ */
export function RangeField({ label, value, display, min, max, step = 1, onChange, disabled }: { label: string; value: number; display: string; min: number; max: number; step?: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className={cn('block min-w-0', disabled && 'opacity-45')}>
      <span className="flex items-baseline justify-between gap-2 text-[15px] font-bold">
        <span>{label}</span>
        <span className="tabular-nums">{display}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="h-11 w-full cursor-pointer accent-(--lk-gold) disabled:cursor-not-allowed" />
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* The controls of the fit and of the view                             */
/* ------------------------------------------------------------------ */
/** `stepwise` (phones and tablets, below the mirror): one of them at a time, chosen by its name. Escape closes. */
export function Tools({ open, title, reset, onClose, stepwise, parts }: { open: boolean; title: string; reset: ReactNode; onClose: () => void; stepwise: boolean; parts: { name: string; body: ReactNode }[] }) {
  const m = useDict(MIRROR);
  const [at, setAt] = useState(0);
  const latest = useRef(onClose);
  latest.current = onClose;
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="dialog"], .lk-try-compare[data-big]') && latest.current();
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open]);
  const close = (
    <button type="button" onClick={onClose} aria-label={m('try_close')} title={m('try_close')} className="lk-try-shut">
      <X />
    </button>
  );
  return (
    <section id="tryon-tools" aria-label={title} data-ground={stepwise ? 'dark' : 'white'} data-open={open || undefined} data-stepwise={stepwise || undefined} className={cn('lk-try-tools', stepwise && 'on-dark')}>
      <div className="lk-try-tools-head">
        {stepwise ? (
          <div role="group" aria-label={title} className="lk-try-parts">
            {parts.map((p, i) => (
              <button key={p.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <h2>{title}</h2>
        )}
        {!stepwise && reset}
        {close}
      </div>
      {parts.map((p, i) => (
        <div key={p.name} hidden={stepwise && i !== at} className="lk-try-part">
          {p.body}
        </div>
      ))}
      {stepwise && at < parts.length - 1 && <div className="lk-try-reset">{reset}</div>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Colour swatches                                                     */
/* ------------------------------------------------------------------ */
const isLight = (hex?: string) => {
  const m = /^#?([\da-f]{6})$/i.exec(hex ?? '');
  if (!m) return false;
  const n = parseInt(m[1], 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 170;
};

/** Colour picker. `compact` (phones, on the mirror): the name of the colour is for screen readers only. */
export function ColorSwatches({ option, value, onChange, compact }: { option: ProductOption; value: string; onChange: (id: string) => void; compact?: boolean }) {
  const l = useL();
  const lang = useLang();
  const selected = option.values.find((v) => v.id === value);
  return (
    <fieldset className="lk-try-colors" data-compact={compact || undefined}>
      <legend className={cn(compact && 'sr-only')}>
        {l(option.name)}: <b>{selected ? l(selected.label) : '—'}</b>
        {!!selected?.priceDelta && <span> (+{money(selected.priceDelta, lang, { decimals: false })})</span>}
      </legend>
      <div>
        {option.values.map((v) => {
          const on = v.id === value;
          return (
            <button key={v.id} type="button" onClick={() => onChange(v.id)} aria-label={l(v.label)} aria-pressed={on} title={l(v.label)}>
              <span style={{ background: v.swatch }}>{on && <Check className={cn('h-4 w-4', isLight(v.swatch) ? 'text-(--lk-ink)' : 'text-white')} strokeWidth={3} />}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* Frames                                                              */
/* ------------------------------------------------------------------ */
interface PickerProps {
  products: Product[];
  categories: Category[];
  filter: string;
  onFilter: (id: string) => void;
  value: string | undefined;
  onChange: (p: Product) => void;
}

/** The frames of the active filter, a page at a time (the shop has hundreds). A selected frame that is not on the
 *  shown pages yet (e.g. opened from its product page) leads the list. */
function usePaged(products: Product[], filter: string, value: string | undefined, page: number) {
  const all = filter === 'all' ? products : products.filter((p) => p.categoryId === filter);
  const [paging, setPaging] = useState({ filter, n: page });
  const n = paging.filter === filter ? paging.n : page;
  const shown = all.slice(0, n);
  const lead = shown.some((p) => p.id === value) ? undefined : all.find((p) => p.id === value);
  return {
    total: all.length,
    shown: lead ? [lead, ...shown] : shown,
    rest: Math.max(0, all.length - n - (lead ? 1 : 0)),
    more: () => setPaging({ filter, n: n + page }),
  };
}

/** A frame's photo, always equally large (a colour of its own while it loads). */
function Thumb({ src }: { src: string | undefined }) {
  return (
    <span className="lk-try-thumb">
      <Img src={src ?? ''} small alt="" style={focusStyle(src, { ratio: 1, fill: 0.86 }) as CSSProperties} />
    </span>
  );
}

/** Computers: two across, below each other beside the mirror; the kinds as words. */
// memo: the studio re-renders on every tracking status / loading tick; the picker only changes with its props
export const FramePicker = memo(function FramePicker({ products, categories, filter, onFilter, value, onChange }: PickerProps) {
  const t = useDict(TRY);
  const l = useL();
  const lang = useLang();
  const cats = categories.filter((c) => products.some((p) => p.categoryId === c.id));
  const { total, shown, rest, more } = usePaged(products, filter, value, 24);
  return (
    <section aria-labelledby="tryon-frames">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="tryon-frames" className="text-[22px] font-bold tracking-[-0.02em] text-(--lk-ink)">
          {t('chooseFrame')}
        </h2>
        <span className="shrink-0 text-[15px] text-(--lk-quiet)">{t('framesCount', { n: total })}</span>
      </div>
      {cats.length > 1 && (
        <div className="lk-mirror-words lk-try-kinds">
          <button type="button" aria-pressed={filter === 'all'} onClick={() => onFilter('all')}>
            <span>{t('filterAll')}</span>
          </button>
          {cats.map((c) => (
            <button key={c.id} type="button" aria-pressed={filter === c.id} onClick={() => onFilter(c.id)}>
              <span>{l(c.name)}</span>
            </button>
          ))}
        </div>
      )}
      <div className="lk-try-frames">
        {shown.map((p) => {
          const price = basePrice(p);
          return (
            <button key={p.id} type="button" onClick={() => onChange(p)} aria-pressed={p.id === value}>
              <Thumb src={p.images[0]} />
              <b>{l(p.name)}</b>
              <span className="lk-try-price">
                <span>{money(price, lang, { decimals: price % 1 !== 0 })}</span>
                {isOnSale(p) && <s>{money(p.price, lang, { decimals: false })}</s>}
              </span>
            </button>
          );
        })}
      </div>
      {rest > 0 && (
        <Button variant="outline" className="mt-7 w-full" onClick={more}>
          {t('moreFrames', { n: Math.min(24, rest) })}
        </Button>
      )}
    </section>
  );
});

/** Phones and tablets: one row below the mirror that is swiped; the kinds are the browser's own list at its start. */
export const FrameStrip = memo(function FrameStrip({ products, categories, filter, onFilter, value, onChange }: PickerProps) {
  const t = useDict(TRY);
  const l = useL();
  const stripRef = useRef<HTMLDivElement>(null);
  const cats = categories.filter((c) => products.some((p) => p.categoryId === c.id));
  const { shown, rest, more } = usePaged(products, filter, value, 30);

  // Keep the selected frame in view — scroll the strip only, never the page.
  useEffect(() => {
    const strip = stripRef.current;
    const el = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!strip || !el) return;
    const first = el === strip.querySelector('[aria-pressed]');
    strip.scrollTo({ left: first ? 0 : Math.max(0, el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2), behavior: 'auto' });
  }, [value, filter]);

  return (
    <section aria-label={t('chooseFrame')}>
      <div ref={stripRef} className="lk-try-strip">
        {cats.length > 1 && (
          <label className="lk-try-kind">
            <span aria-hidden>
              {filter === 'all' ? t('filterAll') : l(cats.find((c) => c.id === filter)?.name)}
              <ChevronDown />
            </span>
            <select aria-label={t('chooseFrame')} value={filter} onChange={(e) => onFilter(e.target.value)}>
              <option value="all">
                {t('filterAll')} ({products.length})
              </option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {l(c.name)}
                </option>
              ))}
            </select>
          </label>
        )}
        {shown.map((p) => (
          <button key={p.id} type="button" onClick={() => onChange(p)} aria-pressed={p.id === value} aria-label={l(p.name)} title={l(p.name)}>
            <Thumb src={p.images[0]} />
          </button>
        ))}
        {rest > 0 && (
          <button type="button" onClick={more} aria-label={`+${rest}: ${t('moreFrames', { n: Math.min(30, rest) })}`} className="lk-try-rest">
            +{rest}
          </button>
        )}
      </div>
    </section>
  );
});

/* ------------------------------------------------------------------ */
/* Compare (last two captures)                                         */
/* ------------------------------------------------------------------ */
export interface Capture {
  id: string;
  url: string;
  label: string;
  sub: string;
  width: number;
  height: number;
  /** Where the glasses are in it, 0 to 1 */
  at?: { x: number; y: number; w: number };
}

/** The last two pictures side by side. On computers small in the corner of the mirror; opened, over the whole of it. */
export function Compare({ captures, big, onBig, onDownload, onCompare, onRemove, onClear }: { captures: Capture[]; big: boolean; onBig: (on: boolean) => void; onDownload: (c: Capture) => void; onCompare: () => void; onRemove: (id: string) => void; onClear: () => void }) {
  const t = useDict(TRY);
  const wide = useWide();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!big) return;
    close.current?.focus({ preventScroll: true });
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onBig(false);
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [big, onBig]);
  if (!captures.length) return null;
  return (
    <section aria-labelledby="tryon-compare" data-big={big || undefined} data-ground={wide ? 'white' : 'dark'} className={cn('lk-try-compare', !wide && 'on-dark')}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="tryon-compare">
          {t('compareTitle')} <span className="font-medium tabular-nums">{captures.length}/2</span>
        </h2>
        {big && (
          <button ref={close} type="button" onClick={() => onBig(false)} aria-label={t('compareClose')} title={t('compareClose')} className="lk-try-round">
            <X />
          </button>
        )}
      </div>
      <div className="lk-try-pair">
        {[0, 1].map((i) => {
          const c = captures[i];
          if (!c) return <p key={i}>{t('compareHint')}</p>;
          // turned to the glasses in it (the line baked into the picture itself lies below what is shown here)
          const { x, y, w } = c.at ?? { x: 0.5, y: 0.45, w: 0.6 };
          return (
            <figure key={c.id}>
              <button type="button" onClick={() => onBig(true)} disabled={big} aria-label={`${t('compareTitle')}: ${c.label} · ${c.sub}`}>
                <img src={c.url} alt="" style={{ '--r': c.width / c.height, '--gx': x, '--gy': y, '--gw': w } as CSSProperties} />
              </button>
              <figcaption>
                {c.label} · {c.sub}
              </figcaption>
              <div>
                <button type="button" onClick={() => onDownload(c)} aria-label={`${t('download')}: ${c.label} · ${c.sub}`} title={t('download')}>
                  <Download />
                </button>
                <button type="button" onClick={() => onRemove(c.id)} aria-label={`${t('photoRemove')}: ${c.label} · ${c.sub}`} title={t('photoRemove')}>
                  <X />
                </button>
              </div>
            </figure>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-6">
        {captures.length === 2 && (
          <button type="button" onClick={onCompare} className="lk-more">
            <Download /> {t('compareDownload')}
          </button>
        )}
        <button type="button" onClick={onClear} className="lk-more">
          <Trash2 /> {t('compareClear')}
        </button>
      </div>
    </section>
  );
}

export function ResetButton({ onClick, label }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="lk-more text-[15px]!">
      <RotateCcw className="h-4! w-4!" /> <span>{label}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Measurements + how it works                                         */
/* ------------------------------------------------------------------ */
export function Measures({ dims }: { dims: FrameDims }) {
  const t = useDict(TRY);
  return (
    <dl className="lk-try-measures">
      {(
        [
          ['mWidth', dims.frameWidth],
          ['mLens', dims.lensWidth],
          ['mBridge', dims.bridgeWidth],
          ['mTemple', dims.templeLength],
        ] as const
      ).map(([key, value]) => (
        <div key={key}>
          <dt>{t(key)}</dt>
          <dd>{value} mm</dd>
        </div>
      ))}
    </dl>
  );
}

export const TRY_STEPS = [
  { icon: ScanFace, title: 'step1Title', text: 'step1' },
  { icon: Glasses, title: 'step2Title', text: 'step2' },
  { icon: Ruler, title: 'step3Title', text: 'step3' },
] as const;
