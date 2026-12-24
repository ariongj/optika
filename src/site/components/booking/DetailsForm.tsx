import { useState } from 'react';
import { Link } from '@/lib/router-links';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Checkbox, FieldError, Input, Textarea } from '@/components/ui/Field';
import { useDict } from '@/i18n';
import { BACKEND } from '@/lib/backend/api';
import { validEmail, validPhone } from './availability';
import { bk } from './dict';

/** Letters a note may have. The server keeps a few more: the words "booked online" are put before it. */
const NOTE_MAX = 600;

export type RxAnswer = '' | 'yes' | 'no' | 'unsure';
export interface DetailsValues {
  name: string;
  phone: string;
  email: string;
  rx: RxAnswer;
  note: string;
}

/**
 * Who is coming. What is typed belongs to the booking (`value`), so that it survives another day, another time and a closed
 * sheet. `onSubmit` returns false when the time was taken in the meantime (the visitor is then sent back to the ruler).
 * `error`: the booking could not be sent for another reason (server-backed build); shown above the button until the next attempt.
 */
export function DetailsForm({ value: v, onChange, askRx, auto, error, onSubmit, group = 'bk', button = 'primary' }: { group?: string; button?: 'primary' | 'dark'; value: DetailsValues; onChange: (v: DetailsValues) => void; askRx: boolean; auto?: boolean; error?: string; onSubmit: (v: DetailsValues) => Promise<boolean> }) {
  const t = useDict(bk);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof DetailsValues | 'consent', string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: 'name' | 'phone' | 'email' | 'note') => (e: { target: { value: string } }) => {
    onChange({ ...v, [k]: e.target.value });
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  // (a longer text that is pasted in ends here: say so, before somebody believes that all of it arrived)
  const left = NOTE_MAX - v.note.length;
  const noteHint = left > 60 ? undefined : left > 0 ? t('noteLeft', { n: left }) : t('noteFull', { n: NOTE_MAX });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // one request at a time (the demo's submit button is disabled while busy; Enter in a field must not send twice)
    if (busy) return;
    const err: typeof errors = {};
    if (!v.name.trim()) err.name = t('required');
    if (!v.phone.trim()) err.phone = t('required');
    else if (!validPhone(v.phone)) err.phone = t('invalidPhone');
    if (v.email.trim() && !validEmail(v.email)) err.email = t('invalidEmail');
    if (!consent) err.consent = t('consentRequired');
    setErrors(err);
    const first = (['name', 'phone', 'email', 'consent'] as const).find((k) => err[k]);
    if (first) {
      document.getElementById(`${group}-f-${first}`)?.focus();
      return;
    }
    setBusy(true);
    // the demo imitates the wait for a server; the server-backed build has a real one
    if (!BACKEND) await new Promise((r) => setTimeout(r, 600));
    const ok = await onSubmit({ ...v, rx: askRx ? v.rx : '' });
    if (!ok) setBusy(false);
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-7">
      <Input id={`${group}-f-name`} label={t('name')} required value={v.name} onChange={set('name')} error={errors.name} autoComplete="name" />
      <Input
        id={`${group}-f-phone`}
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
        id={`${group}-f-email`}
        label={
          <>
            {t('email')} <span className="font-medium">· {t('optional')}</span>
          </>
        }
        type="email"
        value={v.email}
        onChange={set('email')}
        error={errors.email}
        hint={t('emailHint')}
        autoComplete="email"
      />
      {askRx && (
        <fieldset className="min-w-0">
          <legend className="field-label">{t('rx')}</legend>
          <div className="lk-visit-chips">
            {(['yes', 'no', 'unsure'] as const).map((id) => (
              <label key={id}>
                <input type="radio" name={`${group}-rx`} value={id} checked={v.rx === id} onChange={() => onChange({ ...v, rx: id })} className="sr-only" />
                {t(`rx_${id}`)}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <Textarea label={t('note')} rows={3} value={v.note} onChange={set('note')} placeholder={t('notePh')} maxLength={NOTE_MAX} hint={noteHint} />
      <div>
        <div id={`${group}-f-consent`} tabIndex={-1} className="outline-none">
          <Checkbox
            checked={consent}
            onChange={(c) => {
              setConsent(c);
              if (c) setErrors((x) => ({ ...x, consent: undefined }));
            }}
            label={<span className="font-medium">{t('consent')}</span>}
          />
          {/* a new tab: following it here would throw away the chosen time and the details typed so far */}
          <Link to="/faqe/privatesia" target="_blank" rel="noopener" className="ml-[42px] inline-flex min-h-11 items-center text-[15px] font-bold underline underline-offset-4">
            {t('privacy')}
          </Link>
        </div>
        <FieldError>{errors.consent}</FieldError>
      </div>
      <div className="grid gap-4">
        {error && (
          <p role="alert" className="flex items-start gap-2.5 text-[16px] font-semibold leading-snug text-[var(--lk-error)]">
            <CircleAlert aria-hidden className="mt-px h-5 w-5 shrink-0" />
            {error}
          </p>
        )}
        <Button type="submit" variant={button} size="lg" loading={busy} className="w-full">
          {t('submit')}
        </Button>
        <p className="field-hint mt-0!">{t(auto ? 'pendingNoteAuto' : 'pendingNote')}</p>
      </div>
    </form>
  );
}
