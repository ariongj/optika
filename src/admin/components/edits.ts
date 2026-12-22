// Saving a form while colleagues (or a new order) change the same item: an editor works on the copy it opened, so
// writing that copy back would undo everything that happened meanwhile. Every editor therefore puts only what was
// changed in the form onto the item as it is stored now. (Server-backed build: the server merges once more, for changes
// that have not reached this browser yet — server/api/lib/data.php mv_merge.)
import { useLayoutEffect, useRef } from 'react';
import { toast } from 'sonner';
import { defineDict } from '@/i18n';
import { useDb } from '@/store/db';
import { useUi } from '@/store/ui';
import type { Db } from '@/lib/types';

const MSG = defineDict({
  me: { clash: 'Neko drugi je u međuvremenu promenio isto polje — ostaje ono što ste vi upisali.' },
  sq: { clash: 'Dikush tjetër e ndryshoi ndërkohë të njëjtën fushë — mbetet ajo që shkruat ju.' },
  en: { clash: 'Someone else changed the same field in the meantime — what you entered stays.' },
});

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);

/** Plain value to compare by: key order, empty groups and fields set to undefined make no difference. */
function plain(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x) => plain(x) ?? null);
  if (!isRec(v)) return v;
  const keys = Object.keys(v).filter((k) => plain(v[k]) !== undefined).sort();
  return keys.length ? keys.map((k) => [k, plain(v[k])]) : undefined;
}
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(plain(a)) === JSON.stringify(plain(b));

/**
 * Fields that hold several independent settings; so do the three languages of a text. Any other group (a discount's
 * minimum, a rule…) belongs together and is taken as a whole.
 */
const GROUPS = new Set(['theme', 'ext', 'seo', 'booking', 'payments', 'languages', 'checkout', 'privacy', 'combines', 'customer']);
const isText = (v: unknown) => isRec(v) && 'sq' in v && 'en' in v;
/** A group that is not there yet counts as an empty one. */
const isGroup = (v: unknown): v is Rec | undefined => v === undefined || isRec(v);
/** Nothing entered: missing, empty, or a text without a word in any language (a form writes those where nothing was). */
const blank = (v: unknown) => v === undefined || v === null || v === '' || (isText(v) && !Object.values(v as Rec).some(Boolean));

/** Lists of items with an id (or one line per product), or of ids / words: merged entry by entry. */
const keyOf = (x: unknown) => (isRec(x) ? (x.id ?? x.productId) : x);
const isKeyed = (v: unknown): v is unknown[] => Array.isArray(v) && v.every((x) => typeof keyOf(x) === 'string') && new Set(v.map(keyOf)).size === v.length;

/** `inner`: a field inside such a group. */
function merge(opened: unknown, edited: unknown, stored: unknown, key: string, clash: { found: boolean }, inner = false): unknown {
  const eq = (a: unknown, b: unknown) => same(a, b) || (inner && blank(a) && blank(b));
  if (eq(edited, opened)) return stored; // not touched here
  if (eq(stored, opened) || eq(stored, edited)) return edited; // nobody else touched it
  const text = isText(edited) && (stored !== undefined || opened === undefined); // (one the other person took away: mine stays whole)
  if (isGroup(opened) && isGroup(edited) && isGroup(stored) && (key === '' ? !!opened && !!stored : GROUPS.has(key) || text)) {
    const out: Rec = { ...stored };
    for (const k of new Set([...Object.keys(opened ?? {}), ...Object.keys(edited ?? {})])) {
      const v = merge(opened?.[k], edited?.[k], stored?.[k], k, clash, key !== '');
      if (v === undefined) delete out[k];
      else out[k] = v;
    }
    return edited === undefined && !Object.keys(out).length ? undefined : out;
  }
  // (combinations generated twice for the same product have other ids each time: they are not added up)
  if (isKeyed(opened) && isKeyed(edited) && isKeyed(stored) && !(key === 'variants' && !opened.length)) {
    const was = new Map(opened.map((x) => [keyOf(x), x]));
    const now = new Map(stored.map((x) => [keyOf(x), x]));
    const mine = new Set(edited.map(keyOf));
    const out: unknown[] = [];
    for (const x of edited) {
      const k = keyOf(x);
      if (now.has(k)) out.push(merge(was.get(k), x, now.get(k), '', clash));
      else if (!same(x, was.get(k))) out.push(x); // added or changed here; an untouched one was removed by the other person
    }
    return [...out, ...stored.filter((x) => !was.has(keyOf(x)) && !mine.has(keyOf(x)))];
  }
  clash.found = true;
  return edited;
}

/**
 * What to store when a form is saved: the item as it is `stored` now, with what was changed between `opened` (as the form
 * got it) and `edited`. The person is told when somebody else changed the very same field; what they entered is kept.
 */
export function mergeEdits<T>(opened: T | null | undefined, edited: T, stored: T | undefined): T {
  if (stored === undefined) return edited; // a new item, or one deleted meanwhile
  const clash = { found: false };
  const out = merge(opened, edited, stored, '', clash) as T;
  if (clash.found) toast.message(MSG[useUi.getState().adminLang].clash, { id: 'mv-clash' });
  return out;
}

type ListKey = { [K in keyof Db]: Db[K] extends { id: string }[] ? K : never }[keyof Db];
/** The same for an item of one of the shop's lists: `stored` is that item at this moment. */
export function mergeStored<T extends { id: string }>(list: ListKey, opened: T | null | undefined, edited: T): T {
  return mergeEdits(opened, edited, (useDb.getState()[list] as { id: string }[]).find((x) => x.id === edited.id) as T | undefined);
}

const idOf = (v: unknown) => (isRec(v) ? v.id : undefined);
/** For a form that compares its draft with the stored item: when that item changes, the draft takes over what was not edited here. */
export function useFollowStored<T>(stored: T, draft: T, setDraft: (draft: T) => void) {
  const seen = useRef(stored);
  useLayoutEffect(() => {
    const opened = seen.current;
    seen.current = stored;
    if (opened === stored || stored == null) return;
    setDraft(idOf(opened) === idOf(stored) ? mergeEdits(opened, draft, stored) : stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the stored item changes
  }, [stored]);
}
