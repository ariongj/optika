import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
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
import { Story, storyOrder } from '@/site/look/mirror/Story';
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
  useGround('dark');

  // Selected tag is remembered together with the language it was picked in,
  // so switching language simply falls back to "all".
  const [sel, setSel] = useState<{ lang: string; label: string } | null>(null);
  const active = sel && sel.lang === lang ? sel.label : null;
  // Homepage lookbook cards link to /lookbook?p=<id> — open that story straight away.
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(() => all.some((p) => p.id === params.get('p')));
  const [index, setIndex] = useState(() => Math.max(0, all.findIndex((p) => p.id === params.get('p'))));
  const close = () => {
    setOpen(false);
    if (params.has('p')) setParams({}, { replace: true, preventScrollReset: true });
  };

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

  if (all.length === 0)
    return (
      <Words ground="dark" title={title} lead={t('emptyTitle')} crumbs={[{ label: ts('nav_projects') }]}>
        <p className="max-w-[46ch]">{t('emptyText')}</p>
      </Words>
    );

  return (
    <>
      {list.map((p, i) => (
        <Story
          key={i ? p.id : 'first'}
          project={p}
          first={i === 0}
          label={t('view')}
          onOpen={() => {
            setIndex(i);
            setOpen(true);
          }}
        >
          {i === 0 && (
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
      ))}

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

      <ProjectLightbox projects={list} index={index} open={open} onClose={close} onIndex={setIndex} />
    </>
  );
}
