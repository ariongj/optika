import { useEffect, useMemo, useState, type RefObject } from 'react';
import { CalendarClock, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { defineDict, lt, useDict, useLang } from '@/i18n';
import { notifyInquiry } from '@/lib/leads';
import { site } from '@/i18n/site';
import { useDb, type InquiryInput } from '@/store/db';
import { useSettings } from '@/store/hooks';
import { allCities } from '@/lib/pricing';
import type { InquiryType, Service } from '@/lib/types';
import { cn } from '@/lib/utils';
import { dayKey, longDate, timeRange } from '@/admin/components/appointments/dates';
import { EMAIL_RE } from '@/lib/format';
import { SuccessCheck } from '@/site/components/checkout/Celebrate';
import { useFormFocus } from '@/site/components/useFormFocus';
import { readRules, webSlot, windowFor } from '@/admin/components/appointments/rules';
import { BACKEND } from '@/lib/backend/api';
import { loadPublic } from '@/lib/backend/data';
import { formErrorKey, isSlotRefusal, sendBooking, sendInquiry, visitorErrors } from '@/lib/backend/visitor';

/** Form copy that is specific to the optician (the shared field labels live in `site`). */
const F = defineDict({
  me: {
    slot: 'Okvirni termin: {when}',
    slotHint: 'Termin čeka potvrdu — potvrdićemo ga telefonom.',
    sv_exam: 'Pregled vida',
    sv_fitting: 'Prilagođavanje i merenje PD',
    sv_contacts: 'Kontaktna sočiva',
    sv_repair: 'Popravka i podešavanje',
    sv_clinic: 'Konsultacija u Klinici Miftari',
    sv_other: 'Drugo',
    datePast: 'Izaberite dan od danas pa nadalje',
    dayClosed: 'Optika ne radi ovog dana.',
    dayFull: 'Za ovaj dan više nema slobodnih termina.',
    dayOther: 'Izaberite drugi dan ili nam pošaljite zahtev — pozvaćemo vas.',
    noSlot: 'Za dan koji ste izabrali nismo rezervisali termin — dogovorićemo ga zajedno telefonom.',
    rx: 'Imate li recept?',
    rx_yes: 'Imam recept',
    rx_no: 'Još nemam recept',
    rx_note: 'Recept',
    otherCity: 'Drugi grad / van Kosova',
    company: 'Optika / firma',
    companyPh: 'Naziv vaše optike',
    ph_contact: 'Npr. pitanje o okviru, porudžbini ili radnom vremenu',
    ph_quote: 'Npr. 20 pari progresivnih sočiva 1.6 sa antirefleksom, isporuka u Prištinu',
    ph_quoteProduct: 'Upišite dioptriju (SPH / CYL / AX) ili nam recept donesite u optiku',
    successExam: 'Zahtev je primljen. Javićemo vam se na {phone} da potvrdimo termin.',
  },
  sq: {
    slot: 'Termin i përkohshëm: {when}',
    slotHint: 'Termini është në pritje — do ta konfirmojmë me telefon.',
    sv_exam: 'Kontroll i syve',
    sv_fitting: 'Përshtatje & matje PD',
    sv_contacts: 'Lente kontakti',
    sv_repair: 'Riparim & rregullim',
    sv_clinic: 'Konsultë në Klinikën Miftari',
    sv_other: 'Tjetër',
    datePast: 'Zgjidhni një ditë nga sot e tutje',
    dayClosed: 'Optika nuk punon këtë ditë.',
    dayFull: 'Për këtë ditë nuk ka më orare të lira.',
    dayOther: 'Zgjidhni një ditë tjetër ose na e dërgoni kërkesën — ju telefonojmë.',
    noSlot: 'Për ditën që zgjodhët nuk kemi rezervuar orar — do ta caktojmë bashkë me telefon.',
    rx: 'Keni recetë?',
    rx_yes: 'Kam recetë',
    rx_no: 'Nuk kam ende recetë',
    rx_note: 'Receta',
    otherCity: 'Qytet tjetër / jashtë Kosovës',
    company: 'Optika / kompania',
    companyPh: 'Emri i optikës suaj',
    ph_contact: 'P.sh. pyetje për një kornizë, porosinë ose orarin',
    ph_quote: 'P.sh. 20 palë lente progresive 1.6 me antirefleks, dërgesë në Prishtinë',
    ph_quoteProduct: 'Shkruani dioptrinë (SPH / CYL / AX) ose sillni recetën në optikë',
    successExam: 'Kërkesa u pranua. Do t’ju telefonojmë në {phone} për ta konfirmuar terminin.',
  },
  en: {
    slot: 'Provisional slot: {when}',
    slotHint: 'Pending — we will confirm it by phone.',
    sv_exam: 'Eye exam',
    sv_fitting: 'Fitting & PD measurement',
    sv_contacts: 'Contact lenses',
    sv_repair: 'Repair & adjustment',
    sv_clinic: 'Klinika Miftari consultation',
    sv_other: 'Other',
    datePast: 'Choose a day from today on',
    dayClosed: 'The store is closed on this day.',
    dayFull: 'There are no free times left on this day.',
    dayOther: 'Choose another day or send us the request anyway — we’ll call you.',
    noSlot: 'We haven’t reserved a time on the day you chose — we’ll arrange it with you by phone.',
    rx: 'Do you have a prescription?',
    rx_yes: 'I have a prescription',
    rx_no: 'I don’t have one yet',
    rx_note: 'Prescription',
    otherCity: 'Another town / outside Kosovo',
    company: 'Optician / company',
    companyPh: 'Your practice name',
    ph_contact: 'E.g. a question about a frame, your order or opening hours',
    ph_quote: 'E.g. 20 pairs of 1.6 progressive lenses with anti-reflective coating, delivered to Prishtina',
    ph_quoteProduct: 'Enter your prescription (SPH / CYL / AX) or bring it to the store',
    successExam: 'Request received. We’ll call you on {phone} to confirm your appointment.',
  },
});

/** Services offered in the booking form, stored on the inquiry in the shopper's language. */
export const SERVICE_KEYS = ['exam', 'fitting', 'contacts', 'repair', 'clinic', 'other'] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];
const isServiceKey = (v: string): v is ServiceKey => (SERVICE_KEYS as readonly string[]).includes(v);

