// Places as the shop writes them (in Albanian) and their names in the other two languages: the delivery zones as delivered,
// called as on the page about delivery, and the towns of the lookbook. A name the shop has written itself stays as it is.
import type { Lang } from '@/lib/types';

const NAMES: Record<string, { me: string; en: string }> = {
  'Mitrovicë dhe rrethina': { me: 'Mitrovica i okolina', en: 'Mitrovica area' },
  'Prishtinë dhe qendra': { me: 'Priština i centralni region', en: 'Prishtina & central region' },
  'Gjithë Kosova': { me: 'Ostatak Kosova', en: 'Rest of Kosovo' },
  Mitrovicë: { me: 'Mitrovica', en: 'Mitrovica' },
  Prishtinë: { me: 'Priština', en: 'Prishtina' },
  Rugovë: { me: 'Rugova', en: 'Rugova' },
};

export const inLang = (name: string, lang: Lang) => (lang === 'sq' ? name : (NAMES[name]?.[lang] ?? name));
