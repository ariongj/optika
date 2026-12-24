import { useRef } from 'react';
import { scrollToId } from '@/site/components/company/data';
import { LB } from '@/site/components/group/labDict';
import { ContactButtons, G } from '@/site/components/group/shared';
import { LabLenses } from '@/site/components/group/LabLenses';
import { LabPartners } from '@/site/components/group/LabPartners';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { Band } from '@/site/look/Band';
import { LensEdge } from '@/site/look/LensEdge';
import { useDock } from '@/site/look/dock';
import { usePart, useWide } from '@/site/look/ground';
import { Fold } from '@/site/look/Fold';
import { Row, Rows } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { Making } from '@/site/look/machine/lab/Making';
import { MACHINE } from '@/site/look/machine/texts';
import { useDict } from '@/i18n';
import { site } from '@/i18n/site';
import '@/site/look/machine/machine.css';
import '@/site/look/machine/keys.css';
import '@/site/look/machine/day.css';

const PROCESS_ID = 'procesi';
const LENSES_ID = 'lentet';
const FAQ = [[1, 2, 3], [4, 5, 6]] as const;

/** /optical-lab: a lens is made under the visitor's hand; then what the lab makes, in how many days, and the way in for other opticians. */
export default function OpticalLab() {
  const t = useDict(LB);
  const tg = useDict(G);
  const ts = useDict(site);
  const tm = useDict(MACHINE);
  usePageTitle('Optical Lab');
  const form = useRef<() => void>(null);
  const apply = () => form.current?.();
  useDock({ label: t('ctaPartner'), onClick: apply });
  // computers: only the opening is dark; below it the header is light
  const wide = useWide();
  usePart('light', () => (wide ? [...document.querySelectorAll('main .lk-band')] : []), wide);

  return (
    <>
      <Making id={PROCESS_ID} crumbs={[{ label: ts('nav_services'), to: '/sherbimet' }, { label: 'Optical Lab' }]} after={{ label: tm('toTable'), onClick: () => scrollToId(LENSES_ID) }}>
        <button type="button" className="lk-more lk-large" onClick={apply}>
          {t('ctaPartner')}
        </button>
      </Making>

      <LensEdge way="out" stage="var(--lk-black)" />

      <Band className="lk-machine-house">
        <p>{t('subtitle')}</p>
        <ul>
          {(['fact1', 'fact2', 'fact3', 'strip3', 'strip2', 'strip1'] as const).map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ul>
      </Band>

      <LabLenses id={LENSES_ID} />

      <LabPartners apply={form} />

      <Band ground="grey" day="soft">
        <Title text={t('faqTitle')} />
        <div className="lk-machine-faq">
          {FAQ.map((list, i) => (
            <div key={i}>
              {list.map((n) => (
                <Fold key={n} title={t(`q${n}`)}>
                  <p>{t(`a${n}`)}</p>
                </Fold>
              ))}
            </div>
          ))}
        </div>
        <div className="lk-machine-faq-help">
          <p>{tg('faqHelp')}</p>
          <ContactButtons />
        </div>
      </Band>

      <Band className="lk-machine-family">
        <Title text={tg('familyTitle')} />
        <Rows size="l">
          <Row title="Klinika Miftari" note={tg('clinic')} value={tg('typeClinic')} to="/klinika" />
          <Row title="Miftari Vision" note={tg('optika')} value={tg('typeBoutique')} to="/produktet" />
        </Rows>
      </Band>
    </>
  );
}
