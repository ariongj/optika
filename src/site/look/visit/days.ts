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

/** Serbian: "6. januara" */
const OF_MONTH = ['januara', 'februara', 'marta', 'aprila', 'maja', 'juna', 'jula', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'];

const near = (d: Date | string, now: number, lang: Lang) => {
  const k = dayKey(d);
  return k === dayKey(now) ? TODAY[lang] : k === dayKey(addDays(startOfDay(now), 1)) ? TOMORROW[lang] : undefined;
};
const weekday = (d: Date | string, lang: Lang) => date(wallDate(d), lang, { weekday: 'long' });

/** "sot", "nesër", "e mërkurë" */
export const dayWord = (d: Date | string, now: number, lang: Lang) => near(d, now, lang) ?? weekday(d, lang);

/** More than six days ahead: the weekday alone would not say which week is meant */
const far = (d: Date | string, now: number) => parseDay(dayKey(d)).getTime() > addDays(startOfDay(now), 6).getTime();

/** The same, and "8 jan" for a day a week or more ahead: for the board */
export const dayOrDate = (d: Date | string, now: number, lang: Lang) => (far(d, now) ? date(wallDate(d), lang, { day: 'numeric', month: 'short' }).replace(/\.$/, '') : dayWord(d, now, lang));

/** The day in a headline: "sot", "nesër", "e mërkurë", a week or more ahead "6 janar" … */
export const headDay = (d: Date | string, now: number, lang: Lang) => (far(d, now) ? dayMonth(d, lang) : dayWord(d, now, lang));
/** … and what the line under it says then: "24 dhjetor", a week or more ahead "e mërkurë" */
export const underDay = (d: Date | string, now: number, lang: Lang) => (far(d, now) ? weekday(d, lang) : dayMonth(d, lang));

/** "23 dhjetor", never broken between the number and the month */
export const dayMonth = (d: Date | string, lang: Lang) => date(wallDate(d), lang, { day: 'numeric', month: 'long' }).replace(/\s+/g, '\u00a0');

/** After "see you": "të mërkurën", "u sredu", "on Wednesday", a week or more ahead "më 6 janar", "6. januara", "on 6 January" */
export function onDay(d: Date | string, now: number, lang: Lang) {
  if (!far(d, now)) return near(d, now, lang) ?? ON_DAY[lang][weekdayIndex(wallDate(d))];
  const day = wallDate(d);
  return lang === 'me' ? `${day.getDate()}.\u00a0${OF_MONTH[day.getMonth()]}` : `${lang === 'sq' ? 'më' : 'on'}\u00a0${dayMonth(d, lang)}`;
}

/** Letters of the longest name of a day, for a board whose words stand below each other */
export const longestDay = (lang: Lang) => Math.max(...Array.from({ length: 7 }, (_, i) => [...weekday(new Date(2024, 0, 1 + i), lang)].length));
