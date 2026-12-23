// Everything there is to read about a product, as large folds: the text, all its details, delivery and returns, warranty and
// care. The same words as before; the folds open in print, and "find in page" opens them.
import type { ReactNode } from 'react';
import type { Category, Product } from '@/lib/types';
import { useDict, useL, useLang } from '@/i18n';
import { common } from '@/i18n/common';
import { daysText, money, num, unitLabel, yearsText } from '@/lib/format';
import { priceOnRequest } from '@/lib/pricing';
import { useFreeShippingFrom, usePayMethods, useSettings } from '@/store/hooks';
import { PD } from '@/site/components/product/dict';
import { frameSize, isLensPackage, labDays } from '@/site/components/product/optical';
import { Fold } from '../Fold';
import { More } from '../Rows';
import { CHOOSE } from './texts';

/** A bare measurement or code (49-19-142, 145 mm, MV-0123) is set in JetBrains Mono, as in the brand guidelines. */
const FIGURE = /^[\d\s.,×/+~–-]+(?:mm|g|%)?$|^[A-Z0-9]+(?:-[A-Z0-9]+)+$/;

export function Details({ product, category }: { product: Product; category?: Category }) {
  const t = useDict(PD);
  const tc = useDict(CHOOSE);
  const l = useL();
  const onReq = priceOnRequest(product);
  const paragraphs = l(product.description).split(/\n{2,}/).filter(Boolean);
  return (
    <section id="detalji" className="lk-choose-folds lk-wrap">
      <Fold title={t('tab_desc')} size="l" as="h2">
        <div className="lk-choose-prose">
          <p>
            <b>{l(product.short)}</b>
          </p>
          {paragraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </Fold>
      <Fold title={tc('allDetails')} size="l" as="h2">
        <Specs product={product} category={category} />
      </Fold>
      <Fold title={onReq ? t('sg_tab') : t('tab_shipping')} size="l" as="h2">
        {onReq ? <OrderInfo /> : <Shipping />}
      </Fold>
      <Fold title={tc('careFold')} size="l" as="h2">
        <Care product={product} />
      </Fold>
    </section>
  );
}

/** Facts one under the other, a thin line between them. */
function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="lk-choose-facts">
      {rows.map(([k, v], i) => (
        <div key={i}>
          <dt>{k}</dt>
          <dd className={typeof v === 'string' && FIGURE.test(v) ? 'font-mono' : undefined}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Specs({ product: p, category }: { product: Product; category?: Category }) {
  const t = useDict(PD);
  const l = useL();
  const lang = useLang();
  const size = frameSize(p);
  const hasWarranty = p.specs.some((s) => /garanc|warrant/i.test(`${s.label.sq} ${s.label.me} ${s.label.en}`));
  const hasLead = p.specs.some((s) => /lead time/i.test(s.label.en));
  const unitText =
    p.unit === 'm2' && p.packSize ? t('unit_m2', { size: num(p.packSize, lang), unit: unitLabel('m2', lang) }) : p.unit === 'm' ? t('unit_m') : p.unit === 'set' ? t('unit_set') : t('unit_kom');
  const rows: [string, string][] = [
    ...p.specs.map((s) => [l(s.label), l(s.value)] as [string, string]),
    ...(!hasWarranty && p.warrantyYears ? [[t('spec_warranty'), yearsText(p.warrantyYears, lang)] as [string, string]] : []),
    ...(!hasLead && p.leadDays ? [[isLensPackage(p) ? t('spec_lead') : t('spec_delivery'), `~${daysText(isLensPackage(p) ? labDays(p) : p.leadDays, lang)}`] as [string, string]] : []),
    ...(p.installation?.available ? [[t('careTitle'), `${money(p.installation.price, lang, { decimals: p.installation.price % 1 !== 0 })} ${t('carePer')}`] as [string, string]] : []),
    [t('spec_unit'), unitText],
    ...(category ? [[t('spec_category'), l(category.name)] as [string, string]] : []),
    [t('spec_sku'), p.sku],
  ];
  return (
    <>
      <Facts rows={rows} />
      {size && <SizeGuide size={size} />}
    </>
  );
}

/** What 49-19-142 means, drawn on a frame. */
function SizeGuide({ size }: { size: { lens: number; bridge: number; temple: number } }) {
  const t = useDict(PD);
  const label = `${size.lens}-${size.bridge}-${size.temple}`;
  const line = { stroke: 'var(--lk-gold-deep)', strokeWidth: 1.6, markerStart: 'url(#lk-choose-arrow)', markerEnd: 'url(#lk-choose-arrow)' };
  return (
    <div className="lk-choose-size">
      <h3>{t('sizeTitle')}</h3>
      <p>{t('sizeText', { size: label })}</p>
      <svg viewBox="0 0 320 188" role="img" aria-label={label}>
        <defs>
          <marker id="lk-choose-arrow" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L8 4 L0 8 z" fill="var(--lk-gold-deep)" />
          </marker>
        </defs>
        <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <rect x="24" y="34" width="112" height="70" rx="30" />
          <rect x="184" y="34" width="112" height="70" rx="30" />
          <path d="M136 52 C 148 40, 172 40, 184 52M24 46 L8 42M296 46 L312 42" />
          <path d="M14 150 L262 150 C 284 150, 296 158, 304 174" />
        </g>
        <path d="M26 118H134M138 22H182M16 168H262" {...line} />
        <g fontSize="13" fontWeight="700" fill="var(--lk-gold-text)" textAnchor="middle">
          <text x="80" y="133">A · {size.lens}</text>
          <text x="160" y="13">B · {size.bridge}</text>
          <text x="150" y="184">C · {size.temple}</text>
        </g>
      </svg>
      <Facts
        rows={[
          [`A · ${t('size_lens')}`, `${size.lens} mm`],
          [`B · ${t('size_bridge')}`, `${size.bridge} mm`],
          [`C · ${t('size_temple')}`, `${size.temple} mm`],
        ]}
      />
      <p>{t('sizeHint')}</p>
    </div>
  );
}

function Shipping() {
  const t = useDict(PD);
  const tc = useDict(common);
  const lang = useLang();
  const settings = useSettings();
  const freeFrom = useFreeShippingFrom();
  const payMethods = usePayMethods();
  return (
    <div className="lk-choose-two">
      <div>
        <h3>{t('zonesTitle')}</h3>
        <dl className="lk-choose-facts">
          {settings.shippingZones.map((z) => (
            <div key={z.id}>
              <dt>
                <b>{z.name}</b>
                <small>{z.cities.join(', ')}</small>
              </dt>
              <dd className="font-mono">
                {money(z.fee, lang, { decimals: z.fee % 1 !== 0 })}
                <small>{daysText(z.days, lang, true)}</small>
              </dd>
            </div>
          ))}
        </dl>
        {freeFrom != null && (
          <p>
            <b>{t('freeOver', { amount: money(freeFrom, lang, { decimals: false }) })}.</b> {t('freeOverText')}
          </p>
        )}
        <p>
          <b>{t('pickup')}.</b> {t('pickupText', { address: settings.pickupAddress })}
        </p>
        <p>
          <b>{t('payTitle')}.</b> {payMethods.map((m) => tc(`pay_${m}`)).join(' · ')}
        </p>
        <More to="/faqe/dergesa-dhe-pagesa">{t('deliveryLink')}</More>
      </div>
      <div>
        <h3>{t('returnsTitle')}</h3>
        <ul className="lk-choose-list">
          {[t('ret1'), t('ret2'), t('ret3')].map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p>
          <b>{t('lensTitle')}.</b> {t('lensText')}
        </p>
        <More to="/faqe/kthimet-dhe-garancia">{t('returnsLink')}</More>
      </div>
    </div>
  );
}

/** No online price: how a request turns into a pair, and the note on recording. */
function OrderInfo() {
  const t = useDict(PD);
  return (
    <div className="lk-choose-two">
      <div>
        <h3>{t('sg_orderTitle')}</h3>
        <ol className="lk-choose-steps">
          {[t('sg_order1'), t('sg_order2'), t('sg_order3'), t('sg_order4')].map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
        <More to="/rezervo?sherbimi=sv-smart">{t('sg_book')}</More>
      </div>
      <div>
        <h3>{t('sg_privacyTitle')}</h3>
        <p>{t('sg_privacyText')}</p>
        <p>{t('sg_note')}</p>
        <More to="/syze-inteligjente">{t('sg_guide')}</More>
      </div>
    </div>
  );
}

function Care({ product: p }: { product: Product }) {
  const t = useDict(PD);
  const lang = useLang();
  const plus = p.installation?.available;
  return (
    <div className="lk-choose-two">
      <div>
        {p.warrantyYears ? (
          <>
            <h3>{t('trust_warranty', { n: p.warrantyYears, years: yearsText(p.warrantyYears, lang) })}</h3>
            <p>{t('trust_warrantyText')}</p>
          </>
        ) : null}
        <h3>{plus ? t('careTitle') : t('careVisitTitle')}</h3>
        <p>{plus ? `${t('careText')} ${t('careNote')}.` : t('sizeHint')}</p>
        {plus && <p>{t('careVisitText')}</p>}
        {plus && <More to="/faqe/kujdes-plus">{t('careLink')}</More>}
      </div>
      <div>
        <h3>{t('careTabTitle')}</h3>
        <ol className="lk-choose-steps">
          {[t('care1'), t('care2'), t('care3'), t('care4'), t('care5')].map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
