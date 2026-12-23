import { useEffect, useRef, type CSSProperties } from 'react';
import { BACKEND } from '@/lib/backend/api';
import { Button } from '@/components/ui/Button';
import { useDict, useL, useLang } from '@/i18n';
import { useSettings } from '@/store/hooks';
import { waDigits } from '@/lib/format';
import type { Booking, Service } from '@/lib/types';
import { dayKey, hhmm, timeRange, toStoreWall } from '@/admin/components/appointments/dates';
import { readRules } from '@/admin/components/appointments/rules';
import { telHref } from '@/site/components/content/posts';
import { Band } from '@/site/look/Band';
import { useDock } from '@/site/look/dock';
import { useGround } from '@/site/look/ground';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { longDay, midDay } from '@/site/look/time';
import { onDay } from '@/site/look/visit/days';
import { VISIT } from '@/site/look/visit/texts';
import { BRING, BRING_DEFAULT, bk } from './dict';
import { buildIcs, downloadIcs, locationOf } from './availability';
import '@/site/look/visit/ruler.css';

/** Everything the confirmation says and does; the page and the booking window draw it. */
export function useConfirmation({ booking, service }: { booking: Booking; service: Service }) {
  const t = useDict(bk);
  const tv = useDict(VISIT);
  const l = useL();
  const lang = useLang();
  const settings = useSettings();
  // manual confirmation switched off in the booking rules: the appointment is confirmed already
  const auto = booking.status === 'confirmed';
  const loc = locationOf(service, settings);
  const isMain = !!loc?.isDefault;
  const address = isMain ? `${settings.address}, ${settings.city}` : [loc?.address, loc?.city].filter(Boolean).join(', ');
  // the exact address is not entered yet: the team gives it when it confirms the appointment
  const byPhone = !isMain && !!loc && !loc.address;
  const name = booking.customerName.split(/\s+/)[0] || booking.customerName;
  const svc = l(service.name);
  // the shop's date and time (a wall date), also for a visitor in another time zone
  const start = toStoreWall(booking.start);
  const wa = waDigits(settings.whatsapp);
  const title = tv('seeYou', { when: `${onDay(start, Date.now(), lang)}, ${hhmm(start)}` });
  const waText = t('waMsg', { service: svc, when: `${midDay(start, lang)}, ${hhmm(start)}`, name: booking.customerName });
  return {
    auto,
    title,
    /** Letters of its longest part that stays on one line ("më 8 janar,"): its size on a narrow screen */
    fit: { '--w': Math.max(...title.split(' ').map((x) => [...x].length)) } as CSSProperties,
    thanks: t('okTitle', { name }).replace(/\*/g, ''),
    text: t(auto ? 'okTextAuto' : 'okText', { phone: booking.phone.replace(/ /g, '\u00a0') }),
    state: t(auto ? 'okPendingAuto' : 'okPending'),
    what: `${svc} · ${longDay(start, lang).replace(/(\d\.?) /, '$1\u00a0')}, ${timeRange(booking.start, booking.durationMin)}`,
    place: loc ? [loc.name, address].filter(Boolean).join(', ') : address,
    streetByPhone: byPhone ? t('streetByPhone') : '',
    map: isMain ? settings.mapUrl : '',
    whatsapp: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(waText)}` : '',
    bring: (BRING[service.id] ?? BRING_DEFAULT).map((k) => t(k)),
    cancel: t('cancelText', { h: readRules(settings).cancelNoticeHours }),
    phone: settings.phone,
    addToCalendar: () =>
      downloadIcs(
        `miftari-vision-${dayKey(start)}.ics`,
        buildIcs({
          uid: booking.id,
          start: booking.start,
          durationMin: booking.durationMin,
          title: t('icsTitle', { service: svc }),
          location: [loc?.name ?? settings.companyName, address].filter(Boolean).join(', '),
          description: `${t(auto ? 'icsDescAuto' : 'icsDesc', { phone: settings.phone })}\n${byPhone ? t('streetByPhone') : address}`,
          alarm: t('icsAlarm'),
          tentative: booking.status === 'pending',
        }),
      ),
  };
}

/** After a booking: when we see each other, where, what to bring, the calendar file, and how to change it. */
export function Confirmation({ booking, service, onAnother }: { booking: Booking; service: Service; onAnother: () => void }) {
  const t = useDict(bk);
  const c = useConfirmation({ booking, service });
  useGround('light', { under: false });
  useDock({ label: t('addCal'), onClick: c.addToCalendar });
  // the form that had the focus is gone: a screen reader goes on with what is new
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  return (
    <>
      <section data-ground="white" className="lk-ground lk-visit-book">
        <div ref={head} tabIndex={-1} role="status" className="lk-wrap lk-visit-ok outline-none" style={c.fit}>
          <Title as="h1" text={c.title} max={140} />
          <div>
            <p className="lk-visit-ok-lead">
              <b>{c.thanks}</b> {c.text}
            </p>
            <dl>
              <div>
                <dt>{t('sumWhen')}</dt>
                <dd>{c.what}</dd>
              </div>
              <div>
                <dt>{t('sumWhere')}</dt>
                <dd>
                  {c.place}
                  {c.streetByPhone && <span className="block">{c.streetByPhone}</span>}
                </dd>
              </div>
              <div>
                <dt>{c.state}</dt>
              </div>
            </dl>
            <div className="lk-visit-ok-go">
              <Button variant="primary" size="lg" onClick={c.addToCalendar} className="max-lg:hidden">
                {t('addCal')}
              </Button>
              {c.whatsapp && <More href={c.whatsapp}>{t('waConfirm')}</More>}
              {c.map && <More href={c.map}>{t('map')}</More>}
            </div>
          </div>
        </div>
      </section>
      <Band ground="dark">
        <Title text={t('bringTitle')} />
        <ul className="lk-visit-bring">
          {c.bring.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Band>
      <Band>
        <p className="lk-visit-ok-lead">{c.cancel}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-2">
          <More href={telHref(c.phone)} arrow={false}>
            {c.phone}
          </More>
          <More onClick={onAnother}>{t('another')}</More>
          <More to="/">{t('home')}</More>
          {/* the demo's pointer to the CMS: a real shop does not send its customers there */}
          {!BACKEND && <More to={`/admin/termini?id=${encodeURIComponent(booking.id)}`}>{`${t('demo')} ${t('demoLink')}`}</More>}
        </div>
      </Band>
    </>
  );
}
