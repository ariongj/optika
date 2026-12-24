// The lower half of /syze-inteligjente: the models, why at an optician, privacy next to the questions, the request.
import { useMemo, useRef, useState } from 'react';
import { Link } from '@/lib/router-links';
import type { Product } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { WhatsAppIcon } from '@/components/brand/Social';
import { MeasureForm } from '@/site/components/MeasureForm';
import { telHref, waHref } from '@/site/components/company/data';
import { Band } from '@/site/look/Band';
import { useDockOver } from '@/site/look/dock';
import { Fold } from '@/site/look/Fold';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { useWide } from '@/site/look/ground';
import { showWhole } from '@/site/look/machine/keys';
import { turnModel, turnPicture } from '@/site/look/machine/turn/looks';
import { useDict, useL } from '@/i18n';
import { common } from '@/i18n/common';
import { useSettings } from '@/store/hooks';
import { RenderChip, isRender } from './render';
import { SG } from './dict';
import { BOOK_SMART, SMART_PATH, kindOf } from './data';
import { shortName } from './Compare';
import { kindLabels } from './Hero';

/** The dark render of a product (second image) where there is one; a photo from the CMS stands as it is. */
const darkImage = (p: Product) => p.images.find((i) => /-dark\.webp$/.test(i));
const picture = (p: Product) => darkImage(p) ?? p.images[0];
/** Computers: the pair cut out, in the colour its page opens with, and the round light behind it (null: a photo from the CMS). */
const cutOut = (p: Product) => {
  const m = turnModel(p);
  return m && { src: turnPicture(m, m.looks[0]), light: m.looks[0].light };
};

/* ------------------------------------------------------------------ */
/* The models: their names as large as headlines; on computers the chosen one stands in front of its light                              */
/* ------------------------------------------------------------------ */
export function SmartModels({ products, categorySlug, onAsk }: { products: Product[]; categorySlug?: string; onAsk: (id: string) => void }) {
  const t = useDict(SG);
  const tc = useDict(common);
  const l = useL();
  const kinds = kindLabels(t);
  const wide = useWide();
  const [at, setAt] = useState(0);
  if (!products.length) return null;
  return (
    <Band id="modelet" ground="dark" day="white" className="sg-models">
      <div className="sg-models-head">
        <Title text={t('modelsTitle')} />
        <p>{t('modelsText')}</p>
      </div>
      <ul className="no-scrollbar">
        {products.map((p, i) => {
          const cut = wide ? cutOut(p) : null;
          const pic = wide ? p.images[0] : picture(p);
          return (
            <li key={p.id} data-on={i === at || undefined} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)}>
              <h3>
                <Link to={`/produkt/${p.slug}`}>{shortName(l(p.name))}</Link>
              </h3>
              <p className="sg-models-kind">
                {kinds[kindOf(p)]}
                {/\(Gen 3\)/.test(l(p.name)) && ' · Gen 3'}
              </p>
              <div className="sg-models-side">
                <Link to={`/produkt/${p.slug}`} tabIndex={-1} aria-hidden className="sg-models-pic" data-cut={cut ? '' : undefined} data-photo={cut || (!wide && darkImage(p)) ? undefined : ''}>
                  {cut ? (
                    <>
                      <i style={{ background: cut.light }} />
                      <img src={cut.src} alt="" width={1400} height={700} loading="lazy" decoding="async" />
                    </>
                  ) : (
                    <Img src={pic} alt="" />
                  )}
                  {(cut || isRender(pic)) && <RenderChip tone={wide ? 'light' : 'dark'} />}
                </Link>
                <p>
                  {l(p.short)} <b>{tc('priceOnRequest')}.</b>
                </p>
                <Button size="lg" onClick={() => onAsk(p.id)}>
                  {t('askAvail')}
                </Button>
                <More to={`/produkt/${p.slug}`}>{t('view')}</More>
              </div>
            </li>
          );
        })}
      </ul>
      {categorySlug && <More to={`/produktet/${categorySlug}`}>{t('modelsAll')}</More>}
    </Band>
  );
}

/* ------------------------------------------------------------------ */
/* Why buy them at an optician                                         */
/* ------------------------------------------------------------------ */
export function WhyOptician() {
  const t = useDict(SG);
  const items: { title: string; text: string; to?: string; link?: string }[] = [
    { title: t('why1Title'), text: t('why1Text'), to: '/optical-lab', link: t('whyLab') },
    { title: t('why2Title'), text: t('why2Text'), to: '/lentet', link: t('whyLens') },
    { title: t('why3Title'), text: t('why3Text') },
    { title: t('why4Title'), text: t('why4Text'), to: BOOK_SMART, link: t('whyBook') },
    { title: t('why5Title'), text: t('why5Text') },
    { title: t('why6Title'), text: t('why6Text') },
  ];
  return (
    <Band wide day="soft" className="sg-why">
      <div className="sg-why-photo">
        <Img src="/images/s/pershtatja.webp" alt="" />
      </div>
      <div className="sg-why-text">
        <Title text={t('whyTitle')} />
        <p>{t('whyText')}</p>
        <ul className="no-scrollbar">
          {items.map((it) => (
            <li key={it.title}>
              <h3>{it.title}</h3>
              <p>{it.text}</p>
              {it.to && it.link && <More to={it.to}>{it.link}</More>}
            </li>
          ))}
        </ul>
      </div>
    </Band>
  );
}

