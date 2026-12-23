import { useRef } from 'react';
import { LockKeyhole } from 'lucide-react';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { ButtonLink } from '@/components/ui/Button';
import { useDockOver } from '@/site/look/dock';
import { Band } from '@/site/look/Band';
import { EyePhoto } from '@/site/look/EyePhoto';
import { Crumbs } from '@/site/look/openings';
import { PHOTOS, PUPILS, type PagePhoto } from '@/site/look/photos';
import { Row, Rows } from '@/site/look/Rows';
import { SectionHead } from '@/site/look/SectionHead';
import { useDict } from '@/i18n';
import { PD } from '@/site/pd/dict';
import { PdStudio } from '@/site/pd/PdStudio';

const STEPS = [
  ['step1Title', 'step1'],
  ['step2Title', 'step2'],
  ['step3Title', 'step3'],
] as const;

/** Her right eye alone: the second step finds the pupils */
const IRIS: PagePhoto = { ...PHOTOS.editorial, eyes: [{ ...PUPILS[0], w: 0.03 }] };

/**
 * PD measurement with the camera (/matja-pd): a lazy route, so the face tracker (MediaPipe, shared with the try-on)
 * stays out of the main bundle and is only fetched once the visitor turns the camera on. The studio is the opening of the
 * page: a face with two points and the line between them, which gives way to the visitor's own picture.
 */
export default function PdMeasure() {
  const t = useDict(PD);
  usePageTitle(t('crumb'));
  const studio = useRef<HTMLElement>(null);
  useDockOver(studio);

  return (
    <>
      <section ref={studio} aria-label={t('crumb')}>
        <PdStudio />
      </section>

      <Band ground="white" className="lk-pd-steps">
        <SectionHead title={t('stepsTitle')} />
        <ol className="lk-pd-way">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <span aria-hidden className="lk-pd-disc">
                {i === 0 ? <b>40 cm</b> : <EyePhoto photo={i === 1 ? IRIS : PHOTOS.fitting} at={[0.5, 0.5]} zoom={i === 1 ? 4.4 : 1.9} className="absolute! inset-0" />}
                {i === 1 && <i />}
              </span>
              <div>
                <h3>{t(title)}</h3>
                <p>{t(text)}</p>
              </div>
            </li>
          ))}
        </ol>
      </Band>

      <Band ground="dark" className="lk-pd-ruled">
        <div className="lk-pd-note">
          <Rulers />
          <div>
            <SectionHead title={t('noteTitle')} />
            <p>{t('noteText')}</p>
            <p className="lk-pd-lock">
              <LockKeyhole aria-hidden /> <span>{t('notePrivacy')}</span>
            </p>
            <ButtonLink to="/rezervo" size="lg" className="mt-5 lg:mt-7">
              {t('book')}
            </ButtonLink>
          </div>
        </div>
      </Band>

      <Band ground="white" className="lk-pd-links">
        <Rows size="l">
          <Row title={t('whatIsPdShort')} to="/faqe/receta-dhe-pd" />
          <Row title={t('lenses')} to="/produktet/lente-me-recete" />
          <Row title={t('tryOn')} to="/provo-virtualisht" />
        </Rows>
        <Crumbs items={[{ label: t('crumb') }]} className="lk-small" />
      </Band>
    </>
  );
}

/** The two rulers of the note, true to scale beside each other: a standard card (85.6 × 54 mm) and an iris (11.7 mm). */
function Rulers() {
  const mm = Array.from({ length: 86 }, (_, i) => i);
  return (
    <svg viewBox="-1 -1 87.6 56" className="lk-pd-rulers" fill="none" stroke="currentColor" strokeWidth="0.35" aria-hidden>
      <rect width="85.6" height="53.98" rx="3.2" />
      <path d={mm.map((x) => `M${x} 53.98v-${x % 10 === 0 ? 5 : x % 5 === 0 ? 3.4 : 2}`).slice(4, 83).join('')} strokeWidth="0.22" />
      <g className="text-(--lk-gold)">
        <circle cx="42.8" cy="23" r="5.85" strokeWidth="0.7" />
        <circle cx="42.8" cy="23" r="1.9" fill="currentColor" stroke="none" />
        <path d="M36.95 23v10M48.65 23v10M36.95 31h11.7" strokeWidth="0.35" />
      </g>
    </svg>
  );
}
