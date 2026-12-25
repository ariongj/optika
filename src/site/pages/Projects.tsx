import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Images, MapPin, Maximize2 } from 'lucide-react';
import type { Project } from '@/lib/types';
import { EmptyState, Img, Reveal } from '@/components/ui/misc';
import { PageHero } from '@/site/components/SectionHeading';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { CtaBand } from '@/site/components/company/Blocks';
import { ProjectLightbox } from '@/site/components/company/ProjectLightbox';
import { useHomeData } from '@/site/components/company/data';
import { TagChip } from '@/site/components/content/PostCard';
import { tagKey } from '@/site/components/content/posts';
import { inLang } from '@/site/components/places';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { useDb } from '@/store/db';
import { cn } from '@/lib/utils';

const T = defineDict({
  me: {
    eyebrow: 'Lookbook',
    title: 'Naočare koje *pričaju priču*',
    subtitle: 'Kampanje i portreti iz naše optike — okviri, sunce i ljudi koji ih nose.',
    statProjects: 'Priča',
    statCities: 'Lokacija',
    statYears: 'Sezone',
    all: 'Sve',
    filter: 'Filtriraj po temi',
    showing: 'Prikazano {n} od {total}',
    view: 'Otvori priču',
    emptyTitle: 'Uskoro nove priče',
    emptyText: 'Lookbook se upravo dopunjava novom kampanjom. Svratite ponovo za nekoliko dana.',
  },
  sq: {
    eyebrow: 'Lookbook',
    title: 'Syze që *tregojnë një histori*',
    subtitle: 'Fushata dhe portrete nga optika jonë — korniza, diell dhe njerëzit që i mbajnë.',
    statProjects: 'Histori',
    statCities: 'Vende',
    statYears: 'Sezone',
    all: 'Të gjitha',
    filter: 'Filtro sipas temës',
    showing: 'Shfaqen {n} nga {total}',
    view: 'Hap historinë',
    emptyTitle: 'Së shpejti histori të reja',
    emptyText: 'Lookbook-u po plotësohet me një fushatë të re. Na vizitoni sërish pas disa ditësh.',
  },
  en: {
    eyebrow: 'Lookbook',
    title: 'Eyewear with *a story to tell*',
    subtitle: 'Campaigns and portraits from our store — frames, sunshine and the people who wear them.',
    statProjects: 'Stories',
    statCities: 'Locations',
    statYears: 'Seasons',
    all: 'All',
    filter: 'Filter by theme',
    showing: 'Showing {n} of {total}',
    view: 'Open story',
    emptyTitle: 'New stories coming soon',
    emptyText: 'The lookbook is being updated with a new campaign. Please check back in a few days.',
  },
});

/* ------------------------------------------------------------------ */
/* Bento layout                                                        */
/* Blocks of three tile a 12-column grid with no holes: one large      */
/* (7 cols × 2 rows) + two small (5 cols), mirrored every other block. */
/* Leftovers become 7/5 pairs so the last row is always full.          */
/* ------------------------------------------------------------------ */
type Size = 'big' | 'small' | 'pairWide' | 'pairNarrow' | 'solo';

function bento(n: number): Size[] {
  if (n === 1) return ['solo'];
  const out: Size[] = [];
  const rem = n % 3;
  // with one leftover, the last full block + leftover form two 7/5 pairs
  const blocks = Math.floor(n / 3) - (rem === 1 ? 1 : 0);
  for (let b = 0; b < blocks; b++) out.push(...((b % 2 === 0 ? ['big', 'small', 'small'] : ['small', 'big', 'small']) as Size[]));
  const pairs = rem === 1 ? 2 : rem === 2 ? 1 : 0;
  for (let k = 0; k < pairs; k++) {
    const mirror = (blocks + k) % 2 === 1;
    out.push(...((mirror ? ['pairNarrow', 'pairWide'] : ['pairWide', 'pairNarrow']) as Size[]));
  }
  return out;
}

const SPAN: Record<Size, string> = {
  big: 'sm:col-span-2 lg:col-span-7 lg:row-span-2',
  solo: 'sm:col-span-2 lg:col-span-12 lg:row-span-2',
  small: 'lg:col-span-5',
  pairWide: 'lg:col-span-7',
  pairNarrow: 'lg:col-span-5',
};

const ASPECT: Record<Size, string> = {
  big: 'aspect-[4/5] sm:aspect-[16/10]',
  solo: 'aspect-[4/5] sm:aspect-[16/10]',
  small: 'aspect-[5/4] sm:aspect-[4/5]',
  pairWide: 'aspect-[5/4] sm:aspect-[4/5]',
  pairNarrow: 'aspect-[5/4] sm:aspect-[4/5]',
};

