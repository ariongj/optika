import type { ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, ArrowUpRight, Phone } from 'lucide-react';
import { Accordion, Img, Reveal } from '@/components/ui/misc';
import { WhatsAppIcon } from '@/components/brand/Social';
import { SectionHeading } from '@/site/components/SectionHeading';
import { telHref, waHref } from '@/site/components/company/data';
import { defineDict, useDict } from '@/i18n';
import { site } from '@/i18n/site';
import { useSettings } from '@/store/hooks';
import type { L10n } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Shared pieces of the group pages (/klinika, /optical-lab) — Miftari Vision Group is the parent company of Klinika
 * Miftari (clinic), Miftari Vision (optical boutique) and Optical Lab: the cross-links between the three companies,
 * the FAQ block and the phone / WhatsApp buttons.
 */
export const G = defineDict({
  me: {
    familyEyebrow: 'Miftari Vision Group',
    familyTitle: 'Ista porodica, *u svakom koraku*',
    familyText: 'Klinika, optički butik i laboratorija — tri kompanije grupe Miftari Vision Group rade zajedno, od pregleda i recepta do gotovih naočara.',
    optika: 'Naš optički butik: okviri i naočare za sunce, pregled vida i lično prilagođavanje.',
    typeClinic: 'Klinika',
    typeBoutique: 'Optički butik',
    typeLab: 'Optička laboratorija',
    lab: 'Sočiva po receptu za naše kupce i za optike na Kosovu i u EU.',
    clinic: 'Specijalističke konsultacije, procena i kontrolni pregledi za zdravlje oka.',
    optikaCta: 'Pogledajte kolekciju',
    labCta: 'Upoznajte laboratoriju',
    clinicCta: 'Upoznajte kliniku',
    here: 'Ovde ste',
    more: 'Saznajte više',
    faqEyebrow: 'Česta pitanja',
    faqHelp: 'Niste našli odgovor? Pozovite nas ili nam pišite na WhatsApp — rado ćemo pomoći.',
  },
  sq: {
    familyEyebrow: 'Miftari Vision Group',
    familyTitle: 'E njëjta familje, *në çdo hap*',
    familyText: 'Klinika, butiku optik dhe laboratori — tri kompanitë e Miftari Vision Group punojnë bashkë, nga kontrolli dhe receta deri te syzet e gatshme.',
    optika: 'Butiku ynë optik: korniza optike dhe syze dielli, kontroll i syve dhe përshtatje personale.',
    typeClinic: 'Klinikë',
    typeBoutique: 'Butik optik',
    typeLab: 'Laborator optik',
    lab: 'Lente me recetë për klientët tanë dhe për optika në Kosovë e në BE.',
    clinic: 'Konsultë specialistike, vlerësim dhe kontrolle pasuese për shëndetin e syve.',
    optikaCta: 'Shikoni koleksionin',
    labCta: 'Njihuni me laboratorin',
    clinicCta: 'Njihuni me klinikën',
    here: 'Jeni këtu',
    more: 'Mësoni më shumë',
    faqEyebrow: 'Pyetje të shpeshta',
    faqHelp: 'Nuk e gjeni përgjigjen? Na telefononi ose na shkruani në WhatsApp — ju ndihmojmë me kënaqësi.',
  },
  en: {
    familyEyebrow: 'Miftari Vision Group',
    familyTitle: 'One family, *every step of the way*',
    familyText: 'Clinic, optical boutique and lab — the three companies of Miftari Vision Group work together, from the exam and prescription to the finished glasses.',
    optika: 'Our optical boutique: optical frames and sunglasses, eye exams and personal fitting.',
    typeClinic: 'Clinic',
    typeBoutique: 'Optical boutique',
    typeLab: 'Optical lab',
    lab: 'Prescription lenses for our own clients and for opticians in Kosovo and the EU.',
    clinic: 'Specialist consultations, assessment and follow-up visits for eye health.',
    optikaCta: 'Shop the collection',
    labCta: 'Meet the lab',
    clinicCta: 'Meet the clinic',
    here: 'You are here',
    more: 'Find out more',
    faqEyebrow: 'FAQ',
    faqHelp: 'Can’t find the answer? Call us or message us on WhatsApp — we’re happy to help.',
  },
});

type AnyDict<T extends Record<string, string>> = { me: T; sq: Record<keyof T, string>; en: Record<keyof T, string> };

/** The three-language value of one dictionary key — for shared blocks that take an `L10n` (e.g. ProcessSteps). */
export function l10nOf<T extends Record<string, string>>(d: AnyDict<T>, key: keyof T): L10n {
  return { me: d.me[key], sq: d.sq[key], en: d.en[key] };
}

/** Phone + WhatsApp pills from the store settings. `light` for dark panels. */
export function ContactButtons({ tone = 'dark', className }: { tone?: 'dark' | 'light'; className?: string }) {
  const settings = useSettings();
  const light = tone === 'light';
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <a
        href={telHref(settings.phone)}
        className={cn('inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition', light ? 'bg-white text-ink hover:bg-sand' : 'bg-ink text-paper hover:bg-ink-soft')}
      >
        <Phone className="h-4 w-4" /> {settings.phone}
      </a>
      {settings.whatsapp && (
        <a
          href={waHref(settings.whatsapp)}
          target="_blank"
          rel="noreferrer"
          className={cn(
            'inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition',
            light ? 'border-white/30 text-white hover:bg-white/10' : 'border-line bg-white text-ink hover:border-ink/30',
          )}
        >
          <WhatsAppIcon className="h-4 w-4 text-[#25d366]" /> WhatsApp
        </a>
      )}
    </div>
  );
}

