import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { useSearchParams } from 'react-router';
import { AlertCircle, CalendarClock, Clock, PhoneCall, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Accent, Badge, Img } from '@/components/ui/misc';
import { useDict, useL, useLang, lt } from '@/i18n';
import { useDb, type InquiryInput } from '@/store/db';
import { useSettings } from '@/store/hooks';
import type { Booking, Service } from '@/lib/types';
import { readRules, slotsForDay, type DaySlot } from '@/admin/components/appointments/rules';
import { dayKey } from '@/admin/components/appointments/dates';
import { Breadcrumbs } from '@/site/components/SectionHeading';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { MAX_OFFSET, WINDOW, bookable, dayInfo, daysFrom, firstFree, isFree, resolveService, tooLate, type Ctx } from '@/site/components/booking/availability';
import { bk } from '@/site/components/booking/dict';
import { StepCard, reveal, useNow } from '@/site/components/booking/parts';
import { DayNav, DayPicker, NoSlots, ServicePicker, TimePicker, midDay, shortDay } from '@/site/components/booking/Pickers';
import { DetailsForm, type DetailsValues } from '@/site/components/booking/DetailsForm';
import { PhoneCard, SummaryCard } from '@/site/components/booking/Summary';
import { Confirmation } from '@/site/components/booking/Confirmation';
import { notifyInquiry } from '@/lib/leads';
import { BACKEND } from '@/lib/backend/api';
import { loadPublic } from '@/lib/backend/data';
import { bookingErrorKey, isSlotRefusal, sendBooking, type BookingErrorKey } from '@/lib/backend/visitor';

/**
 * /rezervo — real slot booking: service → day → time → details. Availability comes from the CMS booking rules
 * (opening hours, holidays, notice, buffers, capacity) and the live calendar, so a slot can't be double-booked.
 * A booking creates the same records as the booking modal: an eye-exam inquiry (Kontakti) + a PENDING
 * appointment linked to it (Terminet) — CONFIRMED at once when manual confirmation is off in the booking rules.
 */
