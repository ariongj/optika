// The activity log keeps the status codes themselves ("OM-1060: new → confirmed", "OM-VTX-X1 −1 (damaged)").
// They are put into words when a line is shown, so older lines and every language are covered too.
import { ap } from '@/admin/components/appointments/i18n';
import { cx } from '@/admin/components/contacts/i18n';
import { cx as customers } from '@/admin/components/customers/i18n';
import { inv } from '@/admin/components/inventory/dict';
import { OF } from '@/admin/components/offers/i18n';
import { rd } from '@/admin/components/returns/dict';
import { common } from '@/i18n/common';
import type { AuditEntry, AuditObject, Lang } from '@/lib/types';

/** Object → its dictionary and the prefix of the status (stock: reason) names in it. */
const WORDS: Partial<Record<AuditObject, [dict: Record<Lang, Record<string, string>>, prefix: string]>> = {
  order: [common, 'status_'],
  return: [rd, 'step_'],
  quote: [cx, 'q_'],
  inquiry: [cx, 'st_'],
  booking: [ap, 'st_'],
  offer: [OF, 'st_'],
  customer: [customers, 'consent_'],
  inventory: [inv, 'r_'],
};

/** Words that stand before the code and are no status themselves. */
const PAYMENT: Record<Lang, string> = { me: 'uplata', sq: 'pagesa', en: 'payment' };

/** The detail of a log line with "a → b" status codes and "(reason)" in words; everything else as it was written. */
export function auditDetail(e: Pick<AuditEntry, 'object' | 'detail'>, lang: Lang): string | undefined {
  const [dict, prefix] = WORDS[e.object] ?? [];
  if (!e.detail || !dict) return e.detail;
  const word = (code: string): string | undefined => dict[lang][`${prefix}${code}`];
  if (e.object === 'order') {
    const m = /payment → (\w+)$/.exec(e.detail);
    const state = m && common[lang][`paystatus_${m[1]}` as keyof (typeof common)['sq']];
    if (state) return `${e.detail.slice(0, m.index)}${PAYMENT[lang]} → ${state}`;
  }
  if (e.object === 'customer') {
    const m = /(\w+) marketing → (\w+)$/.exec(e.detail);
    const channel = m && dict[lang][`ch_${m[1]}`];
    if (channel && word(m[2])) return `${e.detail.slice(0, m.index)}${channel} marketing → ${word(m[2])}`;
  }
  if (e.object === 'inventory') return e.detail.replace(/\((\w+)\)$/, (all, code) => (word(code) ? `(${word(code)})` : all));
  return e.detail.replace(/(?:(\w+) )?→ (\w+)$/, (all, from, to) => (word(to) ? `${from ? `${word(from) ?? from} ` : ''}→ ${word(to)}` : all));
}
