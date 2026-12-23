// /sherbimet: the services as a departure board. A row opens in place; one is open at a time.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router';
import { Button, buttonClass } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { useDict, useLang } from '@/i18n';
import type { Service } from '@/lib/types';
import { waDigits } from '@/lib/format';
import { scrollMotion } from '@/lib/utils';
import { bk } from '@/site/components/booking/dict';
import { useServicePrice } from '@/site/components/booking/price';
import { telHref } from '@/site/components/content/posts';
import { openBooking } from '@/site/components/utility/Booking';
import { More } from '@/site/look/Rows';
import { pagePhoto } from '@/site/look/photos';
import { useSettings } from '@/store/hooks';
import { dayOrDate, longestDay } from './days';
import { Flaps } from './Flaps';
import { VISIT } from './texts';
import { useFirstTimes } from './useFirstTimes';
import './board.css';

export interface BoardRow {
  title: string;
  text?: string;
  image?: string;
  /** The bookable service behind the row: its length, its price and its next free time */
  service?: Service;
  /** Without one: the line under the name, and what the flaps say (a word, and up to five signs) */
  note?: string;
  flaps?: [string, string];
  included: string[];
  /** Booked through another service ("lenses from our lab" begin with an exam) */
  books?: Service;
  /** Instead of the button to book, and next to it */
  action?: ReactNode;
  links?: { label: string; to: string }[];
}

/** True from the moment the element has been on screen. */
function useSeen() {
  const ref = useRef<HTMLLIElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (!('IntersectionObserver' in window)) return setSeen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: '0px 0px -4% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return { ref, seen };
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Board({ rows }: { rows: BoardRow[] }) {
  const tb = useDict(bk);
  const t = useDict(VISIT);
  const lang = useLang();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(-1);
  const services = useMemo(() => [...new Set(rows.flatMap((r) => [r.service, r.books]).filter((s) => s !== undefined))], [rows]);
  const { times, now } = useFirstTimes(services);
  const cells = Math.max(longestDay(lang), [...t('call')].length);

  // "#sherbimi-4" (links from other pages) opens its row
  const { hash, key } = useLocation();
  useLayoutEffect(() => {
    const n = Number(/^#sherbimi-(\d+)$/.exec(hash)?.[1] ?? 0);
    if (n >= 1 && n <= rows.length) setOpen(n - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the address asks once
  }, [hash, key]);

  /** The rows below slide off the panel like a curtain; the pressed row stays where it is on screen. */
  const toggle = (i: number) => {
    const items = [...(list.current?.children ?? [])] as HTMLElement[];
    const before = items.map((e) => e.getBoundingClientRect().top);
    flushSync(() => setOpen((o) => (o === i ? -1 : i)));
    const moved = items[i].getBoundingClientRect().top - before[i];
    if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: 'instant' });
    const opened = items[i].hasAttribute('data-open');
    if (!calm() && 'animate' in items[i])
      items.forEach((e, k) => {
        const by = before[k] - e.getBoundingClientRect().top;
        if (k > i && Math.abs(by) > 1) e.animate([{ transform: `translateY(${Math.max(-1200, Math.min(1200, by))}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      });
    if (!opened) return;
    const at = items[i].getBoundingClientRect();
    if (at.bottom > innerHeight && at.top > innerHeight * 0.3) items[i].scrollIntoView({ block: 'start', behavior: scrollMotion() });
  };

  return (
    <div className="lk-visit-board" style={{ '--cells': cells } as CSSProperties}>
      <div aria-hidden className="lk-visit-board-cols">
        <span>{tb('sumService')}</span>
        <span>{tb('sumDuration')}</span>
        <span>{tb('sumPrice')}</span>
        <span>{t('colFree')}</span>
      </div>
      <ul ref={list}>
        {rows.map((r, i) => (
          <Line key={i} row={r} n={i + 1} open={open === i} onToggle={() => toggle(i)} time={r.service && times[r.service.id]} bookTime={(r.service ?? r.books) && times[(r.service ?? r.books)!.id]} now={now} cells={cells} />
        ))}
      </ul>
    </div>
  );
}

type Time = ReturnType<typeof useFirstTimes>['times'][string];

function Line({ row, n, open, onToggle, time, bookTime, now, cells }: { row: BoardRow; n: number; open: boolean; onToggle: () => void; time: Time; bookTime: Time; now: number; cells: number }) {
  const t = useDict(VISIT);
  const tb = useDict(bk);
  const lang = useLang();
  const price = useServicePrice();
  const settings = useSettings();
  const wa = waDigits(settings.whatsapp);
  const { ref, seen } = useSeen();
  const { service } = row;
  // what the flaps say: undefined while the calendar is still being looked through
  const known = service ? time !== undefined : true;
  const day = time ? dayOrDate(time.start, now, lang) : (row.flaps?.[0] ?? t('call'));
  const hour = time ? time.label : (row.flaps?.[1] ?? '--:--');
  const said = !known ? '' : time ? `${t('colFree')}: ${day}, ${hour}` : row.flaps ? '' : t('callUs');
  const id = `sherbimi-${n}`;
  const books = service ?? row.books;
  const upper = (s: string) => s.toLocaleUpperCase();
  return (
    <li id={id} ref={ref} className="lk-visit-line" data-open={open || undefined}>
      <h2>
        <button type="button" aria-expanded={open} aria-controls={open ? `${id}-p` : undefined} onClick={onToggle}>
          <span className="lk-visit-line-name">{row.title}</span>
          <span className="lk-visit-line-facts">
            {service ? (
              <>
                <span>{tb('min', { n: service.durationMin })}</span>
                <span>{price(service)}</span>
              </>
            ) : (
              <span>{row.note ?? t('callUs')}</span>
            )}
          </span>
          <span className="lk-visit-line-when">
            <Flaps text={upper(day)} cells={cells} turned={known && seen} quiet={!time} className="lk-visit-day" />
            <Flaps text={hour} cells={5} from={5} turned={known && seen} quiet={!time} className="lk-visit-hour" />
            <span className="sr-only">{said}</span>
          </span>
        </button>
      </h2>
      {open && (
        <div id={`${id}-p`} className="lk-visit-panel">
          {row.image && (
            <div className="lk-visit-panel-photo">
              <Img src={row.image} alt="" style={{ objectPosition: at(row.image) }} />
            </div>
          )}
          <div className="lk-visit-panel-in lk-wrap">
            {row.text && <p>{row.text}</p>}
            {row.included.length > 0 && (
              <ul>
                {row.included.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
            <div className="lk-visit-panel-go">
              {row.action ??
                (books && (
                  <Button variant="primary" size="lg" className="max-lg:bg-white!" onClick={() => openBooking(books.id)}>
                    {bookTime ? t('bookAt', { when: `${dayOrDate(bookTime.start, now, lang)} ${bookTime.label}` }) : tb('crumb')}
                  </Button>
                ))}
              {/* the calendar does not have it: a person does */}
              {!row.action && !books && (
                <>
                  <a href={telHref(settings.phone)} className={buttonClass({ variant: 'primary', size: 'lg', className: 'max-lg:bg-white!' })}>
                    {t('callNow')} · {settings.phone}
                  </a>
                  {wa && <More href={`https://wa.me/${wa}`}>{t('writeWhatsApp')}</More>}
                </>
              )}
              {row.links?.map((x) => (
                <More key={x.to} to={x.to}>
                  {x.label}
                </More>
              ))}
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

const at = (src: string) => {
  const e = pagePhoto(src).eyes[0];
  return `${e.x * 100}% ${e.y * 100}%`;
};
