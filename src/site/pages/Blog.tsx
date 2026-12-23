import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { Post } from '@/lib/types';
import { ButtonLink } from '@/components/ui/Button';
import { tagKey, telHref, usePublishedPosts } from '@/site/components/content/posts';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { useGround } from '@/site/look/ground';
import { Crumbs } from '@/site/look/openings';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { Chart } from '@/site/look/mirror/Chart';
import { defineDict, useDict, useL } from '@/i18n';
import { useSettings } from '@/store/hooks';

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

export default function Blog() {
  const t = useDict(T);
  const l = useL();
  const settings = useSettings();
  const posts = usePublishedPosts();
  const [params, setParams] = useSearchParams();
  usePageTitle(t('title'));
  useGround('light');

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

  const select = (key: string) => setParams(key ? { tag: key } : {}, { replace: true, preventScrollReset: true });

  return (
    <section data-ground="white" className="lk-ground pb-10 pt-[calc(var(--head)+20px)] lg:pb-24 lg:pt-[calc(var(--head)+36px)]">
      <div className="lk-wrap">
        {list.length ? (
          <Chart posts={list} head={<Title as="h1" text={t('title')} max={160} className="mb-3 text-center lg:mb-6" />} />
        ) : (
          <div className="mx-auto max-w-[640px] pb-14 text-center">
            <Title as="h1" text={t('title')} max={160} className="mb-12" />
            <Title size="h3" text={t('emptyTitle')} />
            <p className="mt-4">{t('emptyText')}</p>
            <ButtonLink to="/kontakt" variant="dark" className="mt-7">
              {t('contact')}
            </ButtonLink>
          </div>
        )}

        {tags.length > 1 && (
          <div className="lk-mirror-words mt-6 justify-center border-t border-(--lk-line) pt-4 lg:mt-12 lg:pt-6" role="tablist" aria-label={t('topics')}>
            {[{ key: '', label: t('all'), n: posts.length }, ...tags.map((x) => ({ key: x.key, label: l(x.post.tag), n: x.n }))].map((chip) => (
              <button key={chip.key || 'all'} type="button" role="tab" aria-selected={active === chip.key} onClick={() => select(chip.key)}>
                <span>{chip.label}</span>
                <small>{chip.n}</small>
              </button>
            ))}
          </div>
        )}

        <div className="mt-8 grid gap-x-12 gap-y-4 border-t border-(--lk-line) pt-8 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:pt-14">
          <div className="grid gap-3">
            <Title size="h3" text={t('ask_title')} />
            <p className="max-w-[56ch] text-(--lk-quiet)">{t('ask_text')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <ButtonLink to="/kontakt" variant="dark">
              {t('ask_button')}
            </ButtonLink>
            <More href={telHref(settings.phone)} arrow={false}>
              {settings.phone}
            </More>
          </div>
        </div>
        <Crumbs items={[{ label: t('title') }]} className="mt-4 pb-0!" />
      </div>
    </section>
  );
}
