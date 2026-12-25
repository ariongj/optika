import { useParams } from 'react-router';
import { Link } from '@/lib/router-links';
import { ArrowRight, ChevronRight, Clock, FileSearch, FileText, Lock, Mail, Phone, RefreshCw, RotateCcw, Ruler, Scale, Send, ShieldCheck, Truck, type LucideIcon } from 'lucide-react';
import { CoverGround } from '@/components/brand/Logo';
import { Markdown } from '@/components/ui/Markdown';
import { ButtonLink } from '@/components/ui/Button';
import { PageHero } from '@/site/components/SectionHeading';
import { NotFoundBlock } from '@/site/components/content/NotFoundBlock';
import { C } from '@/site/components/content/dict';
import { PreviewBar } from '@/site/components/content/PreviewBar';
import { telHref, useLive, useOpenRecord } from '@/site/components/content/posts';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { useDb } from '@/store/db';
import { useSettings } from '@/store/hooks';
import { date } from '@/lib/format';
import { leadsLive } from '@/lib/leads';
import { cn } from '@/lib/utils';
import { BACKEND } from '@/lib/backend/api';

const T = defineDict({
  me: {
    eyebrow: 'Informacije za kupce',
    updated: 'Ažurirano {date}',
    pages: 'Korisne informacije',
    help_title: 'Imate pitanje?',
    help_text: 'Naš tim vam rado pomaže — pozovite nas ili pošaljite poruku, odgovaramo istog dana.',
    contact: 'Pišite nam',
    nf_eyebrow: 'Stranica nije pronađena',
    nf_title: 'Ova stranica *ne postoji*',
    nf_text: 'Možda je uklonjena ili je adresa pogrešno unesena. Evo stranica koje bi vam mogle pomoći.',
    nf_contact: 'Kontakt',
    forms_on: 'Slanje obrazaca je uključeno: ono što pošaljete putem obrazaca stiže nam e-mailom preko Web3Forms.',
    forms_off: 'Slanje obrazaca još nije uključeno: ono što unesete u obrasce ostaje samo u vašem pregledaču i ne šalje se nama niti bilo kome drugom. Pozovite nas ili nam pišite na WhatsApp ili e-mail.',
  },
  sq: {
    eyebrow: 'Informacione për klientët',
    updated: 'Përditësuar më {date}',
    pages: 'Informacione të dobishme',
    help_title: 'Keni ndonjë pyetje?',
    help_text: 'Ekipi ynë ju ndihmon me kënaqësi — na telefononi ose na shkruani, përgjigjemi të njëjtën ditë.',
    contact: 'Na shkruani',
    nf_eyebrow: 'Faqja nuk u gjet',
    nf_title: 'Kjo faqe *nuk ekziston*',
    nf_text: 'Mund të jetë hequr ose adresa është shkruar gabim. Ja disa faqe që mund t’ju ndihmojnë.',
    nf_contact: 'Kontakt',
    forms_on: 'Dërgimi i formularëve është aktiv: ajo që dërgoni përmes formularëve na arrin me e-mail përmes Web3Forms.',
    forms_off: 'Dërgimi i formularëve ende nuk është aktiv: ajo që shkruani në formularë mbetet vetëm në shfletuesin tuaj dhe nuk i dërgohet as neve, as askujt tjetër. Na telefononi ose na shkruani në WhatsApp ose me e-mail.',
  },
  en: {
    eyebrow: 'Customer information',
    updated: 'Updated {date}',
    pages: 'Useful information',
    help_title: 'Have a question?',
    help_text: 'Our team is happy to help — call us or send a message and we’ll reply the same day.',
    contact: 'Write to us',
    nf_eyebrow: 'Page not found',
    nf_title: 'This page *doesn’t exist*',
    nf_text: 'It may have been removed or the address was mistyped. Here are some pages that might help.',
    nf_contact: 'Contact',
    forms_on: 'Form sending is on: what you send through the forms reaches us by e-mail via Web3Forms.',
    forms_off: 'Form sending is not switched on yet: what you enter in the forms stays only in your browser and is not sent to us or anyone else. Call us, or write to us on WhatsApp or by e-mail.',
  },
});

const PROSE = cn(
  'text-[16px] sm:text-[17px]',
  '[&_p]:leading-[1.75] [&_li]:leading-[1.7] [&_ul:not([data-prices])]:space-y-2 [&_li::marker]:text-brand-700',
  '[&_h2]:mb-4 [&_h2]:mt-0 [&_h2]:text-[23px] [&_h2]:leading-[1.15] sm:[&_h2]:text-[26px]',
  '[&_ul[data-prices]]:list-none [&_ul[data-prices]]:space-y-0 [&_ul[data-prices]]:pl-0',
  '[&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&>ul[data-prices]:last-child]:border-b-0',
);
const LEAD = 'text-[18px] sm:text-[20px] [&_p]:leading-[1.6] [&_p]:text-ink [&>*:first-child]:mt-0 [&>*:last-child]:mb-0';
const PART = 'rounded-[20px] bg-white p-6 ring-1 ring-line sm:rounded-[24px] sm:p-8';

