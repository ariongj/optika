import { Fragment, useEffect, useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import type { HomeSection } from '@/lib/types';
import { useDb } from '@/store/db';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { HeroSection } from '@/site/sections/Hero';
import { Banners, HomeOffers } from '@/site/sections/Banners';
import { AnatomySection } from '@/site/components/anatomy/AnatomyStory';
import { SEC } from '@/site/sections/parts';
import { cn, scrollToSection } from '@/lib/utils';
import {
  BlogSection, CategoriesSection, CtaSection, FaqSection, FeaturedSection, InstagramSection, ProcessSection,
  ProjectsSection, PromoSection, ServicesSection, SpotlightSection, StatsSection, TrustSection,
} from '@/site/sections/HomeSections';

/** Sections that need not be laid out before they come near (`.below-fold`, app.css) when they are further down the page. */
const CAN_WAIT = new Set<HomeSection['type']>(['featured', 'spotlight', 'promo', 'process', 'services', 'projects', 'stats', 'blog', 'faq', 'instagram', 'cta']);

/**
 * The page opens with its first sections only, a fraction of the work of laying out all of them. The others follow one at a
 * time while the browser has nothing to do, so that scrolling doesn't meet them unprepared.
 */
function useRestInIdleTime() {
  useEffect(() => {
    const later = (then: () => void) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(then) : window.setTimeout(then, 250));
    const cancel = (id: number) => (typeof cancelIdleCallback === 'function' ? cancelIdleCallback(id) : window.clearTimeout(id));
    const rest = [...document.querySelectorAll<HTMLElement>('[data-section].below-fold')];
    const next = () => {
      const s = rest.shift();
      if (!s) return;
      s.style.contentVisibility = 'visible';
      id = later(next);
    };
    let id = later(next);
    return () => cancel(id);
  }, []);
}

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

  useRestInIdleTime();

  // CMS live preview: the homepage builder posts { type: '<app>:scrollTo', id } into this iframe (any app prefix)
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || typeof e.data?.type !== 'string' || !/^[\w-]+:scrollTo$/.test(e.data.type)) return;
      const el = document.querySelector<HTMLElement>(`[data-section="${e.data.id}"]`);
      if (!el) return;
      scrollToSection(el);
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
          <div data-section={s.id} className={cn('scroll-mt-24', i > 2 && CAN_WAIT.has(s.type) && 'below-fold')}>
            {renderSection(s, enabled[i - 1])}
          </div>
          {i === bannersAt && <Banners position="home-banner" className={SEC} />}
          {i === offersAt && <HomeOffers />}
        </Fragment>
      ))}
    </>
  );
}
