import { cn } from '@/lib/utils';

/** hero: the slides of the home page. Computers: from the left, and at the edges; phones: only under the words at the foot. */
const HERO = [
  'bg-[linear-gradient(to_top,rgb(17_17_17/.92)_8%,rgb(17_17_17/.82)_42%,rgb(17_17_17/.62)_56%,rgb(17_17_17/.2)_70%,transparent_78%,transparent_84%,rgb(17_17_17/.45))]',
  'lg:bg-[linear-gradient(to_right,rgb(17_17_17/.8),rgb(17_17_17/.62)_40%,transparent_72%),linear-gradient(to_top,rgb(17_17_17/.6),transparent_45%,transparent_76%,rgb(17_17_17/.62))]',
];
/** banner: a picture strip with its words at the left, over more of it the narrower it is. The picture keeps its own colours at the right. */
const BANNER = [
  'sm:bg-[linear-gradient(90deg,rgb(17_17_17/.94)_0,rgb(17_17_17/.86)_58%,rgb(17_17_17/.66)_86%,rgb(17_17_17/.4))]',
  'xl:bg-[linear-gradient(90deg,rgb(17_17_17/.94)_0,rgb(17_17_17/.86)_38%,rgb(17_17_17/.62)_70%,rgb(17_17_17/.08)_96%)]',
];

/**
 * The darkening over a slide or banner photo that keeps its text readable. `overlay`: the strength set in the CMS
 * (0–80 %). 35 is the standard look; less fades it out, more adds an even layer on top. `on`: what the photo is (without it,
 * and for centred text, the same shade everywhere).
 */
export function Shade({ overlay = 35, center, on }: { overlay?: number; center?: boolean; on?: 'hero' | 'banner' }) {
  const more = Math.max(0, Math.min(80, overlay) - 35) / 100;
  const own = !center && on;
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="absolute inset-0" style={{ opacity: Math.max(0, Math.min(1, overlay / 35)) }}>
        {own && <div className={cn('absolute inset-0', on === 'hero' ? HERO : BANNER)} />}
        {own !== 'hero' && (
          <div className={cn('absolute inset-0', own && 'sm:hidden')}>
            <div className={cn('absolute inset-0', center ? 'bg-[radial-gradient(ellipse_at_center,rgb(17_17_17/0.6),rgb(17_17_17/0.25)_75%)]' : 'bg-gradient-to-r from-ink/80 via-ink/40 to-ink/5')} />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/30" />
          </div>
        )}
      </div>
      {more > 0 && <div className="absolute inset-0" style={{ background: `rgb(17 17 17 / ${more})` }} />}
    </div>
  );
}
