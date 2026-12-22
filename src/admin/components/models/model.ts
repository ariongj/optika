// Content models (PDF p.36 "Modele dhe fusha"): the definition (fields + rules) lives in `contentModels`,
// the entries stay in the list that owns them (projects, homepage sections, settings.locations).
// The rules below describe what the editors of those lists ask for.
import type { ComponentType } from 'react';
import { CalendarDays, Eye, Hash, Image, Images, Link2, ListChecks, MapPin, MessageCircleQuestionMark, Boxes, ToggleRight, Type, Waypoints } from 'lucide-react';
import type { ContentFieldType, ContentModel, Db, L10n } from '@/lib/types';

export const FIELD_ICON: Record<ContentFieldType, ComponentType<{ className?: string }>> = {
  text: Type,
  number: Hash,
  choice: ListChecks,
  image: Image,
  link: Link2,
  date: CalendarDays,
  boolean: ToggleRight,
  reference: Waypoints,
};

export const REF_TARGETS = ['products', 'categories', 'collections', 'pages', 'services', 'projects', 'staff'] as const;
export type RefTarget = (typeof REF_TARGETS)[number];

export type BaseField = ContentModel['fields'][number];
export interface FieldX extends BaseField {
  required?: boolean;
  translatable?: boolean;
  /** choice */
  options?: string[];
  multiple?: boolean;
  /** reference → list key */
  ref?: RefTarget;
  /** text: max characters; number: maximum */
  max?: number;
  /** number: minimum */
  min?: number;
  /** Added in the CMS by an earlier version */
  custom?: boolean;
}

export interface ModelX extends Omit<ContentModel, 'fields'> {
  fields: FieldX[];
}

/* ------------------------------------------------------------------ */
/* Defaults for the seeded (theme) fields                              */
/* ------------------------------------------------------------------ */
type Rules = Pick<FieldX, 'required' | 'translatable' | 'options' | 'multiple' | 'ref' | 'max' | 'min'>;
const DEFAULTS: Record<string, Record<string, Rules>> = {
  projects: {
    title: { required: true, translatable: true },
    location: { required: true, translatable: false },
    year: { required: true, min: 1990, max: new Date().getFullYear() + 1 },
    tags: { translatable: true, multiple: true },
    summary: { translatable: true },
    image: { required: true },
    featured: {},
  },
  'home.faq': {
    q: { translatable: true },
    a: { translatable: true },
  },
  'home.services': {
    image: {},
    title: { translatable: true },
    text: { translatable: true },
    service: { ref: 'services' },
  },
  'settings.locations': {
    name: { required: true },
    address: { required: true },
    city: { required: true },
    pickup: {},
    map: {},
  },
};

/** Field with its effective rules (stored flags win over the theme defaults). */
export function withRules(model: Pick<ModelX, 'source'>, f: FieldX): FieldX {
  const d = DEFAULTS[model.source]?.[f.key] ?? { translatable: f.type === 'text' };
  return { ...d, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)) } as FieldX;
}

export const isSystem = (f: FieldX) => !f.custom;

/* ------------------------------------------------------------------ */
/* Where the entries live                                              */
/* ------------------------------------------------------------------ */
export const MODEL_ICON: Record<string, ComponentType<{ className?: string }>> = {
  projects: Images,
  'home.faq': MessageCircleQuestionMark,
  'home.services': Eye,
  'settings.locations': MapPin,
};
export const modelIcon = (source: string) => MODEL_ICON[source] ?? Boxes;

export const EDITORS: Record<string, { to: string; label: 'ed_projects' | 'ed_editor' | 'ed_locations'; usedOn: string[] }> = {
  projects: { to: '/admin/projekti', label: 'ed_projects', usedOn: ['/lookbook', '/'] },
  'home.faq': { to: '/admin/prodavnica/editor', label: 'ed_editor', usedOn: ['/', '/sherbimet', '/kontakt'] },
  'home.services': { to: '/admin/prodavnica/editor', label: 'ed_editor', usedOn: ['/sherbimet', '/'] },
  'settings.locations': { to: '/admin/konfiguracija/lokacionet', label: 'ed_locations', usedOn: ['/pagesa', '/rezervo'] },
};

export const DESCRIPTION_KEY: Record<string, 'md_projects' | 'md_faq' | 'md_services' | 'md_locations'> = {
  projects: 'md_projects',
  'home.faq': 'md_faq',
  'home.services': 'md_services',
  'settings.locations': 'md_locations',
};

export interface EntryPreview {
  id: string;
  title: L10n;
  sub?: L10n;
  image?: string;
  /** Deep link into the owning editor */
  to?: string;
}

const same = (s: string): L10n => ({ me: s, sq: s, en: s });

/** Live entries of a model, read from the list that owns them. */
export function entriesOf(m: Pick<ModelX, 'source' | 'entries'>, db: Pick<Db, 'projects' | 'home' | 'settings'>): { count: number; items: EntryPreview[] } {
  switch (m.source) {
    case 'projects': {
      const items = db.projects.map((p) => ({ id: p.id, title: p.title, sub: same(`${p.location} · ${p.year}`), image: p.image, to: `/admin/projekti?id=${p.id}` }));
      return { count: items.length, items };
    }
    case 'home.faq': {
      const s = db.home.find((h) => h.type === 'faq');
      const items = s && s.type === 'faq' ? s.data.items.map((it, i) => ({ id: `faq-${i}`, title: it.q, sub: it.a })) : [];
      return { count: items.length, items };
    }
    case 'home.services': {
      const s = db.home.find((h) => h.type === 'services');
      const items = s && s.type === 'services' ? s.data.items.map((it, i) => ({ id: `sv-${i}`, title: it.title, sub: it.text, image: it.image })) : [];
      return { count: items.length, items };
    }
    case 'settings.locations': {
      const items = db.settings.locations.map((x) => ({ id: x.id, title: same(x.name), sub: same([x.address, x.city].filter(Boolean).join(', ')) }));
      return { count: items.length, items };
    }
    default:
      return { count: m.entries, items: [] };
  }
}

/** Distinct option values already used by the entries (choice fields without stored options). */
export function usedOptions(m: Pick<ModelX, 'source'>, key: string, db: Pick<Db, 'projects'>): string[] {
  if (m.source === 'projects' && key === 'tags') return Array.from(new Set(db.projects.flatMap((p) => p.tags.map((x) => x.sq || x.me)).filter(Boolean)));
  return [];
}
