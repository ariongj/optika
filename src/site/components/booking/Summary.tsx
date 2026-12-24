// The words of an appointment: the headline (which day, what time), what it is for, and the shop's part in it.
import type { ReactNode } from 'react';
import { useDict, useL, useLang } from '@/i18n';
import { useSettings } from '@/store/hooks';
import type { Lang, Service } from '@/lib/types';
import { cn } from '@/lib/utils';
import { telHref } from '@/site/components/content/posts';
import { More, Row, Rows } from '@/site/look/Rows';
import { Roll } from '@/site/look/Roll';
import { cap } from '@/site/look/time';
import { headDay, longestDay, underDay } from '@/site/look/visit/days';
import { VISIT } from '@/site/look/visit/texts';
import { waDigits } from '@/lib/format';
import { locationOf, type DayInfo } from './availability';
import { bk } from './dict';
import { useServicePrice } from './price';
import type { CSSProperties } from 'react';
import type { DaySlot } from '@/admin/components/appointments/rules';

/** "E mërkurë, 10:30", a week or more ahead "6 janar, 10:30" */
export const whenText = (day: DayInfo, slot: DaySlot, now: number, lang: Lang) => `${cap(headDay(day.date, now, lang))}, ${slot.label}`;

/** The same as the headline. `--days`: the letters it always has room for, `--fit`: those it has now (a long month is smaller,
 *  and nothing below it moves). Without a day it says "Rezervo termin", which is longer than most days. */
export function When({ day, slot, now, as: H = 'h1', className }: { day?: DayInfo; slot?: DaySlot; now: number; as?: 'h1' | 'h2'; className?: string }) {
  const t = useDict(bk);
  const lang = useLang();
  const word = day ? cap(headDay(day.date, now, lang)) : t('pageTitle');
  const room = longestDay(lang) + 1;
  return (
    <H className={cn('lk-visit-when', className)} style={{ '--days': room, '--fit': Math.max(room, [...word].length + 1) } as CSSProperties}>
      {day && <span className="sr-only">{t('pageTitle')}: </span>}
      <span>
        {word}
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

/** "24 dhjetor · 30 min · 15 €", then the service, and beside it the word that opens the list of services */
export function What({ service, day, now, children }: { service: Service; day?: DayInfo; now: number; children?: ReactNode }) {
  const t = useDict(bk);
  const l = useL();
  const lang = useLang();
  const price = useServicePrice();
  return (
    <div className="lk-visit-what">
      <p>
        {day && `${underDay(day.date, now, lang)} · `}
        {t('min', { n: service.durationMin })} · {price(service)}
      </p>
      <p>
        <b>{l(service.name)}</b>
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
