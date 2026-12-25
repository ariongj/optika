import { ArrowRight, Building2, FlaskConical, Gauge, Globe2, Handshake, Timer } from 'lucide-react';
import { DivisionLockup } from '@/components/brand/Logo';
import { Accent, Img } from '@/components/ui/misc';
import { Button } from '@/components/ui/Button';
import { Breadcrumbs } from '@/site/components/SectionHeading';
import { scrollToId, tight } from '@/site/components/company/data';
import { FaqSection, GroupFamily } from '@/site/components/group/shared';
import { LB } from '@/site/components/group/labDict';
import { LabProcess } from '@/site/components/group/LabProcess';
import { LabLenses } from '@/site/components/group/LabLenses';
import { LabPartners, PARTNER_ID } from '@/site/components/group/LabPartners';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useDict } from '@/i18n';
import { site } from '@/i18n/site';

const PROCESS_ID = 'procesi';
const FAQ = [1, 2, 3, 4, 5, 6] as const;

export default function OpticalLab() {
  const t = useDict(LB);
  const ts = useDict(site);
  usePageTitle('Optical Lab');

  const facts = [
    { icon: Timer, text: t('fact1') },
    { icon: Gauge, text: t('fact2') },
    { icon: Globe2, text: t('fact3') },
  ];
  const strip = [
    { icon: Building2, text: t('strip1') },
    { icon: Handshake, text: t('strip3') },
    { icon: FlaskConical, text: t('strip2') },
  ];

  return (
    <>
      {/* Hero — dark, crafted, lab photography */}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <Img src="/images/s/lab-polish.webp" eager alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-75" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#111_0%,rgb(17_17_17/.9)_45%,rgb(17_17_17/.72)_100%)] lg:bg-[linear-gradient(to_right,#111_0%,rgb(17_17_17/.9)_34%,rgb(17_17_17/.42)_62%,rgb(17_17_17/.2)_100%)]" />
        <div className="container-x grid items-center gap-10 pb-10 pt-8 sm:gap-12 sm:pb-14 sm:pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:pb-16 lg:pt-12">
          <div className="animate-fade-up">
            <Breadcrumbs tone="light" items={[{ label: ts('nav_services'), to: '/sherbimet' }, { label: 'Optical Lab' }]} />
            <DivisionLockup tone="light" division={t('eyebrow')} className="mb-5 mt-7 sm:mb-6 sm:mt-8" />
            <h1 className="display max-w-xl text-[44px] leading-[1.0] sm:text-[64px] xl:text-[68px]">
              <Accent text={t('title')} accentClassName="text-brand-400!" />
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-[1.65] text-paper/80 sm:mt-6">{t('subtitle')}</p>
            <div className="mt-7 flex flex-wrap gap-3 sm:mt-8">
              <Button size="lg" onClick={() => scrollToId(PARTNER_ID)} iconRight={<ArrowRight className="h-4 w-4" />} className="max-sm:w-full">
                {t('ctaPartner')}
              </Button>
              <Button size="lg" variant="outlineLight" onClick={() => scrollToId(PROCESS_ID)} className="max-sm:w-full">
                {t('ctaProcess')}
              </Button>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5 border-t border-white/15 pt-5 text-[13.5px] font-medium text-paper/90 sm:mt-8">
              {facts.map(({ icon: Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-2">
                  <Icon className="h-4 w-4 text-brand-400" /> {tight(text)}
                </li>
              ))}
            </ul>
          </div>

          {/* Mosaic */}
          <div className="relative animate-fade-up [animation-delay:120ms]">
            {/* the two squares at the right set the height, the tall photo fills it */}
            <div className="grid grid-cols-[1.2fr_1fr] gap-2.5 sm:gap-4">
              <div className="relative row-span-2 min-h-0 overflow-hidden rounded-[20px] bg-ink-soft ring-1 ring-white/15 sm:rounded-[24px]">
                <Img src="/images/s/lab-laser.webp" eager alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
              <div className="aspect-square overflow-hidden rounded-[20px] bg-ink-soft ring-1 ring-white/15 sm:rounded-[24px]">
                <Img src="/images/s/lab-blank.webp" small eager alt="" className="h-full w-full object-cover" />
              </div>
              <div className="aspect-square overflow-hidden rounded-[20px] bg-ink-soft ring-1 ring-white/15 sm:rounded-[24px]">
                <Img src="/images/s/laboratori.webp" small eager alt="" className="h-full w-full object-cover object-[60%_50%]" />
              </div>
            </div>
            <div className="inline-flex items-center gap-3 rounded-full bg-white py-2 pl-2 pr-5 text-[13px] font-semibold text-ink max-sm:mt-3 sm:absolute sm:-bottom-5 sm:left-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-paper">
                <Gauge className="h-4 w-4" />
              </span>
              {t('chip')}
            </div>
          </div>
        </div>

        {/* Context strip */}
        <div className="border-t border-white/10">
          <ul className="meta meta-dark container-x flex flex-wrap items-center gap-x-8 gap-y-2 py-4 sm:py-5">
            {strip.map(({ icon: Icon, text }) => (
              <li key={text} className="inline-flex items-center gap-2">
                <Icon className="h-3.5 w-3.5 shrink-0 text-brand-400" /> {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <LabProcess id={PROCESS_ID} />

      <LabLenses />

      <LabPartners />

      <FaqSection title={t('faqTitle')} items={FAQ.map((n) => ({ q: t(`q${n}`), a: t(`a${n}`) }))} />

      <GroupFamily current="lab" />
    </>
  );
}
