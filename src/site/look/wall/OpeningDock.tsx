// The gold button of phones: one offer while the opening is on screen, another one below it. A component of its own, so that
// leaving the first screen draws this line again and not the page with its wall.
import type { RefObject } from 'react';
import { useDock, type DockWish } from '@/site/look/dock';
import { useOpeningSeen } from './useOpeningSeen';

export function OpeningDock({ of, first, then }: { of: RefObject<HTMLElement | null>; first: DockWish | false | undefined; then: DockWish | undefined }) {
  const seen = useOpeningSeen(of);
  useDock(seen && first ? first : then);
  return null;
}
