import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Link } from '@/lib/router-links';
import { ArrowRight, ArrowUpRight, BookOpen, MessageCircle, Phone, Sparkles } from 'lucide-react';
import type { Post } from '@/lib/types';
import { CoverGround } from '@/components/brand/Logo';
import { Accent, EmptyState, Reveal, plain } from '@/components/ui/misc';
import { Button, ButtonLink, buttonClass } from '@/components/ui/Button';
import { PageHero } from '@/site/components/SectionHeading';
import { AuthorAvatar, PostCard, PostCover, PostMeta } from '@/site/components/content/PostCard';
import { C } from '@/site/components/content/dict';
import { postHref, tagKey, telHref, usePublishedPosts } from '@/site/components/content/posts';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { defineDict, useDict, useL } from '@/i18n';
import { useSettings } from '@/store/hooks';
import { cn, keepDash } from '@/lib/utils';

const T = defineDict({
  me: {
    title: 'Saveti',
    eyebrow: 'Saveti i inspiracija',
    heroTitle: 'Saveti za *zdrave oči*',
    heroText: 'Praktični vodiči naših optičara — kako izabrati okvir i sočiva, kada zakazati pregled vida i kako se brinuti o naočarima.',
    topics: 'Teme',
    all: 'Sve',
    more: 'Još saveta',
    emptyTitle: 'Još nema objavljenih saveta',
    emptyText: 'Uskoro objavljujemo nove vodiče. U međuvremenu, pitajte nas direktno — rado ćemo pomoći.',
    emptyTagTitle: 'Nema članaka za ovu temu',
    emptyTagText: 'Pogledajte sve savete ili izaberite drugu temu.',
    showAll: 'Prikaži sve savete',
    contact: 'Kontaktirajte nas',
    ask_eyebrow: 'Pitajte optičara',
    ask_title: 'Imate pitanje o *vašim naočarima*?',
    ask_text: 'Naši optičari odgovaraju istog dana — telefonom, porukom ili tokom pregleda u optici.',
    ask_button: 'Pošaljite pitanje',
  },
  sq: {
    title: 'Këshilla',
    eyebrow: 'Këshilla dhe frymëzim',
    heroTitle: 'Këshilla për *sy të shëndetshëm*',
    heroText: 'Udhëzues praktikë nga optikët tanë — si të zgjidhni kornizën dhe lentet, kur ta bëni kontrollin e syve dhe si të kujdeseni për syzet.',
    topics: 'Temat',
    all: 'Të gjitha',
    more: 'Më shumë këshilla',
    emptyTitle: 'Ende nuk ka këshilla të publikuara',
    emptyText: 'Së shpejti publikojmë udhëzues të rinj. Ndërkohë, na pyesni direkt — ju ndihmojmë me kënaqësi.',
    emptyTagTitle: 'Nuk ka artikuj për këtë temë',
    emptyTagText: 'Shikoni të gjitha këshillat ose zgjidhni një temë tjetër.',
    showAll: 'Shfaq të gjitha këshillat',
    contact: 'Na kontaktoni',
    ask_eyebrow: 'Pyesni optikun',
    ask_title: 'Keni pyetje për *syzet tuaja*?',
    ask_text: 'Optikët tanë përgjigjen të njëjtën ditë — në telefon, me mesazh ose gjatë kontrollit në optikë.',
    ask_button: 'Dërgoni pyetjen',
  },
  en: {
    title: 'Advice',
    eyebrow: 'Advice & inspiration',
    heroTitle: 'Advice for *healthy eyes*',
    heroText: 'Practical guides from our opticians — how to choose frames and lenses, when to book an eye exam and how to look after your glasses.',
    topics: 'Topics',
    all: 'All',
    more: 'More advice',
    emptyTitle: 'No articles published yet',
    emptyText: 'New guides are on the way. In the meantime, ask us directly — we’re happy to help.',
    emptyTagTitle: 'No articles on this topic',
    emptyTagText: 'See all articles or pick another topic.',
    showAll: 'Show all articles',
    contact: 'Contact us',
    ask_eyebrow: 'Ask an optician',
    ask_title: 'Got a question about *your glasses*?',
    ask_text: 'Our opticians reply the same day — by phone, message or during an eye exam at the store.',
    ask_button: 'Send a question',
  },
});

