import { useEffect, useMemo, useState } from 'react';

/** Timers hold at most about 24 days, and a sleeping laptop stops them: look again at least twice a day. */
const LONGEST = 12 * 3600 * 1000;

/**
 * The current time, renewed by itself at the next of these moments. For content with a schedule: a slide, an offer or a
 * discount starts and ends on a page that is already open, without a clock ticking in the meantime.
 */
export function useNowAt(moments: (string | undefined)[]): number {
  const [now, setNow] = useState(() => Date.now());
  const key = moments.filter(Boolean).join();
  const next = useMemo(() => Math.min(...key.split(',').map((m) => new Date(m).getTime()).filter((t) => t > now)), [key, now]);
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const t = window.setTimeout(() => setNow(Date.now()), Math.min(Math.max(0, next - Date.now()) + 20, LONGEST));
    return () => window.clearTimeout(t);
  }, [next, now]);
  return now;
}
