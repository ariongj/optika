import { useEffect, useRef, useState } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, CalendarDays, Clock, Eye, Phone, Ruler, X } from 'lucide-react';
import { Modal } from '@/components/ui/Overlay';
import { Img } from '@/components/ui/misc';
import { defineDict, useDict, useL } from '@/i18n';
import { common } from '@/i18n/common';
import { cn } from '@/lib/utils';
import { useSettings } from '@/store/hooks';
import { useDb } from '@/store/db';
import { resolveService } from '@/site/components/booking/availability';
import { useExamPrice, useServicePrice } from '@/site/components/booking/price';
import { MeasureForm, type MeasureDraft } from '@/site/components/MeasureForm';
import { useBooking } from './Booking';

const T = defineDict({
  me: {
    eyebrow: 'Pregled vida',
    title: 'Zakažite pregled vida',
    anyEyebrow: 'Zakazivanje',
    anyTitle: 'Zakažite termin',
    text: 'Izaberite dan, a tačan termin vam potvrđujemo telefonom.',
    p1: 'Stručan pregled i provera dioptrije',
    p2: 'Merenje PD-a i savet za sočiva — besplatno',
    p3: 'Pon–Sub 10:00–19:30',
    calendar: 'Ili izaberite tačan termin u kalendaru',
  },
  sq: {
    eyebrow: 'Kontroll i syve',
    title: 'Rezervoni kontrollin e syve',
    anyEyebrow: 'Rezervim',
    anyTitle: 'Rezervoni një termin',
    text: 'Zgjidhni ditën, ndërsa orarin e saktë jua konfirmojmë me telefon.',
    p1: 'Kontroll profesional dhe verifikim i dioptrisë',
    p2: 'Matje e PD-së dhe këshillë për lentet — falas',
    p3: 'Hën–Sht 10:00–19:30',
    calendar: 'Ose zgjidhni orarin e saktë në kalendar',
  },
  en: {
    eyebrow: 'Eye exam',
    title: 'Book an eye exam',
    anyEyebrow: 'Booking',
    anyTitle: 'Book an appointment',
    text: 'Pick a day and we’ll confirm the exact time by phone.',
    p1: 'Professional exam and prescription check',
    p2: 'PD measurement and lens advice — free',
    p3: 'Mon–Sat 10:00–19:30',
    calendar: 'Or pick an exact time in the calendar',
  },
});

/** The global booking modal — rendered by SiteLayout after the first openBooking(). */
export default function BookingModal() {
  const open = useBooking((s) => s.open);
  const service = useBooking((s) => s.service);
  const hide = useBooking((s) => s.hide);
  const t = useDict(T);
  const tc = useDict(common);
  const l = useL();
  const settings = useSettings();
  const services = useDb((s) => s.services);
  const examPrice = useExamPrice();
  const price = useServicePrice();
  // the service chosen in the form since the window opened: heading and price follow it (opened without one = the eye exam)
  const [picked, setPicked] = useState<string>();
  // a touch beside the window closes it: what was typed is there again when it opens (this component stays, the form does not)
  const draft = useRef<MeasureDraft>(null);
  useEffect(() => setPicked(service ? undefined : draft.current?.service || undefined), [open, service]);
  const chosen = picked ?? service;
  const exam = (chosen ?? 'exam') === 'exam';
  const other = exam ? undefined : resolveService(chosen, services);
  const title = t(exam ? 'title' : 'anyTitle');
  const hours = l(settings.hours).split(/\s*·\s*/)[0] || t('p3');
  const perks = [
    ...(exam ? [{ icon: Eye, text: t('p1') }] : []),
    { icon: Ruler, text: t('p2') },
    { icon: Clock, text: hours },
  ];
  return (
    <Modal open={open} onClose={hide} size="xl" className="sm:max-w-[1040px]" label={title}>
      {/* the photo and the head of the window stay, only the form moves */}
      <div className="grid max-h-[92vh] grid-rows-[minmax(0,1fr)] lg:grid-cols-[0.78fr_1.22fr]">
        <div className="relative isolate hidden flex-col justify-end overflow-hidden bg-ink p-8 text-white lg:flex">
          <Img src="/images/s/kontrolli.webp" eager alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[42%_50%]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#111_0%,rgb(17_17_17/.8)_26%,rgb(17_17_17/.08)_54%,transparent)]" />
          <ul className="space-y-3">
            {perks.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[14.5px] font-medium leading-snug text-white">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-brand-400 ring-1 ring-white/15">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <a
            href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
            className="mt-6 inline-flex h-11 items-center gap-2 self-start rounded-full border border-white/30 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            <Phone className="h-4 w-4" /> {settings.phone}
          </a>
        </div>
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-white pl-5 pr-1.5 sm:pl-8 sm:pr-3">
            <div className="eyebrow max-sm:hidden">{t(exam ? 'eyebrow' : 'anyEyebrow')}</div>
            <h2 className="display min-w-0 truncate text-[18px] text-ink sm:hidden">{title}</h2>
            <button type="button" onClick={hide} aria-label={tc('close')} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink transition hover:bg-sand">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="px-5 pt-4 sm:px-8 sm:pt-6">
              <h2 className="display text-[32px] leading-[1.06] text-ink max-sm:hidden">{title}</h2>
              {other && (
                <p className="text-[14.5px] font-semibold text-ink sm:mt-2">
                  {l(other.name)} · {price(other)}
                </p>
              )}
              <p className={cn('max-w-lg text-[14.5px] leading-relaxed text-muted sm:mt-2', other && 'mt-1')}>
                {exam && `${examPrice('says')} `}
                {t('text')}
              </p>
              <Link
                to={`/rezervo${chosen ? `?sherbimi=${encodeURIComponent(chosen)}` : ''}`}
                onClick={hide}
                className="group mt-4 flex min-h-12 items-center gap-3 rounded-2xl px-4 py-2 text-[14px] font-semibold leading-snug text-ink ring-1 ring-inset ring-line transition hover:ring-ink/30"
              >
                <CalendarDays className="h-[18px] w-[18px] shrink-0 text-brand-600" />
                <span className="flex-1">{t('calendar')}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
            </div>
            <MeasureForm
              key={`${open}-${service ?? ''}`}
              type="measurement"
              defaultService={service}
              fallbackService="exam"
              compact
              draft={draft}
              onService={setPicked}
              className="rounded-none! p-5! ring-0! sm:px-8! sm:pb-7! sm:pt-5!"
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
