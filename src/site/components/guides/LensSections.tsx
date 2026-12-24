// What stands below the two questions of /lentet: the kinds of lenses as large rows, and what is inside the folds (coatings,
// the index table, how to read a prescription, questions).
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { Link } from '@/lib/router-links';
import { priceOnRequest } from '@/lib/pricing';
import { money } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Img } from '@/components/ui/misc';
import { useDict, useL, useLang } from '@/i18n';
import { common } from '@/i18n/common';
import { site } from '@/i18n/site';
import { useSettings } from '@/store/hooks';
import { FaqAnswer } from '@/site/components/booking/price';
import { telHref } from '@/site/components/company/data';
import { Fold } from '@/site/look/Fold';
import { More, Row, Rows } from '@/site/look/Rows';
import '@/site/look/choose/guide.css';
import { ChoiceGroup } from './ChoiceGroup';
import { LG } from './lensDict';
import { COATINGS, INDEX_ROWS, LENS_FAQ, RX_TERMS, SHORT, TYPES, coatingIn, indexOf, specIndex, type CoatingId, type RxTerm } from './lensData';

const shortName = (p: Product, l: (v: Product['name']) => string) => l(SHORT[p.id] ?? p.name);

/* ---- the kinds ---- */
export function LensTypes({ lenses }: { lenses: Product[] }) {
  const tc = useDict(common);
  const l = useL();
  const lang = useLang();
  const cost = (p: Product) => {
    const now = p.salePrice && p.salePrice < p.price ? p.salePrice : p.price;
    return priceOnRequest(p) ? tc('priceOnRequest') : `${tc('from')} ${money(now, lang, { decimals: now % 1 !== 0 })}`;
  };
  return (
    <Rows size="l" className="lk-lens-kinds">
      {TYPES.map((x) => {
        const p = lenses.find((y) => y.id === x.id);
        return p && <Row key={p.id} to={`/produkt/${p.slug}`} lead={<Img src={p.images[0]} small alt="" />} title={l(p.name)} note={l(x.forWho)} value={cost(p)} />;
      })}
    </Rows>
  );
}

/* ---- coatings ---- */
const COAT_POST: Partial<Record<CoatingId, string>> = {
  blue: '/keshilla/lentet-per-ekran-drita-blu',
  uv: '/keshilla/polarizim-apo-uv400',
  polar: '/keshilla/polarizim-apo-uv400',
};

export function Coatings({ lenses }: { lenses: Product[] }) {
  const t = useDict(LG);
  const l = useL();
  return (
    <dl className="lk-lens-coats">
      {COATINGS.map((c) => {
        const inPk = lenses.filter((p) => coatingIn(p, c));
        const post = COAT_POST[c.id];
        return (
          <div key={c.id}>
            <dt>{l(c.name)}</dt>
            <dd>
              <b>{t('does')}</b>
              {l(c.does)}
            </dd>
            <dd>
              <b>{t('doesnt')}</b>
              {l(c.doesnt)}
            </dd>
            {(inPk.length > 0 || post) && (
              <dd className="lk-lens-in">
                {inPk.length > 0 && (
                  <>
                    <b>{t('inPackages')}</b>
                    {inPk.map((p) => (
                      <Link key={p.id} to={`/produkt/${p.slug}`}>
                        {shortName(p, l)}
                      </Link>
                    ))}
                  </>
                )}
                {post && <Link to={post}>{t('readMore')}</Link>}
              </dd>
            )}
          </div>
        );
      })}
    </dl>
  );
}

