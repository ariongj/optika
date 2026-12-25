import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, ChevronDown, Clock, Mail, MapPin, Phone, ArrowUp, ScanFace } from 'lucide-react';
import { toast } from 'sonner';
import { SiteLogo } from './SiteLogo';
import { InstagramIcon, FacebookIcon, WhatsAppIcon } from '@/components/brand/Social';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { useCategories, useSettings } from '@/store/hooks';
import { useDb } from '@/store/db';
import { isPromo, type NavNode } from '@/admin/components/menus/links';
import { useNavMenu, useSaleHref } from '@/admin/components/menus/useNav';
import { cn, isFilled, scrollMotion } from '@/lib/utils';
import { notifyNewsletter } from '@/lib/leads';
import { CARD_PAYMENTS } from '@/lib/launch';
import { BACKEND } from '@/lib/backend/api';
import { formErrorKey, sendSubscribe, visitorErrors } from '@/lib/backend/visitor';
import { isBookingHref, openBooking } from '@/site/components/utility/Booking';
import { useLive } from '@/site/components/content/posts';
import { waDigits } from '@/lib/format';

/** Footer-only copy (the shared footer strings live in `site`). */
const F = defineDict({
  me: { group: 'Deo grupe Miftari Vision Group', vatNo: 'PDV br.', country: 'Kosovo', bank: 'Uplata na račun' },
  sq: { group: 'Pjesë e Miftari Vision Group', vatNo: 'Nr. TVSH', country: 'Kosovë', bank: 'Transfertë bankare' },
  en: { group: 'Part of Miftari Vision Group', vatNo: 'VAT no.', country: 'Kosovo', bank: 'Bank transfer' },
});

/** The three parts of the group, shown under the logo. */
/** The member companies of Miftari Vision Group (the parent company). */
const DIVISIONS = ['Klinika Miftari', 'Miftari Vision', 'Optical Lab'];

const socialCls = 'grid h-10 w-10 place-items-center rounded-full bg-white/[0.08] transition-colors hover:bg-white hover:text-ink';

