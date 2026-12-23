import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { defineDict, useDict } from '@/i18n';
import { More } from '@/site/look/Rows';
import { Missing } from '@/site/look/mirror/Missing';
import { MIRROR } from '@/site/look/mirror/texts';

const T = defineDict({
  me: {
    pageTitle: 'Stranica nije pronađena',
    title: 'Ova stranica se *ne vidi jasno*.',
    text: 'Stranica koju tražite ne postoji ili je premeštena. Ostatak optike vidi se savršeno — krenite odavde.',
    requested: 'Tražena adresa',
    home: 'Na početnu',
    products: 'Pogledajte proizvode',
    searchPh: 'Tražite okvire, naočare za sunce, sočiva…',
    searchBtn: 'Traži',
  },
  sq: {
    pageTitle: 'Faqja nuk u gjet',
    title: 'Kjo faqe *nuk shihet qartë*.',
    text: 'Faqja që kërkoni nuk ekziston ose është zhvendosur. Pjesa tjetër e optikës shihet në mënyrë të përsosur — nisni nga këtu.',
    requested: 'Adresa e kërkuar',
    home: 'Në ballinë',
    products: 'Shikoni produktet',
    searchPh: 'Kërkoni korniza, syze dielli, lente…',
    searchBtn: 'Kërko',
  },
  en: {
    pageTitle: 'Page not found',
    title: 'This page is *out of focus*.',
    text: 'The page you’re looking for doesn’t exist or has moved. The rest of the store is in perfect focus — start here.',
    requested: 'Requested address',
    home: 'Back to home',
    products: 'Browse products',
    searchPh: 'Search frames, sunglasses, lenses…',
    searchBtn: 'Search',
  },
});

export default function NotFound() {
  const t = useDict(T);
  const m = useDict(MIRROR);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  usePageTitle(t('pageTitle'));

  return (
    <Missing title={t('title')} lens={m('lens_move')}>
      <p className="max-w-[46ch] leading-normal text-white/85">{t('text')}</p>
      <p className="flex min-w-0 gap-2 text-[15px] text-white/80">
        <span className="shrink-0">{t('requested')}:</span>
        <code className="truncate font-mono text-white">{pathname}</code>
      </p>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const v = q.trim();
          navigate(v ? `/kerko?q=${encodeURIComponent(v)}` : '/kerko');
        }}
        className="flex items-end gap-3"
      >
        <div className="field-box min-w-0 flex-1">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPh')} aria-label={t('searchPh')} enterKeyHint="search" className="field-in w-full outline-none" />
        </div>
        <button type="submit" aria-label={t('searchBtn')} className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-ink transition-colors hover:bg-white/85">
          <Search aria-hidden className="h-5 w-5" strokeWidth={2.4} />
        </button>
      </form>
      <div className="flex flex-wrap gap-x-8 gap-y-1">
        <More to="/">{t('home')}</More>
        <More to="/produktet">{t('products')}</More>
      </div>
    </Missing>
  );
}
