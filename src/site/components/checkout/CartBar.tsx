import type { ReactNode } from 'react';
import { AnimatePresence, motion } from '@/lib/motion';
import { ArrowRight } from 'lucide-react';

/** The way on from the bag, at the thumb while the button of the summary is off the screen (phones and tablets; same bar as on a product). */
export function CartBar({ visible, total, note, label, onGo }: { visible: boolean; total: string; note: ReactNode; label: string; onGo: () => void }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: '110%' }}
          animate={{ y: 0 }}
          exit={{ y: '110%' }}
          transition={{ type: 'tween', ease: [0.16, 1, 0.3, 1], duration: 0.45 }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div className="container-x flex h-[76px] items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[18px] font-bold leading-tight tabular-nums text-ink">{total}</div>
              <div className="truncate text-[13px] text-muted">{note}</div>
            </div>
            <button
              type="button"
              onClick={onGo}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand-600 px-5 text-[14.5px] font-bold text-on-brand transition-[background,transform] hover:bg-brand-500 active:scale-[0.98] sm:px-7"
            >
              {label}
              <ArrowRight className="h-4 w-4 max-[359px]:hidden" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
