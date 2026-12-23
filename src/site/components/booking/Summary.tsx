// The words of an appointment: the headline (which day, what time), what it is for, and the shop's part in it.
import type { ReactNode } from 'react';
import { useDict, useL, useLang } from '@/i18n';
import { useSettings } from '@/store/hooks';
import type { Service } from '@/lib/types';
import { cn } from '@/lib/utils';
import { telHref } from '@/site/components/content/posts';
import { More, Row, Rows } from '@/site/look/Rows';
import { Roll } from '@/site/look/Roll';
import { cap } from '@/site/look/time';
import { dayMonth, dayWord, longestDay } from '@/site/look/visit/days';
import { VISIT } from '@/site/look/visit/texts';
import { waDigits } from '@/lib/format';
import { locationOf, type DayInfo } from './availability';
import { bk } from './dict';
import { useServicePrice } from './price';
import type { CSSProperties } from 'react';
import type { DaySlot } from '@/admin/components/appointments/rules';

/** "E mërkurë, 10:30" */
export function When({ day, slot, now, as: H = 'h1', className }: { day?: DayInfo; slot?: DaySlot; now: number; as?: 'h1' | 'h2'; className?: string }) {
  const t = useDict(bk);
  const lang = useLang();
  return (
    <H className={cn('lk-visit-when', className)} style={{ '--days': longestDay(lang) + 1 } as CSSProperties}>
      <span className="sr-only">{t('pageTitle')}: </span>
      <span>
        {day ? cap(dayWord(day.date, now, lang)) : t('pageTitle')}
        {slot && ','}{' '}
      </span>
      {slot && (
        <span>
          <Roll value={slot.label} />
        </span>
      )}
    </H>
  );
}

/** "23 dhjetor · Kontroll i syve · 30 min · 15 €", and at its end the word that opens the list of services */
export function What({ service, day, children }: { service: Service; day?: DayInfo; children?: ReactNode }) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  const price = useServicePrice();
  return (
    <div className="lk-visit-what">
      <p>
        <b>{l(service.name)}</b> · {t('min', { n: service.durationMin })} · {price(service)}
        {day && ` · ${dayMonth(day.date, lang)}`}
      </p>
      {children}
    </div>
  );
}

/** Where it is, how it is confirmed, and a person to talk to instead */
export function Facts({ service, auto, cancelHours }: { service?: Service; auto: boolean; cancelHours: number }) {
  const t = useDict(bk);
  const tv = useDict(VISIT);
  const l = useL();
  const settings = useSettings();
  const loc = service ? locationOf(service, settings) : undefined;
  const isMain = !!loc?.isDefault;
  const wa = waDigits(settings.whatsapp);
  const hours = l(settings.hours).split(/\s*·\s*/)[0];
  return (
    <aside className="lk-visit-facts">
      <Rows>
        {loc && (
          <Row
            title={loc.name}
            note={
              <>
                {isMain ? `${settings.address}, ${settings.city}` : [loc.address, loc.city].filter(Boolean).join(', ')}
                {!isMain && !loc.address && <> · {t('streetByPhone')}</>}
              </>
            }
            href={isMain && settings.mapUrl ? settings.mapUrl : undefined}
          />
        )}
        <Row title={t(auto ? 'chipConfirmAuto' : 'chipConfirm')} note={`${t('chipCancel', { h: cancelHours })}. ${tv('changeByPhone')} ${hours}`}>
          <p className="-mt-2 flex flex-wrap items-center gap-x-8 pb-2 lg:pb-4">
            <More href={telHref(settings.phone)} arrow={false}>
              {settings.phone}
            </More>
            {wa && <More href={`https://wa.me/${wa}`}>{t('whatsapp')}</More>}
          </p>
        </Row>
      </Rows>
    </aside>
  );
}
