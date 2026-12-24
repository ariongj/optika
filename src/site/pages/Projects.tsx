import { useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { ButtonLink } from '@/components/ui/Button';
import { openBooking } from '@/site/components/utility/Booking';
import { C } from '@/site/components/company/Blocks';
import { ProjectLightbox } from '@/site/components/company/ProjectLightbox';
import { useHomeData } from '@/site/components/company/data';
import { Band } from '@/site/look/Band';
import { useGround } from '@/site/look/ground';
import { Crumbs, Words } from '@/site/look/openings';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { Story, storyOrder, storyPhoto, storyRows } from '@/site/look/mirror/Story';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { useDb } from '@/store/db';

const T = defineDict({
  me: {
    title: 'Naočare koje *pričaju priču*',
    all: 'Sve',
    filter: 'Filtriraj po temi',
    showing: 'Prikazano {n} od {total}',
    view: 'Otvori priču',
    emptyTitle: 'Uskoro nove priče',
    emptyText: 'Lookbook se upravo dopunjava novom kampanjom. Svratite ponovo za nekoliko dana.',
  },
  sq: {
    title: 'Syze që *tregojnë një histori*',
    all: 'Të gjitha',
    filter: 'Filtro sipas temës',
    showing: 'Shfaqen {n} nga {total}',
    view: 'Hap historinë',
    emptyTitle: 'Së shpejti histori të reja',
    emptyText: 'Lookbook-u po plotësohet me një fushatë të re. Na vizitoni sërish pas disa ditësh.',
  },
  en: {
    title: 'Eyewear with *a story to tell*',
    all: 'All',
    filter: 'Filter by theme',
    showing: 'Showing {n} of {total}',
    view: 'Open story',
    emptyTitle: 'New stories coming soon',
    emptyText: 'The lookbook is being updated with a new campaign. Please check back in a few days.',
  },
});

export default function Projects() {
  const ts = useDict(site);
  const t = useDict(T);
  const tc = useDict(C);
  const l = useL();
  const lang = useLang();
  const stories = useDb((s) => s.projects);
  const all = useMemo(() => storyOrder(stories), [stories]);
  const head = useHomeData('projects');
  usePageTitle(ts('nav_projects'));
  useGround('dark', { wide: 'light' });

  // Selected tag is remembered together with the language it was picked in,
  // so switching language simply falls back to "all".
  const [sel, setSel] = useState<{ lang: string; label: string } | null>(null);
  const active = sel && sel.lang === lang ? sel.label : null;

  const tags = useMemo(() => {
    const m = new Map<string, number>();
    all.forEach((p) => {
      const seen = new Set<string>();
      p.tags.forEach((tg) => {
        const label = l(tg).trim();
        if (!label || seen.has(label)) return;
        seen.add(label);
        m.set(label, (m.get(label) ?? 0) + 1);
      });
    });
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([label, count]) => ({ label, count }));
  }, [all, l]);

  const list = useMemo(() => (active ? all.filter((p) => p.tags.some((tg) => l(tg).trim() === active)) : all), [all, active, l]);
  const title = head ? l(head.title) : t('title');

  // The open story stands in the address (?p=<id>; the cards of the front page link to it), so the phone's Back button closes
  // it. Opened on this page it is a step of its own, and closing takes that step back; leafing changes the address in place.
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const id = params.get('p');
  const box = list.some((p) => p.id === id) ? list : all;
  const at = box.findIndex((p) => p.id === id);
  // (while the window closes it still shows the last one)
  const [last, setLast] = useState(at);
  if (at >= 0 && at !== last) setLast(at);
  const show = (p: string, step: boolean) => setParams({ p }, { replace: !step, preventScrollReset: true, state: step ? { story: true } : state });
  const leave = () => setParams({}, { replace: true, preventScrollReset: true });
  const close = () => ((state as { story?: boolean } | null)?.story ? navigate(-1) : leave());
  const rows = useMemo(() => storyRows(list), [list]);
  // (one person alone: the photo stands on the right, the next time on the left)
  const alone = rows.filter((r) => r.length === 1 && !storyPhoto(r[0].image).photo.eyes[1]);

  if (all.length === 0)
    return (
      <Words ground="dark" title={title} lead={t('emptyTitle')} crumbs={[{ label: ts('nav_projects') }]}>
        <p className="max-w-[46ch]">{t('emptyText')}</p>
      </Words>
    );

  return (
    <>
      {rows.map((row, r) => {
        const stories = row.map((p, k) => (
          <Story key={r ? p.id : 'first'} project={p} first={!r} side={row.length > 1 ? (k ? 'right' : 'left') : undefined} turn={alone.indexOf(row) % 2 === 1} label={t('view')} onOpen={() => show(p.id, true)}>
            {!r && (
              <div className="lk-mirror-story-head">
                <Title as="h1" text={title} />
                <h2 className="sr-only">{t('showing', { n: list.length, total: all.length })}</h2>
                <div role="group" aria-label={t('filter')} className="lk-mirror-words">
                  <button type="button" aria-pressed={!active} onClick={() => setSel(null)}>
                    <span>{t('all')}</span>
                    <small>{all.length}</small>
                  </button>
                  {tags.map((tg) => {
                    const on = active === tg.label;
                    return (
                      <button key={tg.label} type="button" aria-pressed={on} onClick={() => setSel(on ? null : { lang, label: tg.label })}>
                        <span>{tg.label}</span>
                        <small>{tg.count}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </Story>
        ));
        return row.length > 1 ? (
          <div key={row[0].id} className="lk-mirror-halves">
            {stories}
          </div>
        ) : (
          stories
        );
      })}

      <Band ground="dark" className="pb-6!">
        <div className="grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <Title text={tc('ctaTitle')} />
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <ButtonLink to="/provo-virtualisht" size="lg">
              {ts('nav_tryon')}
            </ButtonLink>
            <More onClick={() => openBooking()}>{tc('bookFree')}</More>
          </div>
        </div>
        <Crumbs items={[{ label: ts('nav_projects') }]} ground="dark" className="mt-10" />
      </Band>

      <ProjectLightbox projects={box} index={Math.max(0, last)} open={at >= 0} onClose={close} onLeave={leave} onIndex={(i) => show(box[i].id, false)} />
    </>
  );
}
