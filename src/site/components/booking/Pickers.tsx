// What is chosen for a visit: the service as rows, the days as round buttons, the time on an optician's ruler. All three are
// groups of radio buttons (arrow keys, screen readers) that are only drawn that way; `group` begins their names, because the
// booking window can lie over /rezervo. Used by /rezervo and the booking window.
import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useDict, useL, useLang } from '@/i18n';
import { useSettings } from '@/store/hooks';
import { waDigits } from '@/lib/format';
import type { Service } from '@/lib/types';
import { cn } from '@/lib/utils';
import { dayKey, dayName, fromMin, sameClock, weekdayIndex } from '@/admin/components/appointments/dates';
import { telHref } from '@/site/components/content/posts';
import { More } from '@/site/look/Rows';
import { longDay, midDay, shortDay } from '@/site/look/time';
import { MAX_OFFSET, WINDOW } from '@/site/look/visit/useBookingFlow';
import { isFree, locationOf, type DayInfo } from './availability';
import { bk } from './dict';
import { useServicePrice } from './price';
import '@/site/look/visit/ruler.css';

// (moved to look/time.ts, where the whole site finds them)
export { longDay, midDay, shortDay };

/* ------------------------------------------------------------------ */
/* Service                                                             */
/* ------------------------------------------------------------------ */
/**
 * The list opens with the keyboard on the chosen service. The arrow keys only go from one to the next; a press on a row, Enter
 * or the space bar take it and close the list (`onClose` gives the keyboard back to the word that opened it).
 */
