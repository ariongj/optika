import { Fragment, useEffect, useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import type { HomeSection } from '@/lib/types';
import { useDb } from '@/store/db';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { HeroSection } from '@/site/sections/Hero';
import { Banners, HomeOffers } from '@/site/sections/Banners';
import { AnatomySection } from '@/site/components/anatomy/AnatomyStory';
import { scrollMotion } from '@/lib/utils';
import {
  BlogSection, CategoriesSection, CtaSection, FaqSection, FeaturedSection, InstagramSection, ProcessSection,
  ProjectsSection, PromoSection, ServicesSection, SpotlightSection, StatsSection, TrustSection,
} from '@/site/sections/HomeSections';

function renderSection(s: HomeSection, prev: HomeSection | undefined): ReactNode {
  switch (s.type) {
    case 'hero':
      return <HeroSection fallback={s.data.slides} />;
    case 'trust':
      return <TrustSection data={s.data} overlap={prev?.type === 'hero'} />;
    case 'categories':
      return <CategoriesSection data={s.data} />;
    case 'featured':
      return <FeaturedSection data={s.data} />;
    case 'promo':
      return <PromoSection data={s.data} />;
    case 'process':
      return <ProcessSection data={s.data} />;
    case 'services':
      return <ServicesSection data={s.data} />;
    case 'projects':
      return <ProjectsSection data={s.data} />;
    case 'stats':
      return <StatsSection data={s.data} />;
    case 'blog':
      return <BlogSection data={s.data} />;
    case 'faq':
      return <FaqSection data={s.data} />;
    case 'instagram':
      return <InstagramSection data={s.data} />;
    case 'cta':
      return <CtaSection data={s.data} />;
    case 'anatomy':
      return <AnatomySection data={s.data} />;
    case 'spotlight':
      return <SpotlightSection data={s.data} />;
    default:
      return null;
  }
}

/** The section after which something the CMS places on the page goes: the last one of the first kind the page has. */
function placeAfter(sections: HomeSection[], kinds: HomeSection['type'][]) {
  const types = sections.map((s) => s.type);
  for (const k of kinds) {
    const i = types.lastIndexOf(k);
    if (i >= 0) return i;
  }
  return sections.length - 1;
}

export default function Home() {
  const live = useDb((s) => s.home);
  const draft = useDb((s) => s.homeDraft);
  // CMS preview (builder iframe / "Preview draft"): /?preview=1 shows the unpublished draft when there is one.
  const [params] = useSearchParams();
  const preview = params.get('preview') === '1';
  const home = preview ? (draft ?? live) : live;
  usePageTitle(undefined);
  const enabled = useMemo(() => home.filter((s) => s.enabled), [home]);
  const bannersAt = placeAfter(enabled, ['categories', 'trust', 'hero']);
  const offersAt = placeAfter(enabled, ['promo', 'featured', 'categories', 'trust', 'hero']);

  // CMS live preview: the homepage builder posts { type: '<app>:scrollTo', id } into this iframe (any app prefix)
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || typeof e.data?.type !== 'string' || !/^[\w-]+:scrollTo$/.test(e.data.type)) return;
      const el = document.querySelector<HTMLElement>(`[data-section="${e.data.id}"]`);
      if (!el) return;
      el.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
      el.classList.add('preview-highlight');
      window.setTimeout(() => el.classList.remove('preview-highlight'), 1600);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <>
      {enabled.map((s, i) => (
        <Fragment key={s.id}>
          <div data-section={s.id} className="scroll-mt-24">
            {renderSection(s, enabled[i - 1])}
          </div>
          {i === bannersAt && <Banners position="home-banner" className="pb-24 sm:pb-28" />}
          {i === offersAt && <HomeOffers />}
        </Fragment>
      ))}
    </>
  );
}
