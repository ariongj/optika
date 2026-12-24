// The demo is online in two tones (look/room.ts): "Versioni 1 2" in the announcement line, on computers. Each number opens the
// page the visitor is on in that version; bag, saved frames and language go along, both read the same browser storage.
import { useLocation } from 'react-router';
import { defineDict, useDict } from '@/i18n';
import { slashed } from '@/lib/router-links';
import { ROOMS } from '@/site/look/room';

const T = defineDict({
  sq: { version: 'Versioni', r1: 'Versioni 1: pak më i errët', r2: 'Versioni 2: i bardhë' },
  en: { version: 'Version', r1: 'Version 1: a little darker', r2: 'Version 2: white' },
  me: { version: 'Verzija', r1: 'Verzija 1: malo tamnija', r2: 'Verzija 2: bela' },
});

export function RoomSwitch() {
  const t = useDict(T);
  const { pathname, search, hash } = useLocation();
  const here = slashed(pathname).replace(/^\/+/, '') + search + hash;
  return (
    <span role="group" aria-label={t('version')} className="lk-line-rooms">
      <span aria-hidden>{t('version')}</span>
      {ROOMS.map((r) => (
        <a key={r.n} href={r.base + here} aria-current={r.here ? 'true' : undefined} aria-label={t(r.n === 1 ? 'r1' : 'r2')} title={t(r.n === 1 ? 'r1' : 'r2')}>
          {r.n}
        </a>
      ))}
    </span>
  );
}
