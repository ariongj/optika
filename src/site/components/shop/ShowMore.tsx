import { Button } from '@/components/ui/Button';
import { useDict } from '@/i18n';
import { useHistoryState } from '@/site/components/utility/useHistoryState';
import { T } from './dict';

/** Products per step of a long list. */
export const PAGE = 24;

/**
 * How much of a long list is open. `sig`: what the list shows (filters, sort); another one starts at the first step again.
 * Kept with the history entry, so Back from a product returns to the same depth.
 */
export function useShowMore(name: string, sig: string) {
  const [paging, setPaging] = useHistoryState(name, { sig, n: PAGE });
  const limit = paging.sig === sig ? paging.n : PAGE;
  return { limit, more: () => setPaging({ sig, n: limit + PAGE }) };
}

/** Foot of a long list: how much of it is open, and the button for the next step. Nothing when all of it is. */
export function ShowMore({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  const t = useDict(T);
  if (shown >= total) return null;
  return (
    <div className="mt-14 flex flex-col items-center">
      <p className="text-[13px] font-medium text-muted">{t('shownOf', { a: shown, b: total })}</p>
      <div className="mt-3 h-[3px] w-52 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full origin-left rounded-full bg-ink transition-transform duration-500" style={{ transform: `scaleX(${shown / total})` }} />
      </div>
      <Button variant="outline" size="lg" className="mt-6" onClick={onMore}>
        {t('loadMore', { n: Math.min(PAGE, total - shown) })}
      </Button>
    </div>
  );
}
