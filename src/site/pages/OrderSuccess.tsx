import { BACKEND } from '@/lib/backend/api';
import { useParams } from 'react-router';
import { Link } from '@/lib/router-links';
import { ArrowRight, Banknote, CalendarCheck, Copy, CreditCard, FileText, FlaskConical, Home, Landmark, LayoutDashboard, Mail, PackageSearch, PhoneCall, ShieldCheck, ShieldPlus, Store, Truck } from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Accent, Badge, EmptyMark, Img } from '@/components/ui/misc';
import { BrandPattern } from '@/components/brand/Logo';
import { WhatsAppIcon } from '@/components/brand/Social';
import { defineDict, useDict, useLang } from '@/i18n';
import { common } from '@/i18n/common';
import { useDb } from '@/store/db';
import { useSettings } from '@/store/hooks';
import { zoneForCity } from '@/lib/pricing';
import { pickupPlace } from '@/lib/locations';
import { dateTime, daysText, money, num, unitLabel, waDigits } from '@/lib/format';
import type { Order, OrderLine } from '@/lib/types';
import { cn, isFilled } from '@/lib/utils';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { CheckoutSteps, TotalsRows, useCopy, useOrderTotals, useItemsLabel } from '@/site/components/checkout/parts';
import { SuccessCheck } from '@/site/components/checkout/Celebrate';
import { ck, noteWithoutRx, rxChoiceFromNote, type RxChoice } from '@/site/components/checkout/dict';
import { ProductName } from '@/site/components/ProductName';
import { openBooking } from '@/site/components/utility/Booking';

