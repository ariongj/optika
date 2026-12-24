import { useEffect, useState, type RefObject } from 'react';

/** True once the top of an opening has left the screen, so that its photo slides along behind the header. `mark`: a small thing at its top. */
export function useSlidUnder(mark: RefObject<HTMLElement | null>) {
  const [under, setUnder] = useState(false);
  useEffect(() => {
    const el = mark.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      setUnder(!last.isIntersecting && last.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [mark]);
  return under;
}
