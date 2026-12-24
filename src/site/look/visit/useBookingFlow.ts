// Booking a visit: which service, day and time are chosen, what is free, and the sending. The page /rezervo and the booking
// window both stand on it. Availability comes from the CMS booking rules (opening hours, holidays, notice, buffers, capacity)
// and the live calendar, so a time can't be given away twice. A time the visitor has chosen (or begun to give details for) is
// theirs: when somebody else gets it first they are told, and nothing is chosen in its place.
// A booking creates the same records as before: an inquiry (Kontakti) and a PENDING appointment linked to it (Terminet), or a
// CONFIRMED one when manual confirmation is off in the booking rules.
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useDict, useLang, lt } from '@/i18n';
import { useDb, type InquiryInput } from '@/store/db';
import { useSettings } from '@/store/hooks';
import type { Booking, Service } from '@/lib/types';
import { readRules, slotsForDay, type DaySlot } from '@/admin/components/appointments/rules';
import { addDays, dayKey, parseDay, startOfDay } from '@/admin/components/appointments/dates';
import { bookable, dayInfo, daysFrom, firstFree, isFree, resolveService, type Ctx } from '@/site/components/booking/availability';
import { bk } from '@/site/components/booking/dict';
import type { DetailsValues } from '@/site/components/booking/DetailsForm';
import { notifyInquiry } from '@/lib/leads';
import { BACKEND } from '@/lib/backend/api';
import { loadPublic } from '@/lib/backend/data';
import { bookingErrorKey, isSlotRefusal, sendBooking } from '@/lib/backend/visitor';
import { useNow } from '@/site/look/time';

/** Days shown at a time, and how far ahead the visitor may go. */
export const WINDOW = 14;
export const MAX_OFFSET = 42;

export const NO_DETAILS: DetailsValues = { name: '', phone: '', email: '', rx: '', note: '' };

export type Booked = { booking: Booking; service: Service };

