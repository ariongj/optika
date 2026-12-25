// Offer landing — hero: badge, serif title with *accent*, text, countdown to endsAt, CTA + code, photo with the
// offer value disc and a note on how the discount is applied.
import { ArrowDown, CalendarCheck, CalendarDays, Eye, Percent, Sparkles, Ticket } from 'lucide-react';
import { useSaleHref } from '@/admin/components/menus/useNav';
import { Accent } from '@/components/ui/misc';
import { Button, buttonClass } from '@/components/ui/Button';
import { openBooking } from '@/site/components/utility/Booking';
import { WidePhoto } from '@/site/components/shop/WidePhoto';
import { Breadcrumbs } from '@/site/components/SectionHeading';
import { useL, useLang } from '@/i18n';
import { cn, scrollMotion } from '@/lib/utils';
import type { Discount, Offer } from '@/lib/types';
import { Countdown, CodeBox } from './parts';
import { longDate } from './model';
import { useOT } from './i18n';

export function OfferHero({ offer, discount, value, onCta }: { offer: Offer; discount?: Discount; value: string | null; onCta: () => void }) {
  const saleTo = useSaleHref();
  const t = useOT();
  const l = useL();
  const lang = useLang();
  const title = l(offer.landing.title) || l(offer.name);
  const badge = l(offer.badge);
  const code = discount?.method === 'code' ? discount.code : undefined;
  const auto = discount?.method === 'auto';
  const NoteIcon = code ? Ticket : auto ? Sparkles : Eye;
  const noteTitle = code ? `${t('codeLabel')} ${code}` : auto ? t('auto_t') : t('freeMeasure');
  const noteText = code ? t('c2_x') : auto ? t('auto_x') : t('e2_x');

  const toProducts = (e: React.MouseEvent) => {
    e.preventDefault();
    onCta();
    document.getElementById('produktet')?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
  };

  return (
    <section className="relative isolate overflow-hidden border-b border-line">
      <div aria-hidden className="bg-grain absolute inset-0 -z-10" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_12%_0%,var(--color-sand)_0%,transparent_72%)]" />
      <div className="container-x grid items-center gap-12 pb-14 pt-7 sm:pt-9 lg:grid-cols-[1fr_1.02fr] lg:gap-16 lg:pb-20">
        <div className="min-w-0 animate-fade-up">
          <Breadcrumbs items={[{ label: t('crumb'), to: saleTo && saleTo !== `/oferta/${offer.slug}` ? saleTo : '/produktet' }, { label: l(offer.name) }]} />
          <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-2 sm:gap-x-3">
            {badge && (
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink ring-1 ring-inset ring-line max-sm:gap-1.5 max-sm:px-3 max-sm:text-[12px]">
                {discount ? <Percent className="h-3.5 w-3.5 text-brand-600" /> : <Sparkles className="h-3.5 w-3.5 text-brand-600" />}
                {badge}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-soft max-sm:text-[12px]">
              <CalendarDays className="h-3.5 w-3.5 text-brand-600" />
              {offer.endsAt ? t('activeUntil', { date: longDate(offer.endsAt, lang) }) : t('noEnd')}
            </span>
          </div>
          <h1 className="display mt-5 text-[44px] leading-[1.0] text-ink sm:text-[62px] xl:text-[70px]">
            <Accent text={title} />
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">{l(offer.landing.text)}</p>

          {offer.endsAt && <Countdown to={offer.endsAt} className="mt-8" />}

          {code ? (
            // a code offer: the code is the main action, the products follow
            <div className="mt-8 space-y-5">
              <CodeBox code={code} />
              <a href="#produktet" onClick={toProducts} className="link-u inline-flex items-center gap-2 text-[15px] font-semibold text-ink">
                {t('seeProducts')}
                <ArrowDown className="h-4 w-4" />
              </a>
            </div>
          ) : (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a href="#produktet" onClick={toProducts} className={buttonClass({ size: 'lg' })}>
                {t('seeProducts')}
                <ArrowDown className="h-4 w-4" />
              </a>
              <Button variant="outline" size="lg" icon={<CalendarCheck className="h-4 w-4" />} onClick={() => openBooking('exam')}>
                {t('freeMeasure')}
              </Button>
            </div>
          )}
        </div>

        <div className="relative min-w-0 animate-fade-up [animation-delay:120ms]">
          <WidePhoto src={offer.image} alt={l(offer.name)} upright="aspect-[4/3] lg:aspect-square" />
          {value && (
            <div className="absolute -right-2 -top-8 grid h-20 w-20 place-items-center rounded-full bg-brand-600 p-2 text-center text-on-brand sm:-right-5 sm:-top-9 sm:h-26 sm:w-26 max-xl:sm:-right-3 lg:max-xl:h-20 lg:max-xl:w-20">
              <span className={cn('display leading-[0.95]', value.length > 5 ? 'text-[14px] sm:text-[18px] lg:max-xl:text-[14px]' : 'text-[25px] sm:text-[32px] lg:max-xl:text-[25px]')}>{value}</span>
            </div>
          )}
          <div className="mt-3 flex items-center gap-3.5 rounded-2xl bg-white p-4 pr-5 ring-1 ring-line sm:absolute sm:-bottom-11 sm:left-6 sm:mt-0 sm:max-w-[340px] sm:shadow-float">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-paper">
              <NoteIcon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14.5px] font-bold text-ink">{noteTitle}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-muted">{noteText}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
