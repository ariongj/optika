import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PageHero } from '@/site/components/SectionHeading';
import { scrollToId } from '@/site/components/company/data';
import { FaqSection, GroupFamily } from '@/site/components/group/shared';
import { LB } from '@/site/components/group/labDict';
import { LabProcess } from '@/site/components/group/LabProcess';
import { LabLenses } from '@/site/components/group/LabLenses';
import { LabPartners, PARTNER_ID } from '@/site/components/group/LabPartners';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useDock } from '@/site/look/dock';
import { useDict } from '@/i18n';
import { site } from '@/i18n/site';

const PROCESS_ID = 'procesi';
const FAQ = [1, 2, 3, 4, 5, 6] as const;

export default function OpticalLab() {
  const t = useDict(LB);
  const ts = useDict(site);
  usePageTitle('Optical Lab');

  useDock({ label: t('ctaPartner'), onClick: () => scrollToId(PARTNER_ID) });
  const facts = [t('fact1'), t('fact2'), t('fact3'), t('strip1'), t('strip3'), t('strip2')];

  return (
    <>
      <PageHero image="/images/s/lab-laser.webp" crumbs={[{ label: ts('nav_services'), to: '/sherbimet' }, { label: 'Optical Lab' }]} eyebrow={t('eyebrow')} title={t('title')} subtitle={t('subtitle')}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button size="lg" onClick={() => scrollToId(PARTNER_ID)} className="lk-large" iconRight={<ArrowRight className="h-4 w-4" />}>
            {t('ctaPartner')}
          </Button>
          <button type="button" className="lk-more" onClick={() => scrollToId(PROCESS_ID)}>
            {t('ctaProcess')}
          </button>
        </div>
        <p className="lk-past-facts">{facts.join(' · ')}</p>
      </PageHero>

      <LabProcess id={PROCESS_ID} />

      <LabLenses />

      <LabPartners />

      <FaqSection title={t('faqTitle')} items={FAQ.map((n) => ({ q: t(`q${n}`), a: t(`a${n}`) }))} />

      <GroupFamily current="lab" />
    </>
  );
}
