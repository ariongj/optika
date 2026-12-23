import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { Markdown } from '@/components/ui/Markdown';
import { NotFoundBlock } from '@/site/components/content/NotFoundBlock';
import { C } from '@/site/components/content/dict';
import { PreviewBar } from '@/site/components/content/PreviewBar';
import { telHref, useLive, useOpenRecord } from '@/site/components/content/posts';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { Band } from '@/site/look/Band';
import { Fold } from '@/site/look/Fold';
import { Words } from '@/site/look/openings';
import { ReadingSize, useReadingSize } from '@/site/look/ReadingSize';
import { More, Row, Rows } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import '@/site/look/mirror/mirror.css';
import { MIRROR } from '@/site/look/mirror/texts';
import { defineDict, useDict, useL, useLang } from '@/i18n';
import { useDb } from '@/store/db';
import { useSettings } from '@/store/hooks';
import { date, waDigits } from '@/lib/format';
import { leadsLive } from '@/lib/leads';
import { slugify } from '@/lib/utils';
import { BACKEND } from '@/lib/backend/api';

const T = defineDict({
  me: {
    updated: 'Ažurirano {date}',
    pages: 'Korisne informacije',
    help_title: 'Imate pitanje?',
    help_text: 'Naš tim vam rado pomaže — pozovite nas ili pošaljite poruku, odgovaramo istog dana.',
    contact: 'Pišite nam',
    nf_eyebrow: 'Stranica nije pronađena',
    nf_title: 'Ova stranica *ne postoji*',
    nf_text: 'Možda je uklonjena ili je adresa pogrešno unesena. Evo stranica koje bi vam mogle pomoći.',
    forms_on: 'Slanje obrazaca je uključeno: ono što pošaljete putem obrazaca stiže nam e-mailom preko Web3Forms.',
    forms_off: 'Slanje obrazaca još nije uključeno: ono što unesete u obrasce ostaje samo u vašem pregledaču i ne šalje se nama niti bilo kome drugom. Pozovite nas ili nam pišite na WhatsApp ili e-mail.',
  },
  sq: {
    updated: 'Përditësuar më {date}',
    pages: 'Informacione të dobishme',
    help_title: 'Keni ndonjë pyetje?',
    help_text: 'Ekipi ynë ju ndihmon me kënaqësi — na telefononi ose na shkruani, përgjigjemi të njëjtën ditë.',
    contact: 'Na shkruani',
    nf_eyebrow: 'Faqja nuk u gjet',
    nf_title: 'Kjo faqe *nuk ekziston*',
    nf_text: 'Mund të jetë hequr ose adresa është shkruar gabim. Ja disa faqe që mund t’ju ndihmojnë.',
    forms_on: 'Dërgimi i formularëve është aktiv: ajo që dërgoni përmes formularëve na arrin me e-mail përmes Web3Forms.',
    forms_off: 'Dërgimi i formularëve ende nuk është aktiv: ajo që shkruani në formularë mbetet vetëm në shfletuesin tuaj dhe nuk i dërgohet as neve, as askujt tjetër. Na telefononi ose na shkruani në WhatsApp ose me e-mail.',
  },
  en: {
    updated: 'Updated {date}',
    pages: 'Useful information',
    help_title: 'Have a question?',
    help_text: 'Our team is happy to help — call us or send a message and we’ll reply the same day.',
    contact: 'Write to us',
    nf_eyebrow: 'Page not found',
    nf_title: 'This page *doesn’t exist*',
    nf_text: 'It may have been removed or the address was mistyped. Here are some pages that might help.',
    forms_on: 'Form sending is on: what you send through the forms reaches us by e-mail via Web3Forms.',
    forms_off: 'Form sending is not switched on yet: what you enter in the forms stays only in your browser and is not sent to us or anyone else. Call us, or write to us on WhatsApp or by e-mail.',
  },
});

/** Whoever opens these wants to read or print them: all their parts are open from the start. */
const OPEN = new Set(['privatesia', 'kushtet-e-perdorimit']);

/** The text before the first `## heading`, and one part for every heading. */
function partsOf(md: string) {
  const parts: { title: string; id: string; body: string }[] = [];
  const lead: string[] = [];
  const ids = new Set<string>();
  for (const line of md.replace(/\r\n/g, '\n').split('\n')) {
    if (line.startsWith('## ')) {
      const title = line.slice(3).replace(/\*\*?|\[|\]\([^)]*\)/g, '').trim();
      let id = slugify(title) || 'pjesa';
      for (let n = 2; ids.has(id); n++) id = `${slugify(title) || 'pjesa'}-${n}`;
      ids.add(id);
      parts.push({ title, id, body: '' });
    } else if (parts.length) parts[parts.length - 1].body += line + '\n';
    else lead.push(line);
  }
  return { lead: lead.join('\n').trim(), parts };
}

