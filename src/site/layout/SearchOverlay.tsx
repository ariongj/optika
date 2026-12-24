import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { Link } from '@/lib/router-links';
import { AnimatePresence, motion } from '@/lib/motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { Img } from '@/components/ui/misc';
import { Guard, useLockBody, useWindowKeys } from '@/components/ui/Overlay';
import { Price } from '@/site/components/Price';
import { useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { common } from '@/i18n/common';
import { useUi } from '@/store/ui';
import { useActiveProducts, useCategories, useSettings } from '@/store/hooks';
import { addressLine } from '@/lib/locations';
import { searchProducts } from '@/lib/search';
import { EYEWEAR_SEARCHES } from '@/site/components/shop/searches';
import { SiteHits, searchSite } from '@/site/components/search/siteSearch';
import { useDb } from '@/store/db';
import { EyePhoto } from '@/site/look/EyePhoto';
import { focusStyle } from '@/site/look/frameFocus';
import { useWide } from '@/site/look/ground';
import { dayPhoto, knownPhoto } from '@/site/look/photos';

export function SearchOverlay() {
  const open = useUi((s) => s.searchOpen);
  const setOpen = useUi((s) => s.setSearchOpen);
  const t = useDict(site);
  const l = useL();
  const lang = useLang();
  const tc = useDict(common);
  const products = useActiveProducts();
  const cats = useCategories();
  const day = useWide();
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQ('');
      const later = setTimeout(() => input.current?.focus(), 60);
      // the browser's Back changes the page behind: the search must not stay on top of it
      const back = () => setOpen(false);
      window.addEventListener('popstate', back);
      return () => {
        clearTimeout(later);
        window.removeEventListener('popstate', back);
      };
    }
  }, [open, setOpen]);
  useLockBody(open);
  const panel = useWindowKeys(open, () => setOpen(false));

  // nor after any other move to another page
  const { pathname } = useLocation();
  const at = useRef(pathname);
  useEffect(() => {
    if (at.current !== pathname) setOpen(false);
    at.current = pathname;
  }, [pathname, setOpen]);

  const pages = useDb((s) => s.pages);
  const posts = useDb((s) => s.posts);
  const results = useMemo(() => searchProducts(products, cats, q, lang), [products, cats, q, lang]);
  const address = addressLine(useSettings());
  const siteHits = useMemo(() => searchSite(q, lang, pages, posts, address).slice(0, 4), [q, lang, pages, posts, address]);
  const popular = useMemo(() => EYEWEAR_SEARCHES[lang].filter((term) => searchProducts(products, cats, term, lang).length > 0), [products, cats, lang]);
  const close = () => setOpen(false);
  const submit = () => {
    if (!q.trim()) return;
    close();
    navigate(`/kerko?q=${encodeURIComponent(q.trim())}`);
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[85]">
          <motion.div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <Guard panel={panel} />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t('searchPlaceholder')}
            className="relative max-h-[88vh] overflow-y-auto bg-paper shadow-2xl outline-none"
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ type: 'tween', ease: [0.16, 1, 0.3, 1], duration: 0.5 }}
          >
            <div className="container-x py-6 sm:py-8">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
                className="lk-find"
              >
                <Search className="h-7 w-7 shrink-0 max-sm:hidden" />
                <input
                  ref={input}
                  type="search"
                  enterKeyHint="search"
                  aria-label={t('searchPlaceholder')}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                />
                <button type="button" onClick={close} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5" aria-label={tc('close')}>
                  <X className="h-6 w-6" />
                </button>
              </form>

              {!q.trim() ? (
                <div className="grid gap-7 pb-2 pt-6 lg:gap-9 lg:pt-8">
                  <div>
                    <div className="lk-find-label">{t('popularSearches')}</div>
                    <div className="flex flex-wrap gap-2">
                      {popular.map((p) => (
                        <button key={p} onClick={() => setQ(p)} className="lk-chip">
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="lk-find-label">{t('categories')}</div>
                    <div className="lk-find-cats" style={{ '--c': Math.min(cats.length, 4) } as CSSProperties}>
                      {cats.map((c) => {
                        const known = knownPhoto(c.image);
                        const photo = known && (day ? dayPhoto(known) : known);
                        return (
                          <Link key={c.id} to={`/produktet/${c.slug}`} onClick={close}>
                            {photo ? <EyePhoto photo={photo} at={[0.5, 0.4]} zoom={1.02} className="absolute! inset-0" /> : <Img src={c.image} small alt="" className="absolute inset-0 h-full w-full object-cover" />}
                            <span>{l(c.name)}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : results.length === 0 ? (
                siteHits.length ? (
                  <SiteHits hits={siteHits} onPick={close} cols={2} className="py-8" />
                ) : (
                  <p className="py-12 text-center text-muted">{t('noResults', { q })}</p>
                )
              ) : (
                <div className="py-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm text-muted">{t((lang === 'me' ? results.length % 10 === 1 && results.length % 100 !== 11 : results.length === 1) ? 'resultsOne' : 'results', { n: results.length })}</span>
                    <button onClick={submit} className="inline-flex min-h-11 items-center gap-1.5 text-[16px] font-semibold text-ink underline decoration-2 underline-offset-4">
                      {t('seeAll')} <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
                    {results.slice(0, 9).map((p) => (
                      <Link key={p.id} to={`/produkt/${p.slug}`} onClick={close} className="lk-find-hit">
                        <span className="lk-item-photo">
                          <Img src={p.images[0]} small alt="" style={focusStyle(p.images[0])} />
                        </span>
                        <span className="min-w-0">
                          <b className="line-clamp-2 text-[16px] leading-snug text-ink">{l(p.name)}</b>
                          <Price product={p} size="sm" className="mt-0.5" />
                        </span>
                      </Link>
                    ))}
                  </div>
                  <SiteHits hits={siteHits} onPick={close} className="mt-8" />
                </div>
              )}
            </div>
          </motion.div>
          <Guard panel={panel} after />
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
