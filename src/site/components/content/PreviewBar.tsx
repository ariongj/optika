import { Eye } from 'lucide-react';
import { Link } from '@/lib/router-links';
import { useDict } from '@/i18n';
import { C } from './dict';

/** Above a page or an article only staff can see yet (?preview=1). */
export function PreviewBar({ editTo }: { editTo: string }) {
  const c = useDict(C);
  return (
    <div className="border-b border-amber-200 bg-amber-50 text-amber-900">
      <div className="container-x flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-[13.5px]">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Eye className="h-4 w-4 shrink-0" /> {c('previewBanner')}
        </span>
        <Link to={editTo} className="font-semibold underline underline-offset-2 hover:no-underline">
          {c('editInCms')}
        </Link>
      </div>
    </div>
  );
}
