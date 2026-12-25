import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Hash, Phone, Search, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { WhatsAppIcon } from '@/components/brand/Social';
import { useDict } from '@/i18n';
import { useDb } from '@/store/db';
import { useSettings } from '@/store/hooks';
import { PageHero } from '@/site/components/SectionHeading';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useCopy } from '@/site/components/checkout/parts';
import { telHref } from '@/site/components/content/posts';
import { lookupOrder, upcomingFor } from '@/site/components/booking/tracking';
import { tr } from '@/site/components/booking/trackDict';
import { TrackEmpty, TrackError, TrackResult } from '@/site/components/booking/TrackResult';
import { useNow } from '@/site/components/booking/parts';
import { cn, scrollMotion } from '@/lib/utils';
import { waDigits } from '@/lib/format';
import type { Booking, Order } from '@/lib/types';
import { BACKEND } from '@/lib/backend/api';
import { trackFailure, trackOrder } from '@/lib/backend/visitor';

type Result =
  | { kind: 'ok'; orderId: string; /** server-backed build: what the shop's server answered */ order?: Order; bookings?: Booking[] }
  | { kind: 'notFound' }
  | { kind: 'mismatch' }
  // server-backed build: no order for this number + contact (the server does not say which was wrong), or no answer at all
  | { kind: 'noMatch' }
  | { kind: 'network' }
  | { kind: 'rate' };

function lookup(number: string, contact: string): Result {
  const st = useDb.getState();
  const r = lookupOrder(st.orders, number, contact, st.settings.orderPrefix);
  return r.kind === 'ok' ? { kind: 'ok', orderId: r.order.id } : r;
}

/**
 * /gjurmo-porosine — order tracking. The order is shown only when the number AND the e-mail / phone match.
 * Deep link: ?nr=OM-1234&kontakt=… (the contact is removed from the address bar after the lookup).
 */
