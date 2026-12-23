// "Show 24 more", and how many are shown: below every list of this group.
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { useDict } from '@/i18n';
import { cn } from '@/lib/utils';
import { T } from '@/site/components/shop/dict';
import { PAGE } from './useShop';

export function MoreButton({ shown, of, onMore, children, className }: { shown: number; of: number; onMore: () => void; children?: ReactNode; className?: string }) {
  const t = useDict(T);
  return (
    <div className={cn('lk-wrap lk-wall-next', className)}>
      <div>
        {of > shown && (
          <Button variant="outline" onClick={onMore}>
            {t('loadMore', { n: Math.min(PAGE, of - shown) })}
          </Button>
        )}
        {children}
      </div>
      <p>{t('shownOf', { a: shown, b: of })}</p>
    </div>
  );
}
