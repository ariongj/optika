import { useEffect, useState, type RefObject } from 'react';

/** True while the opening reaches into the lower part of the screen: its own button is then the one in the bar of phones. */
export function useOpeningSeen(ref: RefObject<HTMLElement | null>) {
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => setSeen(entries[entries.length - 1].isIntersecting), { rootMargin: '-45% 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return seen;
}
