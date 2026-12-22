// The story of the exploded pair in pictures: for "reduce motion", Save-Data / 2G and browsers without WebGL. The same texts, in the
// same order, laid out as a page instead of a scene. The pictures are rendered from the same model (scripts/anatomy-stills.mjs)
// and load only when they come near.
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Accent } from '@/components/ui/misc';
import { useDict, useL } from '@/i18n';
import { Link } from '@/lib/router-links';
import { cn } from '@/lib/utils';
import { RenderChip } from '@/site/components/smart/render';
import { Codes, NextSteps, type AnatomyData } from './parts';
import { ANATOMY, EXPLAINED, type AnatomyKey, type Explained } from './texts';
import { stillFor, type Station } from './timeline';

/** Wide picture on wide screens, the portrait one (pair in the middle) on phones; `card`: always the portrait one. */
function Picture({ id, card, className }: { id: Station | 'bounce'; card?: boolean; className?: string }) {
  return (
    <picture>
      {!card && <source media="(min-width: 1024px)" srcSet={stillFor(id)} width={1600} height={1000} />}
      <img src={stillFor(id, true)} alt="" width={780} height={975} loading="lazy" decoding="async" draggable={false} className={cn('block w-full', className)} />
    </picture>
  );
}

export function AnatomyStills({ data, titleId }: { data: AnatomyData; titleId: string }) {
  const t = useDict(ANATOMY);
  const l = useL();
  const gold = 'text-brand-400!';
  const big = 'display text-[34px] leading-[1.05] text-white sm:text-5xl lg:text-[56px]';
  const body = 'mt-4 max-w-xl text-[16px] leading-relaxed text-white/70';

  const words = (id: Explained, className?: string) => {
    const i = EXPLAINED.findIndex((e) => e.id === id);
    const { href } = EXPLAINED[i];
    return (
      <div className={className}>
        <div className="flex items-center gap-2.5 font-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-white/65">
          <span className="text-brand-400">{String(i + 1).padStart(2, '0')}</span>
          <span aria-hidden className="h-px w-5 bg-brand-400" />
          {t(`${id}_name`)}
        </div>
        <h3 className="display mt-3 text-[23px] leading-[1.12] text-white sm:text-[26px]">{t(`${id}_title`)}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-white/70">
          <Codes text={t(`${id}_text`)} />
        </p>
        {href && (
          <Link to={href} className="mt-2 -ml-1 inline-flex items-center gap-2 px-1 py-2.5 text-[14.5px] font-semibold text-brand-400 hover:text-white">
            {t(`${id}_link` as AnatomyKey)}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        )}
      </div>
    );
  };
  const card = (id: Explained, picture?: ReactNode) => (
    <li key={id} className="min-w-0">
      <div className="relative overflow-hidden rounded-[24px] ring-1 ring-white/10">{picture ?? <Picture id={id} card className="aspect-[5/4] object-cover md:aspect-square" />}</div>
      {words(id, 'mt-5')}
    </li>
  );
  /** picture over the full width with the words on its empty side; on phones below it. `crop`: its height on wide screens */
  const scene = (id: Station, crop: string, side: string, width: string, children: ReactNode) => (
    <div className="relative">
      <div className="overflow-hidden lg:mx-auto lg:max-w-[1600px]">
        <Picture id={id} className={cn('object-cover max-lg:mx-auto max-lg:aspect-[5/4] max-lg:max-w-[640px] max-lg:object-cover', crop)} />
      </div>
      <div className="lg:absolute lg:inset-0">
        <div className={cn('container-x flex lg:h-full', side)}>
          <div className={width}>{children}</div>
        </div>
      </div>
    </div>
  );
  const group = 'container-x mt-16 sm:mt-20';
  const label = 'eyebrow eyebrow-dark mb-6';

  return (
    <div data-anatomy-stills className="relative overflow-hidden pb-20 max-lg:sm:pb-28 lg:pb-8">
      <RenderChip tone="dark" className="absolute right-4 top-5 z-10 backdrop-blur-none! sm:right-8" />
      <div className="container-x pt-20 text-center sm:pt-24">
        {l(data.eyebrow) && <div className="eyebrow eyebrow-dark mb-4">{l(data.eyebrow)}</div>}
        <h2 id={titleId} className={cn(big, 'mx-auto max-w-4xl lg:text-[72px]')}>
          <Accent text={l(data.title)} accentClassName={gold} />
        </h2>
        {l(data.text) && <p className={cn(body, 'mx-auto text-balance')}>{l(data.text)}</p>}
      </div>

      {scene(
        'burst',
        'lg:aspect-[16/10]',
        'lg:items-end lg:justify-end lg:pb-[7%]',
        'lg:max-w-[440px] xl:max-w-[500px]',
        <>
          <h3 className={cn(big, 'lg:text-[48px]')}>
            <Accent text={t('burst_title')} accentClassName={gold} />
          </h3>
          <p className={cn(body, 'text-pretty')}>{t('burst_text')}</p>
        </>,
      )}

      <div className={group}>
        <div className={label}>{t('groupFrame')}</div>
        <ol className="grid gap-x-6 gap-y-12 md:grid-cols-3">{(['frame', 'hinge', 'pads'] as const).map((id) => card(id))}</ol>
      </div>

      <div className={group}>
        <div className={label}>{t('groupLens')}</div>
        <ol className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {card('lens')}
          {card('hard')}
          {card(
            'antireflex',
            // the same ray twice: what the layer changes is the point here
            <div className="grid grid-cols-2">
              {(['bounce', 'antireflex'] as const).map((id, i) => (
                <div key={id} className={cn('relative aspect-[5/8] overflow-hidden md:aspect-[1/2]', i && 'border-l border-white/10')}>
                  <Picture id={id} card className="h-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 px-3 pb-3 text-[12px] font-semibold text-white/85">{t(i ? 'with' : 'without')}</span>
                </div>
              ))}
            </div>,
          )}
          {card('water')}
        </ol>
      </div>

      <div className="mt-16 sm:mt-20">{scene('centre', 'lg:aspect-[2/1]', 'lg:items-center', 'lg:max-w-[33%] xl:max-w-[400px]', words('centre'))}</div>

      <div className="mt-10">
        {scene(
          'close',
          'lg:aspect-[16/10]',
          'justify-center text-center lg:items-end lg:pb-[5%]',
          'max-w-4xl',
          <>
            <h3 className={big}>
              <Accent text={t('close_title')} accentClassName={gold} />
            </h3>
            <p className={cn(body, 'mx-auto text-balance')}>{t('close_text')}</p>
            <div className="flex justify-center [&_.anat-next]:justify-center">
              <NextSteps data={data} />
            </div>
          </>,
        )}
      </div>
    </div>
  );
}
