import { useMemo, type CSSProperties } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, ArrowUpRight, CalendarCheck, Check, Eye, FlaskConical, Globe2, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import type { Category, L10n } from '@/lib/types';
import { Accent, Accordion, Img, Reveal } from '@/components/ui/misc';
import { Button } from '@/components/ui/Button';
import { PageHero, SectionHeading } from '@/site/components/SectionHeading';
import { MeasureForm } from '@/site/components/MeasureForm';
import { BOOK_ID, openBooking } from '@/site/components/utility/Booking';
import { FaqAnswer, useExamPrice, useServicePrice } from '@/site/components/booking/price';
import { resolveService } from '@/site/components/booking/availability';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { BookingPanel, C, ProcessSteps, StatsBand } from '@/site/components/company/Blocks';
import { pad2, scrollToId, telHref, tight, useHomeData } from '@/site/components/company/data';
import { ContactButtons } from '@/site/components/group/shared';
import { defineDict, useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { useDb } from '@/store/db';
import { useCategories, useSettings } from '@/store/hooks';
import { bySlug, cn } from '@/lib/utils';

const T = defineDict({
  me: {
    heroFact2: 'Sopstvena optička laboratorija',
    heroFact3: '30 godina porodične tradicije',
    index: 'Pregled usluga',
    included: 'Šta je uključeno',
    bookVisit: 'Zakažite termin',
    moreClinic: 'O klinici',
    moreLab: 'O laboratoriji',
    askLab: 'Zatražite ponudu',
    fromRange: 'Proizvodi',
    faqHelp: 'Imate pitanje koje nije na listi? Pozovite nas — savet je uvek besplatan.',
    labEyebrow: 'Optical Lab · B2B',
    labTitle: 'Vaš recept, *naša preciznost*.',
    labText: 'Optical Lab je laboratorijska kompanija grupe Miftari Vision Group. Za optike na Kosovu i u EU izrađujemo sočiva po receptu — od brušenja i centriranja do montaže i završne provere.',
    lab1: 'Sočiva po receptu za optike na Kosovu i u EU',
    lab2: 'Brušenje, centriranje, montaža i provera porudžbine',
    lab3: 'Direktna komunikacija sa laboratorijom',
    lab4: 'Uslovi, rokovi i tehnička dokumentacija dogovaraju se pojedinačno',
    labFormTitle: 'Zahtev za saradnju',
    labFormText: 'Opišite vrstu sočiva, okvirne količine i tržište. Javljamo se sa ponudom i uslovima.',
    bookEyebrow: 'Pregled vida',
    bookTitle: 'Zakažite *pregled vida*',
    bookText: 'Izaberite uslugu i dan koji vam odgovara — termin vam potvrđujemo telefonom istog dana.',
    book2: 'Merenje PD-a i prilagođavanje besplatno',
    book3: 'Sočiva iz naše laboratorije za 2–7 radnih dana',
    preferPhone: 'Radije telefonom?',
  },
  sq: {
    heroFact2: 'Laborator optik i yni',
    heroFact3: '30 vjet traditë familjare',
    index: 'Pasqyra e shërbimeve',
    included: 'Çfarë përfshihet',
    bookVisit: 'Rezervo termin',
    moreClinic: 'Rreth klinikës',
    moreLab: 'Rreth laboratorit',
    askLab: 'Kërko ofertë',
    fromRange: 'Produktet',
    faqHelp: 'Keni një pyetje që nuk është në listë? Na telefononi — këshilla është gjithmonë falas.',
    labEyebrow: 'Optical Lab · B2B',
    labTitle: 'Receta juaj, *precizioni ynë*.',
    labText: 'Optical Lab është kompania laboratorike e Miftari Vision Group. Për optikat në Kosovë dhe në BE punojmë lente me recetë — nga prerja dhe centrimi deri te montimi dhe kontrolli përfundimtar.',
    lab1: 'Lente me recetë për optika në Kosovë dhe në BE',
    lab2: 'Prerje, centrim, montim dhe kontroll i porosisë',
    lab3: 'Komunikim i drejtpërdrejtë me laboratorin',
    lab4: 'Kushtet, afatet dhe dokumentacioni teknik konfirmohen individualisht',
    labFormTitle: 'Kërkesë për bashkëpunim',
    labFormText: 'Përshkruani llojin e lenteve, sasitë e përafërta dhe tregun. Ju kthejmë përgjigje me ofertë dhe kushte.',
    bookEyebrow: 'Kontroll i syve',
    bookTitle: 'Rezervoni *kontrollin e syve*',
    bookText: 'Zgjidhni shërbimin dhe ditën që ju përshtatet — orarin jua konfirmojmë me telefon po atë ditë.',
    book2: 'Matja e PD-së dhe përshtatja falas',
    book3: 'Lente nga laboratori ynë për 2–7 ditë pune',
    preferPhone: 'Preferoni telefonin?',
  },
  en: {
    heroFact2: 'Our own optical lab',
    heroFact3: '30 years of family tradition',
    index: 'Services at a glance',
    included: 'What’s included',
    bookVisit: 'Book a visit',
    moreClinic: 'About the clinic',
    moreLab: 'About the lab',
    askLab: 'Request a quote',
    fromRange: 'Shop',
    faqHelp: 'Got a question that isn’t listed? Give us a call — advice is always free.',
    labEyebrow: 'Optical Lab · B2B',
    labTitle: 'Your prescription, *our precision*.',
    labText: 'Optical Lab is the lens-laboratory company of Miftari Vision Group. For opticians in Kosovo and the EU we make prescription lenses — from edging and centring to mounting and a final check.',
    lab1: 'Prescription lenses for opticians in Kosovo and the EU',
    lab2: 'Edging, centring, mounting and order verification',
    lab3: 'Direct communication with the lab',
    lab4: 'Terms, lead times and technical documents agreed individually',
    labFormTitle: 'Partnership request',
    labFormText: 'Tell us the lens types, rough volumes and your market. We’ll come back with a quote and terms.',
    bookEyebrow: 'Eye exam',
    bookTitle: 'Book an *eye exam*',
    bookText: 'Choose a service and a day that suits you — we’ll confirm the time by phone the same day.',
    book2: 'Free PD measurement and fitting',
    book3: 'Lenses from our own lab in 2–7 working days',
    preferPhone: 'Prefer to call?',
  },
});

const tri = (me: string, sq: string, en: string): L10n => ({ me, sq, en });

/** Service kinds the CMS rows are matched to (by title, so the client can reorder and rename freely). */
type Kind = 'exam' | 'fitting' | 'contacts' | 'lab' | 'repair' | 'clinic' | 'b2b';

const MATCH: [Kind, RegExp][] = [
  ['b2b', /b2b|optical lab|partner/i],
  ['clinic', /klinik|clinic/i],
  ['contacts', /kontakt|contact/i],
  ['repair', /riparim|repair|popravk/i],
  ['fitting', /përshtat|fitting|prilago|\bPD\b/i],
  ['exam', /kontroll|exam|pregled/i],
  ['lab', /laborator|\blab\b|lente|lens|sočiv/i],
];
const kindOf = (title: L10n): Kind | undefined => MATCH.find(([, re]) => re.test(`${title.sq} ${title.en}`))?.[0];

/** What's included per kind of service (the eye exam's price is added to its list). */
const INCLUDED: Record<Kind, L10n[]> = {
  exam: [
    tri('Oštrina vida na daljinu i blizinu', 'Matje e mprehtësisë së shikimit për larg dhe afër', 'Visual acuity for distance and near'),
    tri('Određivanje dioptrije i provera starog recepta', 'Përcaktim i dioptrisë dhe verifikim i recetës së vjetër', 'Refraction and a check of your old prescription'),
    tri('Savet o sočivima prema poslu i načinu života', 'Këshillë për lentet sipas punës dhe stilit të jetës', 'Lens advice for your work and lifestyle'),
  ],
  fitting: [
    tri('Merenje pupilarne distance (PD) i visine centra', 'Matje e distancës pupilare (PD) dhe e lartësisë së qendrës', 'Pupillary distance (PD) and fitting-height measurement'),
    tri('Podešavanje drški i jastučića za nos', 'Përshtatje e krahëve dhe e mbështetëseve të hundës', 'Temple and nose-pad adjustment'),
    tri('Provera okvira nakon montaže sočiva', 'Kontroll i kornizës pas montimit të lenteve', 'Frame check after the lenses are mounted'),
    tri('Podešavanja besplatna 30 dana od preuzimanja, uz Negu+ cele godine', 'Rregullimet falas 30 ditë pas dorëzimit, me Kujdes+ gjatë gjithë vitit', 'Adjustments free for 30 days after collection, all year with Care+'),
  ],
  contacts: [
    tri('Procena oka i izbor vrste sočiva', 'Vlerësim i syrit dhe zgjedhje e llojit të lenteve', 'Eye assessment and choice of lens type'),
    tri('Probna sočiva i provera udobnosti', 'Lente prove dhe kontroll i komoditetit', 'Trial lenses and a comfort check'),
    tri('Uputstvo za stavljanje, skidanje i higijenu', 'Udhëzime për vendosjen, heqjen dhe higjienën', 'Guidance on insertion, removal and hygiene'),
    tri('Kontrolni pregled posle prvih nedelja', 'Kontroll pasues pas javëve të para', 'A follow-up check after the first weeks'),
  ],
  lab: [
    tri('Jednožižna, progresivna, za ekran i fotohromatska sočiva', 'Lente njëvizore, progresive, për ekran dhe fotokromatike', 'Single-vision, progressive, screen and photochromic lenses'),
    tri('Brušenje, centriranje i montaža u našoj laboratoriji', 'Prerje, centrim dhe montim në laboratorin tonë', 'Edging, centring and mounting in our own lab'),
    tri('Završna provera dioptrije pre preuzimanja', 'Kontroll përfundimtar i dioptrisë para dorëzimit', 'Final power check before handover'),
    tri('Gotovo za 2–7 radnih dana', 'Gati për 2–7 ditë pune', 'Ready in 2–7 working days'),
  ],
  repair: [
    tri('Zatezanje šrafova i zamena jastučića', 'Shtrëngim i vidave dhe ndërrim i mbështetëseve të hundës', 'Screw tightening and nose-pad replacement'),
    tri('Ispravljanje i podešavanje okvira', 'Drejtim dhe rregullim i kornizës', 'Frame straightening and re-alignment'),
    tri('Nova sočiva u vašem okviru', 'Lente të reja në kornizën tuaj', 'New lenses in your own frame'),
    tri('Sitna podešavanja obično odmah', 'Rregullimet e vogla zakonisht në vend', 'Small adjustments usually on the spot'),
  ],
  clinic: [
    tri('Specijalistička konsultacija o zdravlju oka', 'Konsultë specialistike për shëndetin e syve', 'Specialist eye-health consultation'),
    tri('Procena za lečenje i kontrolni pregledi', 'Vlerësim për trajtim dhe kontrolle pasuese', 'Assessment for treatment and follow-up visits'),
    tri('Direktna veza sa optikom i laboratorijom', 'Lidhje e drejtpërdrejtë me optikën dhe laboratorin', 'A direct link with our store and lab'),
    tri('Uslugu i termin potvrđuje naš tim', 'Shërbimin dhe orarin i konfirmon ekipi ynë', 'Service and time confirmed by our team'),
  ],
  b2b: [
    tri('Sočiva po receptu za optike na Kosovu i u EU', 'Lente me recetë për optika në Kosovë dhe në BE', 'Prescription lenses for opticians in Kosovo and the EU'),
    tri('Brušenje, montaža i provera porudžbina', 'Prerje, montim dhe kontroll i porosive', 'Edging, mounting and order verification'),
    tri('Direktna komunikacija sa laboratorijom', 'Komunikim i drejtpërdrejtë me laboratorin', 'Direct communication with the lab'),
    tri('Uslovi i rokovi se dogovaraju pojedinačno', 'Kushtet dhe afatet konfirmohen individualisht', 'Terms and lead times agreed individually'),
  ],
};

/** Chip per kind that is not a bookable service; the others show the price of the saved service. */
const CHIP: Partial<Record<Kind, L10n>> = {
  lab: tri('2–7 radnih dana', '2–7 ditë pune', '2–7 working days'),
  b2b: tri('Ponuda po porudžbini', 'Ofertë sipas porosisë', 'Quoted per order'),
};

/** Shop categories next to each kind (by slug). */
const RELATED: Partial<Record<Kind, string[]>> = {
  fitting: ['syze-optike'],
  lab: ['lente-me-recete', 'syze-optike'],
  exam: ['lente-me-recete'],
};

/** Booking-form service pre-selected by each row's button. */
const BOOK_SERVICE: Partial<Record<Kind, string>> = { exam: 'exam', fitting: 'fitting', contacts: 'contacts', repair: 'repair', clinic: 'clinic', lab: 'exam' };

const LAB_ID = 'optical-lab';

const HERO_FACTS = [
  { icon: Eye, key: 'exam' },
  { icon: FlaskConical, key: 'heroFact2' },
  { icon: ShieldCheck, key: 'heroFact3' },
] as const;

export default function Services() {
  const ts = useDict(site);
  const t = useDict(T);
  const tc = useDict(C);
  const l = useL();
  const settings = useSettings();
  const exam = useExamPrice();
  const price = useServicePrice();
  const saved = useDb((s) => s.services);
  const chipOf = (kind: Kind) => {
    const service = resolveService(kind, saved);
    return kind === 'exam' ? exam('tag') : CHIP[kind] ? l(CHIP[kind]) : service && price(service);
  };
  const cats = useCategories();
  const services = useHomeData('services');
  const process = useHomeData('process');
  const stats = useHomeData('stats');
  const faq = useHomeData('faq');
  usePageTitle(ts('nav_services'));

  const items = useMemo(() => (services?.items ?? []).map((it) => ({ ...it, kind: kindOf(it.title) })), [services]);
  const related = (kind?: Kind) => (kind ? (RELATED[kind] ?? []).map((s) => bySlug(cats, s)).filter(Boolean) as Category[] : []);

  return (
    <>
      <PageHero
        image="/images/hero/exam.webp"
        crumbs={[{ label: ts('nav_services') }]}
        eyebrow={services ? l(services.eyebrow) : ts('nav_services')}
        // (a word of one letter goes to the next line with its neighbour)
        title={services ? l(services.title).replace(/(^|[\s*])(\p{L}) /gu, '$1$2\u00a0') : ts('nav_services')}
        subtitle={services ? l(services.subtitle) : undefined}
      >
        <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-9">
          <Button size="lg" onClick={() => openBooking('exam')} icon={<Eye className="h-4 w-4" />} className="max-sm:w-full">
            {tc('bookFree')}
          </Button>
          <a href={telHref(settings.phone)} className="inline-flex h-13 items-center justify-center gap-2.5 rounded-full border border-white/40 px-6 text-[15px] font-semibold text-white backdrop-blur-sm transition hover:bg-white/10 max-sm:w-full">
            <Phone className="h-4 w-4" /> {settings.phone}
          </a>
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-[13.5px] font-medium text-paper/90 sm:mt-9">
          {HERO_FACTS.map(({ icon: Icon, key }) => (
            <li key={key} className="inline-flex items-center gap-2">
              <Icon className="h-4 w-4 text-brand-400" /> {key === 'exam' ? exam('fact') : t(key)}
            </li>
          ))}
        </ul>
      </PageHero>

      {/* Index — quick jump to each service */}
      {items.length > 0 && (
        <div className="container-x relative z-10 -mt-8 sm:-mt-10">
          <nav
            aria-label={t('index')}
            style={{ '--n': items.length } as CSSProperties}
            className="no-scrollbar flex overflow-x-auto rounded-[20px] bg-white shadow-card ring-1 ring-line sm:rounded-[24px] lg:grid lg:grid-cols-[repeat(var(--n),minmax(0,1fr))] lg:overflow-hidden"
          >
            {items.map((it, i) => (
              <button
                key={i}
                type="button"
                onClick={() => scrollToId(`sherbimi-${i + 1}`)}
                className={cn('group flex min-w-[158px] flex-1 flex-col items-start gap-1.5 px-5 py-4 text-left transition-colors focus-visible:-outline-offset-2 hover:bg-paper sm:py-5 lg:min-w-0', i > 0 && 'border-l border-line')}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="meta text-brand-700!">{pad2(i + 1)}</span>
                  <ArrowRight className="h-3.5 w-3.5 rotate-90 text-ink/40 transition-all group-hover:translate-y-0.5 group-hover:text-brand-600" />
                </span>
                <span className="text-[14px] font-semibold leading-snug text-ink">{tight(l(it.title))}</span>
              </button>
            ))}
          </nav>
        </div>
      )}

      {/* Services — alternating rows */}
      <section className="pb-16 pt-14 sm:py-20 lg:py-24">
        <div className="container-x space-y-14 sm:space-y-20 lg:space-y-24">
          {items.map((it, i) => {
            const flip = i % 2 === 1;
            const incl = it.kind ? INCLUDED[it.kind].map((x) => l(x)) : [];
            if (it.kind === 'exam') incl.push(exam('cost'));
            const rel = related(it.kind);
            const chip = it.kind && chipOf(it.kind);
            return (
              <article key={i} id={`sherbimi-${i + 1}`} className="grid scroll-mt-28 items-center gap-6 sm:gap-10 lg:grid-cols-2 lg:gap-16 xl:gap-20">
                <Reveal className={cn(flip && 'lg:order-2')}>
                  <div className="group relative aspect-[4/3] overflow-hidden rounded-[20px] bg-sand-2 sm:rounded-[24px] lg:aspect-[5/4]">
                    <Img src={it.image} alt={l(it.title)} className="h-full w-full object-cover group-hover:scale-[1.03]" />
                    {chip && <span className="absolute bottom-4 left-4 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink shadow-float ring-1 ring-line sm:bottom-5 sm:left-5">{tight(chip)}</span>}
                    {/* the hairline lies on the photo: a ring on the frame would stand under it */}
                    <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-ink/8" />
                  </div>
                </Reveal>
                <Reveal delay={60} className={cn(flip && 'lg:order-1')}>
                  <div className="display select-none text-[40px] leading-none text-ink/15 sm:text-[56px]" aria-hidden>
                    {pad2(i + 1)}
                  </div>
                  <h2 className="display mt-2 text-[32px] leading-[1.05] text-ink sm:mt-3 sm:text-[44px]">
                    <Accent text={tight(l(it.title))} />
                  </h2>
                  <p className="mt-3 max-w-xl text-[16.5px] leading-relaxed text-muted sm:mt-4 sm:text-[17px]">{l(it.text)}</p>
                  {incl.length > 0 && (
                    <div className="mt-6 rounded-[20px] bg-white p-5 ring-1 ring-line sm:mt-7 sm:rounded-[24px] sm:p-6">
                      <div className="meta">{t('included')}</div>
                      <ul className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                        {incl.map((x, k) => (
                          <li key={k} className="flex items-start gap-3 text-[14.5px] leading-snug text-ink-soft">
                            <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-paper">
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </span>
                            {tight(x)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
                    {it.kind === 'b2b' ? (
                      <Button variant="dark" onClick={() => scrollToId(LAB_ID)} iconRight={<ArrowRight className="h-4 w-4" />}>
                        {t('askLab')}
                      </Button>
                    ) : (
                      <Button variant="dark" onClick={() => openBooking(it.kind ? BOOK_SERVICE[it.kind] : undefined)} iconRight={<CalendarCheck className="h-4 w-4" />}>
                        {t('bookVisit')}
                      </Button>
                    )}
                    {(it.kind === 'clinic' || it.kind === 'lab' || it.kind === 'b2b') && (
                      <Link
                        to={it.kind === 'clinic' ? '/klinika' : '/optical-lab'}
                        className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-white px-5 text-[14px] font-semibold text-ink transition hover:border-ink/30"
                      >
                        {t(it.kind === 'clinic' ? 'moreClinic' : 'moreLab')} <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                  {rel.length > 0 && (
                    <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2.5 border-t border-line pt-4">
                      <span className="meta max-sm:w-full">{t('fromRange')}</span>
                      {rel.map((c) => (
                        <Link
                          key={c.id}
                          to={`/produktet/${c.slug}`}
                          className="group inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white pl-1.5 pr-3.5 text-[13.5px] font-semibold text-ink transition hover:border-ink/30 sm:h-10 sm:pl-1"
                        >
                          <Img src={c.image} small alt="" className="h-8 w-8 rounded-full object-cover" />
                          {l(c.name)}
                          <ArrowUpRight className="h-3.5 w-3.5 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-600" />
                        </Link>
                      ))}
                    </div>
                  )}
                </Reveal>
              </article>
            );
          })}
        </div>
      </section>

      {process && (
        <ProcessSteps
          data={process}
          action={
            <Button variant="outline" onClick={() => openBooking('exam')} icon={<Eye className="h-4 w-4" />}>
              {tc('bookFree')}
            </Button>
          }
        />
      )}

      {/* Optical Lab — B2B lens partnership */}
      <section id={LAB_ID} className="scroll-mt-24 py-16 sm:py-20 lg:py-24">
        <div className="container-x">
          <Reveal>
            <div className="relative isolate grid gap-8 overflow-hidden rounded-[24px] bg-ink p-2 text-white sm:gap-10 sm:rounded-[32px] sm:p-6 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:p-6 lg:pl-14">
              <Img src="/images/s/lab-polish.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-70 max-lg:h-[420px]" />
              <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgb(17_17_17/.72)_0,rgb(17_17_17/.88)_200px,#111_420px)] lg:bg-[linear-gradient(to_right,rgb(17_17_17/.93)_0%,rgb(17_17_17/.86)_38%,rgb(17_17_17/.4)_100%)]" />
              <div className="flex flex-col max-lg:px-4 max-lg:pt-6 lg:py-8">
                <div className="eyebrow eyebrow-dark">{t('labEyebrow')}</div>
                <h2 className="display mt-3 text-[36px] leading-[1.04] sm:mt-4 sm:text-[50px]">
                  <Accent text={t('labTitle')} accentClassName="text-brand-400!" />
                </h2>
                <p className="mt-4 max-w-lg text-[16px] leading-relaxed text-paper/80 sm:mt-5">{t('labText')}</p>
                <ul className="mt-6 space-y-3 sm:mt-7">
                  {(['lab1', 'lab2', 'lab3', 'lab4'] as const).map((k, i) => {
                    const Icon = [Globe2, FlaskConical, Sparkles, ShieldCheck][i];
                    return (
                      <li key={k} className="flex items-start gap-3 text-[15px] text-white/90">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-brand-400 ring-1 ring-white/15">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="pt-1">{t(k)}</span>
                      </li>
                    );
                  })}
                </ul>
                <Link to="/optical-lab" className="mt-7 inline-flex w-fit items-center gap-1.5 text-[15px] font-semibold text-brand-400 transition-colors hover:text-white">
                  {t('moreLab')} <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="mt-auto grid grid-cols-3 gap-2 pt-8 sm:gap-3">
                  {['/images/s/lab-laser.webp', '/images/s/lab-blank.webp', '/images/s/b2b.webp'].map((src) => (
                    <div key={src} className="aspect-[4/3] overflow-hidden rounded-xl bg-ink-soft ring-1 ring-white/15">
                      <Img src={src} small alt="" className="h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-[18px] bg-white text-ink sm:rounded-[22px]">
                <div className="px-5 pt-6 sm:px-8 sm:pt-8">
                  <h3 className="display text-[26px] leading-tight sm:text-[32px]">{t('labFormTitle')}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{t('labFormText')}</p>
                </div>
                <MeasureForm type="quote" b2b defaultService="Optical Lab B2B" className="ring-0! sm:pt-6!" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {stats && <StatsBand data={stats} />}

      {/* FAQ */}
      {faq && faq.items.length > 0 && (
        <section className="py-16 sm:py-20 lg:py-24">
          <div className="container-x grid gap-8 sm:gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
            <Reveal>
              <SectionHeading eyebrow={l(faq.eyebrow)} title={l(faq.title)} />
              <p className="mt-4 max-w-sm text-[15.5px] leading-relaxed text-muted">{t('faqHelp')}</p>
              <a href={telHref(settings.phone)} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper transition hover:bg-ink-soft">
                <Phone className="h-4 w-4" /> {settings.phone}
              </a>
            </Reveal>
            <Reveal delay={60}>
              <Accordion items={faq.items.map((it) => ({ title: l(it.q), content: <FaqAnswer text={l(it.a)} /> }))} />
            </Reveal>
          </div>
        </section>
      )}

      {/* Booking */}
      <BookingPanel
        id={BOOK_ID}
        image="/images/s/kontrolli.webp"
        imageClassName="object-[50%_30%] sm:object-[50%_35%]"
        eyebrow={t('bookEyebrow')}
        title={t('bookTitle')}
        text={t('bookText')}
        points={[exam('line'), t('book2'), t('book3')].map((text) => ({ icon: Check, text }))}
        contact={
          <>
            <div className="meta meta-dark">{t('preferPhone')}</div>
            <ContactButtons tone="light" className="mt-3 max-sm:*:w-full max-sm:*:justify-center" />
          </>
        }
      >
        <MeasureForm type="measurement" defaultService="exam" className="rounded-[18px]! p-5! ring-0! sm:rounded-[22px]! sm:p-8! lg:p-10!" />
      </BookingPanel>
    </>
  );
}
