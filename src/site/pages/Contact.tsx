import type { ComponentType, ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Clock, Eye, Mail, MapPin, Phone } from 'lucide-react';
import type { HomeSection } from '@/lib/types';
import { CoverGround } from '@/components/brand/Logo';
import { Accent, Accordion, Reveal } from '@/components/ui/misc';
import { Button } from '@/components/ui/Button';
import { InstagramIcon, ViberIcon, WhatsAppIcon } from '@/components/brand/Social';
import { PageHero, SectionHeading } from '@/site/components/SectionHeading';
import { MeasureForm } from '@/site/components/MeasureForm';
import { MapCard } from '@/site/components/content/MapCard';
import { openBooking } from '@/site/components/utility/Booking';
import { FaqAnswer } from '@/site/components/booking/price';
import { telHref } from '@/site/components/content/posts';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { defineDict, useDict, useL } from '@/i18n';
import { useDb } from '@/store/db';
import { useSettings } from '@/store/hooks';
import { cn } from '@/lib/utils';
import { waDigits } from '@/lib/format';

const T = defineDict({
  me: {
    title: 'Kontakt',
    eyebrow: 'Kontakt',
    heroTitle: 'Tu smo za *vaše oči*',
    heroText: 'Pozovite, pišite na WhatsApp ili svratite u optiku na adresi {address}. Na svaku poruku odgovaramo istog radnog dana.',
    replyBadge: 'Odgovaramo istog dana',
    measureBadge: 'Pregled vida po terminu',
    phone: 'Telefon',
    phoneHint: 'Pozovite nas ili pišite na WhatsApp',
    email: 'E-mail',
    emailHint: 'Za pitanja, porudžbine i recepte',
    address: 'Optika',
    addressHint: 'Prikaži na mapi',
    hours: 'Radno vreme',
    hoursHint: 'Pregled vida zakazujemo po terminu',
    socialTitle: 'Pratite naše *nove kolekcije*',
    socialText: 'Novi okviri, lookbook, saveti za oči i akcije.',
    whatsapp: 'WhatsApp',
    viber: 'Viber',
    formEyebrow: 'Pošaljite poruku',
    formTitle: 'Pišite nam — *odgovaramo brzo*',
    formText: 'Napišite šta vam treba: okvir, sočiva, recept ili pitanje o porudžbini. Naši optičari javljaju se telefonom ili e-mailom.',
    faqHelpTitle: 'Niste pronašli odgovor?',
    faqHelpText: 'Pozovite nas — optičar vam je na raspolaganju tokom celog radnog vremena.',
    bookMeasure: 'Zakažite pregled',
  },
  sq: {
    title: 'Kontakt',
    eyebrow: 'Kontakt',
    heroTitle: 'Jemi këtu për *sytë tuaj*',
    heroText: 'Na telefononi, na shkruani në WhatsApp ose ejani në optikë, në {address}. Çdo mesazhi i përgjigjemi po atë ditë pune.',
    replyBadge: 'Përgjigjemi të njëjtën ditë',
    measureBadge: 'Kontroll i syve me termin',
    phone: 'Telefoni',
    phoneHint: 'Na telefononi ose shkruani në WhatsApp',
    email: 'E-mail',
    emailHint: 'Për pyetje, porosi dhe receta',
    address: 'Optika',
    addressHint: 'Shfaq në hartë',
    hours: 'Orari i punës',
    hoursHint: 'Kontrollin e syve e caktojmë me termin',
    socialTitle: 'Ndiqni *koleksionet* tona',
    socialText: 'Korniza të reja, lookbook, këshilla për sytë dhe oferta.',
    whatsapp: 'WhatsApp',
    viber: 'Viber',
    formEyebrow: 'Dërgoni mesazh',
    formTitle: 'Na shkruani — *përgjigjemi shpejt*',
    formText: 'Shkruani çfarë ju nevojitet: kornizë, lente, recetë ose një pyetje për porosinë. Optikët tanë ju kontaktojnë me telefon ose e-mail.',
    faqHelpTitle: 'Nuk e gjetët përgjigjen?',
    faqHelpText: 'Na telefononi — optiku është në dispozicion gjatë gjithë orarit të punës.',
    bookMeasure: 'Rezervo kontrollin',
  },
  en: {
    title: 'Contact',
    eyebrow: 'Contact',
    heroTitle: 'We’re here for *your eyes*',
    heroText: 'Call, message us on WhatsApp or drop by the store at {address}. We reply to every message the same working day.',
    replyBadge: 'Same-day replies',
    measureBadge: 'Eye exams by appointment',
    phone: 'Phone',
    phoneHint: 'Call or message us on WhatsApp',
    email: 'E-mail',
    emailHint: 'For questions, orders and prescriptions',
    address: 'The store',
    addressHint: 'Show on map',
    hours: 'Opening hours',
    hoursHint: 'Eye exams are by appointment',
    socialTitle: 'Follow our *new collections*',
    socialText: 'New frames, the lookbook, eye-care tips and offers.',
    whatsapp: 'WhatsApp',
    viber: 'Viber',
    formEyebrow: 'Send a message',
    formTitle: 'Write to us — *we reply fast*',
    formText: 'Tell us what you need: a frame, lenses, a prescription or a question about your order. Our opticians will get back to you by phone or e-mail.',
    faqHelpTitle: 'Didn’t find your answer?',
    faqHelpText: 'Give us a call — an optician is available throughout opening hours.',
    bookMeasure: 'Book an eye exam',
  },
});