export default function OrderTracking() {
  const t = useDict(tr);
  usePageTitle(t('pageTitle'));
  const orders = useDb((s) => s.orders);
  const bookings = useDb((s) => s.bookings);
  const settings = useSettings();
  const copy = useCopy();
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const [number, setNumber] = useState(() => params.get('nr') ?? '');
  const [contact, setContact] = useState(() => params.get('kontakt') ?? '');
  const [errors, setErrors] = useState<{ number?: string; contact?: string }>({});
  // server-backed build: a deep link is looked up on the shop's server once the page is open (see the effect below)
  const [checking, setChecking] = useState(() => BACKEND && !!params.get('nr') && !!params.get('kontakt'));
  const [result, setResult] = useState<Result | null>(() => {
    const n = params.get('nr');
    const c = params.get('kontakt');
    return n && c && !BACKEND ? lookup(n, c) : null;
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const numberInput = useRef<HTMLInputElement>(null);
  const contactInput = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  /** Server-backed build: number of the latest look-up — an answer to an older one is dropped. */
  const asked = useRef(0);

  // Kept by id, so status changes made in the CMS meanwhile show up live.
  const order = result?.kind === 'ok' ? (orders.find((o) => o.id === result.orderId) ?? result.order) : undefined;
  const upcoming = useMemo(() => {
    if (!order) return [];
    // server-backed build: the calendar on this page carries no names — the server sent this customer's appointments
    if (BACKEND) return (result?.kind === 'ok' ? (result.bookings ?? []) : []).filter((b) => new Date(b.start).getTime() > now);
    return upcomingFor(order.customer, bookings, now);
  }, [order, bookings, now, result]);

  /** Server-backed build: ask the shop's server (number + contact must both match there). */
  const ask = (n: string, c: string) => {
    const mine = ++asked.current;
    setChecking(true);
    setResult(null);
    trackOrder(n.trim(), c.trim())
      .then(
        (r) => {
          if (mine === asked.current) setResult(r ? { kind: 'ok', orderId: r.order.id, order: r.order, bookings: r.bookings } : { kind: 'noMatch' });
        },
        (err) => {
          if (mine === asked.current) setResult({ kind: trackFailure(err) });
        },
      )
      .finally(() => {
        if (mine === asked.current) setChecking(false);
      });
  };
  useEffect(() => {
    if (BACKEND && checking) ask(number, contact);
    return () => {
      asked.current++;
    };
    // on arrival only: the deep link's number and contact
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Personal data doesn't stay in the address bar / history.
  useEffect(() => {
    if (!params.has('kontakt')) return;
    const nr = params.get('nr');
    setParams(nr ? { nr } : {}, { replace: true, preventScrollReset: true });
  }, [params, setParams]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Move focus to the outcome (screen readers) and bring it into view on phones.
  useEffect(() => {
    if (!result || checking) return;
    const el = heading.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (window.matchMedia('(max-width: 1023px)').matches) el.closest('section,div[role=alert]')?.scrollIntoView({ block: 'start', behavior: scrollMotion() });
  }, [result, checking]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: typeof errors = {};
    if (!number.trim()) err.number = t('required');
    if (!contact.trim()) err.contact = t('required');
    setErrors(err);
    if (err.number || err.contact) {
      (err.number ? numberInput : contactInput).current?.focus();
      return;
    }
    if (BACKEND) {
      if (!checking) ask(number, contact);
      return;
    }
    setChecking(true);
    setResult(null);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setResult(lookup(number, contact));
      setChecking(false);
    }, 450);
  };

  const retry = () => {
    setResult(null);
    numberInput.current?.focus();
    numberInput.current?.select();
  };

  const wa = waDigits(settings.whatsapp);

  return (
    <>
      <PageHero eyebrow={t('eyebrow')} title={t('title')} subtitle={t('lead')} crumbs={[{ label: t('crumb') }]} />

      <section className={cn('container-x grid grid-cols-1 gap-5 pt-8 sm:pt-10 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[400px_minmax(0,1fr)]', order || checking ? 'items-start' : 'lg:items-stretch')}>
        <form onSubmit={submit} noValidate aria-busy={checking} className={cn('rounded-[20px] bg-white p-5 ring-1 ring-line sm:rounded-[24px] sm:p-7', (order || checking) && 'lg:sticky lg:top-[100px]')}>
          <h2 className="display text-[24px] leading-tight text-ink">{t('formTitle')}</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{t('formText')}</p>
          <div className="mt-5 space-y-4">
            <Input
              ref={numberInput}
              label={t('number')}
              required
              value={number}
              onChange={(e) => {
                setNumber(e.target.value.toUpperCase());
                if (errors.number) setErrors((x) => ({ ...x, number: undefined }));
              }}
              error={errors.number}
              hint={t('numberHint')}
              placeholder="OM-W7K3QF"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={40}
              leading={<Hash className="h-4 w-4" />}
            />
            <Input
              ref={contactInput}
              label={t('contact')}
              required
              value={contact}
              onChange={(e) => {
                setContact(e.target.value);
                if (errors.contact) setErrors((x) => ({ ...x, contact: undefined }));
              }}
              error={errors.contact}
              placeholder={t('contactPh')}
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              maxLength={160}
            />
          </div>
          <Button type="submit" size="lg" loading={checking} icon={<Search className="h-4 w-4" />} className="mt-5 w-full">
            {checking ? t('checking') : t('submit')}
          </Button>
          <p className="mt-3.5 flex items-start gap-2 text-[13px] leading-snug text-muted">
            <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-brand-600" />
            {t('privacy')}
          </p>
          <div className="mt-5 border-t border-line pt-4">
            <div className="meta">{t('help')}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={telHref(settings.phone)} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] max-sm:h-11 font-semibold text-ink transition hover:border-ink/30">
                <Phone className="h-4 w-4" /> {settings.phone}
              </a>
              {wa && (
                <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] font-semibold text-ink transition hover:border-ink/30 max-sm:h-11">
                  <WhatsAppIcon className="h-4 w-4 text-[#25d366]" /> WhatsApp
                </a>
              )}
            </div>
          </div>
        </form>

        <div aria-live="polite" aria-busy={checking} className="min-w-0">
          {checking ? (
            <ResultSkeleton />
          ) : order ? (
            <TrackResult ref={heading} order={order} bookings={upcoming} onCopy={copy} />
          ) : result && result.kind !== 'ok' ? (
            <TrackError ref={heading} kind={result.kind} onRetry={retry} />
          ) : result ? (
            <TrackError ref={heading} kind="notFound" onRetry={retry} />
          ) : (
            <TrackEmpty />
          )}
        </div>
      </section>
    </>
  );
}

function ResultSkeleton() {
  return (
    <div className="space-y-5" aria-hidden>
      <div className="rounded-[24px] bg-white p-6 ring-1 ring-line sm:p-8">
        <div className="skeleton h-3 w-32 rounded-full" />
        <div className="skeleton mt-4 h-9 w-2/3 rounded-xl" />
        <div className="skeleton mt-6 h-14 w-full rounded-2xl" />
        <div className="mt-7 grid grid-cols-5 gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="skeleton h-8 rounded-full" />
          ))}
        </div>
      </div>
      <div className="skeleton h-40 rounded-[24px]" />
    </div>
  );
}
