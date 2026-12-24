// The page of one model of smart glasses: the pair in 3D turns under the finger and wears the colour and the lenses that are
// chosen. It is listed without a price, so its next step is a request, never the bag. ProductPage sends every such product
// here; this file travels with the page of every product, the 3D itself is fetched only when it is shown (Turn.tsx).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { Modal } from '@/components/ui/Overlay';
import { WhatsAppIcon } from '@/components/brand/Social';
import { MeasureForm } from '@/site/components/MeasureForm';
import { Price } from '@/site/components/Price';
import { telHref, waHref } from '@/site/components/company/data';
import { PD } from '@/site/components/product/dict';
import { useConfigurator } from '@/site/components/product/useConfigurator';
import { BOOK_SMART, SMART_PATH } from '@/site/components/smart/data';
import { RenderChip, isRender } from '@/site/components/smart/render';
import { Band } from '@/site/look/Band';
import { Fold } from '@/site/look/Fold';
import { More } from '@/site/look/Rows';
import { Tile } from '@/site/look/Tile';
import { Title } from '@/site/look/Title';
import { LensEdge } from '@/site/look/LensEdge';
import { useDock } from '@/site/look/dock';
import { usePart, useWide } from '@/site/look/ground';
import { Count } from '@/site/look/moving';
import { Link } from '@/lib/router-links';
import { useDict, useL, useLang } from '@/i18n';
import { daysText, unitLabel, yearsText } from '@/lib/format';
import { optionsLabel } from '@/lib/pricing';
import { cn } from '@/lib/utils';
import { useActiveProducts, useCategory, usePhotoAlt, useSettings } from '@/store/hooks';
import { useUi } from '@/store/ui';
import { useSwipeStop } from './swipe';
import { MACHINE } from './texts';
import { ModelName, Turn } from './turn/Turn';
import { lookFor, turnModel, turnPicture } from './turn/looks';
import './keys.css';
import './day.css';

/** Give it `key={product.id}`: the chosen colour and lenses start anew with another model. */
export function SmartProduct({ product }: { product: Product }) {
  const t = useDict(PD);
  const l = useL();
  const lang = useLang();
  const category = useCategory(product.categoryId);
  const all = useActiveProducts();
  const pushViewed = useUi((s) => s.pushViewed);
  const cfg = useConfigurator(product);
  const [asking, setAsking] = useState(false);
  const ask = () => setAsking(true);

  // remember the visit (recently viewed products, here and on other pages)
  const [seen] = useState(() => useUi.getState().recentlyViewed);
  useEffect(() => pushViewed(product.id), [product.id, pushViewed]);
  const related = useMemo(
    () => all.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).sort((a, b) => Number(b.featured) - Number(a.featured) || b.sold - a.sold).slice(0, 10),
    [all, product.categoryId, product.id],
  );
  // what was looked at before; the other smart glasses stand above already
  const recent = useMemo(
    () => seen.flatMap((id) => all.find((p) => p.id === id && p.id !== product.id && !related.includes(p)) ?? []).slice(0, 10),
    [seen, all, product.id, related],
  );

  useDock({ label: t('sg_requestShort'), aria: t('sg_request'), onClick: ask });

  // computers: only the stage is dark, and the header is light over everything below it
  const page = useRef<HTMLDivElement>(null);
  const wide = useWide();
  usePart('light', () => (wide ? [...(page.current?.querySelectorAll(':scope > section:not(.sm-turn)') ?? [])] : []), wide);

  const opts = optionsLabel(product, cfg.options, lang);
  // the request arrives in the CMS with the chosen options and its own tag
  const message = t('sg_msg', { name: l(product.name), opts: opts ? ` · ${opts}` : '' });

  return (
    <div ref={page} className="sm-page">
      <Turn product={product} cfg={cfg} onAsk={ask} crumbs={[...(category ? [{ label: l(category.name), to: `/produktet/${category.slug}` }] : []), { label: l(product.name) }]} />
      <LensEdge way="out" stage="var(--lk-black)" />
      <Pictures product={product} />
      <Inside product={product} options={cfg.options} categoryName={category && l(category.name)} />
      <Order />
      <Read product={product} />
      <Others products={related} slug={category?.slug} />
      <Recent products={recent} />

      <Modal open={asking} onClose={() => setAsking(false)} title={t('sg_request')} description={t('sg_requestText')} size="lg">
        <div className="p-4 sm:p-6">
          <div className="mb-5 flex items-center gap-4">
            <Img src={product.images[0]} small alt="" className="h-16 w-16 object-cover" />
            <div className="min-w-0">
              <div className="truncate text-[17px] font-bold text-ink">{l(product.name)}</div>
              <div className="truncate text-[15px] text-muted">{opts || `${t('sku')}: ${product.sku}`}</div>
            </div>
          </div>
          <MeasureForm key={message} type="contact" productId={product.id} defaultService={t('sg_service')} defaultMessage={message} tags={['smart-glasses']} className="p-0! ring-0! sm:p-0!" />
        </div>
      </Modal>
    </div>
  );
}

