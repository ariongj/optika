import { useMemo, useRef } from 'react';
import { useParams } from 'react-router';
import { Link } from '@/lib/router-links';
import { plain } from '@/components/ui/misc';
import { PostCover } from '@/site/components/content/PostCard';
import { PreviewBar } from '@/site/components/content/PreviewBar';
import { ShareButtons } from '@/site/components/content/ShareButtons';
import { MeasureCta } from '@/site/components/content/MeasureCta';
import { NotFoundBlock } from '@/site/components/content/NotFoundBlock';
import { C } from '@/site/components/content/dict';
import { headingsOf, tagKey, useOpenRecord, usePublishedPosts } from '@/site/components/content/posts';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { Band } from '@/site/look/Band';
import { EyePhoto } from '@/site/look/EyePhoto';
import { Fold } from '@/site/look/Fold';
import { Words } from '@/site/look/openings';
import { PHOTOS, type PagePhoto } from '@/site/look/photos';
import { ReadingSize, useReadingSize } from '@/site/look/ReadingSize';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { ChartLines } from '@/site/look/mirror/Chart';
import { Reading } from '@/site/look/mirror/Reading';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { useDb } from '@/store/db';
import { usePhotoAlt } from '@/store/hooks';
import { date } from '@/lib/format';
import { scrollMotion } from '@/lib/utils';

const T = defineDict({
  me: {
    blog: 'Saveti',
    by: 'Autor',
    toc: 'U ovom članku',
    related_title: 'Još *korisnih saveta*',
    allPosts: 'Svi saveti',
    nf_eyebrow: 'Članak nije pronađen',
    nf_title: 'Ovaj članak je *van fokusa*',
    nf_text: 'Članak je možda uklonjen ili mu je promenjena adresa. Pogledajte ostale savete naših optičara.',
    nf_suggest: 'Možda vas zanima',
    authorNote: 'Saveti iz prakse — iz naše optike i laboratorije u Mitrovici.',
  },
  sq: {
    blog: 'Këshilla',
    by: 'Autori',
    toc: 'Në këtë artikull',
    related_title: 'Më shumë *këshilla të dobishme*',
    allPosts: 'Të gjitha këshillat',
    nf_eyebrow: 'Artikulli nuk u gjet',
    nf_title: 'Ky artikull *ka dalë nga fokusi*',
    nf_text: 'Artikulli mund të jetë hequr ose adresa i është ndryshuar. Shikoni këshillat e tjera të optikëve tanë.',
    nf_suggest: 'Mund t’ju interesojë',
    authorNote: 'Këshilla nga praktika — nga optika dhe laboratori ynë në Mitrovicë.',
  },
  en: {
    blog: 'Advice',
    by: 'Written by',
    toc: 'In this article',
    related_title: 'More *useful advice*',
    allPosts: 'All advice',
    nf_eyebrow: 'Article not found',
    nf_title: 'This article is *out of focus*',
    nf_text: 'It may have been removed or its address changed. Have a look at the other guides from our opticians.',
    nf_suggest: 'You might like',
    authorNote: 'Advice from practice — from our store and lab in Mitrovica.',
  },
});

