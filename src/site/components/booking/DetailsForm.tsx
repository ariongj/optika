import { useState, type ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { AlertCircle, CalendarCheck, Info } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Checkbox, FieldError, Input, Textarea } from '@/components/ui/Field';
import { useDict } from '@/i18n';
import { cn } from '@/lib/utils';
import { BACKEND } from '@/lib/backend/api';
import { validEmail, validPhone } from './availability';
import { bk } from './dict';

export type RxAnswer = '' | 'yes' | 'no' | 'unsure';
export interface DetailsValues {
  name: string;
  phone: string;
  email: string;
  rx: RxAnswer;
  note: string;
}

/** Letters a note may have. The server keeps a few more: "booked online" and the answer about the prescription go before it. */
const NOTE_MAX = 600;

/**
 * Step 4 — contact details. `onSubmit` returns false when the slot was taken in the meantime (the page then
 * sends the visitor back to the time step). `error`: the booking could not be sent for another reason (server-backed
 * build) — shown above the button until the next attempt.
 */
export function DetailsForm({ askRx, auto, summary, error, onSubmit }: { askRx: boolean; auto?: boolean; summary?: ReactNode; error?: string; onSubmit: (v: DetailsValues) => Promise<boolean> }) {
  const t = useDict(bk);
  const [v, setV] = useState<DetailsValues>({ name: '', phone: '', email: '', rx: '', note: '' });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof DetailsValues | 'consent', string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: 'name' | 'phone' | 'email' | 'note') => (e: { target: { value: string } }) => {
    setV((x) => ({ ...x, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // one request at a time (the demo's submit button is disabled while busy; Enter in a field must not send twice)
    if (BACKEND && busy) return;
    const err: typeof errors = {};
    if (!v.name.trim()) err.name = t('required');
    if (!v.phone.trim()) err.phone = t('required');
    else if (!validPhone(v.phone)) err.phone = t('invalidPhone');
    if (v.email.trim() && !validEmail(v.email)) err.email = t('invalidEmail');
    if (!consent) err.consent = t('consentRequired');
    setErrors(err);
    const first = (['name', 'phone', 'email', 'consent'] as const).find((k) => err[k]);
    if (first) {
      document.getElementById(`bk-f-${first}`)?.focus();
      return;
    }
    setBusy(true);
    // the demo imitates the wait for a server; the server-backed build has a real one
    if (!BACKEND) await new Promise((r) => setTimeout(r, 600));
    const ok = await onSubmit({ ...v, rx: askRx ? v.rx : '' });
    if (!ok) setBusy(false);
  };

  // the field takes no more letters at its end: said in time, or it would look broken
  const left = NOTE_MAX - v.note.length;
  const noteHint = left > 120 ? undefined : left > 0 ? t('noteLeft', { n: left }) : t('noteFull', { n: NOTE_MAX });

  const rxOptions = [
    { id: 'yes', label: t('rx_yes') },
    { id: 'no', label: t('rx_no') },
    { id: 'unsure', label: t('rx_unsure') },
  ] as const;

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input id="bk-f-name" label={t('name')} required value={v.name} onChange={set('name')} error={errors.name} autoComplete="name" />
        <Input
          id="bk-f-phone"
          label={t('phone')}
          required
          type="tel"
          inputMode="tel"
          value={v.phone}
          onChange={set('phone')}
          error={errors.phone}
          hint={t(auto ? 'phoneHintAuto' : 'phoneHint')}
          placeholder="+383 4_ ___ ___"
          autoComplete="tel"
        />
        <Input
          id="bk-f-email"
          label={
            <>
              {t('email')} <span className="font-normal text-muted">· {t('optional')}</span>
            </>
          }
          type="email"
          value={v.email}
          onChange={set('email')}
          error={errors.email}
          hint={t('emailHint')}
          autoComplete="email"
          wrapClassName="sm:col-span-2"
        />
        {askRx && (
          <fieldset className="min-w-0 sm:col-span-2">
            <legend className="mb-1.5 block text-[13px] font-semibold text-ink-soft">{t('rx')}</legend>
            <div className="grid grid-cols-3 gap-1 rounded-[26px] bg-sand p-1 ring-1 ring-inset ring-line sm:inline-flex sm:max-w-full">
              {rxOptions.map((o) => {
                const on = v.rx === o.id;
                return (
                  <label
                    key={o.id}
                    className={cn(
                      'inline-flex cursor-pointer items-center justify-center rounded-full px-2 py-1.5 text-center text-[13px] font-semibold leading-tight sm:px-4 transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-600/25 pointer-coarse:min-h-11',
                      on ? 'bg-white text-ink ring-1 ring-line' : 'text-muted hover:text-ink',
                    )}
                  >
                    <input type="radio" name="bk-rx" value={o.id} checked={on} onChange={() => setV((x) => ({ ...x, rx: o.id }))} className="sr-only" />
                    {o.label}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        <Textarea label={t('note')} rows={3} value={v.note} onChange={set('note')} placeholder={t('notePh')} wrapClassName="sm:col-span-2" maxLength={NOTE_MAX} hint={noteHint} />
        <div className="sm:col-span-2">
          <div id="bk-f-consent" tabIndex={-1} className="rounded-2xl bg-paper px-4 py-3.5 outline-none ring-1 ring-inset ring-line">
            <Checkbox
              checked={consent}
              onChange={(c) => {
                setConsent(c);
                if (c) setErrors((x) => ({ ...x, consent: undefined }));
              }}
              label={<span className="font-medium text-ink-soft">{t('consent')}</span>}
            />
            {/* a new tab: following it here would throw away the chosen slot and the details typed so far */}
            <Link to="/faqe/privatesia" target="_blank" rel="noopener" className="ml-8 mt-1 inline-block text-[12.5px] font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
              {t('privacy')}
            </Link>
          </div>
          <FieldError>{errors.consent}</FieldError>
        </div>
      </div>

      {summary && <div className="mt-6 lg:hidden">{summary}</div>}

      {error && (
        <p role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl bg-red-50 px-3.5 py-2.5 text-[13.5px] font-medium text-red-700 ring-1 ring-inset ring-red-600/15">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-[12.5px] leading-snug text-muted sm:max-w-[55%]">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" />
          {t(auto ? 'pendingNoteAuto' : 'pendingNote')}
        </p>
        <Button type="submit" size="lg" loading={busy} icon={<CalendarCheck className="h-4 w-4" />} className="w-full sm:w-auto">
          {t('submit')}
        </Button>
      </div>
    </form>
  );
}
