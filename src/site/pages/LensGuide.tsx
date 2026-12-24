import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router';
import type { Product } from '@/lib/types';
import { returnsToPlace } from '@/lib/scrollPlace';
import { useDict } from '@/i18n';
import { site } from '@/i18n/site';
import { useActiveProducts } from '@/store/hooks';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { scrollToId } from '@/site/components/company/data';
import { useExamPrice } from '@/site/components/booking/price';
import { isLensPackage } from '@/site/components/product/optical';
import { LensChooser } from '@/site/components/guides/LensChooser';
import { Coatings, IndexTable, LensQuestions, LensTypes, RxExplainer } from '@/site/components/guides/LensSections';
import { STRENGTHS, USES, type LensUse, type Strength } from '@/site/components/guides/lensData';
import { LG } from '@/site/components/guides/lensDict';
import { LensSimulator } from '@/site/components/guides/simulator/LensSimulator';
import { SIM } from '@/site/components/guides/simulator/dict';
import { Edges } from '@/site/look/choose/Edges';
import { CHOOSE } from '@/site/look/choose/texts';
import { useDock, useDockOver } from '@/site/look/dock';
import { Fold } from '@/site/look/Fold';
import { useGround, usePart, useWide } from '@/site/look/ground';
import { LensEdge } from '@/site/look/LensEdge';
import { Crumbs } from '@/site/look/openings';
import { More, Row, Rows } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import '@/site/look/choose/guide.css';

const asUse = (v: string | null) => USES.find((u) => u.id === v)?.id;
const asStrength = (v: string | null) => STRENGTHS.find((s) => s.id === v)?.id;
const plain = (text: string) => text.replace(/\*/g, '');

/** The rest of the page. The sliders above change the page's state as they are dragged, and none of this depends on it. */
const GuideSections = memo(function GuideSections({ lenses }: { lenses: Product[] }) {
  const t = useDict(LG);
  const tn = useDict(CHOOSE);
  const ts = useDict(site);
  const exam = useExamPrice();
  return (
    <>
      <section className="lk-ground lk-lens-part">
        <div className="lk-wrap">
          <Title text={tn('kinds')} />
          <LensTypes lenses={lenses} />
          <More to="/produktet/lente-me-recete">{t('allLenses')}</More>
        </div>
      </section>

      <section data-ground="grey" className="lk-ground lk-lens-part lk-lens-folds">
        <div className="lk-wrap">
          <Title text={tn('more')} />
          <div>
            <Fold id="shtresat" size="l" title={plain(t('coatTitle'))}>
              <p>{t('coatText')}</p>
              <Coatings lenses={lenses} />
            </Fold>
            <Fold id="indeksi" size="l" title={plain(t('indexTitle'))}>
              <IndexTable lenses={lenses} />
            </Fold>
            <Fold id="receta" size="l" title={plain(t('rxTitle'))}>
              <RxExplainer />
            </Fold>
            <Fold id="pyetje" size="l" title={plain(t('faqTitle'))}>
              <LensQuestions />
            </Fold>
          </div>
        </div>
      </section>

      <section className="lk-ground lk-lens-part lk-lens-next">
        <div className="lk-wrap">
          <Rows size="l">
            <Row to="/matja-pd" title={ts('nav_pd')} note={tn('pdNote')} />
            <Row to="/rezervo" title={ts('nav_book')} note={exam('says')} />
          </Rows>
        </div>
      </section>
    </>
  );
});

/** /lentet: the lens simulator, four slices of glass, two questions with one answer, the kinds, and the rest in folds. */
export default function LensGuide() {
  const t = useDict(LG);
  const ts = useDict(SIM);
  const tn = useDict(CHOOSE);
  const products = useActiveProducts();
  const lenses = useMemo(() => products.filter(isLensPackage), [products]);
  // Deep links: /lentet?per=screen&fuqia=mid pre-answers the chooser.
  const [params] = useSearchParams();
  const [use, setUse] = useState<LensUse | undefined>(() => asUse(params.get('per')));
  const [strength, setStrength] = useState<Strength | undefined>(() => asStrength(params.get('fuqia')));
  // the sliders up top set this as they are dragged: what stands below doesn't hold them up
  const later = useDeferredValue(strength);
  usePageTitle(t('title'));
  // the simulator is a stage and stays dark; from 1024 px everything after it is light (in the white room the footer too), and
  // the header goes along
  useGround('dark');
  const day = useWide();
  usePart('light', () => (day ? [...document.querySelectorAll('.lk-lens-edges, .lk-lens-which, .lk-lens-part, .lk-foot[data-ground="light"]')] : []), day);
  const simulator = useRef<HTMLElement>(null);
  useDock({ label: tn('whichOne'), onClick: () => scrollToId('zgjedhesi') });
  useDockOver(simulator);
  // the chooser sits below the simulator: a link that pre-answers it should land on it
  // (back, forward and a reload lead to where the visitor was)
  const type = useNavigationType();
  const location = useLocation();
  const [returns] = useState(() => returnsToPlace(type, location));
  const toChooser = !!(params.get('per') || params.get('fuqia')) && !returns;
  useEffect(() => {
    const el = simulator.current;
    if (!toChooser || !el) return;
    scrollToId('zgjedhesi');
    // on a phone the simulator above still grows while it starts: the place is found again, until the visitor moves
    let tall = el.offsetHeight;
    const grows = new ResizeObserver(() => {
      if (el.offsetHeight === tall) return;
      tall = el.offsetHeight;
      scrollToId('zgjedhesi');
    });
    grows.observe(el);
    const enough = () => grows.disconnect();
    const late = window.setTimeout(enough, 4000);
    const moves = ['pointerdown', 'touchstart', 'wheel', 'keydown'] as const;
    for (const m of moves) window.addEventListener(m, enough, { passive: true });
    return () => {
      enough();
      window.clearTimeout(late);
      for (const m of moves) window.removeEventListener(m, enough);
    };
  }, [toChooser]);

  return (
    <>
      {/* the simulator opens the page: it is what people came to see, so the engine starts right away */}
      <section id="simulatori" ref={simulator} data-ground="dark" className="lk-ground lk-night on-dark bg-ink text-paper lk-lens-sim">
        <div className="container-x">
          <Title as="h1" text={ts('title')} />
          {/* data-keep: the simulator keeps its own buttons (look/controls.css) */}
          <div data-keep className="contents">
            <LensSimulator strength={strength} onStrength={setStrength} lenses={lenses} />
          </div>
          <div className="lk-lens-after">
            <Crumbs ground="dark" items={[{ label: t('title') }]} />
            <More onClick={() => scrollToId('zgjedhesi')}>{t('heroCta')}</More>
          </div>
        </div>
      </section>

      <LensEdge way="out" stage="var(--color-ink)" room="var(--lk-light, var(--lk-soft))" />

      <Edges strength={later} lenses={lenses} />

      <section id="zgjedhesi" aria-label={plain(t('chooserTitle'))} className="lk-ground lk-lens-which">
        <LensChooser use={use} strength={later} onUse={setUse} onStrength={setStrength} lenses={lenses} />
      </section>

      <GuideSections lenses={lenses} />
    </>
  );
}
