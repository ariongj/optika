import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { HomeSection } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { buttonClass } from '@/components/ui/Button';
import { MeasureForm } from '@/site/components/MeasureForm';
import { MapCard } from '@/site/components/content/MapCard';
import { openBooking } from '@/site/components/utility/Booking';
import { FaqAnswer } from '@/site/components/booking/price';
import { telHref } from '@/site/components/content/posts';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { Band } from '@/site/look/Band';
import { useDock, useDockOver } from '@/site/look/dock';
import { Fold } from '@/site/look/Fold';
import { useGround } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { More, Row, Rows } from '@/site/look/Rows';
import { reveal, useOpenLine } from '@/site/look/time';
import { Title } from '@/site/look/Title';
import { DARK_WHEN_CLOSED } from '@/site/look/visit/lights';
import { VISIT } from '@/site/look/visit/texts';
import { defineDict, useDict, useL } from '@/i18n';
import { useDb } from '@/store/db';
import { useSettings } from '@/store/hooks';
import { waDigits } from '@/lib/format';
import '@/site/look/visit/visit.css';
import '@/site/look/visit/contact.css';

const T = defineDict({
  me: {
    title: 'Kontakt',
    heroText: 'Pozovite, pišite na WhatsApp ili svratite u optiku na adresi {address}. Na svaku poruku odgovaramo istog radnog dana.',
    measureBadge: 'Pregled vida po terminu',
    phone: 'Telefon',
    email: 'E-mail',
    emailHint: 'Za pitanja, porudžbine i recepte',
    hoursHint: 'Pregled vida zakazujemo po terminu',
    socialText: 'Novi okviri, lookbook, saveti za oči i akcije.',
    formText: 'Napišite šta vam treba: okvir, sočiva, recept ili pitanje o porudžbini. Naši optičari javljaju se telefonom ili e-mailom.',
    faqHelpTitle: 'Niste pronašli odgovor?',
    faqHelpText: 'Pozovite nas — optičar vam je na raspolaganju tokom celog radnog vremena.',
  },
  sq: {
    title: 'Kontakt',
    heroText: 'Na telefononi, na shkruani në WhatsApp ose ejani në optikë, në {address}. Çdo mesazhi i përgjigjemi po atë ditë pune.',
    measureBadge: 'Kontroll i syve me termin',
    phone: 'Telefoni',
    email: 'E-mail',
    emailHint: 'Për pyetje, porosi dhe receta',
    hoursHint: 'Kontrollin e syve e caktojmë me termin',
    socialText: 'Korniza të reja, lookbook, këshilla për sytë dhe oferta.',
    formText: 'Shkruani çfarë ju nevojitet: kornizë, lente, recetë ose një pyetje për porosinë. Optikët tanë ju kontaktojnë me telefon ose e-mail.',
    faqHelpTitle: 'Nuk e gjetët përgjigjen?',
    faqHelpText: 'Na telefononi — optiku është në dispozicion gjatë gjithë orarit të punës.',
  },
  en: {
    title: 'Contact',
    heroText: 'Call, message us on WhatsApp or drop by the store at {address}. We reply to every message the same working day.',
    measureBadge: 'Eye exams by appointment',
    phone: 'Phone',
    email: 'E-mail',
    emailHint: 'For questions, orders and prescriptions',
    hoursHint: 'Eye exams are by appointment',
    socialText: 'New frames, the lookbook, eye-care tips and offers.',
    formText: 'Tell us what you need: a frame, lenses, a prescription or a question about your order. Our opticians will get back to you by phone or e-mail.',
    faqHelpTitle: 'Didn’t find your answer?',
    faqHelpText: 'Give us a call — an optician is available throughout opening hours.',
  },
});

type FaqData = Extract<HomeSection, { type: 'faq' }>;