const T = defineDict({
  me: {
    pageTitle: 'Narudžba primljena',
    eyebrow: 'Narudžba je primljena',
    thanks: 'Hvala, *{name}*!',
    lead: 'Vaša narudžba je uspešno primljena. Naš optičar će vas uskoro pozvati da je potvrdi — sačuvajte broj narudžbe ispod.',
    orderNo: 'Broj narudžbe',
    placedAt: 'Naručeno {date}',
    nextTitle: 'Šta *sledi*',
    n1: 'Poziv za potvrdu',
    n1rx: 'Potvrđujemo recept',
    n1when: 'tokom radnog vremena',
    n1text: 'Optičar vas zove na {phone} da potvrdi narudžbu i detalje.',
    n1textRx: 'Optičar vas zove na {phone} da potvrdi narudžbu, recept i PD pre izrade sočiva.',
    n2lab: 'Laboratorija izrađuje sočiva',
    n2labWhen: '2–7 radnih dana',
    n2labText: 'Sočiva centriramo, montiramo u okvir i proveravamo na fokometru u našoj laboratoriji u Mitrovici.',
    n3delivery: 'Dostava na adresu',
    n3deliveryText: 'Dostavljamo na {address}. Kurir vas zove pre isporuke, a besplatno podešavanje okvira čeka vas u optici 30 dana.',
    n3pickup: 'Prilagođavanje i preuzimanje',
    n3pickupText: 'Javljamo vam se kada su naočare gotove. U optici ih prilagođavamo vašem licu: {address}.',
    n3whenRx: 'nakon izrade',
    n3whenPickup: 'kada bude spremno',
    n4care: 'Nega+ je aktivna',
    n4careWhen: '12 meseci',
    n4careText: 'Slučajni lom okvira i sočiva je pokriven, a podešavanja u optici su besplatna.',
    rxTitle: 'Vaš recept',
    rxChoice: 'Izabrali ste:',
    rx_sendText: 'Pošaljite fotografiju recepta sa brojem narudžbe {n} — preko WhatsApp-a ili e-maila.',
    rx_haveText: 'Recept nalazimo u našoj evidenciji i potvrđujemo ga telefonom pre izrade.',
    rx_examText: 'Izaberite termin za pregled — sočiva izrađujemo nakon pregleda.',
    rxWhatsapp: 'Pošalji na WhatsApp',
    rxEmail: 'Pošalji e-mailom',
    rxBook: 'Zakaži pregled',
    rxMsg: 'Recept za narudžbu {n}',
    bankTitle: 'Podaci za uplatu',
    bankText: 'Narudžbu šaljemo u izradu čim uplata bude evidentirana (obično 1 radni dan). Obavezno navedite poziv na broj.',
    recipient: 'Primalac',
    bank: 'Banka',
    account: 'Broj računa',
    accountLater: 'Poslaćemo ga telefonom ili e-poštom',
    amount: 'Iznos',
    reference: 'Poziv na broj',
    purpose: 'Svrha uplate',
    purposeText: 'Uplata po narudžbi {n}',
    codNote: 'Pripremite {amount} — plaćate kuriru pri isporuci.',
    codNotePickup: 'Pripremite {amount} — plaćate u optici pri preuzimanju.',
    cardNote: 'Plaćanje karticom je odobreno — iznos {amount} je naplaćen.',
    deliveryTo: 'Dostava',
    payment: 'Plaćanje',
    contact: 'Kontakt',
    note: 'Napomena',
    summary: 'Pregled narudžbe',
    continue: 'Nastavi kupovinu',
    track: 'Pratite porudžbinu',
    waOrder: 'Pišite nam na WhatsApp',
    waOrderMsg: 'Zdravo! Upravo sam naručio/la na sajtu — narudžba {n}.',
    home: 'Početna',
    demo: 'Demo:',
    demoText: 'narudžba se upravo pojavila u CMS-u.',
    demoLink: 'Pogledaj narudžbu u CMS-u',
    nfTitle: 'Narudžba nije pronađena',
    nfText: 'Proverite broj narudžbe ili nas kontaktirajte — rado ćemo pomoći.',
    contactUs: 'Kontaktirajte nas',
  },
  sq: {
    pageTitle: 'Porosia u pranua',
    eyebrow: 'Porosia u pranua',
    thanks: 'Faleminderit, *{name}*!',
    lead: 'Porosia juaj u pranua me sukses. Optiku ynë do t’ju telefonojë së shpejti për ta konfirmuar — ruajeni numrin e porosisë më poshtë.',
    orderNo: 'Numri i porosisë',
    placedAt: 'Porositur më {date}',
    nextTitle: 'Çfarë *vijon*',
    n1: 'Thirrje konfirmimi',
    n1rx: 'Konfirmojmë recetën',
    n1when: 'gjatë orarit të punës',
    n1text: 'Optiku ju telefonon në {phone} për të konfirmuar porosinë dhe detajet.',
    n1textRx: 'Optiku ju telefonon në {phone} për të konfirmuar porosinë, recetën dhe PD-në para punimit të lenteve.',
    n2lab: 'Laboratori punon lentet',
    n2labWhen: '2–7 ditë pune',
    n2labText: 'Lentet i centrojmë, i montojmë në kornizë dhe i kontrollojmë në fokometër në laboratorin tonë në Mitrovicë.',
    n3delivery: 'Dërgesë në adresë',
    n3deliveryText: 'Dërgojmë në {address}. Korrieri ju telefonon para dorëzimit, ndërsa rregullimi falas i kornizës ju pret në optikë për 30 ditë.',
    n3pickup: 'Përshtatja dhe marrja',
    n3pickupText: 'Ju njoftojmë kur syzet të jenë gati. Në optikë i përshtatim në fytyrën tuaj: {address}.',
    n3whenRx: 'pas punimit',
    n3whenPickup: 'kur të jetë gati',
    n4care: 'Kujdes+ është aktiv',
    n4careWhen: '12 muaj',
    n4careText: 'Thyerja aksidentale e kornizës dhe e lenteve është e mbuluar, ndërsa rregullimet në optikë janë falas.',
    rxTitle: 'Receta juaj',
    rxChoice: 'Keni zgjedhur:',
    rx_sendText: 'Dërgoni një foto të recetës me numrin e porosisë {n} — me WhatsApp ose me e-mail.',
    rx_haveText: 'Recetën e gjejmë në evidencën tonë dhe e konfirmojmë me telefon para punimit.',
    rx_examText: 'Zgjidhni terminin për kontroll — lentet i punojmë pas kontrollit.',
    rxWhatsapp: 'Dërgo në WhatsApp',
    rxEmail: 'Dërgo me e-mail',
    rxBook: 'Rezervo kontrollin',
    rxMsg: 'Receta për porosinë {n}',
    bankTitle: 'Të dhënat për pagesë',
    bankText: 'Porosinë e dërgojmë në punim sapo të regjistrohet pagesa (zakonisht 1 ditë pune). Patjetër shënoni referencën.',
    recipient: 'Përfituesi',
    bank: 'Banka',
    account: 'Llogaria',
    accountLater: 'Do t’jua dërgojmë me telefon ose e-mail',
    amount: 'Shuma',
    reference: 'Referenca',
    purpose: 'Qëllimi i pagesës',
    purposeText: 'Pagesë për porosinë {n}',
    codNote: 'Përgatitni {amount} — paguani korrierit në dorëzim.',
    codNotePickup: 'Përgatitni {amount} — paguani në optikë kur ta merrni porosinë.',
    cardNote: 'Pagesa me kartelë u miratua — shuma {amount} u pagua.',
    deliveryTo: 'Dërgesa',
    payment: 'Pagesa',
    contact: 'Kontakti',
    note: 'Shënim',
    summary: 'Përmbledhja e porosisë',
    continue: 'Vazhdo blerjen',
    track: 'Gjurmo porosinë',
    waOrder: 'Na shkruani në WhatsApp',
    waOrderMsg: 'Përshëndetje! Sapo bëra një porosi në uebfaqe — porosia {n}.',
    home: 'Ballina',
    demo: 'Demo:',
    demoText: 'porosia sapo u shfaq në CMS.',
    demoLink: 'Shiko porosinë në CMS',
    nfTitle: 'Porosia nuk u gjet',
    nfText: 'Kontrolloni numrin e porosisë ose na kontaktoni — me kënaqësi ju ndihmojmë.',
    contactUs: 'Na kontaktoni',
  },
  en: {
    pageTitle: 'Order received',
    eyebrow: 'Order received',
    thanks: 'Thank you, *{name}*!',
    lead: 'Your order has been received. Our optician will call you shortly to confirm it — keep the order number below.',
    orderNo: 'Order number',
    placedAt: 'Placed {date}',
    nextTitle: 'What happens *next*',
    n1: 'Confirmation call',
    n1rx: 'We confirm your prescription',
    n1when: 'during opening hours',
    n1text: 'Our optician calls you on {phone} to confirm the order and the details.',
    n1textRx: 'Our optician calls you on {phone} to confirm the order, your prescription and PD before the lenses are made.',
    n2lab: 'Our lab makes your lenses',
    n2labWhen: '2–7 working days',
    n2labText: 'We centre the lenses, fit them to the frame and verify them on the lensmeter in our lab in Mitrovica.',
    n3delivery: 'Home delivery',
    n3deliveryText: 'We deliver to {address}. The courier calls before delivery, and a free frame adjustment awaits you at the store for 30 days.',
    n3pickup: 'Fitting & pickup',
    n3pickupText: 'We’ll let you know when your glasses are ready. At the store we fit them to your face: {address}.',
    n3whenRx: 'after production',
    n3whenPickup: 'when ready',
    n4care: 'Care+ is active',
    n4careWhen: '12 months',
    n4careText: 'Accidental breakage of the frame and lenses is covered, and adjustments at the store are free.',
    rxTitle: 'Your prescription',
    rxChoice: 'You chose:',
    rx_sendText: 'Send a photo of your prescription with order number {n} — by WhatsApp or e-mail.',
    rx_haveText: 'We’ll find your prescription in our records and confirm it by phone before production.',
    rx_examText: 'Pick a time for your eye exam — we make the lenses after the exam.',
    rxWhatsapp: 'Send on WhatsApp',
    rxEmail: 'Send by e-mail',
    rxBook: 'Book an eye exam',
    rxMsg: 'Prescription for order {n}',
    bankTitle: 'Bank transfer details',
    bankText: 'We start your order as soon as the payment is registered (usually 1 working day). Please quote the reference.',
    recipient: 'Recipient',
    bank: 'Bank',
    account: 'Account number',
    accountLater: 'We’ll send it to you by phone or email',
    amount: 'Amount',
    reference: 'Reference',
    purpose: 'Payment description',
    purposeText: 'Payment for order {n}',
    codNote: 'Please have {amount} ready — pay the courier on delivery.',
    codNotePickup: 'Please have {amount} ready — pay at the store when you collect.',
    cardNote: 'Card payment approved — {amount} has been charged.',
    deliveryTo: 'Delivery',
    payment: 'Payment',
    contact: 'Contact',
    note: 'Note',
    summary: 'Order summary',
    continue: 'Continue shopping',
    track: 'Track your order',
    waOrder: 'Message us on WhatsApp',
    waOrderMsg: 'Hi! I just placed an order on your website — order {n}.',
    home: 'Home',
    demo: 'Demo:',
    demoText: 'the order has just landed in the CMS.',
    demoLink: 'View the order in the CMS',
    nfTitle: 'Order not found',
    nfText: 'Please check your order number or get in touch — we’re happy to help.',
    contactUs: 'Contact us',
  },
});

