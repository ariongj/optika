import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/lib/router-links';
import { Button } from '@/components/ui/Button';
import { openBooking } from '@/site/components/utility/Booking';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { telHref, useHomeData } from '@/site/components/company/data';
import { Band } from '@/site/look/Band';
import { Crumbs } from '@/site/look/openings';
import { More, Row, Rows } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { Thirty } from '@/site/look/visit/Thirty';
import { useDay } from '@/site/look/visit/useDay';
import { cn } from '@/lib/utils';
import { defineDict, useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { useSettings } from '@/store/hooks';
import type { L10n } from '@/lib/types';
import '@/site/look/visit/visit.css';
import '@/site/look/visit/about.css';

const T = defineDict({
  me: {
    title: 'Jasnoća, *s generacije na generaciju*.',
    ourWork: 'Pogledajte lookbook',
    story1: 'Već trideset godina Miftari Vision je porodična optika u Mitrovici. Od prvog dana vodi nas isto pravilo: svakom kupcu posvetiti vreme, dati iskren savet i pomoći mu da pronađe par koji mu zaista pristaje.',
    story2: 'Danas smo deo grupe Miftari Vision Group — sa dve optike, sopstvenom optičkom laboratorijom i Klinikom Miftari. Okvire biramo sa ukusom, sočiva pripremamo pažljivo, a svaki par lično prilagođavamo.',
    groupTitle: 'Tri kompanije, *jedna grupa*',
    groupText: 'Miftari Vision Group je matična kompanija Klinike Miftari, Miftari Vision i Optical Lab-a — tri kompanije koje rade zajedno, od pregleda i recepta do gotovih naočara.',
    g1: 'Naš optički butik: okviri i naočare za sunce, pregled vida i lično prilagođavanje.',
    g2: 'Naša laboratorija za sočiva po receptu — za naše kupce i, kao B2B partner, za optike na Kosovu i u EU.',
    g3: 'Specijalistička briga o zdravlju oka: konsultacije i procena za lečenje.',
    g1cta: 'Pogledajte kolekciju',
    g2cta: 'Optical Lab za optike',
    g3cta: 'Zakažite konsultaciju',
    valuesTitle: 'Ono u šta *verujemo*',
    valuesText: 'Četiri principa koja prate svaki par — od prvog pregleda do poslednjeg podešavanja.',
    v1t: 'Preciznost',
    v1: 'PD, visina centra, drške i jastučići — svaki par merimo i podešavamo prema vašem licu.',
    v2t: 'Jasnoća',
    v2: 'Preporučujemo ono što vam zaista treba — ni skuplji okvir ni deblje sočivo od potrebnog.',
    v3t: 'Umeće',
    v3: 'Sočiva brusimo, centriramo i proveravamo u sopstvenoj laboratoriji, zato znamo kvalitet svakog para.',
    v4t: 'Poverenje',
    v4: 'Trideset godina u Mitrovici: znanje se prenosi u porodici, a poverenje sa jedne generacije kupaca na drugu.',
    showTitle: 'Posetite našu *optiku*',
    showText: 'Isprobajte okvire u miru, zakažite pregled vida i porazgovarajte sa našim optičarima — svaki par lično prilagođavamo.',
    openMap: 'Otvori mapu',
  },
  sq: {
    title: 'Qartësi, *brez pas brezi*.',
    ourWork: 'Shikoni lookbook-un',
    story1: 'Prej tridhjetë vjetësh, Miftari Vision është optika e familjes në Mitrovicë. Që nga dita e parë na udhëheq i njëjti parim: çdo klienti t’i kushtojmë kohë, t’i japim këshillë të sinqertë dhe ta ndihmojmë të gjejë palën që i shkon vërtet.',
    story2: 'Sot jemi pjesë e Miftari Vision Group — me dy optika, laboratorin tonë optik dhe Klinikën Miftari. Kornizat i zgjedhim me shije, lentet i përgatitim me kujdes dhe çdo palë e përshtatim personalisht.',
    groupTitle: 'Tri kompani, *një grup*',
    groupText: 'Miftari Vision Group është kompania mëmë e Klinikës Miftari, Miftari Vision dhe Optical Lab — tri kompani që punojnë bashkë, nga kontrolli dhe receta deri te syzet e gatshme.',
    g1: 'Butiku ynë optik: korniza optike dhe syze dielli, kontroll i syve dhe përshtatje personale.',
    g2: 'Laboratori ynë për lente me recetë — për klientët tanë dhe, si partner B2B, për optikat në Kosovë dhe në BE.',
    g3: 'Kujdes specialistik për shëndetin e syve: konsulta dhe vlerësim për trajtim.',
    g1cta: 'Shikoni koleksionin',
    g2cta: 'Optical Lab për optikat',
    g3cta: 'Rezervoni konsultë',
    valuesTitle: 'Ajo në të cilën *besojmë*',
    valuesText: 'Katër parime që e shoqërojnë çdo palë — nga kontrolli i parë deri te rregullimi i fundit.',
    v1t: 'Saktësi',
    v1: 'PD, lartësia e qendrës, krahët dhe mbështetëset e hundës — çdo palë e masim dhe e rregullojmë sipas fytyrës suaj.',
    v2t: 'Qartësi',
    v2: 'Ju rekomandojmë atë që ju nevojitet vërtet — as kornizë më të shtrenjtë, as lente më të trashë se ç’duhet.',
    v3t: 'Mjeshtëri',
    v3: 'Lentet i presim, i centrojmë dhe i kontrollojmë në laboratorin tonë, prandaj e njohim cilësinë e çdo pale.',
    v4t: 'Besim',
    v4: 'Tridhjetë vjet në Mitrovicë: dija kalon brenda familjes, ndërsa besimi nga një brez klientësh te tjetri.',
    showTitle: 'Ejani në *optikën tonë*',
    showText: 'Provoni kornizat me qetësi, rezervoni kontrollin e syve dhe bisedoni me optikët tanë — çdo palë e përshtatim personalisht.',
    openMap: 'Hap hartën',
  },
  en: {
    title: 'Clarity, *generation after generation*.',
    ourWork: 'See the lookbook',
    story1: 'For thirty years, Miftari Vision has been the family optician in Mitrovica. From day one the same rule has guided us: give every client time, honest advice and help finding the pair that truly suits them.',
    story2: 'Today we are part of Miftari Vision Group — with two stores, our own optical lab and Klinika Miftari. We choose frames with taste, prepare lenses with care and fit every pair personally.',
    groupTitle: 'Three companies, *one group*',
    groupText: 'Miftari Vision Group is the parent company of Klinika Miftari, Miftari Vision and Optical Lab — three companies working together, from the eye exam and prescription to the finished glasses.',
    g1: 'Our optical boutique: optical frames and sunglasses, eye exams and personal fitting.',
    g2: 'Our prescription-lens laboratory — for our own clients and, as a B2B partner, for opticians in Kosovo and the EU.',
    g3: 'Specialist eye care: consultations and assessment for treatment.',
    g1cta: 'Shop the collection',
    g2cta: 'Optical Lab for opticians',
    g3cta: 'Book a consultation',
    valuesTitle: 'What we *stand for*',
    valuesText: 'Four principles behind every pair — from the first exam to the final adjustment.',
    v1t: 'Precision',
    v1: 'PD, fitting height, temples and nose pads — every pair is measured and adjusted to your face.',
    v2t: 'Clarity',
    v2: 'We recommend what you actually need — never a pricier frame or a thicker lens than necessary.',
    v3t: 'Craft',
    v3: 'We edge, centre and check lenses in our own lab, so we know the quality of every single pair.',
    v4t: 'Trust',
    v4: 'Thirty years in Mitrovica: know-how passed down in the family, trust passed from one generation of clients to the next.',
    showTitle: 'Visit our *store*',
    showText: 'Try frames on at your own pace, book an eye exam and talk to our opticians — every pair is fitted personally.',
    openMap: 'Open map',
  },
});

const VALUES = [
  { title: 'v1t', text: 'v1' },
  { title: 'v2t', text: 'v2' },
  { title: 'v3t', text: 'v3' },
  { title: 'v4t', text: 'v4' },
] as const;

/** The figure about years, whichever place it has in the CMS block */
const isYears = (label: L10n) => /vjet|vite|godin|year/i.test(`${label.sq} ${label.me} ${label.en}`);

/** The family's sentence may begin with the headline of this page word for word; here it stands only once. */
function without(quote: string, title: string) {
  const plain = (s: string) => s.toLocaleLowerCase().replace(/[\s.,!?*]+/g, ' ').trim();
  const [first = ''] = /^.*?[.!?](?=\s)/.exec(quote) ?? [];
  return first && plain(first) === plain(title) ? quote.slice(first.length).trim() : quote;
}

/** /rreth-nesh: a family. Mother and daughter, the photo parts, and the years stand between them. */
export default function About() {
  const ts = useDict(site);
  const t = useDict(T);
  const l = useL();
  const settings = useSettings();
  const stats = useHomeData('stats');
  const day = useDay('soft');
  usePageTitle(ts('nav_about'));

  const years = stats?.items.find((x) => isYears(x.label));
  const others = stats?.items.filter((x) => x !== years) ?? [];
  const title = t('title').replaceAll('*', '');
  const [open, closed] = l(settings.hours).split(/\s*·\s*/);

  const houses = [
    { name: 'Klinika Miftari', text: t('g3'), image: '/images/s/klinika.webp', at: '45% 24%', cta: t('g3cta'), to: '/klinika' },
    // (the woman in the dark on a phone; in the bright room of a computer a portrait by day)
    { name: 'Miftari Vision', text: t('g1'), ...(day.day ? { image: '/images/lookbook/optical-portrait.webp', at: '47% 34%' } : { image: '/images/lookbook/atelier-optical.webp', at: '74% 34%' }), cta: t('g1cta'), to: '/produktet' },
    { name: 'Optical Lab', text: t('g2'), image: '/images/s/laboratori.webp', at: '50% 56%', cta: t('g2cta'), to: '/optical-lab' },
  ];

  return (
    <>
      <Thirty value={years?.value} label={years && l(years.label)}>
        <h1 style={{ '--l': Math.min(40, title.length) } as CSSProperties}>
          {title}
        </h1>
      </Thirty>

      <Band className="lk-visit-story">
        <p>{l(settings.about)}</p>
        <div>
          <p>{t('story1')}</p>
          <p>{t('story2')}</p>
        </div>
        <More to="/lookbook">{t('ourWork')}</More>
      </Band>

      {/* the family's sentence, on black beside the hands */}
      {stats && (
        <section data-ground="dark" className="lk-ground lk-visit-hands on-dark">
          <img src={stats.image} alt="" loading="lazy" decoding="async" />
          <div>
            <p>{without(l(stats.quote), title)}</p>
            {others.length > 0 && (
              <p>
                {others.map((x, i) => (
                  <span key={i}>
                    <b>{x.value}</b> {l(x.label)}
                  </span>
                ))}
              </p>
            )}
          </div>
        </section>
      )}

      <div className="lk-visit-craft">
        <Band className="lk-visit-values">
          <Title text={t('valuesTitle')} />
          <p>{t('valuesText')}</p>
          <ul>
            {VALUES.map((v) => (
              <li key={v.title}>
                <h3>{t(v.title)}.</h3> <p>{t(v.text)}</p>
              </li>
            ))}
          </ul>
        </Band>
        <div className="lk-visit-bench" aria-hidden>
          <img src="/images/lookbook/craft.webp" alt="" loading="lazy" decoding="async" />
        </div>
      </div>

      {/* the three houses: strips on a phone, three doors beside each other on a computer (there the words stand below the
          photos); every one is a single link */}
      <Band ground="dark" className="lk-visit-group">
        <Title text={t('groupTitle')} />
        <p>{t('groupText')}</p>
      </Band>
      <div data-ground={day.ground} className={cn('lk-ground lk-visit-houses', day.tone)}>
        {houses.map((h) => (
          <Link key={h.name} to={h.to}>
            <i>
              <img src={h.image} alt="" loading="lazy" decoding="async" style={{ objectPosition: h.at }} />
            </i>
            <span className="lk-wrap">
              <h3>{h.name}</h3>
              <span>{h.text}</span>
              <b>
                {h.cta} <ArrowRight aria-hidden className="h-5 w-5" />
              </b>
            </span>
          </Link>
        ))}
      </div>

      <Band ground="grey" className="lk-visit-come">
        <div>
          <Title text={t('showTitle')} />
          <p>{t('showText')}</p>
          <Button variant="primary" size="lg" onClick={() => openBooking('exam')} className="max-lg:hidden">
            {ts('bookMeasure')}
          </Button>
        </div>
        <Rows>
          <Row title={[settings.address, settings.city].filter(Boolean).join(', ')} note={t('openMap')} href={settings.mapUrl} />
          <Row title={open} note={closed} />
          <Row title={settings.phone} note={ts('callUs')} href={telHref(settings.phone)} />
          <Row title={settings.email} href={`mailto:${settings.email}`} />
          <Row title={ts('nav_contact')} to="/kontakt" />
        </Rows>
        <p className="lk-visit-legal">
          {settings.legalName} · {settings.city}
        </p>
        <Crumbs items={[{ label: ts('nav_about') }]} />
      </Band>
    </>
  );
}
