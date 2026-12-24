// The foot of every page: is the shop open, its number in large, where it is, the newsletter, the CMS's footer menu and the
// legal line. On the checkout only the legal line (`bare`). Black; light grey on computers in the white room (look/room.ts).
import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, ArrowUp, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@/lib/router-links';
import { InstagramIcon, FacebookIcon, WhatsAppIcon } from '@/components/brand/Social';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { useCategories, useSettings } from '@/store/hooks';
import { useDb } from '@/store/db';
import { isPromo } from '@/admin/components/menus/links';
import { useNavMenu, useSaleHref } from '@/admin/components/menus/useNav';
import { cn, isFilled, scrollMotion } from '@/lib/utils';
import { notifyNewsletter } from '@/lib/leads';
import { CARD_PAYMENTS } from '@/lib/launch';
import { BACKEND } from '@/lib/backend/api';
import { formErrorKey, sendSubscribe, visitorErrors } from '@/lib/backend/visitor';
import { isBookingHref, openBooking } from '@/site/components/utility/Booking';
import { useLive } from '@/site/components/content/posts';
import { waDigits } from '@/lib/format';
import { useWide as useDay } from '@/site/look/ground';
import { ROOM } from '@/site/look/room';
import { useOpenLine } from '@/site/look/time';
import { LangWords } from './LangWords';
import { SiteLogo } from './SiteLogo';

/** Footer-only copy (the shared footer strings live in `site`). */
const F = defineDict({
  me: { group: 'Deo grupe Miftari Vision Group', vatNo: 'PDV br.', country: 'Kosovo', bank: 'Uplata na račun' },
  sq: { group: 'Pjesë e Miftari Vision Group', vatNo: 'Nr. TVSH', country: 'Kosovë', bank: 'Transfertë bankare' },
  en: { group: 'Part of Miftari Vision Group', vatNo: 'VAT no.', country: 'Kosovo', bank: 'Bank transfer' },
});

/** The member companies of Miftari Vision Group (the parent company). */
const DIVISIONS = ['Klinika Miftari', 'Miftari Vision', 'Optical Lab'];