export default function BookingPage() {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState<{ booking: Booking; service: Service } | null>(null);
  if (done)
    return (
      <Confirmation
        booking={done.booking}
        service={done.service}
        onAnother={() => {
          setDone(null);
          setRound((r) => r + 1);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  return <BookingFlow key={round} onDone={setDone} />;
}

function BookingFlow({ onDone }: { onDone: (d: { booking: Booking; service: Service }) => void }) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  usePageTitle(t('pageTitle'));
  const services = useDb((s) => s.services);
  const bookings = useDb((s) => s.bookings);
  const staff = useDb((s) => s.staff);
  const settings = useSettings();
  const now = useNow();
  const rules = useMemo(() => readRules(settings, new Date(now)), [settings, now]);
  const auto = !rules.manualConfirm;
  const ctx = useMemo<Ctx>(() => ({ bookings, services, staff, rules, now }), [bookings, services, staff, rules, now]);
  const list = useMemo(() => services.filter(bookable), [services]);

  const [params, setParams] = useSearchParams();
  const param = params.get('sherbimi') ?? '';
  const [seenParam, setSeenParam] = useState(param);
  const [serviceId, setServiceId] = useState(() => resolveService(param, services)?.id ?? '');
  const [offset, setOffset] = useState(0);
  const [pickedDay, setPickedDay] = useState('');
  const [pickedTime, setPickedTime] = useState('');
  // the chosen time is gone: why (a new object for every loss, see the effect that leads there)
  const [lost, setLost] = useState<{ why: BookingErrorKey } | null>(null);
  // server-backed build: the server did not take the booking for a reason other than the time (shown at the details form)
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  const step2 = useRef<HTMLElement>(null);
  const step3 = useRef<HTMLElement>(null);
  const step4 = useRef<HTMLElement>(null);
  const notice = useRef<HTMLParagraphElement>(null);
  // the last key pressed in a list of choices ('' = finger or mouse), and when the chosen time was lost
  const pressed = useRef('');
  const lostAt = useRef(0);

  // A header / footer link to "/rezervo?sherbimi=…" while the page is open → follow it.
  if (param !== seenParam) {
    setSeenParam(param);
    const s = resolveService(param, services);
    if (s && s.id !== serviceId) {
      setServiceId(s.id);
      setOffset(0);
      setPickedDay('');
      setPickedTime('');
      setLost(null);
    }
  }

  const service = list.find((s) => s.id === serviceId);
  const days = useMemo(() => (service ? daysFrom(now, offset, WINDOW).map((d) => dayInfo(d, service, ctx)) : []), [service, now, offset, ctx]);
  const anyFree = days.some((d) => d.free > 0);
  const day = days.find((d) => d.key === pickedDay) ?? days.find((d) => d.free > 0);
  const slot = day?.slots.find((s) => s.start === pickedTime && isFree(s));
  const nextFree = day ? (days.find((d) => d.free > 0 && d.key > day.key) ?? days.find((d) => d.free > 0)) : undefined;
  const heroService = service ?? list.find((s) => s.id === 'sv-kontrolli') ?? list[0];
  const heroNext = useMemo(() => (heroService ? firstFree(heroService, ctx) : undefined), [heroService, ctx]);
  const hours = l(settings.hours).split(/\s*·\s*/)[0] || t('chipHours');

  /** For the lists of services and times: an arrow key chooses at once, so whoever goes through a list with it is not carried
   *  on to the next step (`lead`: the marked one is kept in view instead); finger, mouse, Space and Enter do lead there. */
  const keys = (next: RefObject<HTMLElement | null>) => ({
    onPointerDown: () => {
      pressed.current = '';
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (stillTyping()) lostAt.current = Date.now();
      else if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLInputElement).checked) reveal(next.current);
      pressed.current = e.key;
    },
  });
  const lead = (next: RefObject<HTMLElement | null>) => {
    if (pressed.current.startsWith('Arrow')) requestAnimationFrame(() => document.activeElement?.closest('label')?.scrollIntoView({ block: 'nearest' }));
    else reveal(next.current);
  };
  /** The keyboard has just been taken from the details to the times: what comes without a pause is still the visitor's text,
   *  and a space of it must not choose a time. */
  const stillTyping = () => Date.now() - lostAt.current < 1000;

  const chooseService = (id: string) => {
    setServiceId(id);
    setSeenParam(id);
    setOffset(0);
    setPickedDay('');
    setPickedTime('');
    setLost(null);
    setParams(
      (p) => {
        p.set('sherbimi', id);
        return p;
      },
      { replace: true, preventScrollReset: true },
    );
    lead(step2);
  };
  const chooseDay = (key: string) => {
    setPickedDay(key);
    setPickedTime('');
    setLost(null);
  };
  const page = (o: number) => {
    setOffset(o);
    setPickedDay('');
    setPickedTime('');
    setLost(null);
  };
  const chooseTime = (start: string) => {
    if (pressed.current && stillTyping()) return;
    // the day belongs to the time: if it fills up, the page does not go on to another one
    setPickedDay(dayKey(start));
    setPickedTime(start);
    setLost(null);
    lead(step4);
  };

  /** The chosen time is gone. The words stand at the times (a notice in the corner would cover the foot of the page on phones),
   *  the keyboard goes there, day and details stay, and nothing is chosen in its place. */
  const taken = (start: string, why: BookingErrorKey) => {
    setPickedDay(dayKey(start));
    setPickedTime('');
    setLost({ why });
  };
  useEffect(() => {
    if (!lost) return;
    let later = 0;
    const bring = () => {
      // a window lies over the page (booking window, bag, search): the keyboard belongs to it until it is closed
      if (document.querySelector('[aria-modal="true"]')) {
        later = window.setTimeout(bring, 200);
        return;
      }
      lostAt.current = Date.now();
      const first = step3.current?.querySelector<HTMLElement>('input[name="bk-time"]:not(:disabled)');
      (first ?? notice.current)?.focus({ preventScroll: true });
      reveal(notice.current?.closest('section') ?? step3.current);
    };
    bring();
    return () => clearTimeout(later);
  }, [lost]);
  /** Somebody else has it, or it can no longer be booked at all (too late for it, the day was closed, the service taken off) */
  const reason = (service: Service | undefined, s: DaySlot | undefined) => (!service ? 'srv_service' : s && !tooLate(s) ? 'takenError' : 'srv_time');

  // The chosen time went while the page was open: another tab, the shop's calendar fetched again, or the notice ran out.
  // (While a request is on its way its answer decides: a time that is gone then may be gone to this very visitor.)
  const gone = pickedTime && !slot && !sending ? pickedTime : '';
  useLayoutEffect(() => {
    if (gone) taken(gone, reason(service, day?.slots.find((s) => s.start === gone)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for every lost time
  }, [gone]);

  const submit = async (v: DetailsValues) => {
    if (!service || !slot) return false;
    setSending(true);
    try {
      return await send(v, service, slot);
    } finally {
      setSending(false);
    }
  };

  /** Re-checks the slot against the live calendar, then writes inquiry + booking. False: not booked. */
  const send = async (v: DetailsValues, service: Service, slot: DaySlot) => {
    const st = useDb.getState();
    const live = readRules(st.settings);
    const svc = st.services.find((s) => s.id === service.id);
    const fresh = svc
      ? slotsForDay(dayKey(slot.start), svc, '', { bookings: st.bookings, services: st.services, staff: st.staff, rules: live, web: true }).slots.find((s) => s.start === slot.start)
      : undefined;
    if (!svc || !fresh?.staffId || !isFree(fresh)) {
      taken(slot.start, reason(svc, fresh));
      return false;
    }
    const name = v.name.trim();
    const phone = v.phone.trim();
    const email = v.email.trim();
    const rxLine = v.rx ? `${t('rxNote')}: ${t(`rx_${v.rx}`)}` : '';
    const message = [rxLine, v.note.trim()].filter(Boolean).join('\n');
    const request: InquiryInput = {
      type: 'measurement',
      name,
      phone,
      ...(email ? { email } : {}),
      service: lt(svc.name, lang),
      message: message || '—',
      preferredDate: dayKey(fresh.start),
      ...(svc.id === 'sv-smart' ? { tags: ['smart-glasses'] } : {}),
    };
    const store = st.settings.locations?.find((x) => x.isDefault)?.id;
    if (BACKEND) {
      // The shop's server checks the slot against its own calendar and saves the request and the appointment
      // together — or neither.
      setSendError('');
      try {
        const r = await sendBooking(request, {
          serviceId: svc.id,
          staffId: fresh.staffId,
          start: fresh.start,
          location: svc.location ?? store ?? 'onsite',
          note: [t('note_web'), rxLine, v.note.trim()].filter(Boolean).join(' — '),
        });
        onDone({ booking: r.booking, service: svc });
        window.scrollTo({ top: 0 });
        return true;
      } catch (err) {
        const key = bookingErrorKey(err);
        if (isSlotRefusal(err)) {
          // this page's calendar is behind the shop's: fetch it again so the picker shows what is really free
          await loadPublic();
          taken(slot.start, key);
        } else {
          setSendError(t(key));
          toast.error(t(key));
        }
        return false;
      }
    }
    const inq = st.addInquiry(request);
    const res = st.addBooking({
      serviceId: svc.id,
      staffId: fresh.staffId,
      customerName: name,
      phone,
      ...(email ? { email } : {}),
      start: fresh.start,
      location: svc.location ?? store ?? 'onsite',
      inquiryId: inq.id,
      note: [t('note_web'), rxLine, v.note.trim()].filter(Boolean).join(' — '),
      status: live.manualConfirm ? 'pending' : 'confirmed',
    });
    if (!res.ok) {
      st.deleteInquiry(inq.id);
      taken(slot.start, 'takenError');
      return false;
    }
    // addBooking marks the inquiry scheduled + seen — a web request stays new/unseen in the inbox (as in MeasureForm);
    // with the visit confirmed at once nobody has to answer it: it is scheduled, only not seen yet.
    st.updateInquiry(inq.id, { ...(live.manualConfirm ? { status: 'new' as const } : {}), seen: false, scheduledAt: res.booking.start });
    notifyInquiry(inq, { booking: res.booking, topic: lt(svc.name, 'sq') }); // e-mail to the shop
    onDone({ booking: res.booking, service: svc });
    window.scrollTo({ top: 0 });
    return true;
  };

  const words = lost && (
    <p ref={notice} role="alert" tabIndex={-1} className="mb-4 flex items-start gap-2.5 rounded-xl bg-red-50 px-3.5 py-2.5 text-[13.5px] font-medium text-red-700 outline-none ring-1 ring-inset ring-red-600/15">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      {t(lost.why)}
    </p>
  );
  // (phones: without the pills all three facts take two short lines)
  const chip = 'inline-flex items-center gap-2 text-[13px] font-semibold text-ink sm:rounded-full sm:bg-white sm:px-3.5 sm:py-2 sm:ring-1 sm:ring-line';

  return (
    <>
      {/* Hero */}
      <section className="border-b border-line bg-paper">
        <div className="container-x grid items-center gap-10 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:pb-12 xl:grid-cols-[minmax(0,1fr)_460px]">
          <div className="min-w-0">
            <Breadcrumbs items={[{ label: t('crumb') }]} />
            <div className="eyebrow mb-3 mt-5 sm:mt-6">{t('eyebrow')}</div>
            <h1 className="display max-w-3xl text-[40px] leading-[1.04] text-ink sm:text-[56px]">
              <Accent text={t('title')} />
            </h1>
            <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted sm:text-[17px]">{t(auto ? 'leadAuto' : 'lead')}</p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2.5 sm:mt-7 sm:gap-2">
              <span className={chip}>
                <Clock className="h-3.5 w-3.5 text-brand-600" />
                {hours}
              </span>
              <span className={chip}>
                <PhoneCall className="h-3.5 w-3.5 text-brand-600" />
                {t(auto ? 'chipConfirmAuto' : 'chipConfirm')}
              </span>
              <span className={chip}>
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />
                {t('chipCancel', { h: rules.cancelNoticeHours })}
              </span>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="aspect-[3/2] overflow-hidden rounded-[24px] bg-sand">
              <Img src="/images/s/pershtatja.webp" eager alt="" className="h-full w-full object-cover" />
            </div>
            {heroService && heroNext && (
              <div className="absolute -bottom-5 -left-6 flex max-w-[320px] items-center gap-3.5 rounded-2xl bg-white p-3.5 pr-6 shadow-float ring-1 ring-line">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sand text-ink">
                  <CalendarClock className="h-[22px] w-[22px]" strokeWidth={1.7} />
                </span>
                <span className="min-w-0">
                  <span className="meta block">{t('heroNext')}</span>
                  <span className="mt-0.5 block text-[16px] font-bold leading-snug text-ink">
                    {shortDay(heroNext.start, now, lang, t)} · {heroNext.label}
                  </span>
                  <span className="block truncate text-[13px] text-muted">{l(heroService.name)}</span>
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Flow */}
      <div className="container-x grid grid-cols-1 items-start gap-3 pt-6 sm:gap-5 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:gap-8">
        <div className="min-w-0 space-y-3 sm:space-y-4">
          <StepCard n={1} title={t('s1')} hint={t('s1Hint')} done={!!service}>
            {/* (taken off by the shop while the visitor was here) */}
            {!service && words}
            <ServicePicker services={list} value={serviceId} onChange={chooseService} ctx={ctx} keys={keys(step2)} />
          </StepCard>

          <StepCard
            ref={step2}
            n={2}
            title={t('s2')}
            hint={t('s2Hint')}
            done={!!service && !!day && anyFree}
            locked={!service && t('lockedService')}
            aside={service && <DayNav days={days} offset={offset} maxOffset={MAX_OFFSET} onOffset={page} />}
          >
            {/* (the times are closed when it was the last free one of these two weeks) */}
            {service && !anyFree && words}
            {service && (anyFree ? <DayPicker days={days} value={day?.key ?? ''} onChange={chooseDay} now={now} /> : <NoSlots canNext={offset < MAX_OFFSET} onNext={() => page(offset + WINDOW)} />)}
          </StepCard>

          <StepCard
            ref={step3}
            n={3}
            title={t('s3')}
            hint={day ? t('slotsFor', { day: midDay(day.date, lang) }) : t('s3Hint')}
            done={!!slot}
            locked={(!service || !day || !anyFree) && (service ? t('lockedDay') : t('lockedService'))}
            aside={day && day.free > 0 && <Badge tone="green">{day.free === 1 ? t('freeOne') : t('freeN', { n: day.free })}</Badge>}
          >
            {anyFree && words}
            {day && <TimePicker info={day} value={slot?.start ?? ''} onChange={chooseTime} nextFree={nextFree && nextFree.key !== day.key ? nextFree : undefined} onJump={chooseDay} keys={keys(step4)} />}
          </StepCard>

          <StepCard ref={step4} n={4} title={t('s4')} hint={t(auto ? 's4HintAuto' : 's4Hint')} locked={!slot && (service ? t('lockedTime') : t('lockedService'))}>
            <DetailsForm askRx={serviceId !== 'sv-marrja'} auto={auto} summary={<SummaryCard compact service={service} day={day?.date} start={slot?.start} />} error={sendError} onSubmit={submit} />
          </StepCard>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[100px]">
          <div className="hidden lg:block">
            <SummaryCard service={service} day={service ? day?.date : undefined} start={slot?.start} />
          </div>
          <PhoneCard />
        </aside>
      </div>
    </>
  );
}