/** What a message can be about, the tag it carries in the inbox of the CMS, and the first line it writes into the form. */
const TOPICS = [
  ['aboutFrame', 'korniza', 'firstFrame'],
  ['aboutLenses', 'lente', 'firstLenses'],
  ['aboutRx', 'recete', 'firstRx'],
  ['aboutOrder', 'porosi', 'firstOrder'],
  ['aboutOther', 'tjeter', undefined],
] as const;

/**
 * /kontakt: the phone number is the picture. Beside it, in a round window, the lamp over the workbench: on while the shop is
 * open, off while it is closed.
 */
export default function Contact() {
  const t = useDict(T);
  const tv = useDict(VISIT);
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
  const wa = waDigits(settings.whatsapp);
  const [hours, ...otherHours] = l(settings.hours)
    .split(/\s*·\s*/)
    .filter(Boolean);
  const half = Math.ceil((faq?.data.items.length ?? 0) / 2);
  const call = tv('callNow');
  useDock({ label: call, aria: `${call}: ${settings.phone}`, onClick: () => window.location.assign(telHref(settings.phone)) });

  return (
    <>
      <PhoneNumber />
      <MapCard />
      <Message />

      {/* every other way to reach the shop */}
      <Band className="lk-visit-reach">
        <h2 className="sr-only">{tv('otherWays')}</h2>
        <Rows size="l" className="lk-visit-ways">
          <Row title={settings.email} note={`${t('email')} · ${t('emailHint')}`} href={`mailto:${settings.email}`} />
          {settings.phone2 && <Row title={settings.phone2} note={t('phone')} href={telHref(settings.phone2)} />}
          <Row title={hours} note={[...otherHours, t('hoursHint')].join(' · ')} />
          {igHandle && <Row title={`@${igHandle}`} note={`Instagram · ${t('socialText')}`} href={`https://www.instagram.com/${igHandle}/`} />}
          {wa && <Row className="lk-visit-chat" title="WhatsApp" note={settings.whatsapp} href={`https://wa.me/${wa}`} />}
          {wa && <Row className="lk-visit-chat" title="Viber" note={settings.whatsapp} href={`viber://chat?number=%2B${wa}`} />}
        </Rows>
      </Band>

      {faq && faq.data.items.length > 0 && (
        <Band ground="grey" className="lk-visit-reach">
          <Title text={l(faq.data.title)} />
          <div className="lk-visit-faq">
            {[faq.data.items.slice(0, half), faq.data.items.slice(half)].map((list, k) => (
              <div key={k}>
                {list.map((it, i) => (
                  <Fold key={i} title={l(it.q)}>
                    <FaqAnswer text={l(it.a)} />
                  </Fold>
                ))}
              </div>
            ))}
          </div>
          <p>
            <b>{t('faqHelpTitle')}</b> {t('faqHelpText')}
          </p>
        </Band>
      )}
    </>
  );
}

/** "+383 43 777 667" in the lines of a phone screen: the country on its own, then as many groups of figures as fit side by side. */
function linesOf(phone: string): string[] {
  const out: string[] = [];
  for (const part of phone.trim().split(/\s+/)) {
    const last = out[out.length - 1];
    if (last && !last.startsWith('+') && `${last} ${part}`.length <= 6) out[out.length - 1] = `${last} ${part}`;
    else out.push(part);
  }
  return out;
}