/** The text of a page: the answer first, then every heading as a row that opens. Without headings: plain large text. */
function Body({ source, open }: { source: string; open: boolean }) {
  const m = useDict(MIRROR);
  const { style } = useReadingSize();
  const { lead, parts } = useMemo(() => partsOf(source), [source]);
  const [all, setAll] = useState(open);
  const size = { fontSize: style.fontSize };
  return (
    <>
      <div className="mb-6 grid gap-x-12 gap-y-3 lg:mb-10 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div style={size} className="max-lg:order-last">
          {lead && <Markdown source={lead} className="lk-mirror-read is-lead" />}
        </div>
        <div className="flex items-center justify-between gap-6 lg:self-end">
          {parts.length > 1 ? (
            <More onClick={() => setAll(!all)} arrow={false}>
              {m(all ? 'close_all' : 'open_all')}
            </More>
          ) : (
            <span />
          )}
          <ReadingSize className="-mr-3" />
        </div>
      </div>
      {parts.map((p) => (
        <Fold key={p.id} id={p.id} title={p.title} as="h2" size="l" open={all || parts.length === 1} className="scroll-mt-[calc(var(--head)+16px)]">
          <div style={size}>
            <Markdown source={p.body} className="lk-mirror-read" />
          </div>
        </Fold>
      ))}
    </>
  );
}

export default function CmsPageView() {
  const { slug } = useParams();
  const t = useDict(T);
  const c = useDict(C);
  const l = useL();
  const lang = useLang();
  const settings = useSettings();
  const all = useDb((s) => s.pages);
  const live = useLive(all);
  const { record: page, preview } = useOpenRecord(all, slug);
  usePageTitle(page ? l(page.title) : t('nf_eyebrow'));
  const others = live.filter((p) => p.id !== page?.id);
  const wa = waDigits(settings.whatsapp);

  const pages = (
    <nav aria-label={t('pages')}>
      <Rows>
        {others.map((p) => (
          <Row key={p.id} title={l(p.title)} to={`/faqe/${p.slug}`} />
        ))}
      </Rows>
    </nav>
  );

  if (!page) {
    return (
      <NotFoundBlock
        title={t('nf_title')}
        text={t('nf_text')}
        actions={
          <>
            <More to="/">{c('home')}</More>
            <More to="/kontakt">{t('contact')}</More>
          </>
        }
      >
        {live.length > 0 && pages}
      </NotFoundBlock>
    );
  }

  const title = l(page.title);

  return (
    <>
      {preview && <PreviewBar editTo={`/admin/stranice/${page.id}`} />}
      <Words title={title} max={112} crumbs={[{ label: title }]} className="lk-mirror-page" />

      <section data-ground="white" className="lk-ground pb-10 pt-3 lg:pb-(--lk-section) lg:pt-10">
        <div className="lk-wrap">
          <article>
            <Body key={page.id} source={l(page.body)} open={OPEN.has(page.slug)} />
            {/* the privacy notice says whether forms are actually delivered (a Web3Forms key in the build) */}
            {/* (the server-backed shop receives its forms itself: its notice says so in the text) */}
            {page.slug === 'privatesia' && !BACKEND && <p className="mt-8 max-w-[760px] font-bold leading-normal text-(--lk-ink)">{t(leadsLive ? 'forms_on' : 'forms_off')}</p>}
            <p className="mt-8 text-[16px] text-(--lk-quiet)">
              <time dateTime={page.updatedAt}>{t('updated', { date: date(page.updatedAt, lang, { day: 'numeric', month: 'long', year: 'numeric' }) })}</time>
            </p>
          </article>
        </div>
      </section>

      <Band ground="grey" className="max-lg:py-11!">
        <div className="grid gap-x-[6vw] gap-y-7 lg:grid-cols-2">
          <div className="grid content-start gap-4">
            <Title text={t('help_title')} />
            <p className="max-w-[46ch]">{t('help_text')}</p>
            <div className="flex flex-wrap gap-x-8 gap-y-1">
              <More href={telHref(settings.phone)} arrow={false}>
                {settings.phone}
              </More>
              {wa && (
                <More href={`https://wa.me/${wa}`} arrow={false}>
                  WhatsApp
                </More>
              )}
              <More href={`mailto:${settings.email}`} arrow={false}>
                {settings.email}
              </More>
              <More to="/kontakt">{t('contact')}</More>
            </div>
            {/* (on phones the footer says it again right below) */}
            <p className="text-(--lk-quiet) max-lg:hidden">{l(settings.hours)}</p>
          </div>
          {others.length > 0 && pages}
        </div>
      </Band>
    </>
  );
}