/** `bare`: only the legal line. `flush`: the page above ends in a ground of its own (no white gap before the footer). */
export function Footer({ bare = false, flush = false }: { bare?: boolean; flush?: boolean }) {
  const t = useDict(site);
  const f = useDict(F);
  const l = useL();
  const settings = useSettings();
  const line = useOpenLine();
  const ig = (settings.instagram ?? '').trim().replace(/^@/, '');
  const wa = waDigits(settings.whatsapp);
  // a longer number than "+383 43 777 667" takes a second line on a phone, broken between two groups of digits
  const digits = settings.phone.trim().split(/\s+/);
  const half = Math.ceil(digits.length / 2);
  // on computers one large number across the page; black there in the sand room, light grey in the white one
  const large = useDay();
  const day = large && ROOM === 'white';

  return (
    <footer data-ground={day ? 'light' : 'dark'} className={cn('lk-foot', !day && 'on-dark')} data-large={large || undefined} data-flush={flush || bare || undefined} data-bare={bare || undefined}>
      <div className="lk-foot-in">
        {!bare && (
          <>
            <div className="lk-foot-top">
              <div className="lk-foot-reach">
                <p className="lk-foot-open">{line.text}</p>
                {settings.phone && (
                  <a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`} className="lk-foot-phone" aria-label={settings.phone}>
                    <span>{digits.slice(0, half).join(' ')}</span> <span>{digits.slice(half).join(' ')}</span>
                  </a>
                )}
                <ul className="lk-foot-where">
                  <li>
                    <a href={settings.mapUrl} target="_blank" rel="noreferrer">
                      {settings.address}, {settings.city}, {f('country')}
                    </a>
                  </li>
                  <li>
                    <span>{l(settings.hours)}</span>
                  </li>
                  <li>
                    <a href={`mailto:${settings.email}`}>{settings.email}</a>
                  </li>
                  {wa && (
                    <li>
                      <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
                        WhatsApp
                      </a>
                    </li>
                  )}
                </ul>
              </div>
              <Newsletter />
            </div>
            <Menus />
            <div className="lk-foot-about">
              <span className="max-md:hidden">
                <SiteLogo tone={day ? 'dark' : 'light'} className="h-8" />
              </span>
              <p>
                {l(settings.about) || t('footerAbout')}{' '}
                <span>
                  {f('group')}: {DIVISIONS.join(' · ')}.
                </span>
              </p>
              <div className="lk-foot-social">
                {ig && (
                  <a href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noreferrer" aria-label={`Instagram @${ig}`}>
                    <InstagramIcon className="lk-ico" />
                  </a>
                )}
                {settings.facebook && (
                  <a href={settings.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                    <FacebookIcon className="lk-ico" />
                  </a>
                )}
                {wa && (
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                    <WhatsAppIcon className="lk-ico" />
                  </a>
                )}
              </div>
            </div>
          </>
        )}
        <Legal />
      </div>
    </footer>
  );
}

function Legal() {
  const t = useDict(site);
  const f = useDict(F);
  const settings = useSettings();
  const pays = [
    // (the server-backed build takes no card payments)
    ...(settings.payments.card && CARD_PAYMENTS && !BACKEND ? ['VISA', 'Mastercard', 'Maestro'] : []),
    ...(settings.payments.bank ? [f('bank')] : []),
    ...(settings.payments.cod ? [t('payCod')] : []),
  ];
  return (
    <div className="lk-foot-legal">
      <p>
        © {new Date().getFullYear()} {settings.legalName}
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
      {pays.length > 0 && <p>{pays.join(' · ')}</p>}
      <div className="lk-foot-end">
        <LangWords />
        <Link to="/admin">{t('adminLink')}</Link>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: scrollMotion() })}>
          {t('backToTop')} <ArrowUp aria-hidden className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Newsletter() {
  const t = useDict(site);
  const lang = useLang();
  const tv = useDict(visitorErrors);
  const [email, setEmail] = useState('');
  // server-backed build: the newsletter sign-up is on its way to the shop's server
  const [subscribing, setSubscribing] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const done = () => {
    toast.success(t('subscribed'));
    setEmail('');
    // out of the field: the keyboard of a phone goes away, and the black bar comes back
    field.current?.blur();
  };
  const submit = (e: FormEvent) => {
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
          done,
          (err) => toast.error(tv(formErrorKey(err))),
        )
        .finally(() => setSubscribing(false));
      return;
    }
    notifyNewsletter(email.trim()); // e-mail to the shop
    done();
  };
  return (
    <form onSubmit={submit} className="lk-foot-news">
      <h2>{t('newsTitle')}</h2>
      <p>{t('newsText')}</p>
      <div>
        <input ref={field} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('newsPlaceholder')} aria-label={t('newsPlaceholder')} />
        <button type="submit" disabled={subscribing}>
          {t('subscribe')} <ArrowRight aria-hidden className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Links: the CMS footer menu, or the built-in ones while it is empty  */
/* ------------------------------------------------------------------ */
interface FooterLinkItem {
  id: string;
  label: string;
  to: string;
  external: boolean;
  promo?: boolean;
}
interface FooterGroup {
  id: string;
  heading: string;
  to: string;
  external: boolean;
  links: FooterLinkItem[];
}

function FooterLink({ node, className, children }: { node: Pick<FooterLinkItem, 'to' | 'external'>; className?: string; children: ReactNode }) {
  if (isBookingHref(node.to))
    return (
      <button type="button" onClick={() => openBooking()} className={className}>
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

/** Top-level items with sub-links are groups (heading + links); loose top-level links share one without a heading. */
function useFooterGroups(): FooterGroup[] {
  const nodes = useNavMenu('footer');
  const l = useL();
  const t = useDict(site);
  const saleTo = useSaleHref();
  const cats = useCategories();
  const pages = useLive(useDb((s) => s.pages));
  return useMemo(() => {
    if (nodes.length) {
      const link = (n: (typeof nodes)[number]): FooterLinkItem => ({ id: n.id, label: l(n.label), to: n.to, external: n.external, promo: isPromo(n) });
      const out: FooterGroup[] = nodes.filter((n) => n.children.length).map((n) => ({ id: n.id, heading: l(n.label), to: n.to, external: n.external, links: n.children.map(link) }));
      const loose = nodes.filter((n) => !n.children.length);
      if (loose.length) out.push({ id: 'loose', heading: '', to: '', external: false, links: loose.map(link) });
      return out;
    }
    const own = (to: string, label: string, promo = false): FooterLinkItem => ({ id: to, label, to, external: false, promo });
    const help = pages.filter((p) => p.showInFooter).map((p) => own(`/faqe/${p.slug}`, l(p.title)));
    const group = (id: string, heading: string, links: FooterLinkItem[]): FooterGroup => ({ id, heading, to: '', external: false, links });
    return [
      group('shop', t('footer_shop'), [
        ...cats.map((c) => own(`/produktet/${c.slug}`, l(c.name))),
        ...(saleTo ? [own(saleTo, t('sale'), true)] : []),
        own('/provo-virtualisht', t('nav_tryon')),
        own('/matja-pd', t('nav_pd')),
      ]),
      group('company', t('footer_company'), [own('/rreth-nesh', t('nav_about')), own('/sherbimet', t('nav_services')), own('/lookbook', t('nav_projects')), own('/keshilla', t('nav_blog')), own('/kontakt', t('nav_contact'))]),
      ...(help.length ? [group('help', t('footer_help'), help)] : []),
    ];
  }, [nodes, l, t, saleTo, cats, pages]);
}

/** md and up: the groups as columns; phones: lines that open, with full-height tap rows. */
const WIDE = '(min-width: 768px)';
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

function Menus() {
  const groups = useFooterGroups();
  const wide = useWide();
  const list = (g: FooterGroup) => (
    <ul>
      {g.links.map((n) => (
        <li key={n.id}>
          <FooterLink node={n} className={cn(n.promo && 'lk-foot-promo')}>
            {n.label}
          </FooterLink>
        </li>
      ))}
    </ul>
  );
  const letters = (g: FooterGroup) => Math.min(26, Math.max(14, ...g.links.map((n) => [...n.label].length)));
  const cols = groups.length < 2 || groups.length > 3 ? undefined : groups.map((g) => `minmax(0, ${letters(g)}fr)`).join(' ');
  return (
    <div className="lk-foot-menus" style={{ '--groups': groups.length, ...(cols && { '--cols': cols }) } as React.CSSProperties}>
      {groups.map((g) =>
        wide || !g.heading ? (
          <div key={g.id} data-long={g.links.length > 5 || undefined}>
            {g.heading && <h2>{g.to ? <FooterLink node={g}>{g.heading}</FooterLink> : g.heading}</h2>}
            {list(g)}
          </div>
        ) : (
          <details key={g.id}>
            <summary>
              {g.heading}
              <Plus aria-hidden className="lk-ico" strokeWidth={1.75} />
            </summary>
            {list(g)}
          </details>
        ),
      )}
    </div>
  );
}
