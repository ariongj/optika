import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Phone, RotateCw } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { defineDict, useDict } from '@/i18n';
import { href } from '@/lib/paths';
import { useWide } from '@/site/look/ground';
import { Missing } from '@/site/look/mirror/Missing';

const T = defineDict({
  me: {
    title: 'Stranica se nije učitala do kraja',
    text: 'Verovatno je veza na trenutak prekinuta ili smo upravo objavili novu verziju sajta. Osvežite stranicu — trebalo bi da radi.',
    reload: 'Pokušajte ponovo',
    home: 'Početna',
    call: 'Ili nas pozovite',
    lens: 'Sočivo — pomera se strelicama',
  },
  sq: {
    title: 'Faqja nuk u ngarkua plotësisht',
    text: 'Ndoshta lidhja u ndërpre për një çast ose sapo publikuam një version të ri të faqes. Rifreskoni faqen — duhet të funksionojë.',
    reload: 'Provo përsëri',
    home: 'Ballina',
    call: 'Ose na telefononi',
    lens: 'Lente — lëvizeni me shigjeta',
  },
  en: {
    title: 'This page didn’t finish loading',
    text: 'The connection probably dropped for a moment, or we have just published a new version of the site. Refresh the page — it should work.',
    reload: 'Try again',
    home: 'Home',
    call: 'Or give us a call',
    lens: 'Lens — move it with the arrow keys',
  },
});

/**
 * Router error screen (storefront and CMS). Shown instead of React Router's developer screen — most often a
 * code-split file that failed to download on a weak connection (retries and one automatic reload come first).
 * Self-contained: it renders outside the site layout, with no data of the shop and no code that is loaded later.
 */
export default function RouteError() {
  const error = useRouteError();
  const t = useDict(T);
  const day = useWide();
  if (import.meta.env.DEV) console.error(error);
  const status = isRouteErrorResponse(error) ? error.status : null;
  return (
    <main className="relative bg-ink lg:bg-(--lk-white)">
      <a href={href('/')} className="absolute left-4 top-4 z-10 inline-flex min-h-11 items-center text-white sm:left-6 lg:left-12 lg:text-[#0d0d0d]" aria-label={t('home')}>
        <Logo tone={day ? 'dark' : 'light'} className="h-8 max-w-full" />
      </a>
      <Missing title={t('title')} lens={t('lens')} fours={status === 404} className="min-h-svh!">
        <p className="max-w-[46ch] leading-normal">{t('text')}</p>
        {status && <p className="lk-missing-quiet font-mono text-[15px]">HTTP {status}</p>}
        <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
          <button type="button" onClick={() => location.reload()} className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-full bg-brand-400 px-7 text-[16px] font-bold text-[#111] transition-colors hover:bg-brand-300">
            <RotateCw aria-hidden className="h-[18px] w-[18px]" strokeWidth={2.4} /> {t('reload')}
          </button>
          <a href={href('/')} className="inline-flex min-h-11 items-center text-[17px] font-bold underline decoration-2 underline-offset-[0.34em]">
            {t('home')}
          </a>
        </div>
        <p className="flex flex-wrap items-center gap-x-3 text-[17px]">
          <Phone aria-hidden className="h-5 w-5" />
          <span>{t('call')}:</span>
          <a href="tel:+38343777667" className="inline-flex min-h-11 items-center font-bold underline-offset-4 hover:underline">
            +383 43 777 667
          </a>
        </p>
      </Missing>
    </main>
  );
}
