import type { ComponentType, ReactNode } from 'react';
import { CalendarDays, Clock, MapPin, Phone, Stethoscope, Tag } from 'lucide-react';
import { Img } from '@/components/ui/misc';
import { WhatsAppIcon } from '@/components/brand/Social';
import { useDict, useL, useLang } from '@/i18n';
import { useSettings } from '@/store/hooks';
import type { Service } from '@/lib/types';
import { cn } from '@/lib/utils';
import { timeRange } from '@/admin/components/appointments/dates';
import { telHref } from '@/site/components/content/posts';
import { SERVICE_IMAGE, SERVICE_WIDE, locationOf } from './availability';
import { bk } from './dict';
import { longDay } from './Pickers';
import { useServicePrice } from './price';
import { waDigits } from '@/lib/format';

function Row({ icon: Icon, label, children, muted }: { icon: ComponentType<{ className?: string }>; label: string; children: ReactNode; muted?: boolean }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-ink-soft ring-1 ring-inset ring-line">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <div className="meta">{label}</div>
        <div className={cn('mt-0.5 text-[14px] leading-snug', muted ? 'text-muted' : 'font-semibold text-ink')}>{children}</div>
      </div>
    </div>
  );
}

/** What is being booked: service, day + time, duration, store. */
export function SummaryCard({ service, day, start, compact }: { service?: Service; day?: Date; start?: string; compact?: boolean }) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  const settings = useSettings();
  const price = useServicePrice();
  const loc = service ? locationOf(service, settings) : undefined;
  const img = service ? (SERVICE_WIDE[service.id] ?? SERVICE_IMAGE[service.id]) : undefined;
  const when = day ? `${longDay(day, lang)}${start && service ? ` · ${timeRange(start, service.durationMin)}` : ''}` : '';
  const isMain = loc?.isDefault;

  if (compact) {
    if (!service) return null;
    return (
      <div className="rounded-2xl bg-paper px-4 py-1 ring-1 ring-inset ring-line">
        <Row icon={Stethoscope} label={t('sumService')}>
          {l(service.name)}
        </Row>
        {when && (
          <div className="border-t border-line">
            <Row icon={CalendarDays} label={t('sumWhen')}>
              {when}
            </Row>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[24px] bg-white ring-1 ring-line">
      {img && service ? (
        <div className="relative aspect-[2/1] overflow-hidden bg-ink">
          <Img key={img} src={img} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(17_17_17/.9)_0%,rgb(17_17_17/.66)_34%,rgb(17_17_17/.08)_72%,transparent)]" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:px-6">
            <div className="eyebrow eyebrow-dark text-white/90!">{t('summary')}</div>
            <div className="display mt-1 text-[24px] leading-tight text-white">{l(service.name)}</div>
          </div>
        </div>
      ) : (
        <div className="border-b border-line p-5 sm:p-6">
          <div className="eyebrow">{t('summary')}</div>
          {service ? <div className="display mt-2 text-[24px] leading-tight text-ink">{l(service.name)}</div> : <p className="mt-2.5 text-[15px] leading-relaxed text-muted">{t('sumEmpty')}</p>}
        </div>
      )}
      <div className="divide-y divide-line px-5 py-1 sm:px-6">
        <Row icon={CalendarDays} label={t('sumWhen')} muted={!when}>
          {when || '—'}
        </Row>
        <Row icon={Clock} label={t('sumDuration')} muted={!service}>
          {service ? t('min', { n: service.durationMin }) : '—'}
        </Row>
        <Row icon={Tag} label={t('sumPrice')} muted={!service}>
          {service ? price(service) : '—'}
        </Row>
        {(loc || !service) && (
          <Row icon={MapPin} label={t('sumWhere')} muted={!loc}>
            {loc ? (
              <>
                {loc.name}
                <span className="block text-[13px] font-normal text-muted">
                  {isMain ? `${settings.address}, ${settings.city}` : [loc.address, loc.city].filter(Boolean).join(', ')}
                  {!isMain && !loc.address && <span className="block">{t('streetByPhone')}</span>}
                </span>
                {isMain && settings.mapUrl && (
                  <a href={settings.mapUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[13px] font-semibold text-brand-700 hover:underline">
                    {t('map')} ↗
                  </a>
                )}
              </>
            ) : (
              '—'
            )}
          </Row>
        )}
      </div>
    </div>
  );
}

/** Phone / WhatsApp fallback. */
export function PhoneCard({ className }: { className?: string }) {
  const t = useDict(bk);
  const l = useL();
  const settings = useSettings();
  const wa = waDigits(settings.whatsapp);
  const hours = l(settings.hours).split(/\s*·\s*/)[0];
  return (
    <div className={cn('rounded-[20px] bg-ink p-5 text-paper sm:rounded-[24px] sm:p-6', className)}>
      <div className="text-[16px] font-semibold text-white">{t('preferPhone')}</div>
      <p className="mt-1 text-[13.5px] leading-relaxed text-paper/75">
        {t('preferPhoneText')} {hours && <span className="whitespace-nowrap">{hours}</span>}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={telHref(settings.phone)} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[13.5px] font-semibold text-ink transition hover:bg-sand">
          <Phone className="h-4 w-4" /> {settings.phone}
        </a>
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/30 px-4 text-[13.5px] font-semibold text-white transition hover:bg-white/10">
            <WhatsAppIcon className="h-4 w-4 text-[#25d366]" /> {t('whatsapp')}
          </a>
        )}
      </div>
    </div>
  );
}