export function ServicePicker({ id, services, value, onChange, onClose, group = 'bk' }: { id?: string; group?: string; services: Service[]; value: string; onChange: (id: string) => void; onClose: () => void }) {
  const t = useDict(bk);
  const l = useL();
  const settings = useSettings();
  const price = useServicePrice();
  const box = useRef<HTMLFieldSetElement>(null);
  /** An arrow key is down: the change that comes now is a step, not a choice */
  const stepping = useRef(false);
  useEffect(() => {
    const on = box.current?.querySelector<HTMLInputElement>('input:checked');
    on?.focus({ preventScroll: true });
    on?.closest('label')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, []);
  const keyDown = (e: KeyboardEvent) => {
    stepping.current = e.key.startsWith('Arrow');
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape') return;
    e.preventDefault(); // (Escape: the booking window around the list stays open)
    onClose();
  };
  return (
    <fieldset ref={box} id={id} className="lk-visit-services" onKeyDown={keyDown} onKeyUp={() => (stepping.current = false)} onPointerDown={() => (stepping.current = false)}>
      <legend className="sr-only">{t('s1')}</legend>
      {services.map((s) => {
        const loc = locationOf(s, settings);
        return (
          <label key={s.id}>
            {/* (a click also comes from the arrow keys, and from a press on the chosen one, which closes the list as well) */}
            <input type="radio" name={`${group}-service`} value={s.id} checked={s.id === value} onChange={() => onChange(s.id)} onClick={() => !stepping.current && onClose()} className="sr-only" />
            <span>
              <b>{l(s.name)}</b>
              {s.description && <span>{l(s.description)}</span>}
            </span>
            <span>
              {t('min', { n: s.durationMin })} · {price(s)}
              {loc && !loc.isDefault && <span>{loc.name}</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* Day                                                                 */
/* ------------------------------------------------------------------ */
export function DayPicker({ days, value, onChange, now, offset, onOffset, group = 'bk' }: { group?: string; days: DayInfo[]; value: string; onChange: (key: string) => void; now: number; offset: number; onOffset: (o: number) => void }) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  const today = dayKey(now);
  const row = useRef<HTMLDivElement>(null);
  // the chosen day is in sight when the row is swiped (also after a change that nobody made here)
  useLayoutEffect(() => {
    const box = row.current;
    const on = box?.querySelector<HTMLElement>('label:has(:checked)');
    if (!box || !on) return;
    const pad = parseFloat(getComputedStyle(box).paddingLeft);
    const left = on.offsetLeft - box.scrollLeft;
    if (left < pad || left + on.offsetWidth > box.clientWidth - pad) box.scrollTo({ left: on.offsetLeft - pad, behavior: 'instant' });
  }, [value, days]);
  return (
    <fieldset className="lk-visit-days">
      <legend className="sr-only">{t('daysLabel')}</legend>
      <div ref={row} className="no-scrollbar">
        {days.map((d) => {
          const off = d.free === 0;
          const status = !d.open ? (d.exception ? l(d.exception.label) : t('closed')) : !d.slots.length ? t('none') : off ? t('full') : d.free === 1 ? t('freeOne') : t('freeN', { n: d.free });
          const full = `${longDay(d.date, lang)} — ${status}`;
          return (
            <label key={d.key} title={full}>
              <input type="radio" name={`${group}-day`} value={d.key} checked={d.key === value} disabled={off} onChange={() => onChange(d.key)} className="sr-only" aria-label={full} />
              <span aria-hidden>{d.key === today ? t('today') : dayName(weekdayIndex(d.date), lang, true)}</span>
              <b aria-hidden>{d.date.getDate()}</b>
            </label>
          );
        })}
        <button type="button" disabled={offset <= 0} onClick={() => onOffset(Math.max(0, offset - WINDOW))} aria-label={t('prevDays')} title={t('prevDays')}>
          <ChevronLeft aria-hidden />
        </button>
        <button type="button" disabled={offset >= MAX_OFFSET} onClick={() => onOffset(Math.min(MAX_OFFSET, offset + WINDOW))} aria-label={t('nextDays')} title={t('nextDays')}>
          <ChevronRight aria-hidden />
        </button>
      </div>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* Time                                                                */
/* ------------------------------------------------------------------ */
/** Minutes that share one line of the ruler: half an hour, unless the calendar's own steps do not fit into that. */
const lineOf = (step: number) => (step % 30 === 0 || step === 15 || step === 10 ? 30 : step === 20 ? 60 : step === 5 ? 15 : step);

/**
 * The day as a ruler from opening to closing time. The gold tongue is the visit, as long as it takes. `flat`: lies across the
 * page on computers (it stands upright on phones, and in the booking window).
 */
export function TimePicker({ info, step, duration, value, onChange, nextFree, onJump, flat, group = 'bk' }: { group?: string; info: DayInfo; step: number; duration: number; value: string; onChange: (start: string) => void; nextFree?: DayInfo; onJump: (key: string) => void; flat?: boolean }) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  const reduced = info.exception && info.open && info.slots.length ? info.exception : undefined;
  const line = lineOf(step);
  const lines = useMemo(() => {
    const first = info.slots[0]?.minutes ?? 0;
    const from = first - (first % step === 0 ? first % line : 0);
    const last = info.slots[info.slots.length - 1]?.minutes ?? 0;
    const out: { at: number; slots: typeof info.slots }[] = [];
    for (let m = from; m <= last; m += line) out.push({ at: m, slots: info.slots.filter((s) => s.minutes >= m && s.minutes < m + line) });
    return out;
  }, [info, step, line]);

  if (!info.free)
    return (
      <div className="lk-visit-noday">
        <p>{!info.open ? t('dayClosed') : info.slots.length ? t('dayFull') : t('none')}</p>
        {nextFree && (
          <button type="button" onClick={() => onJump(nextFree.key)} className="lk-more">
            <span>{t('nextFree', { day: longDay(nextFree.date, lang) })}</span> <ArrowRight aria-hidden />
          </button>
        )}
      </div>
    );

  const on = info.slots.find((s) => s.start === value);
  const many = Math.max(...lines.map((x) => x.slots.length));
  const vars = { '--lines': lines.length, '--many': many, '--at': on ? (on.minutes - lines[0].at) / line : 0, '--long': duration / line } as CSSProperties;
  return (
    <fieldset className="lk-visit-ruler" data-flat={flat || undefined} data-many={many > 1 || undefined} style={vars}>
      <legend className="sr-only">
        {t('timesLabel')}: {midDay(info.date, lang)}
      </legend>
      {reduced && (
        <p className="lk-visit-ruler-note">
          {l(reduced.label)} · {t('reducedHours', { from: reduced.from ?? '', to: reduced.to ?? '' })}
        </p>
      )}
      <div className="lk-visit-ruler-in">
        {on && (
          <span aria-hidden className="lk-visit-tongue">
            <span>
              {on.label} – {fromMin(on.minutes + duration)}
            </span>
          </span>
        )}
        {lines.map((x) => (
          <div key={x.at} data-hour={x.at % 60 === 0 || undefined}>
            {x.slots.map((s) => {
              const free = isFree(s);
              return (
                <label key={s.start} title={free ? undefined : t('taken')} data-gold={(on && s.minutes >= on.minutes && s.minutes < on.minutes + duration) || undefined}>
                  <input type="radio" name={`${group}-time`} value={s.start} checked={s === on} disabled={!free} onChange={() => onChange(s.start)} className="sr-only" aria-label={free ? s.label : `${s.label} — ${t('taken')}`} />
                  <span aria-hidden>{s.label}</span>
                </label>
              );
            })}
          </div>
        ))}
      </div>
      {/* visitors abroad (diaspora): the times are the shop's, not their own clock */}
      {!sameClock(info.slots[0].start) && <p className="lk-visit-ruler-note">{t('tzNote')}</p>}
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* No free time in the whole window                                    */
/* ------------------------------------------------------------------ */
export function NoSlots({ offset, onOffset, className }: { offset: number; onOffset: (o: number) => void; className?: string }) {
  const t = useDict(bk);
  const settings = useSettings();
  const wa = waDigits(settings.whatsapp);
  return (
    <div className={cn('lk-visit-noday', className)}>
      <p>{t('noSlotsText')}</p>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
        {offset < MAX_OFFSET && (
          <Button variant="dark" onClick={() => onOffset(offset + WINDOW)}>
            {t('nextDays')}
          </Button>
        )}
        <More href={telHref(settings.phone)} arrow={false}>
          {settings.phone}
        </More>
        {wa && <More href={`https://wa.me/${wa}`}>{t('whatsapp')}</More>}
      </div>
    </div>
  );
}
