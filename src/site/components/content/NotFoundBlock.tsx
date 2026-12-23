import type { ReactNode } from 'react';
import { useDict } from '@/i18n';
import { Band } from '@/site/look/Band';
import { Lead, Missing } from '@/site/look/mirror/Missing';
import { MIRROR } from '@/site/look/mirror/texts';

/** Unknown article or page: the scene of the page that does not exist, and below it the ones that do. */
export function NotFoundBlock({ title, text, actions, children }: { title: string; text: string; actions: ReactNode; children?: ReactNode }) {
  const m = useDict(MIRROR);
  return (
    <>
      <Missing title={title} lens={m('lens_move')}>
        <Lead text={text} />
        <div className="flex flex-wrap gap-x-8 gap-y-1">{actions}</div>
      </Missing>
      {children && <Band ground="white">{children}</Band>}
    </>
  );
}
