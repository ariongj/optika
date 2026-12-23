import { Eye } from 'lucide-react';
import { Link } from '@/lib/router-links';
import { useDict } from '@/i18n';
import { C } from './dict';

/** Above a page or an article only staff can see yet (?preview=1). */
export function PreviewBar({ editTo }: { editTo: string }) {
  const c = useDict(C);
  return (
    <div className="relative z-10 mt-(--head) bg-amber-100 text-amber-950 [&+*_.lk-opening-in]:pt-6">
      <div className="lk-wrap flex flex-wrap items-center justify-between gap-x-6 py-1 text-[16px]">
        <span className="inline-flex min-h-11 items-center gap-2.5 font-bold">
          <Eye aria-hidden className="h-5 w-5 shrink-0" /> {c('previewBanner')}
        </span>
        <Link to={editTo} className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4">
          {c('editInCms')}
        </Link>
      </div>
    </div>
  );
}
