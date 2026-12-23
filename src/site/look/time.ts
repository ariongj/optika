// Time as the shop's visitors read it: the days of the booking, and whether the shop is open right now.
// (useNow, reveal, cap, shortDay, midDay and longDay lived in components/booking; the old names still work there.)
import { useEffect, useMemo, useState } from 'react';
import { useDict, useLang } from '@/i18n';
import type { Lang } from '@/lib/types';
import { date } from '@/lib/format';
import { useSettings } from '@/store/hooks';
import { addDays, dayKey, fromMin, minutesOf, startOfDay, wallDate, weekdayIndex } from '@/admin/components/appointments/dates';
import { readRules, windowFor } from '@/admin/components/appointments/rules';
import { LK } from './texts';

/** Current time, refreshed every minute: slots expire while the page is open, and the shop closes. */
export function useNow(stepMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), stepMs);
    return () => window.clearInterval(id);
  }, [stepMs]);
  return now;
}

/** Smooth-scroll a step into view unless it's already comfortably on screen. */
export function reveal(el: HTMLElement | null) {
  if (!el) return;
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect();
    if (r.top < 70 || r.top > window.innerHeight * 0.55) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  });
}

/** Capitalise the first letter ("e hënë 13 tetor" → "E hënë 13 tetor"). */
export const cap = (s: string) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s);

/** "Sot" / "Nesër" / "Hën 13 tet" (`t`: a dictionary with `today` and `tomorrow`) */
export function shortDay(d: Date | string, now: number, lang: Lang, t: (key: 'today' | 'tomorrow') => string) {
  const k = dayKey(d);
  if (k === dayKey(now)) return t('today');
  if (k === dayKey(addDays(startOfDay(now), 1))) return t('tomorrow');
  return date(wallDate(d), lang, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "e hënë 13 tetor", inside a sentence */
export const midDay = (d: Date | string, lang: Lang) => date(wallDate(d), lang, { weekday: 'long', day: 'numeric', month: 'long' });

/** "E hënë 13 tetor", standalone */
export const longDay = (d: Date | string, lang: Lang) => cap(midDay(d, lang));

/* ------------------------------------------------------------------ */
/* Open or closed                                                      */
/* ------------------------------------------------------------------ */
export interface OpenNow {
  open: boolean;
  /** Open: until when today ("19:30") */
  until?: string;
  /** Closed: the next opening, looked for up to two weeks ahead. `inDays` 0 = later today, 1 = tomorrow; `weekday` Monday = 0 */
  next?: { inDays: number; weekday: number; from: string; day: Date };
  /** Today's hours, null on a day the shop stays closed */
  today: { from: string; to: string } | null;
}

/** On the shop's clock (settings.timezone), from the booking rules of the CMS: weekly hours, holidays and shortened days. */
export function openAt(settings: Parameters<typeof readRules>[0], now: number): OpenNow {
  const start = startOfDay(now);
  const all = readRules(settings, start);
  // the sample shop's "staff training" is not a real day of the shop: nothing visitors read is taken from it
  const rules = { ...all, exceptions: all.exceptions.filter((e) => e.id !== 'ex-trajnim') };
  const at = minutesOf(now);
  const w = windowFor(rules, start);
  const today = w.open ? { from: fromMin(w.from), to: fromMin(w.to) } : null;
  if (w.open && at >= w.from && at < w.to) return { open: true, until: fromMin(w.to), today };
  for (let i = w.open && at < w.from ? 0 : 1; i < 15; i++) {
    const day = addDays(start, i);
    const d = windowFor(rules, day);
    if (d.open) return { open: false, next: { inDays: i, weekday: weekdayIndex(day), from: fromMin(d.from), day }, today };
  }
  return { open: false, today };
}

/** Is the shop open? Renewed every minute. */
export function useOpenNow(): OpenNow {
  const settings = useSettings();
  const now = useNow();
  return useMemo(() => openAt(settings, now), [settings, now]);
}

/** The day inside "we open … at 10:00": its name within a week, its date from then on ("Tuesday" would be the next one). */
const ON_DAY: Record<Lang, string[]> = {
  me: ['u ponedeljak', 'u utorak', 'u sredu', 'u četvrtak', 'u petak', 'u subotu', 'u nedelju'],
  sq: ['të hënën', 'të martën', 'të mërkurën', 'të enjten', 'të premten', 'të shtunën', 'të dielën'],
  en: ['on Monday', 'on Tuesday', 'on Wednesday', 'on Thursday', 'on Friday', 'on Saturday', 'on Sunday'],
};

/** Serbian puts the month in the genitive here ("otvaramo 5. januara") */
const MONTHS_ME = ['januara', 'februara', 'marta', 'aprila', 'maja', 'juna', 'jula', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'];
function onDay({ inDays, weekday, day }: NonNullable<OpenNow['next']>, lang: Lang) {
  if (inDays < 7) return ON_DAY[lang][weekday];
  if (lang === 'me') return `${day.getDate()}. ${MONTHS_ME[day.getMonth()]}`;
  return `${lang === 'sq' ? 'më' : 'on'} ${date(day, lang, { day: 'numeric', month: 'long' })}`;
}

/** "Hapur tani · deri 19:30" / "Mbyllur · hapim nesër në 10:00" / "Mbyllur · hapim më 5 janar në 10:00" */
export function useOpenLine(): { open: boolean; text: string } {
  const t = useDict(LK);
  const lang = useLang();
  const o = useOpenNow();
  if (o.open) return { open: true, text: t('openNow', { to: o.until! }) };
  if (!o.next) return { open: false, text: t('closedNow') };
  const { inDays, from } = o.next;
  const text = inDays === 0 ? t('openLater', { from }) : inDays === 1 ? t('openTomorrow', { from }) : t('openOn', { day: onDay(o.next, lang), from });
  return { open: false, text };
}