/** What stands before the first "## " is the lead, every "## " begins a part of its own. */
function partsOf(source: string) {
  const [first, ...rest] = source.replace(/\r\n/g, '\n').split(/^(?=## )/m);
  return first.startsWith('## ') ? { lead: '', parts: [first, ...rest] } : { lead: first.trim(), parts: rest };
}

/** The shop's own pages have a sign of their own in the list, any other page the sheet of paper. */
const PAGE_ICON: Record<string, LucideIcon> = {
  'dergesa-dhe-pagesa': Truck,
  'kthimet-dhe-garancia': RotateCcw,
  'kujdes-plus': ShieldCheck,
  'receta-dhe-pd': Ruler,
  privatesia: Lock,
  'kushtet-e-perdorimit': Scale,
};

export default function CmsPageView() {
  const { slug } = useParams();
  const t = useDict(T);
  const c = useDict(C);
  const l = useL();
  const lang = useLang();
  const settings = useSettings();
  const all = useDb((s) => s.pages);
  const live = useLive(all);
  const { record: page, preview } = useOpenRecord(all, slug);
  usePageTitle(page ? l(page.title) : t('nf_eyebrow'));

  const nav = (
    <nav aria-label={t('pages')} className="rounded-[20px] bg-white p-3 ring-1 ring-line sm:rounded-[24px]">
      <div className="meta px-3 pb-2 pt-3">{t('pages')}</div>
      <ul>
        {live.map((p) => {
          const current = p.id === page?.id;
          const Icon = PAGE_ICON[p.slug] ?? FileText;
          return (
            <li key={p.id}>
              <Link
                to={`/faqe/${p.slug}`}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'group flex items-center gap-3 rounded-2xl px-3 py-3 text-[14.5px] font-semibold transition-colors',
                  current ? 'bg-sand text-ink' : 'text-ink-soft hover:bg-sand/50 hover:text-ink',
                )}
              >
                <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors', current ? 'bg-ink text-paper' : 'bg-sand text-ink-soft group-hover:bg-white')}>
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <span className="flex-1">{l(p.title)}</span>
                <ChevronRight className={cn('h-4 w-4 transition-transform group-hover:translate-x-0.5', current ? 'text-brand-600' : 'text-ink/30')} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  if (!page) {
    return (
      <NotFoundBlock
        icon={<FileSearch className="h-7 w-7" />}
        eyebrow={t('nf_eyebrow')}
        title={t('nf_title')}
        text={t('nf_text')}
        actions={
          <>
            <ButtonLink to="/" variant="dark" iconRight={<ArrowRight className="h-4 w-4" />}>
              {c('home')}
            </ButtonLink>
            <ButtonLink to="/kontakt" variant="outline">
              {t('nf_contact')}
            </ButtonLink>
          </>
        }
      >
        {live.length > 0 && <div className="mx-auto max-w-md">{nav}</div>}
      </NotFoundBlock>
    );
  }

  const title = l(page.title);
  const { lead, parts } = partsOf(l(page.body));

  return (
    <>
      {preview && <PreviewBar editTo={`/admin/stranice/${page.id}`} />}
      <PageHero
        eyebrow={t('eyebrow')}
        title={title}
        crumbs={[{ label: title }]}
        aside={
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-muted ring-1 ring-line">
            <RefreshCw className="h-3.5 w-3.5 text-brand-600" />
            <time dateTime={page.updatedAt}>{t('updated', { date: date(page.updatedAt, lang, { day: 'numeric', month: 'long', year: 'numeric' }) })}</time>
          </div>
        }
      />

      <section className="pt-8 sm:pt-12">
        <div className="container-x grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-16">
          <article className="min-w-0 animate-fade-up space-y-4">
            {lead && (
              // (a page without any "## " is one card)
              <div className={parts.length ? 'max-w-[760px] pb-4' : PART}>
                <Markdown source={lead} className={parts.length ? LEAD : PROSE} prices />
              </div>
            )}
            {parts.map((part, i) => (
              <section key={i} className={PART}>
                <Markdown source={part} className={cn(PROSE, 'max-w-[760px]')} prices />
              </section>
            ))}
            {/* the privacy notice says whether forms are actually delivered (a Web3Forms key in the build) */}
            {/* (the server-backed shop receives its forms itself: its notice says so in the text) */}
            {page.slug === 'privatesia' && !BACKEND && (
              <p className="flex gap-3 rounded-[20px] bg-white p-6 text-[15px] leading-relaxed text-ink-soft ring-1 ring-line sm:rounded-[24px] sm:px-8">
                <Send className="mt-1 h-4 w-4 shrink-0 text-brand-600" />
                <span>{t(leadsLive ? 'forms_on' : 'forms_off')}</span>
              </p>
            )}
          </article>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {live.some((p) => p.id !== page.id) && nav}

            <div className="relative overflow-hidden rounded-[20px] bg-ink p-6 text-white sm:rounded-[24px] sm:p-7">
              <div className="bg-grain pointer-events-none absolute inset-0" />
              <CoverGround />
              <div className="relative">
                <h2 className="display text-[26px] leading-tight">{t('help_title')}</h2>
                <p className="mt-2 text-[14.5px] leading-relaxed text-paper/65">{t('help_text')}</p>
                <ul className="mt-6 space-y-3 text-[14.5px]">
                  <li>
                    <a href={telHref(settings.phone)} className="group flex items-center gap-3 font-semibold text-white">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-brand-400 ring-1 ring-white/10 transition-colors group-hover:bg-white/20">
                        <Phone className="h-4 w-4" />
                      </span>
                      {settings.phone}
                    </a>
                  </li>
                  <li>
                    <a href={`mailto:${settings.email}`} className="group flex items-center gap-3 font-semibold text-white">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-brand-400 ring-1 ring-white/10 transition-colors group-hover:bg-white/20">
                        <Mail className="h-4 w-4" />
                      </span>
                      {settings.email}
                    </a>
                  </li>
                  <li className="flex items-center gap-3 text-paper/75">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-brand-400 ring-1 ring-white/10">
                      <Clock className="h-4 w-4" />
                    </span>
                    {l(settings.hours)}
                  </li>
                </ul>
                <ButtonLink to="/kontakt" variant="light" className="mt-7 w-full" iconRight={<ArrowRight className="h-4 w-4" />}>
                  {t('contact')}
                </ButtonLink>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