/** Calendar service a web booking lands on, matched by name so it survives CMS renames. */
const SERVICE_MATCH: Partial<Record<ServiceKey, RegExp>> = {
  exam: /kontroll|exam|pregled/i,
  fitting: /përshtat|fitting|prilago/i,
  contacts: /lente kontakti|contact lens|kontaktn/i,
  repair: /riparim|repair|popravk/i,
  clinic: /klinik|clinic/i,
};

function pickService(services: Service[], key: ServiceKey | ''): Service | undefined {
  const byName = (re?: RegExp) => (re ? services.find((s) => re.test(`${s.name.sq} ${s.name.en} ${s.name.me}`)) : undefined);
  const specific = key && key !== 'exam' ? byName(SERVICE_MATCH[key]) : undefined;
  return specific ?? services.find((s) => s.id === 'sv-kontrolli') ?? byName(SERVICE_MATCH.exam) ?? services[0];
}

/** What a visitor has typed and not sent yet, kept by the page while the window with the form is closed (see `draft`). */
export interface MeasureDraft {
  name: string;
  phone: string;
  email: string;
  city: string;
  company: string;
  /** Chosen in the form; '' when it is still the one the form was opened with */
  service: string;
  rx: '' | 'yes' | 'no';
  date: string;
  /** The visitor's own words; '' when it is still the suggested message */
  message: string;
}

/**
 * Lead form: eye-exam booking (`measurement`), contact message (`contact`) and price / B2B lens requests
 * (`quote`). Submissions land in the CMS inbox instantly; a booking with a preferred day also reserves a
 * pending calendar slot.
 */