export default function PostPage() {
  const { slug } = useParams();
  const t = useDict(T);
  const c = useDict(C);
  const l = useL();
  const lang = useLang();
  const posts = usePublishedPosts();
  const { record: post, preview } = useOpenRecord(useDb((s) => s.posts), slug);
  const bodyRef = useRef<HTMLDivElement>(null);
  const { style } = useReadingSize();
  const altOf = usePhotoAlt();

  const title = post ? plain(l(post.title)) : '';
  usePageTitle(post ? title : t('nf_eyebrow'));

  const body = post ? l(post.body) : '';
  const toc = useMemo(() => headingsOf(body), [body]);
  const related = useMemo(() => {
    if (!post) return [];
    const key = tagKey(post);
    return posts
      .filter((p) => p.id !== post.id)
      .map((p, i) => ({ p, score: (tagKey(p) === key ? 100 : 0) - i }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.p);
  }, [posts, post]);

  // a photo of the shop keeps its glasses in the middle of the picture, whatever the screen's shape
  const known = Object.values(PHOTOS as Record<string, PagePhoto>).find((x) => x.src === post?.cover);

  if (!post) {
    return (
      <NotFoundBlock
        title={t('nf_title')}
        text={t('nf_text')}
        actions={
          <>
            <More to="/keshilla">{t('allPosts')}</More>
            <More to="/">{c('home')}</More>
          </>
        }
      >
        {posts.length > 0 && (
          <>
            <h2 className="mb-3 text-center text-[18px] font-bold text-(--lk-quiet)">{t('nf_suggest')}</h2>
            <ChartLines posts={posts.slice(0, 3)} size="three" as="h3" />
          </>
        )}
      </NotFoundBlock>
    );
  }

  // (headings are matched by their order)
  const go = (i: number) => bodyRef.current?.querySelectorAll('h2')[i]?.scrollIntoView({ behavior: scrollMotion(), block: 'start' });

  return (
    <>
      {preview && <PreviewBar editTo={`/admin/savjeti/${post.id}`} />}
      <article>
        <Words title={title} lead={l(post.excerpt)} className="lk-mirror-post">
          <p className="flex flex-wrap items-center gap-x-5 text-[16px] font-medium text-(--lk-quiet)">
            <Link to={`/keshilla?tag=${tagKey(post)}`} className="link-u inline-flex min-h-11 items-center font-bold text-(--lk-ink) underline decoration-2 underline-offset-[0.34em]">
              {l(post.tag)}
            </Link>
            <time dateTime={post.publishedAt}>{date(post.publishedAt, lang, { day: 'numeric', month: 'long', year: 'numeric' })}</time>
            <span>{c('minRead', { n: post.readMinutes })}</span>
          </p>
        </Words>
        {post.cover && (
          <div className="relative h-[62svh] overflow-hidden bg-(--lk-night) lg:h-[80svh] lg:bg-(--lk-paper)">
            {known ? (
              <EyePhoto photo={known} at={[0.5, 0.46]} alt={altOf(post.cover, title)} eager className="absolute! inset-0" imgClassName="object-cover" />
            ) : (
              <PostCover post={post} eager alt={title} className="absolute inset-0 h-full w-full object-cover" />
            )}
          </div>
        )}

        <div data-ground="white" className="lk-ground pb-14 pt-6 lg:pb-28 lg:pt-14">
          <div className="lk-wrap">
            <div className="lk-mirror-text" data-parts={toc.length > 0 || undefined} style={{ fontSize: style.fontSize }}>
              <div className="lk-mirror-text-in">
                <div className="flex justify-end">
                  <ReadingSize />
                </div>
                {toc.length > 1 && (
                  <Fold title={t('toc')} as="h2" note={toc.length} className="mb-9 lg:mb-16">
                    <ol className="grid">
                      {toc.map((h, i) => (
                        <li key={i}>
                          <button type="button" onClick={() => go(i)} className="flex min-h-12 w-full items-baseline gap-4 py-2.5 text-left text-[18px] font-semibold leading-snug text-(--lk-ink) underline-offset-4 hover:underline">
                            <span aria-hidden className="w-6 shrink-0 font-mono text-[15px] font-medium text-(--lk-quiet)">
                              {i + 1}
                            </span>
                            {h}
                          </button>
                        </li>
                      ))}
                    </ol>
                  </Fold>
                )}
              </div>
              <Reading source={body} bodyRef={bodyRef} />
              <div className="lk-mirror-text-in mt-12 grid gap-5 text-[17px] lg:mt-16">
                <p>
                  {t('by')} <b className="font-bold text-(--lk-ink)">{post.author}</b>
                  <br />
                  <span className="text-(--lk-quiet)">{t('authorNote')}</span>
                </p>
                <ShareButtons title={title} />
              </div>
            </div>
          </div>
        </div>
      </article>

      <MeasureCta />

      {related.length > 0 && (
        <Band ground="white">
          <Title text={t('related_title')} size="h3" className="mb-5 text-center lg:mb-8" />
          <ChartLines posts={related} size="three" as="h3" />
          <div className="mt-6 text-center">
            <More to="/keshilla">{t('allPosts')}</More>
          </div>
        </Band>
      )}
    </>
  );
}
