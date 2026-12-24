import { startTransition, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './index.css';
import App from './App';
import { appPath, BASE, FILES } from './lib/paths';
import { TWO_ROOMS } from './site/look/room';
import { preloadCurrentPage, reloadOnce } from './site/pages/lazy';

/**
 * Production builds load the stylesheet without blocking the first paint (the static first screen in #root has its own
 * styles — see vite.config.ts / scripts/prerender-meta.mjs). React mounts once the sheet has applied, so the real page
 * never shows unstyled. In dev Vite injects the CSS itself and there is no such link.
 */
function cssReady(): Promise<void> {
  const link = document.querySelector<HTMLLinkElement>('link[data-app-css]');
  const done = () => {
    if (link) link.media = 'all';
  };
  if (!link || link.sheet) {
    done();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const finish = () => {
      done();
      resolve();
    };
    link.addEventListener('load', finish, { once: true });
    link.addEventListener('error', finish, { once: true });
  });
}

/**
 * Clickjacking guard. GitHub Pages can't send X-Frame-Options / CSP frame-ancestors (and browsers ignore
 * frame-ancestors in a <meta>), so a page framed by another site gets a link to open it instead of the shop. The
 * CMS previews frame the site from the same origin and keep working.
 */
function framedByOtherSite(): boolean {
  if (window.top === window.self) return false;
  try {
    return window.top!.location.origin !== window.location.origin;
  } catch {
    return true;
  }
}

/**
 * The two versions of the demo (site/look/room.ts). GitHub Pages has one 404.html for both, that of the first: an address of the
 * second one without a page of its own (/optika/2/admin/porosite) is handed over to it, which puts the address back.
 */
function handedOver(): boolean {
  if (!TWO_ROOMS) return false;
  const { pathname, search, hash } = window.location;
  const second = `${FILES}2/`;
  if (BASE === FILES && pathname.startsWith(second)) {
    window.location.replace(`${second}?go=${encodeURIComponent(pathname.slice(second.length) + search + hash)}`);
    return true;
  }
  const go = BASE === second && new URLSearchParams(search).get('go');
  if (go) window.history.replaceState(null, '', second + go.replace(/^[/\\]+/, ''));
  return false;
}

if (handedOver()) {
  // (the other version opens)
} else if (framedByOtherSite()) {
  const root = document.getElementById('root')!;
  const link = document.createElement('a');
  link.href = window.location.href;
  link.target = '_top';
  link.rel = 'noopener';
  link.textContent = 'Miftari Vision →';
  link.style.cssText = 'display:block;padding:24px;font:600 16px system-ui,sans-serif;color:#111111';
  root.replaceChildren(link);
} else {
  // Server-backed build: the shop's data (and, for staff, the session) is fetched before the first render. The demo
  // build has no such step — and no such code: the check is on the build flag itself so the import is left out.
  const boot =
    import.meta.env.VITE_BACKEND === '1'
      ? import('./lib/backend/data').then((m) => m.bootData(appPath(location.pathname))).catch(() => {})
      : Promise.resolve();
  // in a transition, so that React can pause between components instead of holding the phone up for the whole first render
  void Promise.all([cssReady(), preloadCurrentPage(appPath(location.pathname)), boot]).then(() =>
    startTransition(() =>
      createRoot(document.getElementById('root')!).render(
        <StrictMode>
          <App />
        </StrictMode>,
      ),
    ),
  );
}

// Production only: the service worker keeps build files and photos on the device for fast repeat visits on phones
// (pages are still fetched fresh — see public/sw.js).
// The second version of the demo has none: it may go away again, and a worker would stay behind on the devices.
if (import.meta.env.PROD && BASE === FILES && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
  });
}

// A preloaded chunk failed (new deploy or flaky connection): reload once to fetch the current files.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnce()) event.preventDefault();
});

// A photo that failed to load (busy server, a gap in the phone's signal) is asked for again, twice at most, instead of
// staying a broken picture until the page is reloaded. Image errors don't bubble, hence the capture phase.
const retries = new WeakMap<HTMLImageElement, { url: string; n: number }>();
window.addEventListener(
  'error',
  (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const url = img.currentSrc || img.src;
    if (!url.startsWith(window.location.origin)) return;
    const before = retries.get(img);
    const n = before?.url === url ? before.n + 1 : 1;
    if (n > 2) return;
    retries.set(img, { url, n });
    window.setTimeout(
      () => {
        // (still on the page, still the same picture, still missing)
        // eslint-disable-next-line no-self-assign
        if (img.isConnected && (img.currentSrc || img.src) === url && !img.naturalWidth) img.src = img.src;
      },
      n === 1 ? 1000 : 4000,
    );
  },
  true,
);
