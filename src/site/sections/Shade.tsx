import { cn } from '@/lib/utils';

/**
 * The darkening over a slide or banner photo that keeps its text readable. `overlay`: the strength set in the CMS
 * (0–80 %). 35 is the standard look; less fades it out, more adds an even layer on top.
 * Not from 1024 px: there the words stand beside the photo, in black, and the photo keeps its own light.
 */
export function Shade({ overlay = 35, center }: { overlay?: number; center?: boolean }) {
  const more = Math.max(0, Math.min(80, overlay) - 35) / 100;
  return (
    <div aria-hidden className="absolute inset-0 lg:hidden">
      <div className="absolute inset-0" style={{ opacity: Math.max(0, Math.min(1, overlay / 35)) }}>
        <div data-shade={center ? 'middle' : 'side'} className={cn('absolute inset-0', center ? 'bg-[radial-gradient(ellipse_at_center,rgb(17_17_17/0.6),rgb(17_17_17/0.25)_75%)]' : 'bg-gradient-to-r from-ink/80 via-ink/40 to-ink/5')} />
        <div data-shade="foot" className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/30" />
      </div>
      {more > 0 && <div className="absolute inset-0" style={{ background: `rgb(17 17 17 / ${more})` }} />}
    </div>
  );
}
