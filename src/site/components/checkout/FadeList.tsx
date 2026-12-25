import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** A list that scrolls inside its card and fades out at the lower edge while more of it lies below. */
export function FadeList({ children, className }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const look = () => setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
    look();
    el.addEventListener('scroll', look, { passive: true });
    const sizes = new ResizeObserver(look);
    sizes.observe(el);
    if (el.firstElementChild) sizes.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', look);
      sizes.disconnect();
    };
  }, []);
  return (
    <div className={cn('relative flex min-h-0 flex-col', className)}>
      <div ref={box} className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div>{children}</div>
      </div>
      <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white from-50% to-transparent transition-opacity duration-200', !more && 'opacity-0')} />
    </div>
  );
}
