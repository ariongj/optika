// What the CMS places on the home page and in the catalogue besides the page's own sections: banners (Slideshow &
// banners) and the block of current offers (Offers → "Homepage promo block"). Both show nothing when there is nothing.
import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { PlacementPosition } from '@/lib/types';
import { objectPos, type PlacementX } from '@/lib/focal';
import { Accent } from '@/components/ui/misc';
import { OfferCard } from '@/site/components/offers/parts';
import { CtaLink } from '@/site/components/utility/Booking';
import { defineDict, useDict, useL } from '@/i18n';
import { useDb } from '@/store/db';
import { usePlacements } from '@/store/hooks';
import { offerState } from '@/lib/offers';
import { useNowAt } from '@/lib/useNowAt';
import { cn } from '@/lib/utils';
import { HomeHeading, SEC, SNAP_ROW } from './parts';
import { Shade } from './Shade';

const T = defineDict({
  me: { eyebrow: 'Ponude', title: 'Aktuelne *ponude*' },
  sq: { eyebrow: 'Ofertat', title: 'Ofertat *aktuale*' },
  en: { eyebrow: 'Offers', title: 'Current *offers*' },
});

/** The photo of a placement: its own one for phones when there is one, each cropped around its focal point. */
export function PlacementPhoto({ p, className }: { p: PlacementX; className?: string }) {
  const l = useL();
  if (!p.image) return null;
  const at = { '--at': objectPos(p.focal), '--at-m': objectPos(p.imageMobile ? p.focalMobile : (p.focalMobile ?? p.focal)) } as CSSProperties;
  return (
    <picture>
      {p.imageMobile && <source media="(max-width: 767px)" srcSet={p.imageMobile} />}
      <img src={p.image} alt={l(p.alt)} loading="lazy" decoding="async" style={at} className={cn('h-full w-full object-cover [object-position:var(--at-m)] md:[object-position:var(--at)]', className)} />
    </picture>
  );
}

function BannerCard({ p, small, className }: { p: PlacementX; small: boolean; className?: string }) {
  const l = useL();
  const center = p.textAlign === 'center';
  return (
    <div data-placement={p.id} className={cn('group relative isolate flex flex-col justify-end overflow-hidden rounded-3xl bg-ink p-6 sm:p-8', !small && 'lg:p-12', center && 'items-center text-center', className)}>
      <div className="absolute inset-0 -z-10">
        <PlacementPhoto p={p} className="transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]" />
        <Shade overlay={p.overlay} center={center} on="banner" />
        {/* phones: the words lie over the whole width of the photo */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(17_17_17/.6),rgb(17_17_17/.6)_80%,rgb(17_17_17/.35))] sm:hidden" style={{ opacity: Math.min(1, (p.overlay ?? 35) / 35) }} />
      </div>
      {l(p.eyebrow) && <div className="meta text-brand-400">{l(p.eyebrow)}</div>}
      <h2 className={cn('display text-shadow-soft mt-2 text-[28px] leading-[1.05] text-white sm:text-[34px]', small ? 'max-w-md' : 'max-w-2xl lg:text-[56px]')}>
        <Accent text={l(p.title)} accentClassName="text-brand-400!" />
      </h2>
      {l(p.subtitle) && <p className={cn('mt-2.5 max-w-lg text-[14.5px] leading-relaxed text-white/85 sm:text-[15.5px]', small && !center && 'xl:max-w-[340px]')}>{l(p.subtitle)}</p>}
      {l(p.cta.label) && p.cta.href && (
        <CtaLink to={p.cta.href} variant="light" size="md" iconRight={<ArrowRight className="h-4 w-4" />} className={cn('mt-5', center ? 'self-center' : 'self-start')}>
          {l(p.cta.label)}
        </CtaLink>
      )}
    </div>
  );
}

/** The running banners of a position, in their order: one across the page, more side by side (on a phone they are swiped). */
export function Banners({ position, className }: { position: Extract<PlacementPosition, 'home-banner' | 'catalog'>; className?: string }) {
  const list = usePlacements(position) as PlacementX[];
  if (!list.length) return null;
  const one = list.length === 1;
  const home = position === 'home-banner';
  return (
    <section className={className}>
      <div className="container-x">
        <div className={one ? '' : 'no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:px-0'}>
          {list.map((p) => (
            <BannerCard
              key={p.id}
              p={p}
              small={!one}
              className={cn(home ? 'min-h-[320px] lg:min-h-[400px]' : 'min-h-[230px] lg:min-h-[270px]', !one && 'w-[86%] shrink-0 snap-start md:w-auto md:odd:last:col-span-2')}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/** The running offers that staff put on the home page. */
export function HomeOffers() {
  const t = useDict(T);
  const offers = useDb((s) => s.offers);
  const now = useNowAt(offers.flatMap((o) => [o.startsAt, o.endsAt]));
  const list = offers.filter((o) => o.placements.includes('home-block') && offerState(o, now) === 'active');
  if (!list.length) return null;
  return (
    <section data-home-offers className={SEC}>
      <div className="container-x">
        <HomeHeading eyebrow={t('eyebrow')} title={t('title')} />
        <div className={cn('mt-6 lg:mt-10', list.length > 1 && cn(SNAP_ROW, 'md:mx-0 md:grid md:snap-none md:grid-cols-2 md:overflow-visible md:px-0 lg:gap-5'), list.length > 2 && 'lg:grid-cols-3')}>
          {list.map((o) => (
            <div key={o.id} className={cn('grid', list.length > 1 && 'w-[84%] shrink-0 snap-start md:w-auto')}>
              <OfferCard offer={o} wide={list.length === 1} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