function PhoneNumber() {
  const t = useDict(T);
  const tv = useDict(VISIT);
  const settings = useSettings();
  const { open, text } = useOpenLine();
  // the light goes on in front of the visitor's eyes: every page starts with it off, whatever the hour
  const [known, setKnown] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setKnown(true), 180);
    return () => window.clearTimeout(id);
  }, []);
  const on = known && open;
  const dark = DARK_WHEN_CLOSED && known && !open;
  useGround(dark ? 'dark' : 'light', { under: false });
  const wa = waDigits(settings.whatsapp);
  const lines = linesOf(settings.phone);
  // the round window stands where a short line leaves room for it
  const short = lines.map((x) => [...x].length <= 4);
  const at = short[lines.length - 1] ? 'last' : short[0] ? 'first' : 'none';
  const longest = Math.max(...lines.map((x) => [...x].length));
  return (
    <section data-ground={dark ? 'dark' : 'white'} data-on={on || undefined} className="lk-ground lk-visit-number" style={{ '--m': longest, '--l': [...settings.phone.trim()].length, '--rows': lines.length } as CSSProperties}>
      <div className="lk-wrap">
        <div className="lk-visit-state">
          <p>
            <i aria-hidden />
            {text}
          </p>
          <p>{t('heroText', { address: settings.address })}</p>
        </div>
        <div className="lk-visit-tel" data-lamp={at}>
          <h1>
            <span className="sr-only">{t('title')}: </span>
            <a href={telHref(settings.phone)} aria-label={settings.phone}>
              {lines.map((x, i) => (
                <span key={i}>{x} </span>
              ))}
            </a>
          </h1>
          <div aria-hidden className="lk-lens lk-visit-lamp">
            <Img src="/images/lookbook/generations-craft.webp" eager alt="" />
          </div>
        </div>
        <div className="lk-visit-number-go">
          {wa && (
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className={buttonClass({ variant: 'primary', size: 'lg' })}>
              {tv('writeWhatsApp')}
            </a>
          )}
          <More onClick={() => openBooking('exam')}>{t('measureBadge')}</More>
        </div>
        <Crumbs items={[{ label: t('title') }]} />
      </div>
    </section>
  );
}

interface Draft {
  /** The ready-made first line it was given */
  line: string;
  text: string;
  /** The visitor took that line out: from then on every word is his own */
  own?: boolean;
  /** It is on its way to the shop: the next topic begins a new message */
  sent?: boolean;
}

/** The message under another topic (or in another language): the first line changes, the visitor's words stay. */
function under(d: Draft, line: string): Draft {
  if (d.sent || !d.text.trim()) return { line, text: line };
  const was = d.line.trimEnd();
  if (d.own || !d.text.startsWith(was)) return { line, text: d.text, own: true };
  const words = d.text.slice(was.length);
  return { line, text: line ? line.trimEnd() + (/^\s/.test(words) ? words : `\n${words}`) : words.trimStart() };
}

/** "What is it about?": the answer opens the form, writes the first line of the message and goes with it to the shop. */
function Message() {
  const t = useDict(T);
  const tv = useDict(VISIT);
  const [topic, setTopic] = useState(-1);
  const [draft, setDraft] = useState<Draft>({ line: '', text: '' });
  const [, tag, first] = TOPICS[topic] ?? [];
  const line = first ? `${tv(first)}\n` : '';
  if (line !== draft.line) setDraft(under(draft, line));
  return (
    <Band ground="grey" id="mesazhi" className="lk-visit-reach">
      <Title text={tv('aboutWhat')} />
      <div role="group" aria-label={tv('aboutWhat')} className="lk-visit-topics">
        {TOPICS.map(([label], i) => (
          <button key={label} type="button" aria-pressed={topic === i} aria-expanded={topic === i} onClick={() => setTopic(i)}>
            {tv(label)}
          </button>
        ))}
      </div>
      {tag && <MessageForm text={t('formText')} message={draft.text} tag={tag} onType={(text) => setDraft((d) => ({ ...d, text, sent: false }))} onSent={() => setDraft((d) => ({ ...d, sent: true }))} />}
    </Band>
  );
}

function MessageForm({ text, message, tag, onType, onSent }: { text: string; message: string; tag: string; onType: (text: string) => void; onSent: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => reveal(ref.current), []);
  // its own gold button is on screen: the black bar with another one waits
  useDockOver(ref, false);
  return (
    <div ref={ref} data-ground="white" className="lk-visit-message" onInput={(e) => e.target instanceof HTMLTextAreaElement && onType(e.target.value)}>
      <p>{text}</p>
      <MeasureForm type="contact" defaultMessage={message} tags={[tag]} onDone={onSent} className="p-0!" />
    </div>
  );
}