const units = (it: OrderLine) => (it.unit === 'm2' && it.packSize ? Math.round(it.qty * it.packSize * 100) / 100 : it.qty);

function NotFoundState() {
  const t = useDict(T);
  usePageTitle(t('nfTitle'));
  return (
    <div className="container-x py-16 sm:py-24">
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-[24px] bg-white px-6 py-14 text-center ring-1 ring-line">
        <EmptyMark>
          <PackageSearch />
        </EmptyMark>
        <h1 className="display mt-5 text-[30px] leading-tight text-ink sm:text-[42px]">{t('nfTitle')}</h1>
        <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-muted">{t('nfText')}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/" icon={<Home className="h-4 w-4" />}>
            {t('home')}
          </ButtonLink>
          <ButtonLink to="/kontakt" variant="outline">
            {t('contactUs')}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function Step({ icon: Icon, title, when, text, first, last }: { icon: ComponentType<{ className?: string }>; title: string; when: string; text: string; first?: boolean; last?: boolean }) {
  return (
    <li className={cn('relative flex gap-4', !last && 'pb-7')}>
      {!last && <span aria-hidden className="absolute bottom-0 left-5 top-11 w-px bg-line" />}
      <span className={cn('relative grid h-10 w-10 shrink-0 place-items-center rounded-full', first ? 'bg-ink text-paper' : 'bg-sand text-ink-soft')}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 pt-1">
        <div className="flex flex-col items-start gap-x-2.5 gap-y-1.5 sm:flex-row sm:flex-wrap sm:items-center">
          <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
          <span className="meta inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 ring-1 ring-inset ring-line">
            {first && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand-600" />}
            {when}
          </span>
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{text}</p>
      </div>
    </li>
  );
}

function BankBox({ order }: { order: Order }) {
  const t = useDict(T);
  const tk = useDict(ck);
  const lang = useLang();
  const settings = useSettings();
  const copy = useCopy();
  const rows: { label: string; value: string; shown?: ReactNode; copy?: boolean; strong?: boolean }[] = [
    { label: t('recipient'), value: settings.legalName },
    { label: t('bank'), value: settings.bankName },
    // until the real account is entered in the CMS, don't show the seed placeholder
    isFilled(settings.bankAccount)
      ? { label: t('account'), value: settings.bankAccount, copy: true, strong: true }
      : { label: t('account'), value: t('accountLater') },
    { label: t('amount'), value: money(order.total, lang), strong: true },
    { label: t('reference'), value: order.number, copy: true, strong: true },
    // the number stays in one piece, whatever the width
    { label: t('purpose'), value: t('purposeText', { n: order.number }), shown: <>{t('purposeText', { n: '' })}<span className="whitespace-nowrap">{order.number}</span></> },
  ];
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-ink p-6 text-paper sm:p-8">
      <div className="bg-grain pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-brand-400">
            <Landmark className="h-5 w-5" />
          </span>
          <h2 className="font-display text-[22px] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[24px]">{t('bankTitle')}</h2>
        </div>
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-paper/75">{t('bankText')}</p>
        <dl className="mt-6 grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 bg-ink/80 px-4 py-3.5">
              <div className="min-w-0">
                <dt className="meta meta-dark">{r.label}</dt>
                <dd className={cn('mt-0.5 break-words text-[14.5px] tabular-nums', r.strong ? 'font-bold text-white' : 'font-medium text-paper/85')}>{r.shown ?? r.value}</dd>
              </div>
              {r.copy && (
                <button
                  type="button"
                  onClick={() => copy(r.value)}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 sm:h-9 sm:w-9 text-paper/80 transition-colors hover:bg-white/20 hover:text-white"
                  aria-label={`${tk('copy')}: ${r.label}`}
                  title={tk('copy')}
                >
                  <Copy className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** How the prescription reaches us — with a WhatsApp / e-mail shortcut or the booking modal. */
function RxBox({ order, choice }: { order: Order; choice: RxChoice }) {
  const t = useDict(T);
  const tk = useDict(ck);
  const settings = useSettings();
  const wa = waDigits(settings.whatsapp);
  const msg = t('rxMsg', { n: order.number });
  return (
    <section className="rounded-[24px] bg-sand/70 p-6 ring-1 ring-inset ring-line sm:p-8">
      <div className="flex items-start gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-brand-600 ring-1 ring-line">
          <FileText className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="display text-[24px] leading-tight text-ink sm:text-[26px]">{t('rxTitle')}</h2>
          <p className="mt-1 text-[14px] text-ink-soft">
            <span className="text-muted">{t('rxChoice')}</span> <span className="font-semibold text-ink">{tk(`rx_${choice}`)}</span>
          </p>
        </div>
      </div>
      <p className="mt-4 text-[14.5px] leading-relaxed text-ink-soft">{t(`rx_${choice}Text`, { n: order.number })}</p>
      {choice === 'send' && (
        <div className="mt-5 flex flex-wrap gap-2.5">
          {wa && (
            <a
              href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-paper transition-colors hover:bg-ink-soft max-sm:w-full max-sm:justify-center"
            >
              <WhatsAppIcon className="h-[18px] w-[18px] text-[#25d366]" /> {t('rxWhatsapp')}
            </a>
          )}
          <a
            href={`mailto:${settings.email}?subject=${encodeURIComponent(msg)}`}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-[14px] font-semibold text-ink transition-colors hover:border-ink/30 max-sm:w-full max-sm:justify-center"
          >
            <Mail className="h-4 w-4" /> {t('rxEmail')}
          </a>
        </div>
      )}
      {choice === 'exam' && (
        <Button className="mt-5" icon={<CalendarCheck className="h-4 w-4" />} onClick={() => openBooking('exam')}>
          {t('rxBook')}
        </Button>
      )}
    </section>
  );
}

export default function OrderSuccess() {
  const { id } = useParams();
  const order = useDb((s) => s.orders.find((o) => o.id === id || o.number === id));
  if (!order) return <NotFoundState />;
  return <Success order={order} />;
}

function Success({ order }: { order: Order }) {
  const t = useDict(T);
  const tk = useDict(ck);
  const tc = useDict(common);
  const lang = useLang();
  const settings = useSettings();
  const items = useItemsLabel();
  const copy = useCopy();
  const view = useOrderTotals(order);
  usePageTitle(t('pageTitle'));

  const c = order.customer;
  const name = c.firstName.replace(/\*/g, '').trim() || c.lastName;
  const pickup = order.delivery.method === 'pickup';
  const hasCare = order.items.some((i) => i.installation);
  const rx = rxChoiceFromNote(c.note);
  const ownNote = noteWithoutRx(c.note);
  const zone = zoneForCity(settings, c.city);
  const fullAddress = [c.address, c.city].filter(Boolean).join(', ');
  const count = order.items.reduce((s, i) => s + (i.unit === 'kom' || i.unit === 'set' ? i.qty : 1), 0);

  const steps = [
    rx
      ? { icon: FileText, title: t('n1rx'), when: t('n1when'), text: t('n1textRx', { phone: c.phone }) }
      : { icon: PhoneCall, title: t('n1'), when: t('n1when'), text: t('n1text', { phone: c.phone }) },
    ...(rx ? [{ icon: FlaskConical, title: t('n2lab'), when: t('n2labWhen'), text: t('n2labText') }] : []),
    pickup
      ? { icon: Store, title: t('n3pickup'), when: t('n3whenPickup'), text: t('n3pickupText', { address: pickupPlace(order, settings) }) }
      : { icon: Truck, title: t('n3delivery'), when: rx ? t('n3whenRx') : daysText(zone?.days ?? '1–3', lang, true), text: t('n3deliveryText', { address: fullAddress }) },
    ...(hasCare ? [{ icon: ShieldPlus, title: t('n4care'), when: t('n4careWhen'), text: t('n4careText') }] : []),
  ];

  const PayIcon = { cod: Banknote, bank: Landmark, card: CreditCard }[order.payment.method];
  const payNote =
    order.payment.method === 'card'
      ? t('cardNote', { amount: money(order.total, lang) })
      : order.payment.method === 'cod'
        ? t(pickup ? 'codNotePickup' : 'codNote', { amount: money(order.total, lang) })
        : null;

  return (
    <div className="pb-4">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-white/80 to-paper">
        <BrandPattern className="absolute inset-x-0 bottom-0 h-[47px]! opacity-70" />
        <div className="container-x relative flex flex-col items-center pb-[82px] pt-7 text-center sm:pb-[92px] sm:pt-9">
          <CheckoutSteps current={4} className="mb-9 sm:mb-10" />
          <SuccessCheck size={80} />
          <div className="meta mt-6 animate-fade-up [animation-delay:250ms]">{t('eyebrow')}</div>
          <h1 className="display mt-3 animate-fade-up text-[40px] leading-[1.02] text-ink [animation-delay:320ms] sm:text-[60px]">
            <Accent text={t('thanks', { name })} />
          </h1>
          <p className="mt-4 max-w-xl animate-fade-up text-[16px] leading-relaxed text-muted [animation-delay:400ms] sm:text-[17px]">
            {t('lead')
              .split('{email}')
              .flatMap((part, i) => (i === 0 ? [part] : [<strong key={i} className="font-semibold text-ink">{c.email}</strong>, part]))}
          </p>
          <div className="mt-6 inline-flex animate-fade-up items-center gap-3 rounded-full bg-white py-1.5 pl-5 pr-1.5 ring-1 ring-line [animation-delay:480ms]">
            <span className="flex items-baseline gap-x-3 text-left max-[379px]:flex-col">
              <span className="text-[13px] text-muted">{t('orderNo')}</span>
              <span className="whitespace-nowrap font-mono text-[17px] font-medium tracking-[0.02em] text-ink">{order.number}</span>
            </span>
            <button type="button" onClick={() => copy(order.number)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sand text-ink-soft transition-colors sm:h-9 sm:w-9 hover:bg-ink hover:text-paper" aria-label={tk('copy')} title={tk('copy')}>
              <Copy className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-3 animate-fade-up text-[13px] text-muted [animation-delay:520ms]">{t('placedAt', { date: dateTime(order.createdAt, lang) })}</p>
        </div>
      </section>

      <div className="container-x grid grid-cols-1 items-start gap-8 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12 xl:gap-16">
        <div className="min-w-0 space-y-6">
          {rx && <RxBox order={order} choice={rx} />}
          {order.payment.method === 'bank' && <BankBox order={order} />}

          {/* What happens next */}
          <section className="rounded-[24px] bg-white p-5 ring-1 ring-line sm:p-8">
            <h2 className="display text-[26px] leading-tight text-ink">
              <Accent text={t('nextTitle')} />
            </h2>
            <ol className="mt-6">
              {steps.map((s, i) => (
                <Step key={i} {...s} first={i === 0} last={i === steps.length - 1} />
              ))}
            </ol>
          </section>

          {/* Delivery · payment · contact */}
          <section className="grid gap-px overflow-hidden rounded-[24px] bg-line ring-1 ring-line sm:grid-cols-3">
            <div className="bg-white p-5 sm:p-6">
              <div className="meta flex items-center gap-2">
                {pickup ? <Store className="h-3.5 w-3.5" /> : <Truck className="h-3.5 w-3.5" />}
                {t('deliveryTo')}
              </div>
              <p className="mt-2 text-[14px] font-semibold text-ink">{tc(`delivery_${order.delivery.method}`)}</p>
              <p className="mt-1 text-[13px] leading-snug text-muted">{pickup ? pickupPlace(order, settings) : fullAddress}</p>
            </div>
            <div className="bg-white p-5 sm:p-6">
              <div className="meta flex items-center gap-2">
                <PayIcon className="h-3.5 w-3.5" />
                {t('payment')}
              </div>
              <p className="mt-2 text-[14px] font-semibold text-ink">{tc(`pay_${order.payment.method}`)}</p>
              <Badge tone={order.payment.status === 'paid' ? 'green' : order.payment.status === 'refunded' ? 'gray' : 'amber'} dot className="mt-2">
                {tc(`paystatus_${order.payment.status}`)}
              </Badge>
            </div>
            <div className="bg-white p-5 sm:p-6">
              <div className="meta flex items-center gap-2">
                <PhoneCall className="h-3.5 w-3.5" />
                {t('contact')}
              </div>
              <p className="mt-2 text-[14px] font-semibold text-ink">
                {c.firstName} {c.lastName}
              </p>
              <p className="mt-1 break-words text-[13px] leading-snug text-muted">
                {c.phone}
                <br />
                {c.email}
                {c.company && (
                  <>
                    <br />
                    {c.company}
                    {c.pib ? ` · NUI ${c.pib}` : ''}
                  </>
                )}
              </p>
              {ownNote && (
                <p className="mt-2 whitespace-pre-line text-[13px] leading-snug text-muted">
                  <span className="font-semibold text-ink-soft">{t('note')}:</span> {ownNote}
                </p>
              )}
            </div>
          </section>

          {payNote && (
            <p className="flex items-start gap-2.5 rounded-2xl bg-white px-4 py-3.5 text-[13px] leading-snug text-ink-soft ring-1 ring-inset ring-line">
              {order.payment.method === 'card' ? <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> : <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />}
              {payNote}
            </p>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1 *:max-sm:w-full">
            <ButtonLink to="/produktet" iconRight={<ArrowRight className="h-4 w-4" />}>
              {t('continue')}
            </ButtonLink>
            <ButtonLink to={`/gjurmo-porosine?nr=${encodeURIComponent(order.number)}`} variant="outline" icon={<PackageSearch className="h-4 w-4" />}>
              {t('track')}
            </ButtonLink>
            <ButtonLink to="/" variant="outline" icon={<Home className="h-4 w-4" />}>
              {t('home')}
            </ButtonLink>
            {/* the fastest way to reach the shop about this order, with its number filled in */}
            {settings.whatsapp && (
              <a
                href={`https://wa.me/${waDigits(settings.whatsapp)}?text=${encodeURIComponent(t('waOrderMsg', { n: order.number }))}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-ink/30"
              >
                <WhatsAppIcon className="h-[18px] w-[18px] text-[#25d366]" /> {t('waOrder')}
              </a>
            )}
          </div>

          {/* the demo's pointer to the CMS: a real shop does not send its customers there */}
          {!BACKEND && <Link
            to={`/admin/narudzbe/${order.id}`}
            className="group grid grid-cols-[32px_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-2xl border border-dashed border-ink/20 px-4 py-3.5 text-[13px] text-muted transition-colors hover:border-ink/40 hover:bg-white/60 sm:grid-cols-[32px_minmax(0,1fr)_auto]"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink text-paper">
              <LayoutDashboard className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="font-semibold text-ink-soft">{t('demo')}</span> {t('demoText')}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-ink group-hover:text-brand-700 max-sm:col-start-2">
              {t('demoLink')} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>}
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-[100px]">
          <div className="overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
            <div className="border-b border-line px-5 py-4 sm:px-6">
              <h2 className="text-[18px] font-bold leading-tight text-ink">
                {t('summary')} <span className="text-[15px] font-medium text-muted">· {items(count)}</span>
              </h2>
              <span className="mt-1 block whitespace-nowrap font-mono text-[13px] font-medium text-muted">{order.number}</span>
            </div>
            <ul className="divide-y divide-line px-5 sm:px-6">
              {order.items.map((it, i) => {
                const u = units(it);
                const care = it.installation ? Math.round(it.installationPrice * u * 100) / 100 : 0;
                return (
                  <li key={i} className="flex gap-3.5 py-4">
                    <div className="h-[54px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-sand ring-1 ring-line">
                      {it.image && <Img src={it.image} small alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-ink">
                          <ProductName name={it.name} as="card" />
                        </p>
                        <span className="shrink-0 text-[14.5px] font-semibold tabular-nums text-ink">{money(it.lineTotal, lang)}</span>
                      </div>
                      <p className="mt-0.5 text-[13px] leading-snug text-muted">
                        {it.unit === 'm2' && it.packSize ? tk('packsArea', { packs: it.qty, area: num(u, lang), unit: unitLabel('m2', lang) }) : `${it.qty} ${unitLabel(it.unit, lang)}`}
                        {it.options && <span className="block">{it.options}</span>}
                      </p>
                      {care > 0 && (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-white px-2 py-1 text-[13px] font-medium leading-tight text-ink-soft ring-1 ring-inset ring-line">
                          <ShieldPlus className="h-3.5 w-3.5 text-brand-600" />
                          {tk('plusInstallation', { amount: money(care, lang) })}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-line px-5 py-5 sm:px-6">
              <TotalsRows
                big
                v={view}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