function FeaturedPost({ post }: { post: Post }) {
  const l = useL();
  const c = useDict(C);
  const title = plain(l(post.title));
  return (
    <Link
      to={postHref(post)}
      className="group grid overflow-hidden rounded-[24px] bg-white shadow-card ring-1 ring-line sm:rounded-[32px] lg:grid-cols-[1.22fr_1fr]"
    >
      <div className="relative aspect-[16/11] overflow-hidden bg-sand lg:aspect-auto lg:min-h-[480px]">
        <PostCover post={post} eager alt={title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.6s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]" />
        <span className="meta absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1.5 text-ink sm:left-6 sm:top-6">
          <Sparkles className="h-3.5 w-3.5 text-brand-600" />
          {c('latest')}
        </span>
      </div>
      <div className="flex flex-col p-7 sm:p-10 lg:p-12">
        <div className="flex flex-wrap items-center gap-3">
          <span className="meta rounded-full bg-sand px-3 py-1.5 text-ink">{l(post.tag)}</span>
          <PostMeta post={post} long />
        </div>
        <h2 className="display mt-6 text-[30px] leading-[1.08] text-ink sm:text-[42px]">{keepDash(title)}</h2>
        <p className="mt-5 text-[16.5px] leading-relaxed text-muted">{l(post.excerpt)}</p>
        <div className="mt-auto flex items-center justify-between gap-4 border-t border-line pt-6 max-lg:mt-8">
          <span className="flex items-center gap-3 text-[14px] font-semibold text-ink">
            <AuthorAvatar name={post.author} className="h-10 w-10" />
            {post.author}
          </span>
          <span className="inline-flex items-center gap-3 text-sm font-semibold text-ink">
            <span className="hidden sm:inline">{c('readArticle')}</span>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-paper transition-transform duration-300 group-hover:translate-x-1">
              <ArrowRight className="h-5 w-5" />
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}

/** `wide`: from which width the card is broader than an article, to close the last row; there its words stand at the left and
 *  the two buttons at the right, on the last line. */
function AskTile({ wide }: { wide: 'sm' | 'lg' | 'both' | false }) {
  const t = useDict(T);
  const settings = useSettings();
  const side = wide === 'both' ? 'sm:flex-row sm:items-end sm:gap-10' : wide === 'lg' ? 'lg:flex-row lg:items-end lg:gap-10' : wide === 'sm' ? 'sm:flex-row sm:items-end sm:gap-10 lg:flex-col lg:items-stretch lg:gap-0' : '';
  const foot = wide === 'both' ? 'sm:shrink-0 sm:pt-0' : wide === 'lg' ? 'lg:shrink-0 lg:pt-0' : wide === 'sm' ? 'sm:shrink-0 sm:pt-0 lg:pt-8' : '';
  return (
    <div className="relative flex h-full overflow-hidden rounded-[20px] bg-ink p-6 text-white sm:rounded-[24px] sm:p-8">
      <div className="bg-grain pointer-events-none absolute inset-0" />
      <CoverGround />
      <div className={cn('relative flex min-w-0 flex-1 flex-col', side)}>
        <div className="flex min-w-0 flex-1 flex-col self-stretch">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-brand-400 ring-1 ring-white/15">
            <MessageCircle className="h-5 w-5" />
          </span>
          <div className={cn('flex flex-1 flex-col pt-7', wide && 'justify-end')}>
            <div className="eyebrow eyebrow-dark">{t('ask_eyebrow')}</div>
            <h3 className={cn('display mt-3 leading-[1.08]', wide === 'lg' ? 'text-[30px] lg:text-[38px]' : wide ? 'text-[30px] sm:text-[38px]' : 'text-[30px]')}>
              <Accent text={t('ask_title')} accentClassName="text-brand-400!" />
            </h3>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-paper/70">{t('ask_text')}</p>
          </div>
        </div>
        <div className={cn('flex flex-col gap-2.5 pt-8', foot)}>
          <ButtonLink to="/kontakt" variant="light" iconRight={<ArrowUpRight className="h-4 w-4" />}>
            {t('ask_button')}
          </ButtonLink>
          <a href={telHref(settings.phone)} className={buttonClass({ variant: 'outlineLight' })}>
            <Phone className="h-4 w-4" />
            {settings.phone}
          </a>
        </div>
      </div>
    </div>
  );
}

export default function Blog() {
  const t = useDict(T);
  const l = useL();
  const posts = usePublishedPosts();
  const [params, setParams] = useSearchParams();
  usePageTitle(t('title'));

  const tags = useMemo(() => {
    const map = new Map<string, { key: string; post: Post; n: number }>();
    for (const p of posts) {
      const k = tagKey(p);
      const cur = map.get(k);
      if (cur) cur.n++;
      else map.set(k, { key: k, post: p, n: 1 });
    }
    return [...map.values()];
  }, [posts]);

  const active = tags.some((x) => x.key === params.get('tag')) ? (params.get('tag') as string) : '';
  const list = useMemo(() => (active ? posts.filter((p) => tagKey(p) === active) : posts), [posts, active]);
  const [featured, ...rest] = list;
  // the question card closes the last row: beside one article it takes the two free places (rows of three from 1024 px, of two below)
  const alone = { sm: rest.length % 2 === 0, lg: rest.length % 3 === 1, full: rest.length % 3 === 0 };
  const askWide = alone.sm ? (alone.lg || alone.full ? 'both' : 'sm') : alone.lg || alone.full ? 'lg' : false;

  const select = (key: string) => setParams(key ? { tag: key } : {}, { replace: true, preventScrollReset: true });

  return (
    <>
      <PageHero eyebrow={t('eyebrow')} title={t('heroTitle')} subtitle={t('heroText')} crumbs={[{ label: t('title') }]}>
        {tags.length > 1 && (
          <div className="mt-6 flex flex-wrap items-center gap-2" role="tablist" aria-label={t('topics')}>
            <span className="meta mr-2 hidden sm:inline">{t('topics')}</span>
            {[{ key: '', label: t('all'), n: posts.length }, ...tags.map((x) => ({ key: x.key, label: l(x.post.tag), n: x.n }))].map((chip) => (
              <button
                key={chip.key || 'all'}
                type="button"
                role="tab"
                aria-selected={active === chip.key}
                onClick={() => select(chip.key)}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-full border pl-4 pr-2 text-[13.5px] font-semibold transition-colors',
                  active === chip.key ? 'border-ink bg-ink text-paper' : 'border-line bg-white text-ink-soft hover:border-ink/30 hover:text-ink',
                )}
              >
                {chip.label}
                <span className={cn('grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[11px] font-bold tabular-nums', active === chip.key ? 'bg-white/15 text-paper' : 'bg-sand text-ink-soft')}>{chip.n}</span>
              </button>
            ))}
          </div>
        )}
      </PageHero>

      <section className="pt-6 sm:pt-10">
        <div className="container-x">
          {!posts.length ? (
            <div className="rounded-[24px] bg-white ring-1 ring-line sm:rounded-[32px]">
              <EmptyState
                icon={<BookOpen className="h-6 w-6" />}
                title={t('emptyTitle')}
                text={t('emptyText')}
                action={
                  <ButtonLink to="/kontakt" variant="dark">
                    {t('contact')}
                  </ButtonLink>
                }
              />
            </div>
          ) : !featured ? (
            <div className="rounded-[24px] bg-white ring-1 ring-line sm:rounded-[32px]">
              <EmptyState
                icon={<BookOpen className="h-6 w-6" />}
                title={t('emptyTagTitle')}
                text={t('emptyTagText')}
                action={
                  <Button variant="dark" onClick={() => select('')}>
                    {t('showAll')}
                  </Button>
                }
              />
            </div>
          ) : (
            <div key={active || 'all'} className="animate-fade-up">
              <FeaturedPost post={featured} />

              {rest.length > 0 && (
                <>
                  <div className="mt-14 flex items-center gap-5 sm:mt-16">
                    <h2 className="display shrink-0 text-[28px] leading-none text-ink sm:text-[34px]">{t('more')}</h2>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                  <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                    {rest.map((p, i) => (
                      <Reveal key={p.id} delay={(i % 3) * 60} className="h-full">
                        <PostCard post={p} />
                      </Reveal>
                    ))}
                    <Reveal delay={(rest.length % 3) * 60} className={cn('h-full', alone.sm && 'sm:col-span-2', alone.full ? 'lg:col-span-3' : alone.lg ? 'lg:col-span-2' : alone.sm && 'lg:col-span-1')}>
                      <AskTile wide={askWide} />
                    </Reveal>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
