// What the CMS places on the home page and in the catalogue besides the page's own sections: banners (Slideshow &
// banners) and the block of current offers (Offers → "Homepage promo block"). Both show nothing when there is nothing.
import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { PlacementPosition } from '@/lib/types';
import { objectPos, type PlacementX } from '@/lib/focal';
import { OfferCard } from '@/site/components/offers/parts';
import { CtaLink } from '@/site/components/utility/Booking';
import { defineDict, useDict, useL } from '@/i18n';
import { useDb } from '@/store/db';
import { usePlacements } from '@/store/hooks';
import { offerState } from '@/lib/offers';
import { useNowAt } from '@/lib/useNowAt';
import { cn } from '@/lib/utils';
import { EyePhoto } from '@/site/look/EyePhoto';
import { useWide } from '@/site/look/ground';
import { knownPhoto } from '@/site/look/photos';
import { Lead, ROOM, SectionHead } from '@/site/look/SectionHead';
import { Title } from '@/site/look/Title';
import { SNAP_ROW } from '@/site/look/moving';
import { Shade } from './Shade';
import './banners.css';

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

const moved = (f?: { x: number; y: number }) => !!f && (f.x !== 50 || f.y !== 50);

/** The photo of one of several banners side by side: words at its foot, the glasses (where they are known) above them. */
function SmallPhoto({ p }: { p: PlacementX }) {
  const known = !p.imageMobile && !moved(p.focal) && !moved(p.focalMobile) && p.image ? knownPhoto(p.image) : undefined;
  return (
    <>
      {known ? <EyePhoto photo={known} at={[0.5, 0.31]} className="h-full w-full" /> : <PlacementPhoto p={p} />}
      <div className="lk-banner-ink" />
    </>
  );
}

function BannerCard({ p, small, className }: { p: PlacementX; small: boolean; className?: string }) {
  const l = useL();
  const center = p.textAlign === 'center';
  // (on computers the words stand in black under or beside the photo: banners.css)
  const day = useWide();
  const ground = { 'data-ground': day ? 'grey' : 'dark' };
  const tone = day ? 'lk-day' : 'on-dark';
  if (small)
    return (
      <div data-placement={p.id} {...ground} className={cn('lk-ground lk-banner', tone, className)} data-center={center || undefined}>
        <div className="lk-banner-photo">
          <SmallPhoto p={p} />
        </div>
        <Title text={l(p.title)} className="[--max:36px]! lg:[--max:52px]!" />
        <p>
          {l(p.eyebrow) && <b>{l(p.eyebrow).replace(/[.:]?\s*$/, '. ')}</b>}
          {l(p.subtitle)}
        </p>
        {l(p.cta.label) && p.cta.href && (
          <CtaLink to={p.cta.href} variant="light" size="md" iconRight={<ArrowRight className="h-4 w-4" />}>
            {l(p.cta.label)}
          </CtaLink>
        )}
      </div>
    );
  return (
    <div data-placement={p.id} {...ground} className={cn('lk-ground lk-banner-one group relative isolate flex flex-col justify-end overflow-hidden px-4 py-8 md:p-8 lg:px-(--lk-edge) lg:py-16', center && 'items-center text-center', tone, className)}>
      <div className="lk-banner-side absolute inset-0 -z-10 overflow-hidden">
        <PlacementPhoto p={p} className="transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]" />
        <Shade overlay={p.overlay} center={center} />
      </div>
      <Title text={l(p.title)} className="max-w-5xl text-shadow-soft" />
      <Lead label={l(p.eyebrow)} text={l(p.subtitle)} className="mt-3 lg:mt-4" />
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
      <div>
        <div className={one ? '' : 'no-scrollbar flex snap-x snap-mandatory gap-0.5 overflow-x-auto md:grid md:grid-cols-2'}>
          {list.map((p) => (
            <BannerCard
              key={p.id}
              p={p}
              small={!one}
              className={cn(home ? 'min-h-[380px] lg:min-h-[min(72svh,680px)]' : one ? 'min-h-[300px] lg:min-h-[340px]' : 'min-h-[380px] lg:min-h-[420px]', !one && 'w-[86%] shrink-0 snap-start md:w-auto md:odd:last:col-span-2')}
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
    <section data-home-offers className={cn('lk-ground', ROOM)} data-ground="white">
      <div className="lk-wrap">
        <SectionHead label={t('eyebrow')} title={t('title')} />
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