/* ---- materials ---- */
export function IndexTable({ lenses }: { lenses: Product[] }) {
  const t = useDict(LG);
  const l = useL();
  const lang = useLang();
  const fmt = (n: number) => money(n, lang, { decimals: n % 1 !== 0 });

  /** Packages offering an index, with the surcharge (or the package price for index-only packages). */
  const where = (n: number) =>
    lenses.flatMap((p) => {
      const opt = p.options.find((o) => o.id === 'index');
      const v = opt?.values.find((x) => indexOf(x.label) === n);
      if (v) return [{ p, extra: v.priceDelta ? `+${fmt(v.priceDelta)}` : t('included0') }];
      if (!opt && specIndex(p) === n) return [{ p, extra: fmt(p.salePrice && p.salePrice < p.price ? p.salePrice : p.price) }];
      return [];
    });

  return (
    <>
      <p>{t('indexText')}</p>
      <dl className="lk-lens-index">
        {INDEX_ROWS.map((r) => {
          const list = where(r.n);
          return (
            <div key={r.n}>
              <dt>{r.n.toFixed(2)}</dt>
              <dd>
                <b>{l(r.forRx)}</b>
                <span>
                  {l(r.note)}
                  {r.n !== 1.5 && `. ${t('colThinner')}: ${l(r.thinner)}`}
                </span>
              </dd>
              <dd className="lk-lens-in">
                {list.map(({ p, extra }) => (
                  <Link key={p.id} to={`/produkt/${p.slug}`}>
                    {shortName(p, l)} <i>{extra}</i>
                  </Link>
                ))}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="lk-lens-small">{t('approx')}</p>
    </>
  );
}

/* ---- the prescription ---- */
const RX_COLS: RxTerm[] = ['sph', 'cyl', 'axis', 'add', 'pd'];
const RX_ROWS: { eye: 'OD' | 'OS'; label: 'rxRight' | 'rxLeft'; values: Record<Exclude<RxTerm, 'eye'>, string> }[] = [
  { eye: 'OD', label: 'rxRight', values: { sph: '−2.25', cyl: '−0.50', axis: '180', add: '+1.50', pd: '32.0' } },
  { eye: 'OS', label: 'rxLeft', values: { sph: '−1.75', cyl: '−0.75', axis: '170', add: '+1.50', pd: '31.5' } },
];

export function RxExplainer() {
  const t = useDict(LG);
  const ts = useDict(site);
  const l = useL();
  const [term, setTerm] = useState<RxTerm>('sph');
  const info = RX_TERMS.find((x) => x.id === term)!;
  const on = (col: RxTerm) => (term === col ? '' : undefined);
  return (
    <>
      <p>{t('rxText')}</p>
      <ChoiceGroup
        ariaLabel={t('rxTitle').replace(/\*/g, '')}
        variant="pill"
        value={term}
        onChange={setTerm}
        className="lk-lens-terms"
        options={RX_TERMS.map((x) => ({ id: x.id, label: x.short }))}
      />
      <div className="lk-lens-rx grid">
        <figure>
          <figcaption>{t('rxExample')}</figcaption>
          {/* all six columns fit a 320 px screen; the scroll box stays only as a safety net */}
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th scope="col" data-on={on('eye')}>
                    <span className="sr-only">OD / OS</span>
                  </th>
                  {RX_COLS.map((c) => (
                    <th key={c} scope="col" data-on={on(c)}>
                      {RX_TERMS.find((x) => x.id === c)!.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RX_ROWS.map((r) => (
                  <tr key={r.eye}>
                    <th scope="row" data-on={on('eye')}>
                      {r.eye}
                      <span>{t(r.label)}</span>
                    </th>
                    {RX_COLS.map((c) => (
                      <td key={c} data-on={on(c)}>
                        {r.values[c as Exclude<RxTerm, 'eye'>]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
        <div aria-live="polite">
          <h4>
            {info.short} <span>{l(info.name)}</span>
          </h4>
          <p>{l(info.text)}</p>
        </div>
      </div>
      <p>{t('rxTip')}</p>
      <p className="lk-lens-links">
        <More to="/faqe/receta-dhe-pd">{t('rxGuide')}</More>
        <More to="/keshilla/si-ta-lexoni-receten">{t('rxPost')}</More>
        <More to="/matja-pd">{ts('nav_pd')}</More>
      </p>
    </>
  );
}

/* ---- questions ---- */
export function LensQuestions() {
  const t = useDict(LG);
  const l = useL();
  const settings = useSettings();
  return (
    <>
      {LENS_FAQ.map((f, i) => (
        <Fold key={i} size="s" as="h4" title={l(f.q)}>
          <p>
            <FaqAnswer text={l(f.a)} />
          </p>
        </Fold>
      ))}
      <p className={cn('lk-lens-small', 'lk-lens-call')}>
        {t('faqText')} <a href={telHref(settings.phone)}>{settings.phone}</a>
      </p>
    </>
  );
}