type FaqData = Extract<HomeSection, { type: 'faq' }>;

/** Contact tile — compact icon-left row on phones, tall card with the icon on top from `sm` up. */
function ContactCard({ icon: Icon, label, hint, href, external, children }: { icon: ComponentType<{ className?: string }>; label: string; hint?: string; href?: string; external?: boolean; children: ReactNode }) {
  const inner = (
    <>
      <div className="flex flex-1 gap-4 sm:flex-col sm:gap-0">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sand text-ink">
          <Icon className="h-5 w-5" />
        </span>
        <div className={cn('flex min-w-0 flex-1 flex-col sm:mt-5 sm:pr-0', href && 'pr-6')}>
          <div className="meta">{label}</div>
          <div className="mt-1 text-[17px] font-semibold leading-snug text-ink sm:mt-1.5 sm:text-[18px] xl:text-[19px]">{children}</div>
          {hint && <div className={cn('mt-1.5 text-[13.5px] leading-snug text-muted sm:mt-2', href && 'transition-colors group-hover:text-ink')}>{hint}</div>}
        </div>
      </div>
      {href && <ArrowUpRight className="absolute right-5 top-5 h-5 w-5 text-ink/40 transition-[translate,color] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-600 sm:right-6 sm:top-6" />}
    </>
  );
  const cls = 'group relative flex h-full flex-col rounded-[20px] bg-white p-5 ring-1 ring-line sm:rounded-[24px] sm:p-6';
  if (!href) return <div className={cls}>{inner}</div>;
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
      className={cn(cls, 'transition-shadow duration-200 hover:shadow-card hover:ring-ink/20')}
    >
      {inner}
    </a>
  );
}

