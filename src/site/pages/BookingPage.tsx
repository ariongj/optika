import { useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useDict, useLang } from '@/i18n';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { bk } from '@/site/components/booking/dict';
import { DayPicker, NoSlots, ServicePicker, TimePicker } from '@/site/components/booking/Pickers';
import { DetailsForm } from '@/site/components/booking/DetailsForm';
import { Facts, What, When } from '@/site/components/booking/Summary';
import { Confirmation } from '@/site/components/booking/Confirmation';
import { useDock } from '@/site/look/dock';
import { useGround } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { cap, reveal } from '@/site/look/time';
import { dayWord } from '@/site/look/visit/days';
import { Sheet } from '@/site/look/visit/Sheet';
import { VISIT } from '@/site/look/visit/texts';
import { useBookingFlow, type Booked } from '@/site/look/visit/useBookingFlow';
import '@/site/look/visit/ruler.css';

/**
 * /rezervo: the headline is the appointment. The first free time of the service (the one in the address, else the eye exam)
 * is chosen from the start; day and time are changed below it, on round days and on a ruler. The gold button opens the
 * details; nothing is booked before those are sent.
 */
export default function BookingPage() {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState<Booked | null>(null);
  if (done)
    return (
      <Confirmation
        booking={done.booking}
        service={done.service}
        onAnother={() => {
          setDone(null);
          setRound((r) => r + 1);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
      />
    );
  return (
    <BookingFlow
      key={round}
      onDone={(d) => {
        setDone(d);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }}
    />
  );
}

function BookingFlow({ onDone }: { onDone: (d: Booked) => void }) {
  const t = useDict(bk);
  const tv = useDict(VISIT);
  const lang = useLang();
  usePageTitle(t('pageTitle'));
  useGround('light');
  const [params, setParams] = useSearchParams();
  const ruler = useRef<HTMLDivElement>(null);
  const [listed, setListed] = useState(false);
  const [asking, setAsking] = useState(false);
  const flow = useBookingFlow(params.get('sherbimi') ?? '', {
    onDone,
    onTaken: () => {
      setAsking(false);
      reveal(ruler.current);
    },
  });
  const { service, day, slot, now } = flow;

  const chooseService = (id: string) => {
    flow.chooseService(id);
    setListed(false);
    setParams(
      (p) => {
        p.set('sherbimi', id);
        return p;
      },
      { replace: true, preventScrollReset: true },
    );
  };
  // the details are for this time: it stays the chosen one, even if an earlier one comes free meanwhile
  const ask = () => {
    if (!slot) return;
    flow.chooseTime(slot.start);
    setAsking(true);
  };
  const label = slot ? tv('bookTime', { time: slot.label }) : tv('pickTime');
  useDock(asking ? null : { label, disabled: !slot, onClick: ask });

  // the words of the chosen time change under the finger; a screen reader hears them from the button itself
  const top = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (listed) top.current?.querySelector<HTMLElement>('input[name=bk-service]:checked')?.focus({ preventScroll: true });
  }, [listed]);

  return (
    <>
      <section data-ground="white" className="lk-ground lk-visit-book">
        <div ref={top} className="lk-wrap lk-visit-book-top">
          <When day={slot ? day : undefined} slot={slot} now={now} />
          {service && (
            <What service={service} day={slot ? day : undefined}>
              <button type="button" className="lk-more" aria-expanded={listed} aria-controls="bk-services" aria-label={tv('otherServiceAria')} onClick={() => setListed((o) => !o)}>
                <span>{tv('otherService')}</span>
                <ChevronDown aria-hidden />
              </button>
            </What>
          )}
          {listed && <ServicePicker id="bk-services" services={flow.list} value={service?.id ?? ''} onChange={chooseService} />}
          <DayPicker days={flow.days} value={day?.key ?? ''} onChange={flow.chooseDay} now={now} offset={flow.offset} onOffset={flow.goTo} />
        </div>
        <div ref={ruler} className="lk-visit-book-day scroll-mt-(--head)">
          <div className="lk-wrap">
            {flow.error && (
              <p role="alert" className="lk-visit-taken lg:pt-6">
                <CircleAlert aria-hidden />
                {flow.error}
              </p>
            )}
            {day ? (
              <TimePicker flat info={day} step={flow.rules.slotStepMin} duration={service?.durationMin ?? 30} value={slot?.start ?? ''} onChange={flow.chooseTime} nextFree={flow.nextFree} onJump={flow.chooseDay} />
            ) : (
              <NoSlots offset={flow.offset} onOffset={flow.goTo} className="lg:py-12" />
            )}
            {slot && (
              <div className="lk-visit-book-go">
                <p>{t(flow.auto ? 'pendingNoteAuto' : 'pendingNote')}</p>
                <Button variant="primary" size="lg" onClick={ask}>
                  {label}
                </Button>
              </div>
            )}
          </div>
        </div>
        <div className="lk-wrap pb-3 pt-3 lg:pb-10 lg:pt-14">
          <Facts service={service} auto={flow.auto} cancelHours={flow.rules.cancelNoticeHours} />
          <Crumbs items={[{ label: t('crumb') }]} className="pt-3 lg:pt-6" />
        </div>
      </section>

      <Sheet open={asking} onClose={() => setAsking(false)} title={slot && day ? `${cap(dayWord(day.date, now, lang))}, ${slot.label}` : t('s4')}>
        {service && day && (
          <div className="mb-8">
            <What service={service} day={day} />
          </div>
        )}
        <DetailsForm value={flow.details} onChange={flow.setDetails} askRx={service?.id !== 'sv-marrja'} auto={flow.auto} error={flow.sendError} onSubmit={flow.submit} />
      </Sheet>
    </>
  );
}
