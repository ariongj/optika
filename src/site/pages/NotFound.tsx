import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { defineDict, useDict, useL } from '@/i18n';
import { useActiveProducts, useCategories } from '@/store/hooks';
import { Link } from '@/lib/router-links';
import { More } from '@/site/look/Rows';
import { Lead, Missing } from '@/site/look/mirror/Missing';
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
  const l = useL();
  const cats = useCategories();
  const products = useActiveProducts();
  const [q, setQ] = useState('');
  usePageTitle(t('pageTitle'));

  return (
    <Missing title={t('title')} lens={m('lens_move')}>
      <Lead text={t('text')} />
      <p className="lk-missing-quiet flex min-w-0 gap-2 text-[15px]">
        <span className="shrink-0">{t('requested')}:</span>
        <code className="truncate font-mono">{pathname}</code>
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
        <button type="submit" aria-label={t('searchBtn')} className="lk-missing-go">
          <Search aria-hidden className="h-5 w-5" strokeWidth={2.4} />
        </button>
      </form>
      <div className="flex flex-wrap gap-x-8 gap-y-1">
        <More to="/">{t('home')}</More>
        <More to="/produktet">{t('products')}</More>
      </div>
      {/* straight to a shelf, with what stands on it */}
      <ul className="lk-missing-quiet flex flex-wrap gap-x-6 text-[15px]">
        {cats.map((c) => (
          <li key={c.id}>
            <Link to={`/produktet/${c.slug}`} className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:underline">
              {l(c.name)} <span className="font-mono text-[14px]">{products.filter((p) => p.categoryId === c.id).length}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Missing>
  );
}