export default function Contact() {
  const t = useDict(T);
  const l = useL();
  const settings = useSettings();
  const faq = useDb((s) => s.home.find((h): h is FaqData => h.type === 'faq'));
  usePageTitle(t('title'));

  // Tolerate "@handle" or a pasted profile URL in the CMS settings.
  const igHandle = (settings.instagram ?? '')
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/\/.*$/, '');
  const instagram = `https://www.instagram.com/${igHandle}/`;
  const waNumber = waDigits(settings.whatsapp);
  const hours = l(settings.hours)
    .split(/\s*·\s*/)
    .filter(Boolean);

  return (
    <>
      <PageHero eyebrow={t('eyebrow')} title={t('heroTitle')} subtitle={t('heroText', { address: settings.address })} crumbs={[{ label: t('title') }]}>
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-ink ring-1 ring-line">
            <span aria-hidden className="h-2 w-2 rounded-full bg-emerald-600" />
            {t('replyBadge')}
          </span>
          <button
            type="button"
            onClick={() => openBooking('exam')}
            className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-ink ring-1 ring-line transition hover:ring-ink/30"
          >
            <Eye className="h-3.5 w-3.5 text-brand-600" />
            {t('measureBadge')}
            <ArrowRight className="h-3.5 w-3.5 text-muted" />
          </button>
        </div>
      </PageHero>

      {/* Contact cards */}
      <section className="pb-16 pt-8 sm:pb-20 sm:pt-10 lg:pb-24">
        <div className="container-x">
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4 xl:gap-5">
            <Reveal className="h-full">
              <ContactCard icon={Phone} label={t('phone')} hint={t('phoneHint')} href={telHref(settings.phone)}>
                {settings.phone}
                {settings.phone2 ? <span className="block text-[15px] font-medium text-muted">{settings.phone2}</span> : null}
              </ContactCard>
            </Reveal>
            <Reveal delay={40} className="h-full">
              <ContactCard icon={Mail} label={t('email')} hint={t('emailHint')} href={`mailto:${settings.email}`}>
                {/* (too long for a small card: it breaks before the @, not inside a word) */}
                <span className="[overflow-wrap:anywhere]">
                  {settings.email.split('@')[0]}
                  <wbr />
                  {settings.email.includes('@') && `@${settings.email.split('@').slice(1).join('@')}`}
                </span>
              </ContactCard>
            </Reveal>
            <Reveal delay={80} className="h-full">
              <ContactCard icon={MapPin} label={t('address')} hint={t('addressHint')} href={settings.mapUrl} external>
                {settings.address}
                <span className="block text-[15px] font-medium text-muted">{settings.city}</span>
              </ContactCard>
            </Reveal>
            <Reveal delay={120} className="h-full">
              <ContactCard icon={Clock} label={t('hours')} hint={t('hoursHint')}>
                {hours.map((h) => (
                  <span key={h} className="block">
                    {h}
                  </span>
                ))}
              </ContactCard>
            </Reveal>
          </div>

          {/* Social strip */}
          {(igHandle || waNumber) && (
          <Reveal className="mt-3 sm:mt-4 xl:mt-5">
            <div className="relative flex flex-col gap-5 overflow-hidden rounded-[20px] bg-ink p-5 text-white sm:gap-6 sm:rounded-[24px] sm:p-7 lg:flex-row lg:items-center lg:justify-between">
              <div className="bg-grain pointer-events-none absolute inset-0" />
              <CoverGround />
              <div className="relative flex items-start gap-4 sm:items-center sm:gap-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-white ring-1 ring-white/15 sm:h-14 sm:w-14">
                  <InstagramIcon className="h-6 w-6 sm:h-7 sm:w-7" />
                </span>
                <div>
                  <h2 className="display text-[24px] leading-tight lg:text-[26px] xl:text-[30px]">
                    <Accent text={t('socialTitle')} accentClassName="text-brand-400!" />
                  </h2>
                  <p className="mt-1 text-[14.5px] text-paper/75">{t('socialText')}</p>
                </div>
              </div>
              <div className="relative flex shrink-0 flex-wrap gap-2">
                {igHandle && (
                  <a
                    href={instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink transition hover:bg-sand xl:px-5"
                  >
                    <InstagramIcon className="h-4 w-4" />@{igHandle}
                  </a>
                )}
                {waNumber && (
                  <>
                    <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/30 px-4 text-sm font-semibold text-white transition hover:bg-white/10 xl:px-5">
                      <WhatsAppIcon className="h-4 w-4 text-[#25d366]" />
                      {t('whatsapp')}
                    </a>
                    <a href={`viber://chat?number=%2B${waNumber}`} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/30 px-4 text-sm font-semibold text-white transition hover:bg-white/10 xl:px-5">
                      <ViberIcon className="h-4 w-4" />
                      {t('viber')}
                    </a>
                  </>
                )}
              </div>
            </div>
          </Reveal>
          )}
        </div>
      </section>

      {/* Form + map */}
      <section className="bg-sand py-16 sm:py-20 lg:py-24">
        <div className="container-x grid gap-4 sm:gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          <Reveal className="flex flex-col">
            <SectionHeading eyebrow={t('formEyebrow')} title={t('formTitle')} subtitle={t('formText')} />
            <MeasureForm type="contact" className="mt-7 max-sm:rounded-[20px]! max-sm:p-5! sm:mt-9 lg:flex-1 lg:p-9!" />
          </Reveal>
          <Reveal delay={60} className="h-full">
            <MapCard className="h-full" />
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      {faq && faq.data.items.length > 0 && (
        <section className="pt-16 sm:pt-20 lg:pt-24">
          <div className="container-x grid gap-8 sm:gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
            <Reveal>
              <SectionHeading eyebrow={l(faq.data.eyebrow)} title={l(faq.data.title)} />
              <div className="mt-7 rounded-[20px] bg-white p-5 ring-1 ring-line sm:mt-9 sm:rounded-[24px] sm:p-7">
                <h3 className="text-lg font-bold text-ink">{t('faqHelpTitle')}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{t('faqHelpText')}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <a href={telHref(settings.phone)} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper transition hover:bg-ink-soft">
                    <Phone className="h-4 w-4" /> {settings.phone}
                  </a>
                  <Button variant="outline" onClick={() => openBooking('exam')} icon={<Eye className="h-4 w-4" />}>
                    {t('bookMeasure')}
                  </Button>
                </div>
              </div>
            </Reveal>
            <Reveal delay={60}>
              <Accordion items={faq.data.items.map((it) => ({ title: l(it.q), content: <FaqAnswer text={l(it.a)} /> }))} />
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