export function MeasureForm({
  type = 'measurement',
  productId,
  defaultService,
  fallbackService,
  defaultMessage,
  b2b = false,
  tags,
  hideService,
  compact,
  className,
  draft,
  onService,
  onDone,
}: {
  type?: InquiryType;
  productId?: string;
  /** A service key ("exam", "clinic"…) or free text */
  defaultService?: string;
  /** Marked when nobody has named a service: neither the button that opened the form nor the visitor earlier (`draft`) */
  fallbackService?: string;
  /** Suggested message; when it changes (another topic, another model) it replaces the old one, never the visitor's own words */
  defaultMessage?: string;
  /** Optical Lab partner request: shows the company field and a lab-order placeholder */
  b2b?: boolean;
  /** Inbox tags for the CMS (e.g. ["smart-glasses"]) */
  tags?: string[];
  /** A page about one service: no choice of another one, `defaultService` goes with the request all the same */
  hideService?: boolean;
  /** For a window: the message field is one line lower */
  compact?: boolean;
  className?: string;
  /** For a form in a window: `useRef<MeasureDraft>(null)` of the page or component that stays while the window closes. The
   *  form starts from it, writes back what is typed and empties it once the request is sent. In memory only: personal data. */
  draft?: RefObject<MeasureDraft | null>;
  /** The visitor chose another service ('' = none) */
  onService?: (service: string) => void;
  onDone?: () => void;
}) {
  const t = useDict(site);
  const f = useDict(F);
  const settings = useSettings();
  const addInquiry = useDb((s) => s.addInquiry);
  const lang = useLang();
  const ownService = defaultService ?? fallbackService ?? '';
  const blank: MeasureDraft = { name: '', phone: '', email: '', city: '', company: '', service: ownService, rx: '', date: '', message: defaultMessage ?? '' };
  const [form, setForm] = useState(() => {
    const kept = draft?.current;
    // the button that opened the form decides the service; the one chosen earlier counts when it names none
    return kept ? { ...kept, service: defaultService || kept.service || ownService, message: kept.message || blank.message } : blank;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tries, setTries] = useState(0);
  const [sent, setSent] = useState<{ name: string; phone: string; day?: string; slot?: { start: string; durationMin: number } } | null>(null);
  const [busy, setBusy] = useState(false);
  const focus = useFormFocus(tries, sent);
  const suggested = defaultMessage ?? '';
  const [seen, setSeen] = useState({ text: suggested, lang });
  if (seen.text !== suggested) {
    setSeen({ text: suggested, lang });
    // after a request was sent, another topic or model starts a new one (another language does not)
    const again = !!sent && seen.lang === lang;
    if (again) setSent(null);
    if (again || !form.message.trim() || form.message === seen.text) setForm({ ...form, message: suggested });
  }
  useEffect(() => {
    if (draft && !sent) draft.current = { ...form, service: form.service === ownService ? '' : form.service, message: form.message === suggested ? '' : form.message };
  }, [draft, form, sent, ownService, suggested]);
  // server-backed build: why the request could not be sent (shown above the button until the next attempt)
  const tv = useDict(visitorErrors);
  const [sendError, setSendError] = useState('');
  const set = (k: 'name' | 'phone' | 'email' | 'city' | 'company' | 'date' | 'message') => (e: { target: { value: string } }) => {
    setForm((x) => ({ ...x, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: '' }));
  };
  // today on the shop's calendar (toISOString is UTC: before 01:00 it still said yesterday)
  const today = dayKey(Date.now());
  const exam = type === 'measurement';
  const serviceLabel = (v: string) => (isServiceKey(v) ? f(`sv_${v}`) : v);
  const chooseService = (service: string) => {
    setForm((x) => ({ ...x, service }));
    onService?.(service);
  };
  // A day without a free time is said as soon as it is chosen: the request can still go in, but nothing is reserved for it.
  const services = useDb((s) => s.services);
  const bookings = useDb((s) => s.bookings);
  const staff = useDb((s) => s.staff);
  const dayWord = useMemo(() => {
    const service = exam && form.date >= today ? pickService(services, isServiceKey(form.service) ? form.service : '') : undefined;
    if (!service) return '';
    const rules = readRules(settings);
    if (webSlot(form.date, service, { bookings, services, staff, rules })) return '';
    return windowFor(rules, form.date).open ? 'dayFull' : 'dayClosed';
  }, [exam, form.date, form.service, today, services, bookings, staff, settings]);
  const placeholder = exam ? t('f_messagePh') : type === 'contact' ? f('ph_contact') : b2b || !productId ? f('ph_quote') : f('ph_quoteProduct');
  const cities = allCities(settings);

  /**
   * A booking with a preferred day also books a PENDING appointment (the first free slot that day) linked
   * to the inquiry — pending whatever the booking rules say: the visitor chose the day, not the time.
   * Closed / full day → no booking; the team schedules it by hand.
   */
  const bookSlot = (inquiryId: string, day: string, note: string) => {
    const st = useDb.getState();
    const service = pickService(st.services, isServiceKey(form.service) ? form.service : '');
    if (!service) return undefined;
    const slot = webSlot(day, service, { bookings: st.bookings, services: st.services, staff: st.staff, rules: readRules(st.settings) });
    if (!slot?.staffId) return undefined;
    const store = st.settings.locations?.find((x) => x.isDefault)?.id;
    const res = st.addBooking({
      serviceId: service.id,
      staffId: slot.staffId,
      customerName: form.name.trim(),
      phone: form.phone.trim(),
      ...(form.email.trim() ? { email: form.email.trim() } : {}),
      ...(form.city ? { city: form.city } : {}),
      start: slot.start,
      location: service.location ?? store ?? 'onsite',
      inquiryId,
      note: note || undefined,
      status: 'pending',
    });
    if (!res.ok) return undefined;
    // addBooking marks the inquiry as scheduled + seen — a web request must stay new/unseen in the inbox.
    st.updateInquiry(inquiryId, { status: 'new', seen: false, scheduledAt: res.booking.start });
    return { start: res.booking.start, durationMin: res.booking.durationMin };
  };

  /** Server-backed build: the first free slot on the preferred day by this page's calendar (the server checks it again). */
  const planSlot = (day: string) => {
    const st = useDb.getState();
    const service = pickService(st.services, isServiceKey(form.service) ? form.service : '');
    const slot = service ? webSlot(day, service, { bookings: st.bookings, services: st.services, staff: st.staff, rules: readRules(st.settings) }) : undefined;
    if (!service || !slot?.staffId) return undefined;
    const store = st.settings.locations?.find((x) => x.isDefault)?.id;
    return { serviceId: service.id, staffId: slot.staffId, start: slot.start, location: service.location ?? store ?? 'onsite', hold: true };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // one request at a time (Enter in a field while the first is still on its way)
    if (BACKEND && busy) return;
    const err: Record<string, string> = {};
    if (!form.name.trim()) err.name = t('f_required');
    if (!form.phone.trim()) err.phone = t('f_required');
    else if (form.phone.replace(/\D/g, '').length < 8) err.phone = t('f_invalidPhone');
    // optional, but a mistyped address would make the reply bounce
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) err.email = t('f_invalidEmail');
    // (typed by hand: the field's own calendar starts today)
    if (exam && form.date && form.date < dayKey(Date.now())) err.date = f('datePast');
    if (type === 'contact' && !form.message.trim()) err.message = t('f_required');
    setErrors(err);
    setTries((n) => n + 1);
    if (Object.keys(err).length) return;
    setBusy(true);
    // the demo imitates the wait for a server; the server-backed build has a real one
    if (!BACKEND) await new Promise((r) => setTimeout(r, 650));
    const service = form.service ? serviceLabel(form.service) : '';
    // The prescription answer has no field of its own on the inquiry — it travels in the message.
    const rx = exam && form.rx ? `${f('rx_note')}: ${f(form.rx === 'yes' ? 'rx_yes' : 'rx_no')}` : '';
    const message = [rx, form.message.trim()].filter(Boolean).join('\n');
    const request: InquiryInput = {
      type,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      city: form.city || undefined,
      company: form.company.trim() || undefined,
      service: service || undefined,
      productId,
      message: message || '—',
      preferredDate: form.date || undefined,
      ...(tags?.length ? { tags } : {}),
    };
    if (BACKEND) {
      // The request goes to the shop's server. Success is only shown once the server has saved it.
      setSendError('');
      try {
        const plan = exam && form.date ? planSlot(form.date) : undefined;
        let booked: { start: string; durationMin: number } | undefined;
        if (plan) {
          try {
            const r = await sendBooking(request, { ...plan, note: [service, message].filter(Boolean).join(' — ') || undefined, ...(form.city ? { city: form.city } : {}) });
            booked = { start: r.booking.start, durationMin: r.booking.durationMin };
          } catch (e2) {
            // the slot went meanwhile: the request still goes in without one and the team schedules it by hand
            // (what a full or closed day does) — the calendar on this page is fetched again
            if (!isSlotRefusal(e2)) throw e2;
            void loadPublic();
            await sendInquiry(request);
          }
        } else await sendInquiry(request);
        if (draft) draft.current = null;
        setSent({ name: form.name.trim().split(' ')[0], phone: form.phone.trim(), day: request.preferredDate, slot: booked });
        onDone?.();
      } catch (e1) {
        const key = formErrorKey(e1);
        if (key === 'sv_name') setErrors({ name: t('f_required') });
        else if (key === 'sv_phone') setErrors({ phone: t('f_invalidPhone') });
        else if (key === 'sv_email') setErrors({ email: t('f_invalidEmail') });
        else setSendError(tv(key));
        setTries((n) => n + 1);
      } finally {
        setBusy(false);
      }
      return;
    }
    const inq = addInquiry(request);
    const slot = exam && form.date ? bookSlot(inq.id, form.date, [service, message].filter(Boolean).join(' — ')) : undefined;
    const product = productId ? useDb.getState().products.find((x) => x.id === productId) : undefined;
    notifyInquiry(inq, { booking: slot, product: product ? lt(product.name, 'sq') : undefined }); // e-mail to the shop
    setBusy(false);
    if (draft) draft.current = null;
    setSent({ name: form.name.trim().split(' ')[0], phone: form.phone.trim(), day: request.preferredDate, slot });
    onDone?.();
  };

  const chip = (on: boolean) =>
    cn('rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-[5px] pointer-coarse:after:content-[""]', on ? 'border-ink bg-ink text-paper' : 'border-line bg-white text-ink-soft hover:border-ink/30');

  if (sent) {
    return (
      <div ref={focus.card} tabIndex={-1} role="status" className={cn('flex flex-col items-center justify-center rounded-3xl bg-white p-8 text-center outline-none ring-1 ring-line sm:p-10', className)}>
        <SuccessCheck size={56} />
        <h3 className="display mt-6 text-3xl">{t('f_successTitle', { name: sent.name })}</h3>
        <p className="mt-2 max-w-sm text-muted">{exam ? f('successExam', { phone: sent.phone }) : t('f_successText', { phone: sent.phone })}</p>
        {exam && sent.day && !sent.slot && (
          <div className="mt-5 flex max-w-sm items-start gap-3 rounded-2xl bg-paper px-4 py-3 text-left text-sm text-ink ring-1 ring-line">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
            {f('noSlot')}
          </div>
        )}
        {sent.slot && (
          <div className="mt-5 flex max-w-sm items-start gap-3 rounded-2xl bg-paper px-4 py-3 text-left ring-1 ring-line">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
            <span className="text-sm">
              <span className="block font-semibold text-ink">{f('slot', { when: `${longDate(sent.slot.start, lang)}, ${timeRange(sent.slot.start, sent.slot.durationMin)}` })}</span>
              <span className="mt-0.5 block text-muted">{f('slotHint')}</span>
            </span>
          </div>
        )}
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => {
            setSent(null);
            setForm({ ...blank, message: '' });
            onService?.(blank.service);
          }}
        >
          {t('f_newRequest')}
        </Button>
      </div>
    );
  }

  return (
    <form ref={focus.form} onSubmit={submit} noValidate className={cn('flex flex-col rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8', className)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={t('f_name')} required value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" />
        <Input label={t('f_phone')} required type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="+383 4_ ___ ___" autoComplete="tel" />
        {type === 'contact' ? (
          <Input label={t('f_email')} type="email" value={form.email} onChange={set('email')} error={errors.email} wrapClassName="sm:col-span-2" autoComplete="email" />
        ) : (
          <>
            {b2b && <Input label={f('company')} value={form.company} onChange={set('company')} placeholder={f('companyPh')} autoComplete="organization" />}
            <Select label={t('f_city')} value={form.city} onChange={set('city')}>
              <option value="">{t('f_chooseCity')}</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={f('otherCity')}>{f('otherCity')}</option>
            </Select>
            {exam ? (
              <Input label={t('f_date')} type="date" min={today} value={form.date} onChange={set('date')} error={errors.date} hint={dayWord && <span role="status">{`${f(dayWord)} ${f('dayOther')}`}</span>} />
            ) : (
              <Input label={t('f_email')} type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" wrapClassName={b2b ? 'sm:col-span-2' : undefined} />
            )}
            {exam && !hideService && (
              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-[13px] font-semibold text-ink-soft">{t('f_service')}</span>
                <div className="flex flex-wrap gap-2">
                  {SERVICE_KEYS.map((k) => (
                    <button key={k} type="button" aria-pressed={form.service === k} onClick={() => chooseService(form.service === k ? '' : k)} className={chip(form.service === k)}>
                      {f(`sv_${k}`)}
                    </button>
                  ))}
                  {form.service && !isServiceKey(form.service) && (
                    <button type="button" aria-pressed className={chip(true)} onClick={() => chooseService('')}>
                      {form.service}
                    </button>
                  )}
                </div>
              </div>
            )}
            {exam && (
              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-[13px] font-semibold text-ink-soft">{f('rx')}</span>
                <div className="grid grid-cols-2 gap-1 rounded-[26px] bg-sand p-1 ring-1 ring-inset ring-line sm:inline-flex sm:max-w-full">
                  {(['yes', 'no'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={form.rx === v}
                      onClick={() => setForm((x) => ({ ...x, rx: x.rx === v ? '' : v }))}
                      className={cn('min-h-11 rounded-full px-2 py-1.5 text-[13px] leading-tight sm:px-4 sm:text-[13.5px] font-semibold transition-colors pointer-fine:min-h-0', form.rx === v ? 'bg-white text-ink ring-1 ring-line' : 'text-muted hover:text-ink')}
                    >
                      {f(v === 'yes' ? 'rx_yes' : 'rx_no')}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        <Textarea label={t('f_message')} required={type === 'contact'} rows={compact ? 2 : 3} value={form.message} onChange={set('message')} placeholder={placeholder} error={errors.message} wrapClassName="sm:col-span-2" />
      </div>
      {sendError && (
        <p role="alert" className="mt-5 rounded-xl bg-red-50 px-3.5 py-2.5 text-[13.5px] font-medium leading-snug text-red-700 ring-1 ring-inset ring-red-600/15">
          {sendError}
        </p>
      )}
      {/* (in a card that is taller than the form the button stands at the bottom) */}
      <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted sm:max-w-[55%]">{t('f_privacy')}</p>
        <Button type="submit" size="lg" loading={busy} iconRight={<Send className="h-4 w-4" />}>
          {t('f_submit')}
        </Button>
      </div>
    </form>
  );
}
