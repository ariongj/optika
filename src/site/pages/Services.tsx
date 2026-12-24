import { useMemo } from 'react';
import type { L10n, Service } from '@/lib/types';
import { More } from '@/site/look/Rows';
import { Band } from '@/site/look/Band';
import { Fold } from '@/site/look/Fold';
import { Title } from '@/site/look/Title';
import { Crumbs } from '@/site/look/openings';
import { useGround } from '@/site/look/ground';
import { useDay } from '@/site/look/visit/useDay';
import { Board, type BoardRow } from '@/site/look/visit/Board';
import { BOOK_SERVICE, CHIP, INCLUDED, RELATED, kindOf } from '@/site/look/visit/services';
import { VISIT } from '@/site/look/visit/texts';
import { MeasureForm } from '@/site/components/MeasureForm';
import { bk } from '@/site/components/booking/dict';
import { FaqAnswer, useExamPrice } from '@/site/components/booking/price';
import { SERVICE_IMAGE, bookable, resolveService } from '@/site/components/booking/availability';
import { Button } from '@/components/ui/Button';
import { usePageTitle } from '@/site/layout/SiteLayout';
import { scrollToId, telHref, useHomeData } from '@/site/components/company/data';
import { defineDict, useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { useDb } from '@/store/db';
import { useCategories, useSettings } from '@/store/hooks';
import { bySlug, cn } from '@/lib/utils';
import '@/site/look/visit/visit.css';

const T = defineDict({
  me: {
    moreClinic: 'O klinici',
    moreLab: 'O laboratoriji',
    askLab: 'Zatražite ponudu',
    faqHelp: 'Imate pitanje koje nije na listi? Pozovite nas — savet je uvek besplatan.',
    labText: 'Optical Lab je laboratorijska kompanija grupe Miftari Vision Group. Za optike na Kosovu i u EU izrađujemo sočiva po receptu — od brušenja i centriranja do montaže i završne provere.',
    lab1: 'Sočiva po receptu za optike na Kosovu i u EU',
    lab2: 'Brušenje, centriranje, montaža i provera porudžbine',
    lab3: 'Direktna komunikacija sa laboratorijom',
    lab4: 'Uslovi, rokovi i tehnička dokumentacija dogovaraju se pojedinačno',
    labFormTitle: 'Zahtev za saradnju',
    labFormText: 'Opišite vrstu sočiva, okvirne količine i tržište. Javljamo se sa ponudom i uslovima.',
  },
  sq: {
    moreClinic: 'Rreth klinikës',
    moreLab: 'Rreth laboratorit',
    askLab: 'Kërko ofertë',
    faqHelp: 'Keni një pyetje që nuk është në listë? Na telefononi — këshilla është gjithmonë falas.',
    labText: 'Optical Lab është kompania laboratorike e Miftari Vision Group. Për optikat në Kosovë dhe në BE punojmë lente me recetë — nga prerja dhe centrimi deri te montimi dhe kontrolli përfundimtar.',
    lab1: 'Lente me recetë për optika në Kosovë dhe në BE',
    lab2: 'Prerje, centrim, montim dhe kontroll i porosisë',
    lab3: 'Komunikim i drejtpërdrejtë me laboratorin',
    lab4: 'Kushtet, afatet dhe dokumentacioni teknik konfirmohen individualisht',
    labFormTitle: 'Kërkesë për bashkëpunim',
    labFormText: 'Përshkruani llojin e lenteve, sasitë e përafërta dhe tregun. Ju kthejmë përgjigje me ofertë dhe kushte.',
  },
  en: {
    moreClinic: 'About the clinic',
    moreLab: 'About the lab',
    askLab: 'Request a quote',
    faqHelp: 'Got a question that isn’t listed? Give us a call — advice is always free.',
    labText: 'Optical Lab is the lens-laboratory company of Miftari Vision Group. For opticians in Kosovo and the EU we make prescription lenses — from edging and centring to mounting and a final check.',
    lab1: 'Prescription lenses for opticians in Kosovo and the EU',
    lab2: 'Edging, centring, mounting and order verification',
    lab3: 'Direct communication with the lab',
    lab4: 'Terms, lead times and technical documents agreed individually',
    labFormTitle: 'Partnership request',
    labFormText: 'Tell us the lens types, rough volumes and your market. We’ll come back with a quote and terms.',
  },
});

/** The request form for opticians (links from other pages end in #optical-lab) */
const LAB_ID = 'optical-lab';

const sameName = (a: L10n, b: L10n) => (['sq', 'en', 'me'] as const).some((k) => a[k] && a[k].trim().toLowerCase() === b[k]?.trim().toLowerCase());

/**
 * /sherbimet: what we do, how long it takes, what it costs and when it is free next, as a departure board. The rows are the
 * services of the CMS block "services"; services that can be booked and have no row there follow below them.
 */
export default function Services() {
  const ts = useDict(site);
  const tb = useDict(bk);
  const tv = useDict(VISIT);
  const t = useDict(T);
  const l = useL();
  const settings = useSettings();
  const exam = useExamPrice();
  const saved = useDb((s) => s.services);
  const cats = useCategories();
  const block = useHomeData('services');
  const process = useHomeData('process');
  const faq = useHomeData('faq');
  usePageTitle(ts('nav_services'));
  useGround('dark', { wide: 'light' });
  const { day, ground, tone } = useDay();

  const rows = useMemo<BoardRow[]>(() => {
    const used = new Set<string>();
    const list = (block?.items ?? []).map((it): BoardRow => {
      const kind = kindOf(it.title);
      const fits = (s: Service | undefined) => (s && bookable(s) ? s : undefined);
      const service = fits(kind ? resolveService(kind, saved) : saved.find((s) => sameName(s.name, it.title)));
      if (service) used.add(service.id);
      const included = kind ? INCLUDED[kind].map((x) => l(x)) : [];
      if (kind === 'exam') included.push(exam('cost'));
      const links = (kind ? (RELATED[kind] ?? []) : []).flatMap((slug) => {
        const c = bySlug(cats, slug);
        return c ? [{ label: l(c.name), to: `/produktet/${c.slug}` }] : [];
      });
      if (kind === 'clinic') links.unshift({ label: t('moreClinic'), to: '/klinika' });
      if (kind === 'lab' || kind === 'b2b') links.unshift({ label: t('moreLab'), to: '/optical-lab' });
      const book = kind && BOOK_SERVICE[kind];
      return {
        title: l(it.title).replace(/\*/g, ''),
        text: l(it.text),
        image: it.image,
        service,
        included,
        links,
        ...(kind === 'lab' ? { note: tv('ownLab'), flaps: [tv('workDays'), '2–7'], books: fits(resolveService(book, saved)) } : {}),
        ...(kind === 'b2b'
          ? {
              note: l(CHIP.b2b!),
              flaps: [tv('opticians'), 'B2B'],
              action: (
                <Button variant="outlineLight" size="lg" onClick={() => showLab()}>
                  {t('askLab')}
                </Button>
              ),
            }
          : {}),
      };
    });
    for (const s of saved) {
      if (used.has(s.id) || !bookable(s)) continue;
      list.push({ title: l(s.name), text: s.description && l(s.description), image: SERVICE_IMAGE[s.id], service: s, included: s === resolveService('contacts', saved) ? INCLUDED.contacts.map((x) => l(x)) : [], links: s.id === 'sv-smart' ? [{ label: ts('nav_smart'), to: '/syze-inteligjente' }] : [] });
    }
    return list;
  }, [block, saved, cats, l, t, tv, ts, exam]);

  return (
    <>
      <section data-ground={ground} className={cn('lk-ground lk-visit-board-open', tone)}>
        <div className="lk-wrap lk-visit-board-head">
          <Title as="h1" text={(block && l(block.eyebrow)) || ts('nav_services')} max={120} />
          {block && <p>{l(block.title).replace(/\*/g, '')}</p>}
        </div>
        <Board rows={rows} />
        <Crumbs items={[{ label: ts('nav_services') }]} ground={day ? 'light' : 'dark'} />
      </section>

      {process && process.steps.length > 0 && (
        <section id="procesi" data-ground="white" className="lk-ground lk-visit-way scroll-mt-(--head)">
          <div data-ground={ground} className={cn('lk-visit-way-photo', tone)}>
            <img src="/images/s/pershtatja.webp" alt="" loading="lazy" decoding="async" />
            <div className="lk-tab lk-tab-edge lk-wrap">
              <Title text={l(process.title)} max={104} />
            </div>
          </div>
          <ol className="lk-wrap lk-visit-steps">
            {process.steps.map((s, i) => (
              <li key={i}>
                <h3>{l(s.title)}</h3>
                <p>{l(s.text)}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <Band ground="grey" className="lk-visit-asks">
        <div>
          <Title text={faq ? l(faq.title) : tb('preferPhone')} />
        </div>
        <div>
          {faq?.items.map((it, i) => (
            <Fold key={i} title={l(it.q)}>
              <FaqAnswer text={l(it.a)} />
            </Fold>
          ))}
          {/* lenses for other opticians: the same request as on /optical-lab */}
          <Fold id={LAB_ID} title={t('labFormTitle')} note="Optical Lab" className="lk-visit-lab scroll-mt-(--head)">
            <div className="lk-visit-lab-in">
              <div>
                <p>{t('labText')}</p>
                <ul className="mt-6">
                  {(['lab1', 'lab2', 'lab3', 'lab4'] as const).map((k) => (
                    <li key={k}>{t(k)}</li>
                  ))}
                </ul>
                <More to="/optical-lab" className="mt-4">
                  {t('moreLab')}
                </More>
              </div>
              <div data-ground="white" className="bg-white">
                <p className="px-5 pt-7 sm:px-9 sm:pt-9">{t('labFormText')}</p>
                <MeasureForm type="quote" b2b defaultService="Optical Lab B2B" />
              </div>
            </div>
          </Fold>
        </div>
        <div className="lk-visit-ask">
          <p>{t('faqHelp')}</p>
          <More href={telHref(settings.phone)} arrow={false}>
            {settings.phone}
          </More>
        </div>
      </Band>
    </>
  );
}

function showLab() {
  const fold = document.getElementById(LAB_ID) as HTMLDetailsElement | null;
  if (fold) fold.open = true;
  scrollToId(LAB_ID);
}
