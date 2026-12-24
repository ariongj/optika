import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronDown, CircleAlert, X } from 'lucide-react';
import { AnimatePresence, motion } from '@/lib/motion';
import { Guard, useLockBody, useWindowKeys } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { useDict, useLang } from '@/i18n';
import { common } from '@/i18n/common';
import { useSettings } from '@/store/hooks';
import { waDigits } from '@/lib/format';
import { DayPicker, NoSlots, ServicePicker, TimePicker } from '@/site/components/booking/Pickers';
import { DetailsForm } from '@/site/components/booking/DetailsForm';
import { useConfirmation } from '@/site/components/booking/Confirmation';
import { What, When, whenText } from '@/site/components/booking/Summary';
import { bk } from '@/site/components/booking/dict';
import { telHref } from '@/site/components/content/posts';
import { More } from '@/site/look/Rows';
import { VISIT } from '@/site/look/visit/texts';
import { useBackCloses } from '@/site/look/visit/useBack';
import { useBookingFlow, type Booked } from '@/site/look/visit/useBookingFlow';
import { useBooking } from './Booking';
import '@/site/look/visit/window.css';

/**
 * The booking window, rendered by SiteLayout after the first openBooking(): the same days, ruler and details as /rezervo, with
 * the first free time chosen. Phones: the whole screen, time first, details after a press. Computers: both side by side.
 */
export default function BookingModal() {
  const open = useBooking((s) => s.open);
  const service = useBooking((s) => s.service);
  const hide = useBooking((s) => s.hide);
  const t = useDict(bk);
  useLockBody(open);
  const panel = useWindowKeys(open, hide);
  useBackCloses(open, hide);
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="lk-visit-window-over">
          <motion.div className="absolute inset-0 bg-[rgb(13_13_13/0.6)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={hide} />
          <Guard panel={panel} />
          <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('pageTitle')} data-ground="white" className="lk-visit-window" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ type: 'tween', ease: [0.16, 1, 0.3, 1], duration: 0.45 }}>
            <Content wanted={service ?? 'exam'} onClose={hide} />
          </motion.div>
          <Guard panel={panel} after />
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Content({ wanted, onClose }: { wanted: string; onClose: () => void }) {
  const [done, setDone] = useState<Booked | null>(null);
  return done ? <Done {...done} onClose={onClose} /> : <Flow wanted={wanted} onDone={setDone} onClose={onClose} />;
}

function Close({ onClose }: { onClose: () => void }) {
  const tc = useDict(common);
  return (
    <button type="button" onClick={onClose} aria-label={tc('close')} className="lk-visit-window-x">
      <X aria-hidden />
    </button>
  );
}

