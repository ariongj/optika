import { useMemo } from 'react';
import type { HomeSection, HomeSectionType } from '@/lib/types';
import { scrollToSection } from '@/lib/utils';
import { useDb } from '@/store/db';
import { waDigits } from '@/lib/format';

export type SectionData<T extends HomeSectionType> = Extract<HomeSection, { type: T }>['data'];

/**
 * Content of a homepage section, looked up by type. The company pages reuse
 * the CMS-managed homepage blocks (services, process, stats, faq…) so the
 * client edits that content in one place. Visibility on the homepage does not
 * matter here — the data is used even when the block is hidden on "/".
 */
export function useHomeData<T extends HomeSectionType>(type: T): SectionData<T> | undefined {
  const home = useDb((s) => s.home);
  return useMemo(() => home.find((h) => h.type === type)?.data as SectionData<T> | undefined, [home, type]);
}

/** "PD-në" and "2–7 ditë" stay in one piece: no line ends after a hyphen or a dash inside a word (a word joiner, without width). */
export const tight = (s: string) => s.replace(/([\p{L}\d][-–])(?=[\p{L}\d])/gu, '$1\u2060');

/** Smooth-scroll to a section without touching the URL; waits a few frames for one that is still being rendered (pages that stream in). */
export function scrollToId(id: string, tries = 30) {
  const el = document.getElementById(id);
  if (el) scrollToSection(el);
  else if (tries > 0) requestAnimationFrame(() => scrollToId(id, tries - 1));
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export const waHref = (phone: string) => `https://wa.me/${waDigits(phone)}`;
