// What the scene (AnatomyStory.tsx) and its version in pictures (AnatomyStills.tsx) share.
import { Fragment, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import type { HomeSection } from '@/lib/types';
import { useL } from '@/i18n';
import { CtaLink } from '@/site/components/utility/Booking';

export type AnatomyData = Extract<HomeSection, { type: 'anatomy' }>['data'];

/** Codes from the prescription and the temple, set as they are written there. */
export function Codes({ text }: { text: string }) {
  return text.split(/(\d{2}-\d{2}-\d{3}|\b(?:SPH|CYL|AX|PD)\b)/g).map((part, i): ReactNode => (i % 2 ? <span key={i} className="font-mono text-[0.94em] whitespace-nowrap text-white/90">{part}</span> : <Fragment key={i}>{part}</Fragment>));
}

/** The next step, at the end: one button, two quieter links. */
export function NextSteps({ data }: { data: AnatomyData }) {
  const l = useL();
  const has = (c: AnatomyData['primary']) => !!c?.href && !!l(c.label);
  const quiet = [data.secondary, data.tertiary].filter(has);
  if (!has(data.primary) && !quiet.length) return null;
  return (
    <div className="anat-next mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
      {has(data.primary) && (
        <CtaLink to={data.primary.href} variant="primary" size="md" iconRight={<ArrowRight className="h-4 w-4" />}>
          {l(data.primary.label)}
        </CtaLink>
      )}
      <div className="flex flex-wrap items-center gap-x-5">
        {quiet.map((c, i) => (
          <CtaLink key={i} to={c.href} variant="ghost" size="md" className="px-0! text-white! underline decoration-white/35 underline-offset-[6px] hover:bg-transparent! hover:decoration-brand-400">
            {l(c.label)}
          </CtaLink>
        ))}
      </div>
    </div>
  );
}
