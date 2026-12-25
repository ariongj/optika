import { useMemo, type HTMLAttributes } from 'react';
import { ArrowRight, CalendarX2, ChevronLeft, ChevronRight, Eye, Phone, Smile } from 'lucide-react';
import { Img } from '@/components/ui/misc';
import { WhatsAppIcon } from '@/components/brand/Social';
import { useDict, useL, useLang } from '@/i18n';
import { useSettings } from '@/store/hooks';
import { date, waDigits } from '@/lib/format';
import type { Lang, Service } from '@/lib/types';
import { cn } from '@/lib/utils';
import { addDays, dayKey, fromMin, sameClock, startOfDay, wallDate } from '@/admin/components/appointments/dates';
import type { DaySlot } from '@/admin/components/appointments/rules';
import { tight } from '@/site/components/company/data';
import { telHref } from '@/site/components/content/posts';
import { SERVICE_IMAGE, WINDOW, firstFree, isFree, locationOf, type Ctx, type DayInfo } from './availability';
import { bk } from './dict';
import { cap } from './parts';
import { useServicePrice } from './price';

type T = ReturnType<typeof useDict<typeof bk.me>>;

/** "Sot" / "Nesër" / "Hën 13 tet" */
export function shortDay(d: Date | string, now: number, lang: Lang, t: T) {
  const k = dayKey(d);
  if (k === dayKey(now)) return t('today');
  if (k === dayKey(addDays(startOfDay(now), 1))) return t('tomorrow');
  return date(wallDate(d), lang, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "E hënë 13 tetor" */
/** "e hënë 13 tetor" — inside a sentence */
export const midDay = (d: Date | string, lang: Lang) => date(wallDate(d), lang, { weekday: 'long', day: 'numeric', month: 'long' });

/** "E hënë 13 tetor" — standalone */
export const longDay = (d: Date | string, lang: Lang) => cap(midDay(d, lang));

/** What the page wants to know of a list of choices: by finger, mouse or which key it is used (see `keys` in BookingPage) */
type ListKeys = Pick<HTMLAttributes<HTMLElement>, 'onKeyDown' | 'onPointerDown'>;

const focusRing = 'has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-600/25';

/* ------------------------------------------------------------------ */
/* 1 · Service                                                         */
/* ------------------------------------------------------------------ */
export function ServicePicker({ services, value, onChange, ctx, keys }: { services: Service[]; value: string; onChange: (id: string) => void; ctx: Ctx; keys?: ListKeys }) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  const settings = useSettings();
  const price = useServicePrice();
  const firsts = useMemo(() => new Map(services.map((s) => [s.id, firstFree(s, ctx)] as const)), [services, ctx]);
  return (
    <fieldset className="min-w-0" {...keys}>
      <legend className="sr-only">{t('s1')}</legend>
      <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-1 xl:grid-cols-2">
        {services.map((s, i) => {
          const on = s.id === value;
          const first = firsts.get(s.id);
          const img = SERVICE_IMAGE[s.id];
          const loc = locationOf(s, settings);
          const Sign = s.id === 'sv-femije' ? Smile : Eye;
          return (
            <label
              key={s.id}
              className={cn(
                // (phones: only the name stands beside the picture, the words have the whole width)
                'relative grid scroll-my-24 cursor-pointer grid-cols-[56px_minmax(0,1fr)] grid-rows-[auto_1fr] gap-x-3.5 rounded-2xl border bg-white p-3.5 transition-[border-color,box-shadow,background-color] duration-200 sm:grid-cols-[72px_minmax(0,1fr)]',
                services.length % 2 === 1 && i === services.length - 1 && 'sm:col-span-2 lg:col-span-1 xl:col-span-2',
                on ? 'border-ink bg-paper/40 shadow-[0_0_0_1px_var(--color-ink)]' : 'border-line hover:border-ink/30',
                focusRing,
              )}
            >
              <input type="radio" name="bk-service" value={s.id} checked={on} onChange={() => onChange(s.id)} className="sr-only" />
              <span className="relative h-14 w-14 overflow-hidden rounded-xl bg-sand sm:row-span-2 sm:h-[72px] sm:w-[72px]">
                {img ? (
                  <Img src={img} small alt="" className="h-full w-full object-cover object-[50%_60%]" />
                ) : (
                  <span className="grid h-full w-full place-items-center text-ink">
                    <Sign className="h-6 w-6" strokeWidth={1.6} />
                  </span>
                )}
              </span>
              <span className="self-center pr-8 text-[15.5px] font-semibold leading-snug text-ink sm:self-start">{l(s.name)}</span>
              <span className="col-span-2 mt-3 flex min-w-0 flex-col sm:col-span-1 sm:col-start-2 sm:mt-1">
                {s.description && <span className="text-[13px] leading-snug text-muted">{tight(l(s.description))}</span>}
                <span className="mt-auto pt-2.5 text-[13px] font-semibold text-ink-soft">{/* (a line breaks between the facts, never inside one) */}
                  {[t('min', { n: s.durationMin }), price(s), loc?.name].filter(Boolean).map((x) => String(x).replace(/ /g, '\u00a0')).join('\u00a0· ')}
                </span>
                <span className={cn('mt-1 flex items-center gap-1.5 text-[13px] font-semibold', first ? 'text-emerald-700' : 'text-muted')}>
                  <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', first ? 'bg-emerald-600' : 'bg-muted/50')} />
                  {first ? t('firstFree', { when: `${shortDay(first.start, ctx.now, lang, t)} · ${first.label}` }) : t('noneSoon')}
                </span>
              </span>
              <span aria-hidden className={cn('absolute right-3.5 top-3.5 grid h-5 w-5 place-items-center rounded-full border-2 transition-colors', on ? 'border-ink' : 'border-ink/20')}>
                <span className={cn('h-2.5 w-2.5 rounded-full bg-ink transition-transform', on ? 'scale-100' : 'scale-0')} />
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* 2 · Day                                                             */
/* ------------------------------------------------------------------ */
export function DayNav({ days, offset, maxOffset, onOffset }: { days: DayInfo[]; offset: number; maxOffset: number; onOffset: (o: number) => void }) {
  const t = useDict(bk);
  const lang = useLang();
  if (!days.length) return null;
  const range = `${date(days[0].date, lang, { day: 'numeric', month: 'short' })} – ${date(days[days.length - 1].date, lang, { day: 'numeric', month: 'short' })}`;
  const btn = 'grid h-9 w-9 max-sm:h-11 max-sm:w-11 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-ink/30 disabled:pointer-events-none disabled:opacity-35';
  return (
    <div className="flex items-center gap-1.5">
      <span className="hidden text-[13px] font-semibold tabular-nums text-ink-soft sm:inline">{range}</span>
      <button type="button" className={cn(btn, 'sm:ml-2')} disabled={offset <= 0} onClick={() => onOffset(Math.max(0, offset - WINDOW))} aria-label={t('prevDays')} title={t('prevDays')}>
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button type="button" className={btn} disabled={offset >= maxOffset} onClick={() => onOffset(Math.min(maxOffset, offset + WINDOW))} aria-label={t('nextDays')} title={t('nextDays')}>
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function DayPicker({ days, value, onChange, now }: { days: DayInfo[]; value: string; onChange: (key: string) => void; now: number }) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  const today = dayKey(now);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{t('daysLabel')}</legend>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0 sm:pb-0">
        {days.map((d) => {
          const on = d.key === value;
          const off = d.free === 0;
          const status = !d.open ? (d.exception ? l(d.exception.label) : t('closed')) : !d.slots.length ? t('none') : off ? t('full') : t('freeShort', { n: d.free });
          const full = `${longDay(d.date, lang)} — ${off ? status : d.free === 1 ? t('freeOne') : t('freeN', { n: d.free })}`;
          const relative = d.key === today ? t('today') : d.key === dayKey(addDays(startOfDay(now), 1)) ? t('tomorrow') : date(d.date, lang, { weekday: 'short' });
          return (
            <label
              key={d.key}
              title={full}
              className={cn(
                'relative flex w-[76px] shrink-0 snap-start flex-col items-center rounded-2xl border px-1.5 pb-2.5 pt-2 text-center transition-[border-color,background-color,box-shadow] sm:w-auto',
                off ? 'cursor-not-allowed border-dashed border-line bg-paper/60 text-muted' : 'cursor-pointer',
                on ? 'border-ink bg-ink text-paper' : !off && 'border-line bg-white text-ink hover:border-ink/35',
                focusRing,
              )}
            >
              <input type="radio" name="bk-day" value={d.key} checked={on} disabled={off} onChange={() => onChange(d.key)} className="sr-only" aria-label={full} />
              <span className={cn('max-w-full truncate font-mono text-[11px] font-medium uppercase tracking-[0.06em]', on ? 'text-paper/75' : 'text-muted')}>{relative}</span>
              <span className={cn('display mt-0.5 text-[26px] leading-none', off && !on && 'text-muted/80')}>{d.date.getDate()}</span>
              <span className={cn('mt-0.5 text-[11.5px]', on ? 'text-paper/75' : 'text-muted')}>{date(d.date, lang, { month: 'short' })}</span>
              <span
                className={cn(
                  'mt-1.5 line-clamp-1 max-w-full text-[11px] font-semibold leading-tight',
                  on ? 'text-brand-400' : off ? 'text-muted' : 'text-emerald-700',
                )}
              >
                {status}
              </span>
              {d.exception && d.open && <span aria-hidden className={cn('absolute right-2 top-2 h-1.5 w-1.5 rounded-full', on ? 'bg-amber-300' : 'bg-amber-500')} />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* 3 · Time                                                            */
/* ------------------------------------------------------------------ */
const GROUPS = [
  { key: 'morning', to: 12 * 60 },
  { key: 'afternoon', to: 17 * 60 },
  { key: 'evening', to: 24 * 60 },
] as const;

export function TimePicker({
  info,
  value,
  onChange,
  nextFree,
  onJump,
  keys,
}: {
  info: DayInfo;
  value: string;
  onChange: (start: string) => void;
  nextFree?: DayInfo;
  onJump: (key: string) => void;
  keys?: ListKeys;
}) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  const reduced = info.exception && info.open && info.slots.length ? info.exception : undefined;

  if (!info.free) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl bg-paper px-4 py-4 ring-1 ring-inset ring-line sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2.5 text-[14px] text-ink-soft">
          <CalendarX2 className="h-4 w-4 shrink-0 text-muted" />
          {!info.open ? t('dayClosed') : info.slots.length ? t('dayFull') : t('none')}
        </p>
        {nextFree && (
          <button type="button" onClick={() => onJump(nextFree.key)} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand-700 hover:underline">
            {t('nextFree', { day: longDay(nextFree.date, lang) })} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }

  let from = 0;
  const groups = GROUPS.map((g) => {
    const slots = info.slots.filter((s) => s.minutes >= from && s.minutes < g.to);
    from = g.to;
    return { key: g.key, slots };
  }).filter((g) => g.slots.length);

  return (
    <fieldset className="min-w-0" {...keys}>
      <legend className="sr-only">{t('timesLabel')}</legend>
      {reduced && (
        <p className="mb-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900 ring-1 ring-inset ring-amber-600/20">
          {l(reduced.label)} · {t('reducedHours', { from: reduced.from ?? '', to: reduced.to ?? '' })}
        </p>
      )}
      <div className="space-y-5">
        {groups.map((g) => (
          <div key={g.key}>
            <div className="meta mb-2">{t(g.key)}</div>
            <div className="grid grid-cols-3 gap-2 min-[420px]:grid-cols-4 sm:grid-cols-5 xl:grid-cols-6">
              {g.slots.map((s) => (
                <SlotButton key={s.start} slot={s} on={s.start === value} onChange={onChange} />
              ))}
            </div>
          </div>
        ))}
      </div>
      {/* visitors abroad (diaspora): the times are the shop's, not their own clock */}
      {info.slots.length > 0 && !sameClock(info.slots[0].start) && <p className="mt-4 text-[12.5px] leading-snug text-muted">{t('tzNote')}</p>}
    </fieldset>
  );
}

function SlotButton({ slot, on, onChange }: { slot: DaySlot; on: boolean; onChange: (start: string) => void }) {
  const t = useDict(bk);
  const free = isFree(slot);
  return (
    <label
      className={cn(
        'relative grid h-11 scroll-my-24 place-items-center rounded-xl border text-[14.5px] font-semibold tabular-nums transition-[border-color,background-color,color,box-shadow]',
        !free ? 'cursor-not-allowed border-transparent bg-paper text-muted/60 line-through decoration-muted/40' : 'cursor-pointer',
        on ? 'border-ink bg-ink text-paper' : free && 'border-line bg-white text-ink hover:border-ink/35',
        focusRing,
      )}
      title={free ? undefined : t('taken')}
    >
      <input type="radio" name="bk-time" value={slot.start} checked={on} disabled={!free} onChange={() => onChange(slot.start)} className="sr-only" aria-label={free ? slot.label : `${slot.label} — ${t('taken')}`} />
      {slot.label || fromMin(slot.minutes)}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* No free time in the whole window                                    */
/* ------------------------------------------------------------------ */
export function NoSlots({ onNext, canNext }: { onNext: () => void; canNext: boolean }) {
  const t = useDict(bk);
  const settings = useSettings();
  const wa = waDigits(settings.whatsapp);
  return (
    <div className="mt-4 rounded-2xl bg-paper p-5 text-center ring-1 ring-inset ring-line sm:p-6">
      <CalendarX2 className="mx-auto h-7 w-7 text-muted" strokeWidth={1.6} />
      <h3 className="mt-3 text-[16px] font-semibold text-ink">{t('noSlotsTitle')}</h3>
      <p className="mx-auto mt-1 max-w-md text-[13.5px] text-muted">{t('noSlotsText')}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {canNext && (
          <button type="button" onClick={onNext} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-paper transition hover:bg-ink-soft">
            {t('nextDays')} <ChevronRight className="h-4 w-4" />
          </button>
        )}
        <a href={telHref(settings.phone)} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13.5px] font-semibold text-ink transition hover:border-ink/30">
          <Phone className="h-4 w-4" /> {settings.phone}
        </a>
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13.5px] font-semibold text-ink transition hover:border-ink/30">
            <WhatsAppIcon className="h-4 w-4 text-[#25d366]" /> {t('whatsapp')}
          </a>
        )}
      </div>
    </div>
  );
}
