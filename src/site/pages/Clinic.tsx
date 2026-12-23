import { useRef, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router';
import { Button } from '@/components/ui/Button';
import { MeasureForm } from '@/site/components/MeasureForm';
import { scrollToId, telHref } from '@/site/components/company/data';
import { locationOf, resolveService } from '@/site/components/booking/availability';
import { bk } from '@/site/components/booking/dict';
import { useServicePrice } from '@/site/components/booking/price';
import { CL } from '@/site/components/group/clinicDict';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { Band } from '@/site/look/Band';
import { useDock, useDockOver } from '@/site/look/dock';
import { Fold } from '@/site/look/Fold';
import { Crumbs } from '@/site/look/openings';
import { More, Row, Rows } from '@/site/look/Rows';
import { longestWord, Title } from '@/site/look/Title';
import { Beam } from '@/site/look/visit/Beam';
import { VISIT } from '@/site/look/visit/texts';
import { useDay } from '@/site/look/visit/useDay';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { useSettings } from '@/store/hooks';
import { useDb } from '@/store/db';
import { cn } from '@/lib/utils';
import '@/site/look/visit/visit.css';
import '@/site/look/visit/clinic.css';

/** In-page anchor of the clinic booking form (`/klinika#konsulta`). */
const BOOK = 'konsulta';

/** The three kinds of visit: its words, the sentence it writes into the form, and where the light stands in the photo. */
const TOPICS = [
  { id: 'consult', word: 'tag1', title: 'c1t', text: 'c1', first: 'm1', at: 0.365 },
  { id: 'assess', word: 'tag2', title: 'c2t', text: 'c2', first: 'm2', at: 0.485 },
  { id: 'follow', word: 'tag3', title: 'c3t', text: 'c3', first: 'm3', at: 0.64 },
] as const;

/**
 * /klinika: the sister clinic. A slit of light over the eye microscope; the kind of visit chosen there is the topic of the
 * request further down. All words about medicine are in components/group/clinicDict.ts.
 */
export default function Clinic() {
  const t = useDict(CL);
  const ts = useDict(site);
  const tb = useDict(bk);
  const tv = useDict(VISIT);
  const l = useL();
  const { day, ground, tone } = useDay('grey');
  const settings = useSettings();
  const price = useServicePrice();
  const consult = useDb((s) => resolveService('clinic', s.services));
  const [chosen, setChosen] = useState<string>('consult');
  const topic = TOPICS.find((x) => x.id === chosen) ?? TOPICS[0];
  usePageTitle('Klinika Miftari');
  // on a phone the form opens with the gold button, a topic or a link to it; computers have the room and show it at once
  const [open, setOpen] = useState(() => typeof location !== 'undefined' && location.hash === `#${BOOK}`);
  const { hash } = useLocation();
  if (hash === `#${BOOK}` && !open) setOpen(true);
  const book = () => {
    setOpen(true);
    scrollToId(BOOK);
  };
  useDock({ label: t('ctaBook'), onClick: book });
  const form = useRef<HTMLDivElement>(null);
  useDockOver(form, false);

  const hours = l(settings.hours).split(/\s*·\s*/)[0];
  const place = consult && locationOf(consult, settings);
  const street = [place?.address, place?.city].filter(Boolean).join(', ');
  const answer = (n: 1 | 2 | 3 | 4 | 5) => (n === 3 && consult?.price != null ? t('a3p', { price: price(consult) }) : t(`a${n}`));

  return (
    <>
      <Beam places={TOPICS.map((x) => ({ id: x.id, at: x.at, word: t(x.word) }))} value={topic.id} onChange={setChosen} label={t('topic')}>
        <div aria-live="polite">
          <h1 key={topic.id} style={{ '--n': longestWord(t(topic.title)) } as CSSProperties}>
            <span className="sr-only">Klinika Miftari: </span>
            {t(topic.title)}
          </h1>
          <p>
            <b>Klinika Miftari.</b> {t(topic.text)}
          </p>
          <p className="lk-visit-clinic-fact">
            {topic.id === 'consult' && consult && consult.price != null ? `${tb('min', { n: consult.durationMin })} · ${price(consult)}` : t('confirmed')}
          </p>
        </div>
        <Button variant="primary" size="lg" onClick={book} className="lk-visit-clinic-book max-lg:hidden">
          {t('ctaBook')}
        </Button>
      </Beam>

      {/* what kind of house it is */}
      <Band className="lk-visit-house">
        <Title text={t('title')} max={132} className="lk-visit-house-title" />
        <div>
          <p>{t('subtitle')}</p>
          <p>{t('heroNote')}</p>
        </div>
        <Crumbs items={[{ label: ts('nav_services'), to: '/sherbimet' }, { label: 'Klinika Miftari' }]} />
      </Band>

      {/* how a visit goes (every step is lit as it passes the middle of the screen) and what to bring: side by side on a computer */}
      <div className="lk-visit-pair">
        <Band ground={ground} className={cn('lk-visit-steps-lit', tone)}>
          <Title text={t('stepsTitle')} />
          <ol>
            {([1, 2, 3, 4] as const).map((n) => (
              <li key={n}>
                <h3>{t(`s${n}t`)}</h3>
                <p>{t(`s${n}`)}</p>
              </li>
            ))}
          </ol>
        </Band>

        <Band ground={day ? 'white' : 'grey'} className="lk-visit-carry">
          <div>
            <Title text={t('bringTitle')} />
            <p>{t('bringText')}</p>
            <p>
              <b>{t('bringNote')}</b>
            </p>
          </div>
          <ul>
            {([1, 2, 3, 4] as const).map((n) => (
              <li key={n}>
                <h3>{t(`b${n}t`)}</h3>
                <p>{t(`b${n}`)}</p>
              </li>
            ))}
          </ul>
        </Band>
      </div>

      {/* the request: books the clinic's service */}
      <Band id={BOOK} className="lk-visit-request">
        <div>
          <Title text={t('bookTitle')} />
          <p>{t('bookText')}</p>
          <ul>
            <li>{t('bp1')}</li>
            <li>{t('bp2')}</li>
            <li>{hours}</li>
          </ul>
          <p>{t('formNote')}</p>
          <p className="lk-visit-request-else">
            {consult && <More to={`/rezervo?sherbimi=${encodeURIComponent(consult.id)}`}>{tv('pickTime')}</More>}
            <More href={telHref(settings.phone)} arrow={false}>
              {settings.phone}
            </More>
          </p>
        </div>
        <div data-open={open || undefined}>
          <span className="field-label block">{t('topic')}</span>
          <div role="group" aria-label={t('topic')} className="lk-visit-request-topics">
            {TOPICS.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={x.id === topic.id}
                onClick={() => {
                  setChosen(x.id);
                  if (!open) setOpen(true);
                }}
              >
                {t(x.word)}
              </button>
            ))}
          </div>
          <div ref={form} className="lk-visit-request-form">
            <MeasureForm type="measurement" defaultService="clinic" defaultMessage={t(topic.first)} className="p-0!" />
          </div>
        </div>
      </Band>

      <Band ground="grey">
        <Title text={t('faqTitle')} />
        <div className="lk-visit-faq">
          {([[1, 2, 3], [4, 5]] as const).map((list, k) => (
            <div key={k}>
              {list.map((n) => (
                <Fold key={n} title={t(`q${n}`)}>
                  <p>{answer(n)}</p>
                </Fold>
              ))}
              {/* from the consultation to the finished glasses, for those who need some */}
              {k === 1 && (
                <Fold title={t('flowTitle').replace(/\*/g, '')}>
                  <p>{t('flowText')}</p>
                  <ol className="lk-visit-flow">
                    {([1, 2, 3, 4] as const).map((n) => (
                      <li key={n}>
                        <b>{t(`f${n}t`)}.</b> {t(`f${n}`)}
                      </li>
                    ))}
                  </ol>
                  <p className="lk-visit-flow-more">
                    <More to="/sherbimet">{t('f1link')}</More>
                    <More to="/optical-lab">{t('f3link')}</More>
                    <More to="/produktet">{t('f4link')}</More>
                  </p>
                </Fold>
              )}
            </div>
          ))}
        </div>
      </Band>

      {/* never folded, never small */}
      <Band className="lk-visit-urgent">
        <h2>{t('q6')}</h2>
        <p>{t('a6')}</p>
        <Rows>
          <Row title={place && !place.isDefault ? place.name : 'Klinika Miftari'} note={[street || settings.city, place?.address ? '' : tb('streetByPhone')].filter(Boolean).join(' · ')} />
          <Row title={settings.phone} note={hours} href={telHref(settings.phone)} />
        </Rows>
      </Band>
    </>
  );
}
