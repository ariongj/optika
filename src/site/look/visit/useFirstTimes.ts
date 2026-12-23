// The first free time of every service, for the board on /sherbimet. Looked for after the page has been drawn, one service at a
// time in idle moments: it goes through the shop's calendar day by day.
import { useEffect, useMemo, useState } from 'react';
import type { Service } from '@/lib/types';
import type { DaySlot } from '@/admin/components/appointments/rules';
import { readRules } from '@/admin/components/appointments/rules';
import { firstFree, type Ctx } from '@/site/components/booking/availability';
import { useNow } from '@/site/look/time';
import { useSettings } from '@/store/hooks';
import { useDb } from '@/store/db';

/** By service id: the time, null when nothing is free within 28 days, undefined while it is not known yet. */
export type FirstTimes = Record<string, DaySlot | null | undefined>;

export function useFirstTimes(services: Service[]): { times: FirstTimes; now: number } {
  const bookings = useDb((s) => s.bookings);
  const all = useDb((s) => s.services);
  const staff = useDb((s) => s.staff);
  const settings = useSettings();
  const now = useNow(300_000);
  const ctx = useMemo<Ctx>(() => ({ bookings, services: all, staff, rules: readRules(settings, new Date(now)), now }), [bookings, all, staff, settings, now]);
  const [times, setTimes] = useState<FirstTimes>({});
  useEffect(() => {
    const left = [...services];
    let id = 0;
    const idle = 'requestIdleCallback' in window;
    const step = () => {
      const s = left.shift();
      if (!s) return;
      const slot = firstFree(s, ctx) ?? null;
      setTimes((t) => (t[s.id]?.start === slot?.start && s.id in t ? t : { ...t, [s.id]: slot }));
      next();
    };
    const next = () => {
      id = idle ? window.requestIdleCallback(step, { timeout: 600 }) : window.setTimeout(step, 40);
    };
    next();
    return () => (idle ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, [services, ctx]);
  return { times, now };
}
