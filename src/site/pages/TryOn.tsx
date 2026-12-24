import { useRef } from 'react';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useDockOver } from '@/site/look/dock';
import { useGround } from '@/site/look/ground';
import { Band } from '@/site/look/Band';
import { Fold } from '@/site/look/Fold';
import { Crumbs } from '@/site/look/openings';
import { Row, Rows } from '@/site/look/Rows';
import { useDict } from '@/i18n';
import { TRY } from '@/site/tryon/dict';
import { TRY_STEPS } from '@/site/tryon/parts';
import { TryOnStudio } from '@/site/tryon/TryOnStudio';

/**
 * Virtual try-on (/provo-virtualisht?produkt=<slug>) — lazy route: three.js + MediaPipe stay out of the main bundle.
 * The page is a camera: the mirror fills the screen, the frames wait in a row below it (on computers beside it). The bar at
 * the bottom of a phone gives way while the mirror is there.
 */
export default function TryOn() {
  const t = useDict(TRY);
  usePageTitle(t('crumb'));
  const studio = useRef<HTMLElement>(null);
  useDockOver(studio);
  useGround('dark', { under: false, wide: 'light' });

  return (
    <>
      <section ref={studio} aria-label={t('crumb')}>
        <TryOnStudio />
      </section>
      <Band ground="white" className="lk-try-notes">
        <Fold title={t('stepsEyebrow')} as="h2" size="l">
          <ol className="grid gap-5">
            {TRY_STEPS.map(({ title, text }, i) => (
              <li key={title}>
                <h3 className="font-bold text-(--lk-ink)">
                  {i + 1}. {t(title)}
                </h3>
                <p>{t(text)}</p>
              </li>
            ))}
          </ol>
        </Fold>
        <Fold title={t('noteTitle').replaceAll('*', '')} as="h2" size="l">
          <div className="grid gap-4">
            <p>{t('noteText')}</p>
            <p className="font-bold text-(--lk-ink)">{t('notePrivacy')}</p>
            <p>{t('cartNote')}</p>
          </div>
        </Fold>
        <Rows size="l" className="[&>li:first-child]:border-t-0">
          <Row title={t('bookExam')} to="/rezervo" />
        </Rows>
        <Crumbs items={[{ label: t('crumb') }]} className="mt-2 pb-0! lg:mt-6" />
      </Band>
    </>
  );
}
