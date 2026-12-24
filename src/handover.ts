// The two versions of the demo (site/look/room.ts). GitHub Pages has one 404.html for both, that of the first: an address of the
// second one without a page of its own (/optika/2/admin/porosite) is handed over to it as /optika/2/?go=admin/porosite, and here
// it puts the address back. The first import of main.tsx: the router reads the address as soon as its module is there.
import { BASE, FILES } from './lib/paths';
import { TWO_ROOMS } from './site/look/room';

function handOver(): boolean {
  if (!TWO_ROOMS) return false;
  const { pathname, search, hash } = window.location;
  const second = `${FILES}2/`;
  if (BASE === FILES && pathname.startsWith(second)) {
    window.location.replace(`${second}?go=${encodeURIComponent(pathname.slice(second.length) + search + hash)}`);
    return true;
  }
  const go = BASE === second && new URLSearchParams(search).get('go');
  // (always an address of this version: whatever stands there goes behind /optika/2/)
  if (go) window.history.replaceState(null, '', second + go.replace(/^[/\\]+/, ''));
  return false;
}

/** The other version is opening: nothing to draw here. */
export const LEAVING = handOver();
