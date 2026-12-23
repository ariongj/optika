import { useMemo, useState } from 'react';
import { openBooking } from '@/site/components/utility/Booking';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { FrameQuiz } from '@/site/components/guides/FrameQuiz';
import { FaceWindow, FrameGlyph } from '@/site/components/guides/FinderVisuals';
import { FF } from '@/site/components/guides/finderDict';
import { FACES, FACE_GUIDE, SHAPE_NAME } from '@/site/components/guides/finderData';
import { Band } from '@/site/look/Band';
import { Fold } from '@/site/look/Fold';
import { Crumbs } from '@/site/look/openings';
import { Row, Rows } from '@/site/look/Rows';
import { SectionHead } from '@/site/look/SectionHead';
import '@/site/look/mirror/mirror.css';
import '@/site/look/mirror/finder.css';
import { framesOnFaces } from '@/site/look/mirror/duel-steps';
import type { FrameShape } from '@/site/tryon/frames';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { canOrder } from '@/lib/inventory';
import { Link } from '@/lib/router-links';
import type { Product } from '@/lib/types';
import { useActiveProducts } from '@/store/hooks';

/** /gjej-kornizen: "Better 1 or 2?" (FrameQuiz), the shapes of a face, the numbers on a temple. */
export default function FrameFinder() {
  const t = useDict(FF);
  const ts = useDict(site);
  usePageTitle(t('title'));
  const all = useActiveProducts();
  const frames = useMemo(() => framesOnFaces(all.filter(canOrder), FACE_GUIDE), [all]);
  // with the three frames on the page there is no more to explain about shapes
  const [done, setDone] = useState(false);

  return (
    <>
      <section id="kuizi" aria-label={t('title')}>
        <FrameQuiz onDone={setDone} />
      </section>

      {!done && (
        <Band ground="dark" wide className="lk-mirror-faces-band">
          <div className="lk-wrap">
            <SectionHead title={t('guideTitle')} text={t('guideText')} />
          </div>
          <ul className="lk-mirror-faces">
            {FACE_GUIDE.map((g) => (
              <FaceShape key={g.face} {...g} frames={frames} />
            ))}
          </ul>
        </Band>
      )}

      <Band ground="grey" className="lk-mirror-finder-end max-lg:pb-6! max-lg:pt-10!">
        <p aria-hidden className="lk-mirror-temple">
          <span>52</span>
          <i />
          <span>18</span>
          <span>145</span>
        </p>
        <Fold title={t('sizeTitle').replaceAll('*', '')} as="h2" size="l" className="mt-6 border-t-0! lg:mt-14">
          <div className="lk-mirror-size">
            <SizeDiagram />
            <div className="grid gap-6">
              <p>{t('sizeText')}</p>
              <dl>
                {(
                  [
                    ['52', 'sizeLens', 'sizeLensText'],
                    ['18', 'sizeBridge', 'sizeBridgeText'],
                    ['145', 'sizeTemple', 'sizeTempleText'],
                  ] as const
                ).map(([n, k, d]) => (
                  <div key={k}>
                    <dt>{n}</dt>
                    <dd>
                      <b>{t(k)}</b>
                      {t(d)}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="font-bold text-(--lk-ink)">{t('sizeTotal')}</p>
            </div>
          </div>
        </Fold>
        <Rows size="l" className="[&>li:first-child]:border-t-0">
          <Row title={t('guidePost')} to="/keshilla/korniza-sipas-fytyres" />
          <Row title={t('measureCta')} note={ts('bookMeasure')} onClick={() => openBooking('fitting')} />
          {/* (the answer has its own way there, for each of its three frames) */}
          {!done && <Row title={ts('nav_tryon')} to="/provo-virtualisht" />}
        </Rows>
        <Crumbs items={[{ label: t('title') }]} className="mt-3 pb-0! lg:mt-8" />
      </Band>
    </>
  );
}

/** One shape of face with three frames from the shop that suit it: pressing a shape puts that frame on the face. */
function FaceShape({ face, shapes, frames }: (typeof FACE_GUIDE)[number] & { frames: Map<string, Product> }) {
  const t = useDict(FF);
  const l = useL();
  const [on, setOn] = useState<FrameShape>(shapes[0]);
  const f = FACES.find((x) => x.id === face)!;
  const p = frames.get(`${face} ${on}`);
  const to = p && `/produkt/${p.slug}`;
  const window = (
    <FaceWindow face={face} src={p?.images[0]} sizes="(max-width: 1023.98px) 70vw, 24vw">
      <FrameGlyph shape={on} build={on === 'aviator' || on === 'round' ? 'metal' : 'acetate'} />
    </FaceWindow>
  );
  return (
    <li>
      {to ? (
        <Link to={to} tabIndex={-1} aria-hidden>
          {window}
        </Link>
      ) : (
        window
      )}
      <h3>{l(f.label)}</h3>
      <p>{l(f.hint)}</p>
      <div role="group" aria-label={t('tryShapes')} className="lk-mirror-face-shapes">
        {shapes.map((s) => (
          <button key={s} type="button" aria-pressed={s === on} aria-label={l(SHAPE_NAME[s])} onClick={() => setOn(s)}>
            <FrameGlyph shape={s} build={s === 'aviator' || s === 'round' ? 'metal' : 'acetate'} />
          </button>
        ))}
      </div>
      <p className="lk-mirror-face-frame" aria-live="polite">
        <b>{l(SHAPE_NAME[on])}</b>
        {p && to && (
          <Link to={to}>{l(p.name)}</Link>
        )}
      </p>
    </li>
  );
}

/** Front view with lens/bridge dimensions + the temple with its printed size. Numbers only — labels are in HTML. */
function SizeDiagram() {
  const ink = '#111111';
  const brand = '#8a6700';
  return (
    <svg viewBox="0 0 360 230" className="h-auto w-full" role="img" aria-label="52□18 145">
      {/* dimension: lens width */}
      <path d="M40 30H160M40 24v12M160 24v12" stroke={brand} strokeWidth="1.4" />
      <text x="100" y="20" textAnchor="middle" fontSize="15" fontWeight="700" fill={brand}>52</text>
      {/* dimension: bridge */}
      <path d="M160 50H200M160 44v12M200 44v12" stroke={brand} strokeWidth="1.4" />
      <text x="180" y="40" textAnchor="middle" fontSize="15" fontWeight="700" fill={brand}>18</text>
      {/* front */}
      <path d="M40 66C40 60 44 58 50 58H150C156 58 160 61 160 66V104C160 116 152 122 140 122H62C50 122 40 116 40 104Z" fill="#fff" stroke={ink} strokeWidth="5" strokeLinejoin="round" />
      <path d="M200 66C200 61 204 58 210 58H310C316 58 320 60 320 66V104C320 116 310 122 298 122H220C208 122 200 116 200 104Z" fill="#fff" stroke={ink} strokeWidth="5" strokeLinejoin="round" />
      <path d="M160 72C170 64 190 64 200 72" stroke={ink} strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <path d="M40 66L26 62M320 66L334 62" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M58 72C64 68 72 67 80 67" stroke={brand} strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
      {/* temple */}
      <path d="M30 170H300C316 170 326 176 334 190" stroke={ink} strokeWidth="14" strokeLinecap="round" fill="none" />
      <text x="140" y="170" dominantBaseline="central" textAnchor="middle" fontSize="9" fontWeight="700" letterSpacing="1.2" fill="#fafafa">52□18 145</text>
      <path d="M30 202H334M30 196v12M334 196v12" stroke={brand} strokeWidth="1.4" />
      <text x="182" y="222" textAnchor="middle" fontSize="15" fontWeight="700" fill={brand}>145</text>
    </svg>
  );
}
