// A sheet over the page: from below on phones, a column from the right on computers. The keyboard stays in it, Escape and the
// ground beside it close it. It stands inside the page (not at the end of the document), so it belongs to the page's own form.
import { type ReactNode } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from '@/lib/motion';
import { Guard, useLockBody, useWindowKeys } from '@/components/ui/Overlay';
import { useDict } from '@/i18n';
import { common } from '@/i18n/common';

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const tc = useDict(common);
  useLockBody(open);
  const panel = useWindowKeys(open, onClose);
  const side = typeof matchMedia !== 'undefined' && matchMedia('(min-width: 640px)').matches;
  const away = side ? { x: '100%', y: 0 } : { x: 0, y: '100%' };
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]">
          <motion.div className="absolute inset-0 bg-[rgb(13_13_13/0.55)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <Guard panel={panel} />
          <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} data-ground="white" className="lk-visit-sheet" initial={away} animate={{ x: 0, y: 0 }} exit={away} transition={{ type: 'tween', ease: [0.16, 1, 0.3, 1], duration: 0.45 }}>
            <div className="lk-visit-sheet-top">
              <h2>{title}</h2>
              <button type="button" onClick={onClose} aria-label={tc('close')}>
                <X aria-hidden className="h-7 w-7" />
              </button>
            </div>
            <div className="lk-visit-sheet-in">{children}</div>
          </motion.div>
          <Guard panel={panel} after />
        </div>
      )}
    </AnimatePresence>
  );
}
