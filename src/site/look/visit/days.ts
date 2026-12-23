// The day of an appointment in the words of the new pages.
import type { Lang } from '@/lib/types';
import { date } from '@/lib/format';
import { addDays, dayKey, parseDay, startOfDay, wallDate, weekdayIndex } from '@/admin/components/appointments/dates';

const TODAY: Record<Lang, string> = { me: 'danas', sq: 'sot', en: 'today' };
const TOMORROW: Record<Lang, string> = { me: 'sutra', sq: 'nesër', en: 'tomorrow' };
/** "Shihemi të mërkurën", "Vidimo se u sredu", "See you on Wednesday" */
const ON_DAY: Record<Lang, string[]> = {
  me: ['u ponedeljak', 'u utorak', 'u sredu', 'u četvrtak', 'u petak', 'u subotu', 'u nedelju'],
  sq: ['të hënën', 'të martën', 'të mërkurën', 'të enjten', 'të premten', 'të shtunën', 'të dielën'],
  en: ['on Monday', 'on Tuesday', 'on Wednesday', 'on Thursday', 'on Friday', 'on Saturday', 'on Sunday'],
};

const near = (d: Date | string, now: number, lang: Lang) => {
  const k = dayKey(d);
  return k === dayKey(now) ? TODAY[lang] : k === dayKey(addDays(startOfDay(now), 1)) ? TOMORROW[lang] : undefined;
};
const weekday = (d: Date | string, lang: Lang) => date(wallDate(d), lang, { weekday: 'long' });

/** "sot", "nesër", "e mërkurë": for a headline that has the date below it */
export const dayWord = (d: Date | string, now: number, lang: Lang) => near(d, now, lang) ?? weekday(d, lang);

/** The same, and "8 janar" for a day more than six days ahead: where nothing else says which week is meant */
export function dayOrDate(d: Date | string, now: number, lang: Lang) {
  const far = parseDay(dayKey(d)).getTime() > addDays(startOfDay(now), 6).getTime();
  return far ? date(wallDate(d), lang, { day: 'numeric', month: 'short' }).replace(/\.$/, '') : dayWord(d, now, lang);
}

/** "të mërkurën", "u sredu", "on Wednesday": after "see you" */
export const onDay = (d: Date | string, now: number, lang: Lang) => near(d, now, lang) ?? ON_DAY[lang][weekdayIndex(wallDate(d))];

/** "23 dhjetor" */
export const dayMonth = (d: Date | string, lang: Lang) => date(wallDate(d), lang, { day: 'numeric', month: 'long' });

/** Letters of the longest name of a day, for a board whose words stand below each other */
export const longestDay = (lang: Lang) => Math.max(...Array.from({ length: 7 }, (_, i) => [...weekday(new Date(2024, 0, 1 + i), lang)].length));
