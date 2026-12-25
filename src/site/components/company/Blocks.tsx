import type { ComponentType, ReactNode } from 'react';
import { ArrowRight, Eye, Phone } from 'lucide-react';
import { CoverGround } from '@/components/brand/Logo';
import { Accent, Img, Reveal } from '@/components/ui/misc';
import { Button, ButtonLink } from '@/components/ui/Button';
import { SectionHeading } from '@/site/components/SectionHeading';
import { openBooking } from '@/site/components/utility/Booking';
import { defineDict, useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { useSettings } from '@/store/hooks';
import { cn } from '@/lib/utils';
import { pad2, telHref, tight, type SectionData } from './data';

/** Strings shared by the company pages (services, lookbook, about). */
export const C = defineDict({
  me: {
    step: 'Korak',
    inNumbers: '{name} u brojkama',
    bookFree: 'Zakažite pregled vida',
    ctaEyebrow: 'Vidimo se u optici',
    ctaTitle: 'Spremni za *nove* naočare?',
    ctaText: 'Zakažite pregled vida ili svratite u optiku — pomoći ćemo vam da izaberete okvir, izmerićemo PD, a sočiva pripremamo u našoj laboratoriji.',
  },
  sq: {
    step: 'Hapi',
    inNumbers: '{name} në shifra',
    bookFree: 'Rezervo kontrollin e syve',
    ctaEyebrow: 'Shihemi në optikë',
    ctaTitle: 'Gati për një palë *të re*?',
    ctaText: 'Rezervoni kontrollin e syve ose ejani në optikë — ju ndihmojmë të zgjidhni kornizën, ua masim PD-në dhe lentet i përgatisim në laboratorin tonë.',
  },
  en: {
    step: 'Step',
    inNumbers: '{name} in numbers',
    bookFree: 'Book an eye exam',
    ctaEyebrow: 'See you in store',
    ctaTitle: 'Ready for a *new* pair?',
    ctaText: 'Book an eye exam or drop by the store — we’ll help you choose a frame, measure your PD and make your lenses in our own lab.',
  },
});

/* ------------------------------------------------------------------ */
/* Ink band: CMS quote + key numbers                                   */
/* ------------------------------------------------------------------ */
export function StatsBand({ data }: { data: SectionData<'stats'> }) {
  const l = useL();
  const t = useDict(C);
  const settings = useSettings();
  return (
    <section className="relative isolate overflow-hidden bg-ink py-16 text-white sm:py-20 lg:py-24">
      <div className="bg-grain pointer-events-none absolute inset-0 -z-10" />
      <CoverGround className="-z-10" />
      <div className="container-x">
        <Reveal className="mx-auto max-w-4xl text-center">
          <div className="eyebrow eyebrow-dark">{t('inNumbers', { name: settings.companyName })}</div>
          <blockquote className="display mt-6 text-balance text-[28px] leading-[1.18] text-white sm:text-[42px] lg:text-[48px]">
            <span className="text-brand-400">„</span>
            {l(data.quote)}
            <span className="text-brand-400">“</span>
          </blockquote>
          <div className="mt-8 inline-flex items-center gap-3 text-left">
            {data.image && <Img src={data.image} small alt="" className="h-12 w-12 rounded-full object-cover ring-1 ring-white/20" />}
            <div>
              <div className="text-[14px] font-bold text-white">{settings.companyName}</div>
              <div className="text-[13px] text-paper/65">{l(settings.tagline)}</div>
            </div>
          </div>
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-y-10 border-t border-white/10 pt-10 sm:mt-14 sm:pt-12 lg:grid-cols-4 lg:gap-y-0">
          {data.items.map((s, i) => (
            <Reveal key={i} delay={i * 40} className={cn('px-3 text-center lg:px-6', i % 2 === 1 && 'border-l border-white/10', i > 0 && 'lg:border-l lg:border-white/10')}>
              <div className="display text-[52px] leading-none text-white sm:text-[72px]">{s.value}</div>
              <p className="mx-auto mt-3 max-w-[19ch] text-balance text-[14.5px] leading-snug text-paper/70">{l(s.label)}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* "How we work" — the CMS process steps as numbered cards             */
/* ------------------------------------------------------------------ */
export function ProcessSteps({ data, action, className, tone = 'sand' }: { data: SectionData<'process'>; action?: ReactNode; className?: string; tone?: 'sand' | 'plain' }) {
  const l = useL();
  const t = useDict(C);
  const n = data.steps.length;
  return (
    <section className={cn('py-16 sm:py-20 lg:py-24', tone === 'sand' && 'bg-sand', className)}>
      <div className="container-x">
        <Reveal>
          {/* (one step smaller on phones: the long headline of the shop stays on three lines) */}
          <SectionHeading eyebrow={l(data.eyebrow)} title={l(data.title)} action={action} className="max-sm:[&_h2]:text-[30px]" />
        </Reveal>
        <ol className={cn('mt-8 grid gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-4 lg:gap-5', n >= 4 ? 'lg:grid-cols-4' : n === 3 && 'lg:grid-cols-3')}>
          {data.steps.map((s, i) => (
            <Reveal as="li" key={i} delay={i * 40}>
              <div className="flex h-full flex-col rounded-[20px] bg-white p-5 ring-1 ring-line sm:rounded-[24px] sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <span className="display text-[40px] leading-none text-ink sm:text-[56px]">{pad2(i + 1)}</span>
                  <span className="meta mt-1.5 max-sm:hidden">
                    {t('step')} {i + 1}/{n}
                  </span>
                </div>
                <h3 className="mt-4 text-[19px] font-bold leading-snug text-ink sm:mt-9 sm:text-xl">{l(s.title)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{tight(l(s.text))}</p>
                <div className="mt-auto pt-5 sm:pt-7">
                  <div className="h-[3px] overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${((i + 1) / n) * 100}%` }} />
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Booking form with a photo panel beside it (services, clinic)        */
/* ------------------------------------------------------------------ */
/**
 * The words and the form in one grey frame. From 1024 px the photo fills the panel and the words stand on its dark foot;
 * below that it stands free above them. `contact`: the phone buttons at the end of the panel.
 */
export function BookingPanel({
  id,
  image,
  imageClassName,
  eyebrow,
  title,
  text,
  points,
  note,
  contact,
  children,
}: {
  id: string;
  image: string;
  imageClassName?: string;
  eyebrow: string;
  title: string;
  text: string;
  points: { icon: ComponentType<{ className?: string }>; text: string }[];
  note?: string;
  contact: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <div className="grid gap-2 rounded-[24px] bg-sand p-2 ring-1 ring-line sm:gap-3 sm:rounded-[32px] sm:p-3 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="relative isolate flex flex-col justify-end overflow-hidden rounded-[18px] bg-ink p-6 pt-[250px] sm:rounded-[22px] sm:p-10 sm:pt-[330px] lg:min-h-[440px] lg:pt-[205px]">
              <Img src={image} alt="" className={cn('absolute inset-x-0 top-0 -z-10 h-[310px] w-full object-cover sm:h-[430px] lg:h-[340px]', imageClassName)} />
              <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(17_17_17/.05)_0,rgb(17_17_17/.12)_140px,#111_300px)] sm:bg-[linear-gradient(to_bottom,rgb(17_17_17/.05)_0,rgb(17_17_17/.12)_220px,#111_420px)] lg:bg-[linear-gradient(to_bottom,rgb(17_17_17/.03)_0,rgb(17_17_17/.08)_110px,rgb(17_17_17/.62)_215px,#111_338px)]" />
              <div className="eyebrow eyebrow-dark text-white/90!">{eyebrow}</div>
              <h2 className="display mt-3 text-[34px] leading-[1.04] text-white sm:text-[46px]">
                <Accent text={title} accentClassName="text-brand-400!" />
              </h2>
              <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-paper/80">{tight(text)}</p>
              <ul className="mt-5 space-y-2.5">
                {points.map(({ icon: Icon, text: x }) => (
                  <li key={x} className="flex items-start gap-3 text-[15px] font-medium leading-snug text-white">
                    <span className="-mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-brand-400">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    {tight(x)}
                  </li>
                ))}
              </ul>
              {note && <p className="mt-5 text-[13px] leading-relaxed text-paper/70">{note}</p>}
              <div className="mt-6 border-t border-white/15 pt-5">{contact}</div>
            </div>
            {children}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Closing call-to-action band                                         */
/* ------------------------------------------------------------------ */
export function CtaBand({ image, className }: { image: string; className?: string }) {
  const t = useDict(C);
  const ts = useDict(site);
  const settings = useSettings();
  return (
    <section className={cn('pt-16 sm:pt-20 lg:pt-24', className)}>
      <div className="container-x">
        <Reveal>
          {/* phones: the photo stands free above the words; from 640 px at the right of them */}
          <div className="relative isolate overflow-hidden rounded-[24px] bg-ink px-6 pb-8 pt-[230px] sm:rounded-[32px] sm:px-12 sm:py-16 lg:px-16 lg:py-20">
            <Img src={image} alt="" className="absolute inset-x-0 top-0 -z-10 h-[300px] w-full object-cover sm:left-auto sm:right-0 sm:h-full sm:w-[78%] lg:w-[68%]" />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(17_17_17/.1)_0,rgb(17_17_17/.2)_130px,#111_292px)] sm:bg-[linear-gradient(to_right,#111_23%,rgb(17_17_17/.86)_42%,rgb(17_17_17/.45)_66%,rgb(17_17_17/.1)_100%)] lg:bg-[linear-gradient(to_right,#111_33%,rgb(17_17_17/.78)_48%,rgb(17_17_17/.05)_76%)]" />
            <div className="max-w-xl">
              <div className="eyebrow eyebrow-dark">{t('ctaEyebrow')}</div>
              <h2 className="display mt-3 text-[36px] leading-[1.03] text-white sm:mt-4 sm:text-[54px]">
                <Accent text={t('ctaTitle')} accentClassName="text-brand-400!" />
              </h2>
              <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-paper/80 sm:mt-5 sm:text-[16.5px]">{tight(t('ctaText'))}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
                <Button size="lg" onClick={() => openBooking()} icon={<Eye className="h-4 w-4" />} className="max-sm:w-full">
                  {t('bookFree')}
                </Button>
                <ButtonLink to="/kontakt" size="lg" variant="outlineLight" iconRight={<ArrowRight className="h-4 w-4" />} className="max-sm:w-full">
                  {ts('nav_contact')}
                </ButtonLink>
              </div>
              <a href={telHref(settings.phone)} className="mt-6 inline-flex items-center gap-2.5 text-[15px] font-semibold text-white/85 transition-colors hover:text-white">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 ring-1 ring-white/15">
                  <Phone className="h-4 w-4" />
                </span>
                {ts('callUs')}: {settings.phone}
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