/** `wanted`: a service id, or one of the names links use ("exam", "smart"); without one the eye exam is chosen. */
export function useBookingFlow(wanted: string, { onDone, onTaken }: { onDone: (d: Booked) => void; onTaken?: () => void }) {
  const t = useDict(bk);
  const lang = useLang();
  const services = useDb((s) => s.services);
  const bookings = useDb((s) => s.bookings);
  const staff = useDb((s) => s.staff);
  const settings = useSettings();
  const now = useNow();
  const rules = useMemo(() => readRules(settings, new Date(now)), [settings, now]);
  const ctx = useMemo<Ctx>(() => ({ bookings, services, staff, rules, now }), [bookings, services, staff, rules, now]);
  const list = useMemo(() => services.filter(bookable), [services]);

  const pick = (param: string) => {
    const s = resolveService(param, list) ?? resolveService('exam', list) ?? list[0];
    return s?.id ?? '';
  };
  /** The two weeks that hold the first free time of a service */
  const startOf = (id: string) => {
    const s = list.find((x) => x.id === id);
    const slot = s && firstFree(s, ctx, MAX_OFFSET + WINDOW);
    if (!slot) return 0;
    const days = Math.round((parseDay(dayKey(slot.start)).getTime() - startOfDay(now).getTime()) / 86_400_000);
    return Math.min(MAX_OFFSET, Math.floor(days / WINDOW) * WINDOW);
  };
  const [state, setState] = useState(() => {
    const serviceId = pick(wanted);
    // `lost`: the chosen time went to somebody else; no other one is chosen until the visitor does it
    return { wanted, serviceId, offset: startOf(serviceId), day: '', time: '', lost: false };
  });
  const [details, keepDetails] = useState<DetailsValues>(NO_DETAILS);
  const [sending, setSending] = useState(false);
  // why the chosen time could not be booked, shown at the ruler; and why the server did not take the request, at the form
  const [error, setError] = useState('');
  const [sendError, setSendError] = useState('');

  const choose = (serviceId: string, from = state.wanted) => {
    setState({ wanted: from, serviceId, offset: startOf(serviceId), day: '', time: '', lost: false });
    setError('');
  };
  // a link to another service while the page is open
  if (state.wanted !== wanted) {
    const s = resolveService(wanted, list);
    if (s && s.id !== state.serviceId) choose(s.id, wanted);
    else setState({ ...state, wanted });
  }

  const service = list.find((s) => s.id === state.serviceId) ?? list[0];
  const days = useMemo(() => (service ? daysFrom(now, state.offset, WINDOW).map((d) => dayInfo(d, service, ctx)) : []), [service, now, state.offset, ctx]);
  // chosen without asking: the first day with a free time, and on every day its first free time
  const day = days.find((d) => d.key === state.day) ?? days.find((d) => d.free > 0);
  const kept = state.time ? day?.slots.find((s) => s.start === state.time && isFree(s)) : undefined;
  const slot = state.time || state.lost ? kept : day?.slots.find(isFree);

  const chooseDay = useCallback((key: string) => {
    setState((s) => ({ ...s, day: key, time: '', lost: false }));
    setError('');
  }, []);
  const chooseTime = useCallback((start: string) => {
    setState((s) => ({ ...s, day: dayKey(start), time: start, lost: false }));
    setError('');
  }, []);
  const goTo = useCallback((offset: number) => {
    setState((s) => ({ ...s, offset, day: '', time: '', lost: false }));
    setError('');
  }, []);
  /** What is typed belongs to the time that stands above it: from the first letter on that time is the chosen one. */
  const setDetails = (v: DetailsValues) => {
    keepDetails(v);
    if (slot && !state.time) setState((s) => (s.time || s.lost ? s : { ...s, day: dayKey(slot.start), time: slot.start }));
  };

  /** The words stand at the times, where `onTaken` brings the visitor. No notice in the corner besides: on a phone it would lie
   *  over those very times. */
  const taken = (start: string, message = t('takenError')) => {
    setState((s) => ({ ...s, day: dayKey(start), time: '', lost: true }));
    setError(message);
    onTaken?.();
  };

  // the chosen time is gone while the page is open: another tab, the shop's calendar fetched again, or the notice ran out.
  // (While a request is on its way its answer decides: a time that is gone then may be gone to this very visitor.)
  const gone = state.time && !kept && !sending ? state.time : '';
  useLayoutEffect(() => {
    if (!gone) return;
    const there = day?.slots.some((s) => s.start === gone);
    taken(gone, t(there ? 'takenError' : 'srv_time'));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for every lost time
  }, [gone]);

  /** Checks the time once more against the live calendar, then writes request and appointment. False: not booked. */
  const submit = async (v: DetailsValues) => {
    if (!service || !slot) return false;
    setSending(true);
    try {
      return await send(v, service, slot);
    } finally {
      setSending(false);
    }
  };
  const send = async (v: DetailsValues, service: Service, slot: DaySlot) => {
    const st = useDb.getState();
    const live = readRules(st.settings);
    const svc = st.services.find((s) => s.id === service.id);
    const fresh = svc
      ? slotsForDay(dayKey(slot.start), svc, '', { bookings: st.bookings, services: st.services, staff: st.staff, rules: live, web: true }).slots.find((s) => s.start === slot.start && isFree(s))
      : undefined;
    if (!svc || !fresh?.staffId) {
      taken(slot.start);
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
        return true;
      } catch (err) {
        const text = t(bookingErrorKey(err));
        if (isSlotRefusal(err)) {
          // this page's calendar is behind the shop's: fetch it again so the picker shows what is really free
          await loadPublic();
          taken(slot.start, text);
        } else {
          setSendError(text);
          toast.error(text);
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
      taken(slot.start);
      return false;
    }
    // addBooking marks the inquiry scheduled + seen — a web request stays new/unseen in the inbox (as in MeasureForm);
    // with the visit confirmed at once nobody has to answer it: it is scheduled, only not seen yet.
    st.updateInquiry(inq.id, { ...(live.manualConfirm ? { status: 'new' as const } : {}), seen: false, scheduledAt: res.booking.start });
    notifyInquiry(inq, { booking: res.booking, topic: lt(svc.name, 'sq') }); // e-mail to the shop
    onDone({ booking: res.booking, service: svc });
    return true;
  };

  /** The next day after the chosen one that still has a free time, for a day without one */
  const nextFree = day && !day.free ? (days.find((d) => d.free > 0 && d.key > day.key) ?? days.find((d) => d.free > 0)) : undefined;

  return {
    now,
    list,
    service,
    chooseService: (id: string) => choose(id),
    days,
    offset: state.offset,
    goTo,
    day,
    chooseDay,
    slot,
    chooseTime,
    nextFree,
    /** The day of tomorrow, for the short names of the days */
    tomorrow: dayKey(addDays(startOfDay(now), 1)),
    rules,
    /** The chosen time is confirmed at once (manual confirmation is off in the booking rules) */
    auto: !rules.manualConfirm,
    details,
    setDetails,
    error,
    sendError,
    submit,
  };
}

export type BookingFlow = ReturnType<typeof useBookingFlow>;