function Flow({ wanted, onDone, onClose }: { wanted: string; onDone: (d: Booked) => void; onClose: () => void }) {
  const t = useDict(bk);
  const tv = useDict(VISIT);
  const lang = useLang();
  const settings = useSettings();
  const [listed, setListed] = useState(false);
  // phones only: the time first, then the details (computers show both)
  const [asking, setAsking] = useState(false);
  useBackCloses(asking, () => setAsking(false));
  const change = useRef<HTMLButtonElement>(null);
  const closeList = () => {
    setListed(false);
    change.current?.focus({ preventScroll: true });
  };
  const body = useRef<HTMLDivElement>(null);
  const flow = useBookingFlow(wanted, {
    onDone,
    // the details step aside: the eye goes to the message, the keyboard to the free times under it
    onTaken: () => {
      setAsking(false);
      requestAnimationFrame(() => {
        body.current?.querySelector('.lk-visit-taken')?.scrollIntoView({ block: 'center', behavior: 'instant' });
        body.current?.querySelector<HTMLElement>('input[name="bw-time"]:not(:disabled)')?.focus({ preventScroll: true });
      });
    },
  });
  const { service, day, slot, now } = flow;
  useEffect(() => {
    body.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [asking]);
  const wa = waDigits(settings.whatsapp);
  return (
    <div className="lk-visit-window-in" data-step={asking ? 'who' : 'when'} ref={body}>
      <Close onClose={onClose} />
      <div className="lk-visit-window-when">
        <When as="h2" day={slot ? day : undefined} slot={slot} now={now} />
        {service && (
          <What service={service} day={slot ? day : undefined} now={now}>
            <button ref={change} type="button" className="lk-more" aria-expanded={listed} aria-label={tv('otherServiceAria')} onClick={() => setListed((o) => !o)}>
              <span>{tv('otherService')}</span>
              <ChevronDown aria-hidden />
            </button>
          </What>
        )}
        {listed && <ServicePicker group="bw" services={flow.list} value={service?.id ?? ''} onChange={flow.chooseService} onClose={closeList} />}
        <DayPicker group="bw" days={flow.days} value={day?.key ?? ''} onChange={flow.chooseDay} now={now} offset={flow.offset} onOffset={flow.goTo} />
        {flow.error && (
          <p role="alert" className="lk-visit-taken pb-0!">
            <CircleAlert aria-hidden />
            {flow.error}
          </p>
        )}
        <div className="lk-visit-window-day">
          {day ? <TimePicker group="bw" info={day} step={flow.rules.slotStepMin} duration={service?.durationMin ?? 30} value={slot?.start ?? ''} onChange={flow.chooseTime} nextFree={flow.nextFree} onJump={flow.chooseDay} /> : <NoSlots offset={flow.offset} onOffset={flow.goTo} />}
        </div>
        {/* a person instead of the calendar */}
        <p className="flex flex-wrap items-center gap-x-6 text-[17px]">
          {t('preferPhone')}
          <More href={telHref(settings.phone)} arrow={false}>
            {settings.phone}
          </More>
          {wa && <More href={`https://wa.me/${wa}`}>{t('whatsapp')}</More>}
        </p>
      </div>
      {slot && !asking && (
        <div className="lk-visit-window-go">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => {
              flow.chooseTime(slot.start);
              setAsking(true);
            }}
          >
            {tv('bookTime', { time: slot.label })}
          </Button>
        </div>
      )}
      {slot && day && service && (
        <div className="lk-visit-window-who">
          <button type="button" className="lk-visit-window-back" onClick={() => setAsking(false)}>
            <ArrowLeft aria-hidden />
            <span>{whenText(day, slot, now, lang)}</span>
          </button>
          <h3>{t('s4')}</h3>
          <DetailsForm group="bw" value={flow.details} onChange={flow.setDetails} askRx={service.id !== 'sv-marrja'} auto={flow.auto} error={flow.sendError} onSubmit={flow.submit} />
        </div>
      )}
    </div>
  );
}

function Done({ booking, service, onClose }: Booked & { onClose: () => void }) {
  const t = useDict(bk);
  const c = useConfirmation({ booking, service });
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  return (
    <div className="lk-visit-window-in" data-step="done">
      <Close onClose={onClose} />
      <div ref={head} tabIndex={-1} role="status" className="lk-visit-window-done outline-none">
        <h2 style={c.fit}>{c.title}</h2>
        <p className="lk-visit-ok-lead">
          <b>{c.thanks}</b> {c.text}
        </p>
        <p className="lk-visit-ok-lead">
          <b>{c.what}</b>
          <br />
          {c.place}
          {c.streetByPhone && ` · ${c.streetByPhone}`}
          <br />
          {c.state}
        </p>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <Button variant="primary" size="lg" onClick={c.addToCalendar} className="max-sm:w-full">
            {t('addCal')}
          </Button>
          {c.whatsapp && <More href={c.whatsapp}>{t('waConfirm')}</More>}
        </div>
        <div>
          <h3>{t('bringTitle').replace(/\*/g, '')}</h3>
          <ul>
            {c.bring.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <p className="lk-visit-ok-lead">
          {c.cancel}{' '}
          <a href={telHref(c.phone)} className="font-bold whitespace-nowrap underline underline-offset-4">
            {c.phone}
          </a>
        </p>
      </div>
    </div>
  );
}