/** A computer, as the page opens: what is open then stays open. */
const useWideFirst = () => useState(() => matchMedia('(min-width: 1024px)').matches)[0];

/* ------------------------------------------------------------------ */
/** A render on light grey takes the colour of the sheet it lies on (turn.css). */
const onSheet = (src: string) => (isRender(src) && !/-dark\.webp$/.test(src) ? '' : undefined);
/** Every photo of the product, edge to edge; a tap opens them on the whole screen. */
function Pictures({ product }: { product: Product }) {
  const t = useDict(PD);
  const tm = useDict(MACHINE);
  const l = useL();
  const altOf = usePhotoAlt();
  const [open, setOpen] = useState<number | null>(null);
  const list = product.images.filter(Boolean);
  if (!list.length) return null;
  return (
    <section aria-label={tm('photos')} className="sm-pictures no-scrollbar" data-n={Math.min(list.length, 3)}>
      {list.map((src, i) => (
        <button key={src + i} type="button" onClick={() => setOpen(i)} data-render={onSheet(src)}>
          <span className="sr-only">{`${t('zoom')} ${i + 1}`}</span>
          <Img src={src} alt={altOf(src, '')} />
          {isRender(src) && <RenderChip tone={/-dark\.webp$/.test(src) ? 'dark' : 'light'} className="sm-pictures-chip" />}
        </button>
      ))}
      <Modal open={open !== null} onClose={() => setOpen(null)} size="full" title={l(product.name)} className="h-[92svh]">
        <div
          className="sm-pictures-full no-scrollbar"
          ref={(el) => {
            if (el && open) el.scrollLeft = open * el.clientWidth;
          }}
          tabIndex={0}
        >
          {list.map((src, i) => (
            <img key={src + i} src={src} alt={altOf(src, l(product.name))} data-render={onSheet(src)} />
          ))}
        </div>
      </Modal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/** "12 MP", "deri ~9 orë", "~43 g": short, with a figure in it. */
const FIGURE = /^(\D{0,8}?)(~?\d[\d.,]*)(\s?\D{0,6})$/;

/** What it has: its figures as large as the screen allows, then every other line of the data. */
function Inside({ product: p, options, categoryName }: { product: Product; options: Record<string, string>; categoryName?: string }) {
  const t = useDict(PD);
  const tm = useDict(MACHINE);
  const l = useL();
  const lang = useLang();
  const wide = useWideFirst();
  // the pair in the colour that is chosen above
  const model = turnModel(p);
  const colour = p.options.find((o) => o.type === 'swatch');
  const look = model && lookFor(model, colour?.values.find((v) => v.id === options[colour.id])?.swatch);
  const all = p.specs.map((s) => ({ label: l(s.label), value: l(s.value), figure: FIGURE.exec(l(s.value)) }));
  const figures = all.filter((s) => s.figure).slice(0, 3);
  const rest = all.filter((s) => !figures.includes(s));
  const small = [
    p.warrantyYears ? `${t('spec_warranty')}: ${yearsText(p.warrantyYears, lang)}` : null,
    p.leadDays ? `${t('spec_delivery')}: ~${daysText(p.leadDays, lang)}` : null,
    `${t('sku')}: ${p.sku}`,
    categoryName && `${t('spec_category')}: ${categoryName}`,
    `${t('spec_unit')}: ${p.unit === 'kom' ? t('unit_kom') : p.unit === 'set' ? t('unit_set') : unitLabel(p.unit, lang)}`,
  ].filter(Boolean);
  return (
    <section id="detalji" data-ground="gold" data-n={figures.length || undefined} className="sm-inside">
      <div className="lk-wrap">
        <Title text={tm('canDo')} />
        {figures.length > 0 && (
          <dl className="sm-inside-figures" data-n={figures.length}>
            {figures.map(({ label, figure }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {figure![1] && <small>{figure![1]}</small>}
                  <b>
                    <Count value={figure![2]} />
                  </b>
                  <small>{figure![3]}</small>
                </dd>
              </div>
            ))}
          </dl>
        )}
        {/* a phone opens the rest, a computer has it beside the title */}
        <Fold title={t('tab_specs')} size="s" open={wide} className="sm-inside-all">
          {rest.length > 0 && (
            <dl className="sm-inside-rows">
              {rest.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="sm-inside-small">{small.join(' · ')}</p>
        </Fold>
        {model && look && <img src={turnPicture(model, look)} alt="" width={1400} height={700} loading="lazy" decoding="async" className="sm-inside-pair lk-large" />}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/** From the request to the pair on the nose, and what the shop does for it. */
function Order() {
  const t = useDict(PD);
  const steps = useRef<HTMLOListElement>(null);
  useSwipeStop(steps);
  const items = [
    { title: t('sg_trust_try'), text: t('sg_trust_tryText'), to: BOOK_SMART },
    { title: t('sg_trust_lab'), text: t('sg_trust_labText'), to: '/optical-lab' },
    { title: t('sg_trust_setup'), text: t('sg_trust_setupText') },
    { title: t('sg_trust_service'), text: t('sg_trust_serviceText') },
  ];
  return (
    <Band ground="white" className="sm-order">
      <Title text={t('sg_orderTitle')} />
      <ol ref={steps} className="no-scrollbar">
        {([1, 2, 3, 4] as const).map((n) => (
          <li key={n}>{t(`sg_order${n}`)}</li>
        ))}
      </ol>
      <ul>
        {items.map((it) => (
          <li key={it.title}>
            {it.to ? (
              <Link to={it.to}>
                <b>{it.title}</b>
                <span>{it.text}</span>
              </Link>
            ) : (
              <>
                <b>{it.title}</b>
                <span>{it.text}</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </Band>
  );
}

/* ------------------------------------------------------------------ */
/** The text of the shop, privacy and care as questions that open; beside them somebody to ask. */
function Read({ product: p }: { product: Product }) {
  const t = useDict(PD);
  const l = useL();
  const settings = useSettings();
  const wide = useWideFirst();
  const wa = settings.whatsapp ? waHref(settings.whatsapp) : '';
  const text = l(p.description).split(/\n{2,}/).filter(Boolean);
  return (
    <Band ground="grey" className="sm-read">
      <div className="sm-read-folds">
        {text.length > 0 && (
          <Fold as="h2" title={t('tab_desc')} open={wide}>
            {l(p.short) && <p className="sm-read-lead lk-small">{l(p.short)}</p>}
            {text.map((x, i) => (
              <p key={i}>{x}</p>
            ))}
          </Fold>
        )}
        <Fold as="h2" title={t('sg_privacyTitle')}>
          <p>{t('sg_privacyText')}</p>
        </Fold>
        <Fold as="h2" title={t('careTabTitle')}>
          <ul>
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <li key={n}>{t(`care${n}`)}</li>
            ))}
          </ul>
          <p>
            <b>{t('careVisitTitle')}.</b> {t('sizeHint')}
          </p>
        </Fold>
      </div>
      {/* (on a phone the number stands large at the end of the page, a thumb further down) */}
      <div className="sm-read-help">
        <h2 className="lk-large">{t('help')}</h2>
        <a href={telHref(settings.phone)} className="sm-read-phone lk-large">
          {settings.phone}
        </a>
        <div>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="lk-more lk-large">
              <WhatsAppIcon className="h-5 w-5" /> WhatsApp
            </a>
          )}
          <More to={SMART_PATH}>{t('sg_guide')}</More>
        </div>
        <p>{t('sg_note')}</p>
      </div>
    </Band>
  );
}

/* ------------------------------------------------------------------ */
/** The other models, each in front of its own light. */
function Others({ products, slug }: { products: Product[]; slug?: string }) {
  const t = useDict(PD);
  const tm = useDict(MACHINE);
  const l = useL();
  if (!products.length) return null;
  return (
    <Band ground="dark" day="white" wide className="sm-others">
      <div className="lk-wrap sm-others-head">
        <Title text={tm('alsoLook')} />
        {slug && (
          <div className="lk-large">
            <More to={`/produktet/${slug}`}>{t('seeCategory')}</More>
          </div>
        )}
      </div>
      <ul className="lk-swipe no-scrollbar">
        {products.map((p) => {
          const m = turnModel(p);
          return (
            <li key={p.id}>
              <Link to={`/produkt/${p.slug}`}>
                <span aria-hidden className={cn('sm-others-pair', !m && 'sm-others-photo')}>
                  {m ? (
                    <>
                      <i style={{ background: m.looks[0].light }} />
                      <img src={turnPicture(m, m.looks[0])} alt="" width={1400} height={700} loading="lazy" decoding="async" />
                    </>
                  ) : (
                    <Img src={p.images[0]} alt="" />
                  )}
                </span>
                <h3>
                  <ModelName name={l(p.name)} />
                </h3>
                <Price product={p} />
              </Link>
            </li>
          );
        })}
      </ul>
    </Band>
  );
}

function Recent({ products }: { products: Product[] }) {
  const t = useDict(PD);
  if (!products.length) return null;
  return (
    <Band ground="white" day="soft" wide className="sm-recent">
      <div className="lk-wrap">
        <Title text={t('recentTitle')} size="h3" />
      </div>
      <div className="lk-swipe no-scrollbar">
        {products.map((p) => (
          <Tile key={p.id} product={p} sizes="(min-width: 1024px) 20vw, 44vw" />
        ))}
      </div>
    </Band>
  );
}