/** Where the picture of a story has its people (the shop's own photos): whole heads and glasses in every shape a tile takes. */
const FOCUS: Record<string, string> = {
  'atelier-sun': '50% 10%',
  'atelier-optical': '68% 24%',
  editorial: '78% 24%',
  'generations-craft': '50% 50%',
  craft: '46% 40%',
};
const focusOf = (src: string) => FOCUS[src.replace(/^.*\//, '').replace(/\.\w+$/, '')] ?? '50% 24%';

function ProjectTile({ project: p, size, onOpen }: { project: Project; size: Size; onOpen: () => void }) {
  const l = useL();
  const t = useDict(T);
  const lang = useLang();
  const big = size === 'big' || size === 'solo';
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn('group relative block w-full overflow-hidden rounded-[20px] bg-ink text-left sm:rounded-[24px] lg:aspect-auto lg:h-full', ASPECT[size])}
    >
      <span className="sr-only">{t('view')}: </span>
      <Img
        src={p.image}
        // (the wide one of a pair is up to 725 px broad: the small file, 640 px, would look soft in it)
        small={!big && size !== 'pairWide'}
        alt=""
        style={{ objectPosition: focusOf(p.image) }}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      {/* the shade lies under the words only, the faces stay in full light */}
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(17_17_17/.92),rgb(17_17_17/.72)_18%,rgb(17_17_17/.4)_38%,transparent_60%)]" />
      <div className="absolute inset-0 bg-ink/0 transition-colors duration-500 group-hover:bg-ink/25" />

      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap gap-1.5">
          {p.tags.map((tg, k) => (
            <TagChip key={k}>{l(tg)}</TagChip>
          ))}
        </div>
        <span className="grid h-11 w-11 shrink-0 translate-y-1 scale-90 place-items-center rounded-full bg-white text-ink opacity-0 shadow-float transition-all duration-300 group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:opacity-100">
          <Maximize2 className="h-4 w-4" />
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
        <div className="meta meta-dark flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" />
          {inLang(p.location, lang)} · {p.year}
        </div>
        <h3 className={cn('display mt-2 max-w-xl leading-[1.08] text-white', big ? 'text-[28px] sm:text-[38px] lg:text-[44px]' : 'text-[24px] sm:text-[28px]')}>{l(p.title)}</h3>
        <div className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-visible:grid-rows-[1fr] group-focus-visible:opacity-100">
          <div className="overflow-hidden">
            <p className="max-w-lg pt-2.5 text-[14.5px] leading-relaxed text-white/80">{l(p.summary)}</p>
          </div>
        </div>
      </div>
    </button>
  );
}

