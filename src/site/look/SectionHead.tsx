// The head of a section: a large title on its own, and under it one line that says more, with the way on at its end.
// The small label the CMS has for a section leads that line in bold; nothing stands above a title.
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/lib/router-links';
import { cn } from '@/lib/utils';
import { Title } from './Title';

/** Room above and below a section of the home page (on the spacing scale, so that the density chosen in the CMS moves it). */
export const ROOM = 'py-10 sm:py-12 lg:py-28';
/** … and of one that lies between two of the same ground, or closes with a picture to the edge. */
export const ROOM_TOP = 'pt-10 sm:pt-12 lg:pt-28';

/** "Koleksionet. Syze optike, inteligjente …": the label as the first word of the sentence. */
export function Lead({ label, text, className }: { label?: string; text?: string; className?: string }) {
  if (!label && !text) return null;
  return (
    <p className={cn('lk-sh-lead', className)}>
      {label && text ? <b>{label.replace(/[.:]?\s*$/, '. ')}</b> : label}
      {text}
    </p>
  );
}

export function SectionHead({
  title,
  label,
  text,
  link,
  children,
  id,
  max,
  className,
}: {
  title: string;
  label?: string;
  text?: string;
  link?: { to: string; label: string };
  /** At the end of the line: arrows of a row, tabs */
  children?: ReactNode;
  id?: string;
  /** Largest size of the title on a computer, in px */
  max?: number;
  className?: string;
}) {
  return (
    <div className={cn('lk-sh', className)}>
      <Title id={id} text={title} max={max} />
      {(label || text || link || children) && (
        <div className="lk-sh-row">
          <Lead label={label} text={text} />
          {(link || children) && (
            <div className="lk-sh-go">
              {link && (
                <Link to={link.to} className="lk-more">
                  {link.label} <ArrowRight aria-hidden />
                </Link>
              )}
              {children}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