/** Two-column FAQ: heading + help text + contact buttons on the left, accordion on the right. */
export function FaqSection({ title, items, eyebrow, className }: { title: string; items: { q: string; a: ReactNode }[]; eyebrow?: string; className?: string }) {
  const t = useDict(G);
  return (
    <section className={cn('py-16 sm:py-20 lg:py-24', className)}>
      <div className="container-x grid gap-8 sm:gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <Reveal>
          <SectionHeading eyebrow={eyebrow ?? t('faqEyebrow')} title={title} />
          <p className="mt-4 max-w-sm text-[15.5px] leading-relaxed text-muted">{t('faqHelp')}</p>
          <ContactButtons className="mt-5" />
        </Reveal>
        <Reveal delay={60}>
          <Accordion items={items.map((it) => ({ title: it.q, content: it.a }))} />
        </Reveal>
      </div>
    </section>
  );
}

export type Division = 'optika' | 'lab' | 'clinic';

/** The member companies of Miftari Vision Group, in the group's order. */
const DIVISIONS: { id: Division; name: string; type: 'typeClinic' | 'typeBoutique' | 'typeLab'; image: string; to: string; cta: 'optikaCta' | 'labCta' | 'clinicCta' }[] = [
  { id: 'clinic', name: 'Klinika Miftari', type: 'typeClinic', image: '/images/s/klinika.webp', to: '/klinika', cta: 'clinicCta' },
  { id: 'optika', name: 'Miftari Vision', type: 'typeBoutique', image: '/images/lookbook/atelier-optical.webp', to: '/produktet', cta: 'optikaCta' },
  { id: 'lab', name: 'Optical Lab', type: 'typeLab', image: '/images/s/laboratori.webp', to: '/optical-lab', cta: 'labCta' },
];

/** "One family" cross-links between the three divisions, plus the company pages. */
export function GroupFamily({ current }: { current: Division }) {
  const t = useDict(G);
  const ts = useDict(site);
  const links = [
    { to: '/sherbimet', label: ts('nav_services') },
    { to: '/rreth-nesh', label: ts('nav_about') },
    { to: '/kontakt', label: ts('nav_contact') },
  ];
  return (
    <section>
      <div className="container-x">
        <div className="rounded-[24px] bg-sand p-3 pt-7 ring-1 ring-line sm:rounded-[32px] sm:p-10 lg:p-12">
          <Reveal>
            <SectionHeading className="px-2 sm:px-0" eyebrow={t('familyEyebrow')} title={t('familyTitle')} subtitle={t('familyText')} />
          </Reveal>
          <div className="mt-7 grid gap-2.5 sm:mt-10 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {DIVISIONS.map((d, i) => {
              const here = d.id === current;
              const body = (
                <>
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand-2 md:max-xl:h-auto md:max-xl:w-full md:max-xl:aspect-[16/10] xl:h-28 xl:w-28 xl:rounded-2xl">
                    <Img src={d.image} small alt="" className="h-full w-full object-cover group-hover:scale-[1.04]" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="meta">{t(d.type)}</div>
                    <h3 className="display mt-1 text-[22px] leading-tight text-ink sm:text-[24px]">{d.name}</h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{t(d.id)}</p>
                    {here ? (
                      <span className="mt-auto inline-flex items-center gap-2 self-start pt-4 text-[13.5px] font-semibold text-muted">
                        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand-600" /> {t('here')}
                      </span>
                    ) : (
                      <span className="mt-auto inline-flex items-center gap-1.5 self-start pt-4 text-[13.5px] font-semibold text-ink">
                        <span className="link-u">{t(d.cta)}</span>
                        <ArrowUpRight className="h-4 w-4 text-brand-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </div>
                </>
              );
              const cls = 'group flex h-full gap-4 rounded-[18px] p-4 ring-1 sm:rounded-[22px] sm:p-5 md:max-xl:flex-col xl:gap-5';
              return (
                <Reveal key={d.id} delay={i * 40} className="h-full">
                  {here ? (
                    <div className={cn(cls, 'ring-line')} aria-current="page">
                      {body}
                    </div>
                  ) : (
                    <Link to={d.to} className={cn(cls, 'bg-white ring-line transition-shadow duration-200 hover:shadow-card hover:ring-ink/20')}>
                      {body}
                    </Link>
                  )}
                </Reveal>
              );
            })}
          </div>
          <Reveal delay={60}>
            <div className="mt-6 flex flex-wrap items-center gap-2 px-2 max-sm:pb-3 sm:mt-8 sm:gap-2.5 sm:px-0">
              <span className="meta mr-1 max-sm:mb-1 max-sm:w-full">{t('more')}</span>
              {links.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="group inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13.5px] font-semibold text-ink transition hover:border-ink/30 sm:h-10"
                >
                  {l.label}
                  <ArrowRight className="h-3.5 w-3.5 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
