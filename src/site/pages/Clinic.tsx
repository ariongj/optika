import { useState } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, ArrowUpRight, CalendarCheck, CalendarClock, Check, Clock, FileText, Glasses, Info, Package, Pill, ScanEye, ShieldCheck, Stethoscope } from 'lucide-react';
import { Accent, Img, Reveal } from '@/components/ui/misc';
import { Button } from '@/components/ui/Button';
import { DivisionLockup } from '@/components/brand/Logo';
import { Breadcrumbs, SectionHeading } from '@/site/components/SectionHeading';
import { MeasureForm } from '@/site/components/MeasureForm';
import { BookingPanel, ProcessSteps } from '@/site/components/company/Blocks';
import { pad2, scrollToId, tight } from '@/site/components/company/data';
import { resolveService } from '@/site/components/booking/availability';
import { useServicePrice } from '@/site/components/booking/price';
import { ContactButtons, FaqSection, GroupFamily, l10nOf } from '@/site/components/group/shared';
import { CL } from '@/site/components/group/clinicDict';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { useSettings } from '@/store/hooks';
import { useDb } from '@/store/db';
import { cn } from '@/lib/utils';

/** In-page anchor of the clinic booking form (`/klinika#konsulta`). */
const BOOK = 'konsulta';

type Topic = 'consult' | 'assess' | 'follow';

const COVERS = [
  { topic: 'consult', icon: Stethoscope, title: 'c1t', text: 'c1', cta: 'c1cta' },
  { topic: 'assess', icon: ScanEye, title: 'c2t', text: 'c2', cta: 'c2cta' },
  { topic: 'follow', icon: CalendarClock, title: 'c3t', text: 'c3', cta: 'c3cta' },
] as const;

/** Visit topic → the sentence pre-filled in the booking form's message. */
const TOPIC_MSG: Record<Topic, 'm1' | 'm2' | 'm3'> = { consult: 'm1', assess: 'm2', follow: 'm3' };

const FLOW = [
  { title: 'f1t', text: 'f1', image: '/images/s/kontrolli.webp', to: '/sherbimet', link: 'f1link' },
  { title: 'f2t', text: 'f2', image: '/images/s/laboratori.webp', to: undefined, link: undefined },
  { title: 'f3t', text: 'f3', image: '/images/s/lab-blank.webp', to: '/optical-lab', link: 'f3link' },
  { title: 'f4t', text: 'f4', image: '/images/s/pershtatja.webp', to: '/produktet', link: 'f4link' },
] as const;

const BRING = [
  { icon: FileText, title: 'b1t', text: 'b1' },
  { icon: Glasses, title: 'b2t', text: 'b2' },
  { icon: Pill, title: 'b3t', text: 'b3' },
  { icon: Package, title: 'b4t', text: 'b4' },
] as const;

/** "How a visit goes" in the shape of the CMS process block, so it reuses the house ProcessSteps. */
const VISIT = {
  eyebrow: l10nOf(CL, 'stepsEyebrow'),
  title: l10nOf(CL, 'stepsTitle'),
  steps: [
    { title: l10nOf(CL, 's1t'), text: l10nOf(CL, 's1') },
    { title: l10nOf(CL, 's2t'), text: l10nOf(CL, 's2') },
    { title: l10nOf(CL, 's3t'), text: l10nOf(CL, 's3') },
    { title: l10nOf(CL, 's4t'), text: l10nOf(CL, 's4') },
  ],
};

const FAQ = [1, 2, 3, 4, 5, 6] as const;

