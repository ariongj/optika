// Base-path helpers. The app runs at the domain root (Vercel/Netlify, dev server) and under a sub-path on
// GitHub Pages (`/optika/`). react-router <Link>/navigate() already add the base (router basename); use these
// helpers for RAW URLs only: <a href>, <iframe src>, window.open(), location.href, fetch() of public files.

/** Vite base with a trailing slash, e.g. "/" or "/optika/". */
export const BASE = import.meta.env.BASE_URL || '/';

/**
 * Where the files of public/ lie (photos, fonts, the try-on runtime). The same as BASE, except in the second version of the
 * demo (/optika/2/), which has its own pages and code but shares the files of the first one (FILES_BASE in vite.config.ts).
 */
export const FILES: string = import.meta.env.VITE_FILES_BASE || BASE;

/** Router basename: the base without its trailing slash ("/" stays "/"). */
export const BASENAME = BASE === '/' ? '/' : BASE.replace(/\/+$/, '');

const isExternal = (p: string) => /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(p);
/** Already a full path of this version, or one of a shared file. */
const isPrefixed = (p: string) => (BASE !== '/' && (p === BASENAME || p.startsWith(BASE))) || (FILES !== BASE && p.startsWith(FILES));

/** App path → URL under the deployment base: href('/admin/faktura/o_1001') → '/optika/admin/faktura/o_1001'. */
export function href(path: string): string {
  if (!path || isExternal(path) || isPrefixed(path)) return path;
  return BASE + path.replace(/^\/+/, '');
}

/** Public-folder file → URL under the base: asset('/images/hero/living.webp'). */
export function asset(path: string): string {
  if (!path || isExternal(path) || isPrefixed(path)) return path;
  return FILES + path.replace(/^\/+/, '');
}

/** Strip the base from a pathname (location.pathname → app path). */
export function appPath(pathname: string): string {
  if (BASE === '/' || !pathname.startsWith(BASENAME)) return pathname;
  return pathname.slice(BASENAME.length) || '/';
}
