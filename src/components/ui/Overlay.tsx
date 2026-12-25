import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from '@/lib/motion';
import { X } from 'lucide-react';
import { useBackCloses } from '@/lib/backCloses';
import { cn } from '@/lib/utils';
import { common } from '@/i18n/common';
import { useUi } from '@/store/ui';

/** Close-button label in the language of the current area (CMS under html[data-admin], storefront otherwise). */
function useCloseLabel() {
  const site = useUi((s) => s.lang);
  const admin = useUi((s) => s.adminLang);
  return common[document.documentElement.hasAttribute('data-admin') ? admin : site].close;
}

/** In the shop the Back button closes what lies over the page; the screens of the CMS keep their own ways. */
const inShop = () => !document.documentElement.hasAttribute('data-admin');

/** Open layers that hold the page still, and what the page had before the first of them */
let locks = 0;
let unlocked = '';

export function useLockBody(open: boolean) {
  useEffect(() => {
    if (!open) return;
    if (!locks++) {
      unlocked = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    // (counted: two layers can close in any order, and at once when the visitor goes back)
    return () => {
      if (!--locks) document.body.style.overflow = unlocked;
    };
  }, [open]);
}

/** Open windows, the one on top last: Escape and Tab belong to that one only. */
const layers: { panel: HTMLElement; close: () => void }[] = [];

/**
 * The element that last had the focus on the page (document) and in each window: where the focus goes back to when a
 * window opened from there closes. An item of a menu does not count (the menu is gone by then), the menu's button does.
 */
const lastFocus = new WeakMap<Node, HTMLElement>();
const groundOf = (el: Element): Node => el.closest('[role="dialog"]') ?? document;
document.addEventListener('focusin', (e) => {
  const el = e.target as HTMLElement;
  if (!el.closest('[role="menu"], [data-focus-guard]')) lastFocus.set(groundOf(el), el);
});
// a click on an empty place: nothing there to go back to
document.addEventListener('focusout', (e) => {
  const el = e.target as HTMLElement;
  if (!e.relatedTarget && !el.closest('[role="menu"]')) lastFocus.delete(groundOf(el));
});

/** Focuses the first (or last) control of a window; a hidden or disabled one does not take the focus, so the next is tried. */
function enter(panel: HTMLElement, atEnd: boolean) {
  const stops = [...panel.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary, [contenteditable="true"], [tabindex]')].filter((el) => el.tabIndex >= 0);
  if (atEnd) stops.reverse();
  for (const el of stops) {
    el.focus();
    if (document.activeElement === el) return;
  }
  panel.focus();
}

function onWindowKey(e: KeyboardEvent) {
  // a menu opened from the window lies beside it and takes the key first
  if (e.defaultPrevented || (e.key !== 'Escape' && e.key !== 'Tab') || document.querySelector('body > [role="menu"]')) return;
  const { panel, close } = layers[layers.length - 1];
  const at = document.activeElement;
  // a dialog of another kind that lies over the window (command palette) looks after itself
  const dialog = at?.closest('[role="dialog"]');
  if (dialog && !layers.some((x) => x.panel === dialog)) return;
  if (e.key === 'Escape') return close();
  // Tab from the page behind (the focused button was removed, a click on an empty place) goes into the window
  if (panel.contains(at)) return;
  e.preventDefault();
  enter(panel, e.shiftKey);
}

/**
 * Keyboard in a window: the focus goes into it when it opens (a field that focuses itself keeps it), Tab goes round inside
 * (see Guard), Escape closes the window on top, and on closing the focus returns to where it was. Only opening and closing
 * move the focus: a window that renders again while someone types leaves the caret alone.
 */
export function useWindowKeys(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const now = useRef({ open, onClose });
  useLayoutEffect(() => {
    now.current = { open, onClose };
  });
  useEffect(() => {
    const panel = ref.current;
    if (!open || !panel) return;
    const back = lastFocus.get(layers[layers.length - 1]?.panel ?? document);
    const layer = { panel, close: () => now.current.onClose() };
    if (!layers.length) window.addEventListener('keydown', onWindowKey);
    layers.push(layer);
    if (!panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    return () => {
      const onTop = layers[layers.length - 1] === layer;
      layers.splice(layers.indexOf(layer), 1);
      if (!layers.length) window.removeEventListener('keydown', onWindowKey);
      // (React's development mode runs every effect twice: the window is still open then)
      if (now.current.open && panel.isConnected) return;
      const at = document.activeElement;
      if (onTop && (!at || at === document.body || panel.contains(at))) back?.focus({ preventScroll: true });
    };
  }, [open]);
  return ref;
}

/** Stands before and after a window: Tab that reaches it goes round to the other end instead of into the page behind. */
export function Guard({ panel, after = false }: { panel: RefObject<HTMLDivElement | null>; after?: boolean }) {
  return (
    <span
      tabIndex={0}
      aria-hidden="true"
      data-focus-guard=""
      className="sr-only"
      onFocus={(e) => panel.current && enter(panel.current, panel.current.contains(e.relatedTarget) !== after)}
    />
  );
}

export function Drawer({
  open,
  onClose,
  side = 'right',
  children,
  className,
  title,
  footer,
  width = 'max-w-[440px]',
  label,
}: {
  open: boolean;
  onClose: () => void;
  side?: 'right' | 'left';
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  footer?: ReactNode;
  width?: string;
  /** Name for screen readers when there is no title */
  label?: string;
}) {
  useLockBody(open);
  const panel = useWindowKeys(open, onClose);
  useBackCloses(open && inShop(), onClose);
  const titleId = useId();
  const closeLabel = useCloseLabel();
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]">
          <motion.div
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <Guard panel={panel} />
          <motion.aside
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            aria-labelledby={!label && title !== undefined ? titleId : undefined}
            className={cn(
              'absolute top-0 bottom-0 flex w-full flex-col bg-paper shadow-2xl outline-none',
              side === 'right' ? 'right-0' : 'left-0',
              width,
              className,
            )}
            initial={{ x: side === 'right' ? '100%' : '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: side === 'right' ? '100%' : '-100%' }}
            transition={{ type: 'tween', ease: [0.16, 1, 0.3, 1], duration: 0.5 }}
          >
            {title !== undefined && (
              <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
                <div id={titleId} className="min-w-0 text-lg font-semibold">
                  {title}
                </div>
                <button onClick={onClose} className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-ink/5 shop:max-sm:h-11 shop:max-sm:w-11" aria-label={closeLabel}>
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
            {footer && <div className="border-t border-line bg-white/60 px-5 py-4 sm:px-6">{footer}</div>}
          </motion.aside>
          <Guard panel={panel} after />
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Modal({
  open,
  onClose,
  children,
  title,
  description,
  footer,
  size = 'md',
  className,
  label,
  back = true,
}: {
  open: boolean;
  onClose: () => void;
  children?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  className?: string;
  /** Name for screen readers when there is no title */
  label?: string;
  /** false: a window that nobody can close; the Back button leaves the page then, as ever */
  back?: boolean;
}) {
  useLockBody(open);
  const panel = useWindowKeys(open, onClose);
  useBackCloses(open && back && inShop(), onClose);
  const titleId = useId();
  const closeLabel = useCloseLabel();
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl', full: 'max-w-[1200px]' }[size];
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <Guard panel={panel} />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            aria-labelledby={!label && title ? titleId : undefined}
            className={cn('relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:rounded-3xl', w, className)}
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'tween', ease: [0.16, 1, 0.3, 1], duration: 0.4 }}
          >
            {(title || description) && (
              <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
                <div className="min-w-0">
                  {title && (
                    <h2 id={titleId} className="text-lg font-bold text-ink">
                      {title}
                    </h2>
                  )}
                  {description && <p className="mt-1 text-sm text-muted">{description}</p>}
                </div>
                <button onClick={onClose} className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-ink/5 shop:max-sm:-mt-2 shop:max-sm:h-11 shop:max-sm:w-11" aria-label={closeLabel}>
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-canvas/60 px-6 py-4">{footer}</div>}
          </motion.div>
          <Guard panel={panel} after />
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