export default function Projects() {
  const ts = useDict(site);
  const t = useDict(T);
  const l = useL();
  const all = useDb((s) => s.projects);
  const head = useHomeData('projects');
  usePageTitle(ts('nav_projects'));

  // The theme stands in the address (?tag=<key>, the same in every language): it survives a reload and another language, and
  // the link can be sent on.
  const [params, setParams] = useSearchParams();
  const patchParams = (key: 'tag' | 'p', value: string | null) =>
    setParams(
      (was) => {
        const next = new URLSearchParams(was);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  const tags = useMemo(() => {
    const m = new Map<string, { key: string; label: string; count: number }>();
    all.forEach((p) => {
      const seen = new Set<string>();
      p.tags.forEach((tg) => {
        const key = tagKey({ tag: tg });
        const label = l(tg).trim();
        if (!key || !label || seen.has(key)) return;
        seen.add(key);
        m.set(key, { key, label, count: (m.get(key)?.count ?? 0) + 1 });
      });
    });
    return [...m.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [all, l]);
  // (a theme that no longer exists shows everything)
  const active = tags.find((x) => x.key === params.get('tag'))?.key ?? null;

  const list = useMemo(() => (active ? all.filter((p) => p.tags.some((tag) => tagKey({ tag }) === active)) : all), [all, active]);
  const sizes = useMemo(() => bento(list.length), [list.length]);

  // Homepage lookbook cards link to /lookbook?p=<id> — open that story straight away.
  const [open, setOpen] = useState(() => list.some((p) => p.id === params.get('p')));
  const [index, setIndex] = useState(() => Math.max(0, list.findIndex((p) => p.id === params.get('p'))));
  const close = () => {
    setOpen(false);
    if (params.has('p')) patchParams('p', null);
  };

  const facts = useMemo(() => {
    const cities = new Set(all.map((p) => p.location.trim()).filter(Boolean)).size;
    const years = all.map((p) => p.year).filter(Boolean);
    const min = Math.min(...years);
    const max = Math.max(...years);
    return [
      { value: String(all.length), label: t('statProjects') },
      { value: String(cities), label: t('statCities') },
      { value: years.length ? (min === max ? String(min) : `${min}–${String(max).slice(2)}`) : '—', label: t('statYears') },
    ];
  }, [all, t]);

  // the row of themes is swiped below 1280 px: a theme that comes with the address is brought into it
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current;
    const chip = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && chip && el.scrollWidth > el.clientWidth) el.scrollTo({ left: chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2, behavior: 'auto' });
  }, []);

  const chip = (on: boolean) =>
    cn(
      'inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold transition-colors',
      on ? 'bg-ink text-paper' : 'bg-white text-ink-soft ring-1 ring-line hover:text-ink hover:ring-ink/30',
    );

  return (
    <>
      <PageHero
        crumbs={[{ label: ts('nav_projects') }]}
        eyebrow={head ? l(head.eyebrow) : t('eyebrow')}
        title={head ? l(head.title) : t('title')}
        subtitle={head && l(head.subtitle) ? l(head.subtitle) : t('subtitle')}
        aside={
          all.length > 0 && (
            <ul className="flex gap-x-7 sm:gap-x-10">
              {facts.map((f) => (
                <li key={f.label} className="border-l-2 border-brand-600 pl-3 sm:pl-4">
                  <div className="display text-[24px] leading-none text-ink sm:text-[34px]">{f.value}</div>
                  <div className="meta mt-1.5">{f.label}</div>
                </li>
              ))}
            </ul>
          )
        }
      />

      {all.length === 0 ? (
        <div className="container-x py-16">
          <EmptyState icon={<Images className="h-6 w-6" />} title={t('emptyTitle')} text={t('emptyText')} />
        </div>
      ) : (
        // one wrapper: the bar goes with the photos and does not hang over what follows them
        <div>
          <h2 className="sr-only">{t('showing', { n: list.length, total: all.length })}</h2>
          {/* Filter bar */}
          <div className="sticky top-[76px] z-30 border-b border-line bg-paper">
            <div className="container-x flex items-center gap-6 py-2">
              <div
                ref={row}
                role="group"
                aria-label={t('filter')}
                className="no-scrollbar relative -mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 pl-4 pr-7 [mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)] sm:mx-0 sm:pl-px xl:flex-wrap xl:pr-0 xl:[mask-image:none]"
              >
                <button type="button" aria-pressed={!active} onClick={() => patchParams('tag', null)} className={chip(!active)}>
                  {t('all')}
                  <span className={cn('text-[12px] tabular-nums', !active ? 'text-paper/55' : 'text-muted')}>{all.length}</span>
                </button>
                {tags.map((tg) => {
                  const on = active === tg.key;
                  return (
                    <button key={tg.key} type="button" aria-pressed={on} onClick={() => patchParams('tag', on ? null : tg.key)} className={chip(on)}>
                      {tg.label}
                      <span className={cn('text-[12px] tabular-nums', on ? 'text-paper/55' : 'text-muted')}>{tg.count}</span>
                    </button>
                  );
                })}
              </div>
              <div className="hidden shrink-0 text-[13px] text-muted xl:block">{t('showing', { n: list.length, total: all.length })}</div>
            </div>
          </div>

          {/* Bento grid (--stick: height of the bar above it, see app.css) */}
          <section className="pb-4 pt-6 [--stick:65px] sm:pt-8">
            <div className="container-x">
              <div key={active ?? '*'} className="grid grid-cols-1 gap-4 sm:grid-flow-row-dense sm:grid-cols-2 lg:auto-rows-[340px] lg:grid-flow-row lg:grid-cols-12 lg:gap-6">
                {list.map((p, i) => (
                  <Reveal key={p.id} delay={(i % 3) * 60} className={SPAN[sizes[i]]}>
                    <ProjectTile
                      project={p}
                      size={sizes[i]}
                      onOpen={() => {
                        setIndex(i);
                        setOpen(true);
                      }}
                    />
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      <CtaBand image="/images/hero/family.webp" />

      <ProjectLightbox projects={list} index={index} open={open} onClose={close} onIndex={setIndex} />
    </>
  );
}