/* ------------------------------------------------------------------ */
/* The light that shows a recording, beside the questions              */
/* ------------------------------------------------------------------ */
export function SmartQuestions() {
  const t = useDict(SG);
  const settings = useSettings();
  const address = `${settings.address}, ${settings.city}`;
  const wa = settings.whatsapp ? waHref(settings.whatsapp) : '';
  return (
    <div className="sg-halves">
      <Band ground="dark" wide className="sg-privacy">
        <div>
          <p className="sg-privacy-led">
            <i aria-hidden />
            {t('privLed')}
          </p>
          <Title text={t('privTitle')} />
          <p>{t('privText')}</p>
          <ol>
            {([1, 2, 3, 4] as const).map((n) => (
              <li key={n}>{t(`priv${n}`)}</li>
            ))}
          </ol>
        </div>
      </Band>
      <Band ground="grey" wide className="sg-faq">
        <div>
          <Title text={t('faqTitle')} />
          <div className="sg-faq-list">
            {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((n) => (
              <Fold key={n} title={t(`q${n}`)}>
                <p>{t(`a${n}`, { address })}</p>
              </Fold>
            ))}
          </div>
          {(wa || settings.phone) && (
            <div className="sg-faq-more">
              <h3>{t('faqMore')}</h3>
              <p>{t('faqMoreText')}</p>
              <div>
                {wa && (
                  <More href={wa}>WhatsApp</More>
                )}
                {settings.phone && <More href={telHref(settings.phone)}>{t('faqCall')}</More>}
              </div>
            </div>
          )}
        </div>
      </Band>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The request: the model by its picture, then three fields (tagged for the CMS inbox); the brands and what belongs to whom            */
/* ------------------------------------------------------------------ */
export function RequestSection({ products, pick, onPick }: { products: Product[]; pick: string; onPick: (id: string) => void }) {
  const t = useDict(SG);
  const l = useL();
  const settings = useSettings();
  const form = useRef<HTMLDivElement>(null);
  // the form has its own button
  useDockOver(form, false);
  const wide = useWide();
  const product = products.find((p) => p.id === pick);
  const message = useMemo(() => (product ? t('reqMsgModel', { name: l(product.name) }) : t('reqMsgAny')), [product, t, l]);
  const wa = settings.whatsapp ? waHref(settings.whatsapp) : '';
  return (
    <Band id="kerkesa" ground="dark" day="white" className="sg-ask">
      <div className="sg-ask-head">
        <Title text={t('reqTitle')} />
        <p>{t('reqText')}</p>
      </div>
      <div className="sg-ask-pick no-scrollbar" role="radiogroup" aria-label={t('reqPick')}>
        {products.map((p) => {
          const cut = wide ? cutOut(p) : null;
          return (
            <button key={p.id} type="button" role="radio" aria-checked={pick === p.id} onClick={() => onPick(p.id)}>
              {cut ? <img src={cut.src} alt="" width={1400} height={700} loading="lazy" decoding="async" data-cut /> : <Img src={wide ? p.images[0] : picture(p)} small alt="" />}
              <span>{shortName(l(p.name))}</span>
            </button>
          );
        })}
        <button type="button" role="radio" aria-checked={!pick} onClick={() => onPick('')}>
          <b aria-hidden>?</b>
          <span>{t('reqAny')}</span>
        </button>
      </div>
      <div className="sg-ask-in">
        <div ref={form} className="sg-ask-form" onFocus={showWhole}>
          <MeasureForm
            type="contact"
            productId={product?.id}
            defaultService={l({ me: 'Pametne naočare', sq: 'Syze inteligjente', en: 'Smart glasses' })}
            defaultMessage={message}
            tags={['smart-glasses']}
            className="bg-transparent! p-0! ring-0! sm:p-0!"
          />
        </div>
        <div className="sg-ask-next">
          <ol>
            {[t('reqStep1'), t('reqStep2'), t('reqStep3')].map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p>
            {t('reqPoint1')}. {t('reqPoint2')}.
          </p>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="lk-more">
              <WhatsAppIcon aria-hidden className="h-5 w-5" />
              <span>{t('reqPoint3')}</span>
            </a>
          )}
          <div>
            <h3>{t('tryTitle')}</h3>
            <p>{t('tryText')}</p>
            <More to={BOOK_SMART}>{t('tryCta')}</More>
          </div>
        </div>
      </div>
      <div className="sg-brands">
        <p>
          <span className="sr-only">{t('brandsLabel')}: </span>
          Ray-Ban Meta<i aria-hidden /> Oakley Meta<i aria-hidden /> Meta <small>{t('brandsMore')}</small>
        </p>
        <small>
          <RenderChip tone={wide ? 'light' : 'dark'} /> {t('footnote')}
        </small>
        <More to={`/produktet${SMART_PATH}`} className="lk-large">
          {t('modelsAll')}
        </More>
      </div>
    </Band>
  );
}
