import { useRef } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowDown, ArrowUpRight, CalendarCheck, ScanFace } from 'lucide-react';
import { Reveal } from '@/components/ui/misc';
import { Button, ButtonLink } from '@/components/ui/Button';
import { PageHero, SectionHeading } from '@/site/components/SectionHeading';
import { CtaBand } from '@/site/components/company/Blocks';
import { scrollToId } from '@/site/components/company/data';
import { openBooking } from '@/site/components/utility/Booking';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useDock, useDockOver } from '@/site/look/dock';
import { FrameQuiz } from '@/site/components/guides/FrameQuiz';
import { FaceGlyph, FrameGlyph } from '@/site/components/guides/FinderVisuals';
import { FF } from '@/site/components/guides/finderDict';
import { FACES, FACE_GUIDE, SHAPE_NAME } from '@/site/components/guides/finderData';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';

const FACTS = ['fact1', 'fact2', 'fact3'] as const;

/** /gjej-kornizen — frame finder quiz (face shape, style, material, width → top 3 frames). */
export default function FrameFinder() {
  const t = useDict(FF);
  const ts = useDict(site);
  const l = useL();
  usePageTitle(t('title'));
  const quiz = useRef<HTMLDivElement>(null);
  const start = () => scrollToId('kuizi');
  // the gold button of the black bar on phones starts the quiz, and steps aside for the quiz's own buttons
  useDock({ label: t('start'), onClick: start });
  useDockOver(quiz, false);

  return (
    <>
      <PageHero image="/images/lookbook/editorial.webp" crumbs={[{ label: t('title') }]} eyebrow={t('eyebrow')} title={t('heroTitle')} subtitle={t('heroText')}>
        <Button size="lg" className="lk-large justify-self-start" onClick={start} iconRight={<ArrowDown className="h-4 w-4" />}>
          {t('start')}
        </Button>
        <p className="lk-past-facts">{FACTS.map((k) => t(k)).join(' · ')}</p>
      </PageHero>

      {/* Quiz */}
      <section id="kuizi" className="scroll-mt-24 py-14 sm:py-20">
        <div ref={quiz} className="container-x">
          <FrameQuiz />
        </div>
      </section>

      {/* Face-shape guide */}
      <section className="border-y border-line bg-white/50 py-20 sm:py-28">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              eyebrow={t('guideEyebrow')}
              title={t('guideTitle')}
              subtitle={t('guideText')}
              action={
                <ButtonLink to="/keshilla/korniza-sipas-fytyres" variant="outline" size="sm" iconRight={<ArrowUpRight className="h-4 w-4" />}>
                  {t('guidePost')}
                </ButtonLink>
              }
            />
          </Reveal>
          <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-5">
            {FACE_GUIDE.map((g, i) => {
              const face = FACES.find((f) => f.id === g.face)!;
              return (
                <Reveal key={g.face} delay={i * 70} as="article" className="flex w-[72%] shrink-0 snap-start flex-col rounded-[26px] bg-paper p-5 ring-1 ring-line sm:w-auto sm:p-6">
                  <FaceGlyph face={g.face} className="h-24 w-20 text-ink" />
                  <h3 className="display mt-4 text-[24px] leading-tight text-ink">{l(face.label)}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted">{l(face.hint)}</p>
                  <div className="mt-auto pt-5">
                    <div className="text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-brand-700">{t('tryShapes')}</div>
                    <ul className="mt-2.5 space-y-2">
                      {g.shapes.map((s) => (
                        <li key={s} className="flex items-center gap-3 text-[13.5px] font-semibold text-ink-soft">
                          <FrameGlyph shape={s} build={s === 'aviator' || s === 'round' ? 'metal' : 'acetate'} className="h-5 w-12 shrink-0 text-ink" />
                          {l(SHAPE_NAME[s])}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Frame size */}
      <section className="py-20 sm:py-28">
        <div className="container-x grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <Reveal>
            <SectionHeading eyebrow={t('sizeEyebrow')} title={t('sizeTitle')} subtitle={t('sizeText')} />
            <dl className="mt-8 space-y-4">
              {(
                [
                  ['52', 'sizeLens', 'sizeLensText'],
                  ['18', 'sizeBridge', 'sizeBridgeText'],
                  ['145', 'sizeTemple', 'sizeTempleText'],
                ] as const
              ).map(([n, k, d]) => (
                <div key={k} className="flex gap-4">
                  <dt className="display w-14 shrink-0 text-[28px] leading-none text-brand-700 tabular-nums">{n}</dt>
                  <dd>
                    <div className="text-[15px] font-bold text-ink">{t(k)}</div>
                    <p className="mt-0.5 text-[14.5px] leading-relaxed text-muted">{t(d)}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-[32px] bg-white p-6 ring-1 ring-line sm:p-10">
              <SizeDiagram />
              <p className="mt-6 rounded-2xl bg-paper px-4 py-3 text-center text-[13.5px] font-semibold text-ink-soft ring-1 ring-line">{t('sizeTotal')}</p>
              <div className="mt-6 flex flex-col items-center gap-3 text-center">
                <p className="text-[14px] text-muted">{t('measureCta')}</p>
                <Button variant="dark" onClick={() => openBooking('fitting')} icon={<CalendarCheck className="h-4 w-4" />}>
                  {ts('bookMeasure')}
                </Button>
                <Link to="/provo-virtualisht" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand-700 hover:underline">
                  <ScanFace className="h-4 w-4" /> {ts('nav_tryon')}
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBand image="/images/s/pershtatja.webp" className="pt-0! pb-8" />
    </>
  );
}

/** Front view with lens/bridge dimensions + the temple with its printed size. Numbers only — labels are in HTML. */
function SizeDiagram() {
  const ink = '#111111';
  const brand = '#a67c00';
  const oak = '#a67c00';
  return (
    <svg viewBox="0 0 360 230" className="h-auto w-full" role="img" aria-label="52□18 145">
      {/* dimension: lens width */}
      <path d="M40 30H160M40 24v12M160 24v12" stroke={brand} strokeWidth="1.4" />
      <text x="100" y="20" textAnchor="middle" fontSize="15" fontWeight="700" fill={brand}>52</text>
      {/* dimension: bridge */}
      <path d="M160 50H200M160 44v12M200 44v12" stroke={oak} strokeWidth="1.4" />
      <text x="180" y="40" textAnchor="middle" fontSize="15" fontWeight="700" fill={oak}>18</text>
      {/* front */}
      <path d="M40 66C40 60 44 58 50 58H150C156 58 160 61 160 66V104C160 116 152 122 140 122H62C50 122 40 116 40 104Z" fill="#eef4f0" stroke={ink} strokeWidth="5" strokeLinejoin="round" />
      <path d="M200 66C200 61 204 58 210 58H310C316 58 320 60 320 66V104C320 116 310 122 298 122H220C208 122 200 116 200 104Z" fill="#eef4f0" stroke={ink} strokeWidth="5" strokeLinejoin="round" />
      <path d="M160 72C170 64 190 64 200 72" stroke={ink} strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <path d="M40 66L26 62M320 66L334 62" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M58 72C64 68 72 67 80 67" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      {/* temple */}
      <path d="M30 170H300C316 170 326 176 334 190" stroke={ink} strokeWidth="14" strokeLinecap="round" fill="none" />
      <text x="140" y="170" dominantBaseline="central" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="1.2" fill="#fafafa">52□18 145</text>
      <path d="M30 202H334M30 196v12M334 196v12" stroke={brand} strokeWidth="1.4" />
      <text x="182" y="222" textAnchor="middle" fontSize="15" fontWeight="700" fill={brand}>145</text>
    </svg>
  );
}