export default function Clinic() {
  const t = useDict(CL);
  const ts = useDict(site);
  const l = useL();
  const settings = useSettings();
  const price = useServicePrice();
  const consult = useDb((s) => resolveService('clinic', s.services));
  const [topic, setTopic] = useState<Topic>('consult');
  usePageTitle('Klinika Miftari');

  const hours = l(settings.hours).split(/\s*·\s*/)[0];
  const book = (next?: Topic) => {
    if (next) setTopic(next);
    scrollToId(BOOK);
  };

  return (
    <>
      {/* Hero — split, on paper */}
      <section className="overflow-hidden border-b border-line bg-paper">
        <div className="container-x grid items-center gap-8 pb-10 pt-8 sm:gap-12 sm:pb-16 sm:pt-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pb-[72px]">
          <div className="animate-fade-up">
            <Breadcrumbs items={[{ label: ts('nav_services'), to: '/sherbimet' }, { label: 'Klinika Miftari' }]} />
            <div className="eyebrow mb-3 mt-6 sm:mb-4 sm:mt-8">{t('eyebrow')}</div>
            <h1 className="display max-w-xl text-[42px] leading-[1.02] text-ink sm:text-[60px] xl:text-[64px]">
              <Accent text={t('title')} />
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-[1.65] text-ink-soft sm:mt-6">{t('subtitle')}</p>
            <div className="mt-7 flex flex-wrap gap-3 sm:mt-8">
              <Button size="lg" onClick={() => book()} icon={<CalendarCheck className="h-4 w-4" />} className="max-sm:w-full">
                {t('ctaBook')}
              </Button>
              <Button size="lg" variant="outline" onClick={() => scrollToId('perfshin')} iconRight={<ArrowRight className="h-4 w-4 rotate-90" />} className="max-sm:w-full">
                {t('covEyebrow')}
              </Button>
            </div>
            <p className="mt-7 flex items-start gap-3 border-t border-line pt-5 text-[13.5px] leading-relaxed text-muted sm:mt-9">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              {t('heroNote')}
            </p>
          </div>
          <div className="relative animate-fade-up [animation-delay:120ms]">
            {/* (as high as the first screen allows: photo, card and words are seen whole) */}
            <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-sand sm:aspect-[5/4] sm:rounded-[24px] lg:aspect-auto lg:h-[clamp(460px,calc(100svh-260px),640px)]">
              <Img src="/images/s/klinika.webp" eager alt="Klinika Miftari" className="h-full w-full object-cover object-[40%_50%]" />
              <div className="absolute left-4 top-4 flex flex-wrap gap-1.5 sm:left-5 sm:top-5">
                {[t('tag1'), t('tag2'), t('tag3')].map((tag) => (
                  <span key={tag} className="rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-ink ring-1 ring-line">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-[20px] bg-white p-4 pr-8 ring-1 ring-line max-sm:mt-3 sm:absolute sm:-bottom-7 sm:right-8 sm:p-5 sm:pr-8 sm:shadow-float lg:-left-8 lg:right-auto">
              <DivisionLockup division={t('floatText')} />
            </div>
          </div>
        </div>
      </section>

      {/* What a consultation covers */}
      <section id="perfshin" className="scroll-mt-20 py-16 sm:py-20 lg:py-24">
        <div className="container-x">
          <Reveal>
            <SectionHeading eyebrow={t('covEyebrow')} title={t('covTitle')} subtitle={t('covText')} />
          </Reveal>
          <div className="mt-8 grid gap-3 sm:mt-12 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {COVERS.map((c, i) => {
              const Icon = c.icon;
              const featured = i === 0;
              return (
                <Reveal key={c.topic} delay={i * 40} className="h-full">
                  <article
                    className={cn(
                      'group flex h-full flex-col rounded-[20px] p-6 ring-1 transition-shadow duration-200 sm:rounded-[24px] sm:p-7 lg:p-8',
                      featured ? 'bg-ink text-white ring-ink' : 'bg-white ring-line hover:shadow-card hover:ring-ink/20',
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <span className={cn('grid h-12 w-12 place-items-center rounded-2xl', featured ? 'bg-white/10 text-brand-400 ring-1 ring-white/15' : 'bg-sand text-ink')}>
                        <Icon className="h-[22px] w-[22px]" strokeWidth={1.7} />
                      </span>
                      <span className={cn('meta', featured && 'meta-dark')}>{pad2(i + 1)}</span>
                    </div>
                    <h3 className={cn('display mt-6 text-[26px] leading-tight sm:mt-8 lg:text-[28px]', featured ? 'text-white' : 'text-ink')}>{t(c.title)}</h3>
                    <p className={cn('mt-3 text-[15px] leading-relaxed', featured ? 'text-paper/75' : 'text-muted')}>{t(c.text)}</p>
                    <div className={cn('mt-5 inline-flex items-center gap-2 self-start text-[13px] font-medium', featured ? 'text-paper/75' : 'text-muted')}>
                      <Info className="h-3.5 w-3.5" /> {t('confirmed')}
                    </div>
                    <button
                      type="button"
                      onClick={() => book(c.topic)}
                      className={cn('mt-auto inline-flex items-center gap-1.5 self-start pt-6 text-[15px] font-semibold', featured ? 'text-white' : 'text-ink')}
                    >
                      <span className="link-u">{t(c.cta)}</span>
                      <ArrowRight className={cn('h-4 w-4 transition-transform group-hover:translate-x-0.5', featured ? 'text-brand-400' : 'text-brand-700')} />
                    </button>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* One family — clinic → prescription → lab → store */}
      <section className="bg-ink py-16 text-white sm:py-20 lg:py-24">
        <div className="container-x">
          <Reveal>
            <SectionHeading tone="light" eyebrow={t('flowEyebrow')} title={t('flowTitle')} subtitle={t('flowText')} />
          </Reveal>
          {/* phones: photo and words beside each other along one line; from 640 px in columns */}
          <ol className="relative mt-9 grid gap-7 sm:mt-12 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4 lg:gap-6">
            <span aria-hidden className="absolute left-[12%] right-[12%] top-[72px] hidden h-px bg-white/20 lg:block" />
            <span aria-hidden className="absolute bottom-24 left-10 top-10 w-px bg-white/20 sm:hidden" />
            {FLOW.map((f, i) => (
              <Reveal as="li" key={f.title} delay={i * 40} className="relative flex gap-5 sm:h-full sm:flex-col sm:gap-0">
                <div className="relative h-20 w-20 shrink-0 sm:mx-auto sm:h-[144px] sm:w-[144px]">
                  <div className="h-full w-full overflow-hidden rounded-full bg-ink ring-1 ring-white/20">
                    <Img src={f.image} small alt="" className="h-full w-full object-cover" />
                  </div>
                  <span className="display absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full bg-white text-[12px] text-ink ring-4 ring-ink sm:right-0 sm:top-1 sm:h-9 sm:w-9 sm:text-[14px]">{pad2(i + 1)}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col sm:mt-5 sm:items-center sm:text-center">
                  <h3 className="display text-[21px] leading-tight sm:text-[24px]">{t(f.title)}</h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-paper/75 sm:mt-2 sm:max-w-[260px]">{tight(t(f.text))}</p>
                  {f.to && f.link && (
                    <Link to={f.to} className="mt-auto inline-flex items-center gap-1.5 self-start pt-3 text-[14px] font-semibold text-brand-400 transition-colors hover:text-white sm:self-center sm:pt-4">
                      {t(f.link)} <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* How a visit goes */}
      <ProcessSteps
        data={VISIT}
        tone="plain"
        action={
          <Button variant="outline" onClick={() => book()} icon={<CalendarCheck className="h-4 w-4" />}>
            {t('ctaBook')}
          </Button>
        }
      />

      {/* What to bring */}
      <section className="pb-16 sm:pb-20 lg:pb-24">
        <div className="container-x">
          <Reveal>
            <div className="grid overflow-hidden rounded-[24px] bg-sand ring-1 ring-line sm:rounded-[32px] lg:grid-cols-[0.95fr_1.05fr]">
              <div className="relative min-h-[250px] bg-sand-2 sm:min-h-[360px]">
                <Img src="/images/misc/contact.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
              <div className="px-4 py-7 sm:p-10 lg:p-12">
                <div className="eyebrow">{t('bringEyebrow')}</div>
                <h2 className="display mt-3 text-[34px] leading-[1.05] text-ink sm:text-[46px]">
                  <Accent text={t('bringTitle')} />
                </h2>
                <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-muted">{t('bringText')}</p>
                <ul className="mt-6 grid gap-2.5 sm:mt-7 sm:grid-cols-2 sm:gap-3 lg:grid-cols-1 xl:grid-cols-2">
                  {BRING.map(({ icon: Icon, title, text }) => (
                    <li key={title} className="flex gap-3.5 rounded-2xl bg-white p-4 ring-1 ring-line">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sand text-ink">
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[14.5px] font-semibold leading-snug text-ink">{t(title)}</span>
                        <span className="mt-1 block text-[13.5px] leading-snug text-muted">{t(text)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 flex items-start gap-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {t('bringNote')}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Booking — books the Klinika service */}
      <BookingPanel
        id={BOOK}
        image="/images/hero/exam.webp"
        imageClassName="object-[30%_40%] lg:object-[30%_50%]"
        eyebrow={t('bookEyebrow')}
        title={t('bookTitle')}
        text={t('bookText')}
        points={[
          { icon: Check, text: t('bp1') },
          { icon: Check, text: t('bp2') },
          { icon: Clock, text: hours },
        ].filter((p) => p.text)}
        note={t('formNote')}
        contact={
          <>
            <div className="meta meta-dark">{t('preferPhone')}</div>
            <ContactButtons tone="light" className="mt-3 max-sm:*:w-full max-sm:*:justify-center" />
          </>
        }
      >
        {/* the topic and the form are one card: the topic writes the first sentence of the message */}
        <div className="flex min-w-0 flex-col rounded-[18px] bg-white sm:rounded-[22px]">
          <div className="border-b border-line px-5 pb-5 pt-5 sm:px-8 sm:pt-7 lg:px-10">
            <div className="mb-2 text-[13px] font-semibold text-ink-soft">{t('topic')}</div>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t('topic')}>
              {COVERS.map((c) => (
                <button
                  key={c.topic}
                  type="button"
                  aria-pressed={topic === c.topic}
                  onClick={() => setTopic(c.topic)}
                  className={cn(
                    'rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-[5px] pointer-coarse:after:content-[""]',
                    topic === c.topic ? 'border-ink bg-ink text-paper' : 'border-line bg-white text-ink-soft hover:border-ink/30',
                  )}
                >
                  {t(c.title)}
                </button>
              ))}
            </div>
          </div>
          <MeasureForm type="measurement" defaultService="clinic" hideService defaultMessage={t(TOPIC_MSG[topic])} className="flex-1 bg-transparent! p-5! ring-0! sm:p-8! sm:pt-6! lg:px-10! lg:pb-10!" />
        </div>
      </BookingPanel>

      <FaqSection title={t('faqTitle')} items={FAQ.map((n) => ({ q: t(`q${n}`), a: n === 3 && consult?.price != null ? t('a3p', { price: price(consult) }) : t(`a${n}`) }))} />

      <GroupFamily current="clinic" />
    </>
  );
}