/** `dark`: on the dark smart-glasses page — no gap above, and the same near-black as the page. `flush`: no gap above. */
export function Footer({ dark = false, flush = false }: { dark?: boolean; flush?: boolean }) {
  const t = useDict(site);
  const f = useDict(F);
  const l = useL();
  const settings = useSettings();
  const groups = useGroups();
  const [email, setEmail] = useState('');
  // server-backed build: the newsletter sign-up is on its way to the shop's server
  const lang = useLang();
  const tv = useDict(visitorErrors);
  const [subscribing, setSubscribing] = useState(false);
  const year = new Date().getFullYear();
  const ig = (settings.instagram ?? '').trim().replace(/^@/, '');
  const wa = waDigits(settings.whatsapp);
  const pays = [
    // (the server-backed build takes no card payments)
    ...(settings.payments.card && CARD_PAYMENTS && !BACKEND ? ['VISA', 'Mastercard', 'Maestro'] : []),
    ...(settings.payments.bank ? [f('bank')] : []),
    ...(settings.payments.cod ? [t('payCod')] : []),
  ];

  return (
    <footer className={`relative overflow-hidden text-paper ${dark ? 'border-t border-white/[0.08] bg-[#0d0d0d]' : flush ? 'bg-ink' : 'mt-24 bg-ink'}`}>
      <div className="bg-grain pointer-events-none absolute inset-0 opacity-60" />
      <div className="container-x relative">
        {/* Newsletter */}
        {/* minmax(0,1fr): the e-mail field's built-in width must not widen the column past a narrow phone's screen */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 border-b border-white/10 py-14 lg:grid-cols-2 lg:items-end">
          <div className="min-w-0">
            <h2 className="display max-w-lg text-3xl leading-[1.1] text-white sm:text-4xl">{t('newsTitle')}</h2>
            <p className="mt-3 max-w-md text-[15px] text-paper/60">{t('newsText')}</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              // the browser itself accepts an address without a dot (ana@gmail)
              if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
                toast.error(t('f_invalidEmail'));
                return;
              }
              if (BACKEND) {
                // The sign-up goes to the shop's server together with the words shown above the field and on the
                // button — kept as the record of what the visitor agreed to. "Subscribed" only once it is saved.
                if (subscribing) return;
                setSubscribing(true);
                sendSubscribe(email.trim(), lang, `${t('newsTitle')} — ${t('newsText')} [${t('subscribe')}]`, 'footer')
                  .then(
                    () => {
                      toast.success(t('subscribed'));
                      setEmail('');
                    },
                    (err) => toast.error(tv(formErrorKey(err))),
                  )
                  .finally(() => setSubscribing(false));
                return;
              }
              notifyNewsletter(email.trim()); // e-mail to the shop
              toast.success(t('subscribed'));
              setEmail('');
            }}
            className="flex w-full min-w-0 max-w-lg gap-2 rounded-full bg-white/[0.07] p-1.5 ring-1 ring-white/10 focus-within:ring-white/30 lg:justify-self-end"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('newsPlaceholder')}
              aria-label={t('newsPlaceholder')}
              className="min-w-0 flex-1 bg-transparent px-4 text-[15px] text-white outline-none placeholder:text-paper/60"
            />
            <button type="submit" disabled={subscribing} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-sand disabled:opacity-60">
              {t('subscribe')} <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Columns */}
        <div className={cn('grid gap-10 py-14 sm:grid-cols-2 lg:gap-x-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2.4fr)_minmax(0,2.4fr)_minmax(0,3.2fr)]', WIDE_COLS[groups.length])}>
          <div>
            <SiteLogo tone="light" className="h-10" />
            <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-paper/60">{l(settings.about) || t('footerAbout')}</p>
            <div className="mt-5">
              <div className="meta text-paper/65">{f('group')}</div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {DIVISIONS.map((d) => (
                  <span key={d} className="rounded-full border border-white/12 px-2.5 py-1 text-[11.5px] font-semibold text-paper/70">
                    {d}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-6 flex gap-2">
              {ig && (
                <a href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noreferrer" className={socialCls} aria-label="Instagram">
                  <InstagramIcon className="h-[18px] w-[18px]" />
                </a>
              )}
              {settings.facebook && (
                <a href={settings.facebook} target="_blank" rel="noreferrer" className={socialCls} aria-label="Facebook">
                  <FacebookIcon className="h-[18px] w-[18px]" />
                </a>
              )}
              {wa && (
                <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className={socialCls} aria-label="WhatsApp">
                  <WhatsAppIcon className="h-[18px] w-[18px]" />
                </a>
              )}
            </div>
          </div>

          <LinkColumns groups={groups} />

          <div>
            <h3 className={headCls}>{t('footer_contact')}</h3>
            <ul className="text-[14.5px] text-paper/80 max-sm:[&>li]:min-h-11 sm:space-y-4 lg:text-[13.5px]">
              <li className="flex items-center gap-3 sm:items-start">
                <MapPin className="sm:mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                <a href={settings.mapUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center hover:text-white max-sm:min-h-11 pointer-fine:min-h-0">
                  {settings.address}, {settings.city}, {f('country')}
                </a>
              </li>
              <li className="flex items-center gap-3 sm:items-start">
                <Phone className="h-4 w-4 shrink-0 text-brand-400 sm:mt-0.5" />
                <span>
                  <a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`} className="inline-flex min-h-10 items-center hover:text-white pointer-fine:min-h-0">
                    {settings.phone}
                  </a>
                  {wa && (
                    <>
                      <span className="text-paper/35"> · </span>
                      <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center hover:text-white pointer-fine:min-h-0">
                        WhatsApp
                      </a>
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-center gap-3 sm:items-start">
                <Mail className="h-4 w-4 shrink-0 text-brand-400 sm:mt-0.5" />
                <a href={`mailto:${settings.email}`} className="inline-flex min-h-10 items-center hover:text-white pointer-fine:min-h-0">
                  {settings.email}
                </a>
              </li>
              <li className="flex items-center gap-3 sm:items-start">
                <Clock className="h-4 w-4 shrink-0 text-brand-400 sm:mt-0.5" />
                <span>{l(settings.hours)}</span>
              </li>
              {ig && (
                <li className="flex items-center gap-3 sm:items-start">
                  <InstagramIcon className="h-4 w-4 shrink-0 text-brand-400 sm:mt-0.5" />
                  <a href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center hover:text-white pointer-fine:min-h-0">
                    @{ig}
                  </a>
                </li>
              )}
            </ul>
            {pays.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {pays.map((p) => (
                  <span key={p} className="rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-bold tracking-wide text-paper/70">
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-x-10 gap-y-3 border-t border-white/10 py-6 text-[12.5px] text-paper/65 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p>
              © {year} {settings.legalName}
              {isFilled(settings.pib) && (
                <>
                  {' '}
                  · {t('taxId')} {settings.pib}
                </>
              )}
              {isFilled(settings.pdv) && (
                <>
                  {' '}
                  · {f('vatNo')} {settings.pdv}
                </>
              )}{' '}
              · {t('rights')}
            </p>
            {/* never on the server-backed shop: orders there are real (as DemoBadge in SiteLayout) */}
            {settings.demoBanner && !BACKEND && (
              <p>
                {t('demoBanner')}{' '}
                <Link to="/admin" className="tap link-u whitespace-nowrap font-semibold text-paper/85 hover:text-white">
                  {t('demoBannerCta')} →
                </Link>
              </p>
            )}
          </div>
          <span className="flex shrink-0 items-center gap-5">
            <Link to="/admin" className="inline-flex min-h-10 items-center hover:text-white pointer-fine:min-h-0">
              {t('adminLink')}
            </Link>
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: scrollMotion() })} className="inline-flex min-h-10 items-center gap-1.5 hover:text-white pointer-fine:min-h-0">
              {t('backToTop')} <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Link columns: the CMS footer menu, or the built-in links             */
/* ------------------------------------------------------------------ */
const headCls = 'meta mb-4 text-paper/65';

interface FooterItem {
  id: string;
  label: string;
  to: string;
  external: boolean;
  promo?: boolean;
}
interface FooterGroup {
  id: string;
  /** '' = loose links of the menu, without a heading */
  heading: string;
  to: string;
  external: boolean;
  links: FooterItem[];
}

/** Top-level items with sub-links become groups (heading + links); loose top-level links share one. */
function useGroups(): FooterGroup[] {
  const t = useDict(site);
  const l = useL();
  const nodes = useNavMenu('footer');
  const saleTo = useSaleHref();
  const cats = useCategories();
  const pages = useLive(useDb((s) => s.pages)).filter((p) => p.showInFooter);
  if (nodes.length) {
    const item = (n: NavNode): FooterItem => ({ id: n.id, label: l(n.label), to: n.to, external: n.external, promo: isPromo(n) });
    const groups = nodes.filter((n) => n.children.length).map((n): FooterGroup => ({ id: n.id, heading: l(n.label), to: n.to, external: n.external, links: n.children.map(item) }));
    const loose = nodes.filter((n) => !n.children.length);
    return loose.length ? [...groups, { id: 'loose', heading: '', to: '', external: false, links: loose.map(item) }] : groups;
  }
  // while the footer menu has no visible links
  const group = (id: string, heading: string, links: [string, string, boolean?][]): FooterGroup => ({
    id,
    heading,
    to: '',
    external: false,
    links: links.map(([to, label, promo]) => ({ id: to, label, to, external: false, promo })),
  });
  return [
    group('shop', t('footer_shop'), [
      ...cats.map((c): [string, string] => [`/produktet/${c.slug}`, l(c.name)]),
      ...(saleTo ? [[saleTo, t('sale'), true] as [string, string, boolean]] : []),
      ['/provo-virtualisht', t('nav_tryon')],
      ['/matja-pd', t('nav_pd')],
    ]),
    group('company', t('footer_company'), [
      ['/rreth-nesh', t('nav_about')],
      ['/sherbimet', t('nav_services')],
      ['/lookbook', t('nav_projects')],
      ['/keshilla', t('nav_blog')],
      ['/kontakt', t('nav_contact')],
    ]),
    ...(pages.length ? [group('help', t('footer_help'), pages.map((p): [string, string] => [`/faqe/${p.slug}`, l(p.title)]))] : []),
  ];
}

/**
 * From 1280 px every group (up to three) has a column of its own; below that, and with more, they are stacked in two. The last
 * column is as wide as the address and the hours need, so that they stand on one line.
 */
const WIDE_COLS: Record<number, string> = {
  2: 'xl:grid-cols-[minmax(0,2.6fr)_minmax(0,2fr)_minmax(0,2fr)_fit-content(340px)]',
  3: 'xl:grid-cols-[minmax(0,2.6fr)_minmax(0,1.95fr)_minmax(0,1.5fr)_minmax(0,2fr)_fit-content(340px)]',
};

/** Router link or external link with the footer styling. */
function FooterLink({ node, className, children }: { node: Pick<NavNode, 'to' | 'external'>; className: string; children: ReactNode }) {
  if (isBookingHref(node.to))
    return (
      <button type="button" onClick={() => openBooking()} className={cn('text-left', className)}>
        {children}
      </button>
    );
  return node.external ? (
    <a href={node.to} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link to={node.to} className={className}>
      {children}
    </Link>
  );
}

/** Virtual try-on link: a small face-scan icon and a "new" tag. */
function TryOnLabel({ label }: { label: string }) {
  const tc = useDict(common);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <ScanFace className="h-3.5 w-3.5 text-brand-400" />
      {label}
      <span className="ml-1 rounded-full border border-white/20 px-1.5 py-px font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-brand-400">{tc('badge_new')}</span>
    </span>
  );
}

const isTryOn = (n: FooterItem) => !n.external && n.to.split(/[?#]/)[0] === '/provo-virtualisht';
const labelOf = (n: FooterItem) => (isTryOn(n) ? <TryOnLabel label={n.label} /> : n.label);

function LinkColumns({ groups }: { groups: FooterGroup[] }) {
  const wide = useWide();
  if (!wide)
    return (
      <div className="-my-4 border-t border-white/10">
        {groups.map((g) =>
          g.heading ? (
            <details key={g.id} className="group border-b border-white/10">
              <summary className="meta flex h-14 cursor-pointer list-none items-center justify-between text-paper/70 [&::-webkit-details-marker]:hidden">
                {g.heading}
                <ChevronDown className="h-4 w-4 transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <ul className="-mt-1 pb-4 text-[15px]">
                {g.links.map((n) => (
                  <li key={n.id}>
                    <FooterLink node={n} className={cn('flex min-h-11 items-center', n.promo ? 'font-semibold text-brand-400' : 'text-paper/80')}>
                      {labelOf(n)}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <ul key={g.id} className="py-3 text-[15px]">
              {g.links.map((n) => (
                <li key={n.id}>
                  <FooterLink node={n} className="flex min-h-11 items-center text-paper/80">
                    {labelOf(n)}
                  </FooterLink>
                </li>
              ))}
            </ul>
          ),
        )}
      </div>
    );
  const split = Math.floor(groups.length / 2);
  const slots = groups.length === 1 ? [groups] : [groups.slice(0, split), groups.slice(split)];
  const own = !!WIDE_COLS[groups.length];
  return (
    <>
      {slots.map((slot, si) => (
        <div key={si} className={cn(groups.length === 1 && 'lg:col-span-2', own && 'xl:contents')}>
          {slot.map((g, gi) => (
            <div key={g.id} className={cn(gi > 0 && 'mt-8', gi > 0 && own && 'xl:mt-0')}>
              {g.heading && (
                <h3 className={headCls}>
                  {g.to ? (
                    <FooterLink node={g} className="transition-colors hover:text-white">
                      {g.heading}
                    </FooterLink>
                  ) : (
                    g.heading
                  )}
                </h3>
              )}
              <ul className="space-y-2.5 text-[14.5px]">
                {g.links.map((n) => (
                  <li key={n.id}>
                    <FooterLink node={n} className={cn('link-u hover:text-white', n.promo ? 'font-semibold text-brand-400' : 'text-paper/80')}>
                      {labelOf(n)}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

/** sm and up: link groups as columns; phones: collapsible groups with full-height tap rows. */
const WIDE = '(min-width: 640px)';
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}
