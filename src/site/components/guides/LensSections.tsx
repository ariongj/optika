import { useId, useState, type ComponentType } from 'react';
import { Link } from '@/lib/router-links';
import { ArrowRight, ArrowUpRight, Check, Eye, FlaskConical, MonitorSmartphone, Shield, SunMedium, SunMoon, Waves, X } from 'lucide-react';
import type { Product } from '@/lib/types';
import { Accent, Img, Reveal } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/Button';
import { Price } from '@/site/components/Price';
import { labDays } from '@/site/components/product/optical';
import { useDict, useL, useLang } from '@/i18n';
import { money } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ChoiceGroup } from './ChoiceGroup';
import { LG } from './lensDict';
import { COATINGS, INDEX_ROWS, LAB_STEPS, RX_TERMS, SHORT, TYPES, coatingIn, indexOf, specIndex, type CoatingId, type RxTerm, type ZoneKind } from './lensData';

const shortName = (p: Product, l: (v: Product['name']) => string) => l(SHORT[p.id] ?? p.name);

/* ------------------------------------------------------------------ */
/* Lens types                                                           */
/* ------------------------------------------------------------------ */
export function LensTypes({ lenses }: { lenses: Product[] }) {
  const t = useDict(LG);
  const l = useL();
  const known = TYPES.map((x) => ({ ...x, product: lenses.find((p) => p.id === x.id) })).filter((x): x is (typeof TYPES)[number] & { product: Product } => !!x.product);
  return (
    // (-mb-3 pb-5: room for cards that are still coming in, 20px lower; without it a focused link pushed the strip up)
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 -mb-3 pb-5 sm:mx-0 sm:mb-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-5">
      {known.map(({ product: p, zone, forWho, know }, i) => (
        <Reveal key={p.id} as="article" delay={(i % 3) * 60} className="flex w-[84%] shrink-0 snap-start flex-col rounded-[20px] bg-white p-6 ring-1 ring-line sm:w-auto sm:rounded-[24px] sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-2xl bg-sand p-2 sm:h-28 sm:w-28 sm:p-3 lg:h-[76px] lg:w-[76px] lg:p-2 xl:h-28 xl:w-28 xl:p-3">
              <LensZones kind={zone} className="h-full w-full" />
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-white px-2 py-1 text-[11.5px] font-semibold text-ink-soft ring-1 ring-line sm:max-lg:gap-1.5 sm:max-lg:px-2.5 sm:max-lg:text-[12px] xl:gap-1.5 xl:px-2.5 xl:text-[12px]">
              <FlaskConical className="h-3 w-3" /> {t('labDays', { days: labDays(p) })}
            </span>
          </div>
          <h3 className="display mt-6 text-[24px] leading-[1.1] text-ink sm:min-h-[53px] lg:text-[25px] xl:min-h-0">{l(p.name)}</h3>
          <p className="mt-2 text-[14.5px] leading-relaxed text-muted sm:min-h-[71px] xl:min-h-[47px]">{l(p.short)}</p>
          <dl className="mt-5 space-y-3 border-t border-line pt-5 text-[14px] leading-snug">
            <div>
              <dt className="meta">{t('forWho')}</dt>
              <dd className="mt-1 text-ink-soft">{l(forWho)}</dd>
            </div>
            <div>
              <dt className="meta">{t('goodToKnow')}</dt>
              <dd className="mt-1 text-ink-soft">{l(know)}</dd>
            </div>
          </dl>
          <div className="mt-auto flex items-end justify-between gap-3 pt-6">
            <Price product={p} size="md" />
            <Link to={`/produkt/${p.slug}`} className="group inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink">
              <span className="link-u">{t('view')}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

/** Small schematic of where a lens type is sharp (illustrative). */
export function LensZones({ kind, className }: { kind: ZoneKind; className?: string }) {
  const id = useId().replace(/:/g, '');
  const ring = <circle cx="60" cy="60" r="52" fill="none" stroke="#a67c00" strokeWidth="2.4" />;
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <clipPath id={`${id}-c`}>
          <circle cx="60" cy="60" r="52" />
        </clipPath>
        <radialGradient id={`${id}-glass`} cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d6d6d6" />
        </radialGradient>
        <linearGradient id={`${id}-photo`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.15" stopColor="#4a4a4a" />
          <stop offset="0.85" stopColor="#f2f2f2" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>
      <g clipPath={`url(#${id}-c)`}>
        {kind === 'single' && (
          <>
            <rect width="120" height="120" fill={`url(#${id}-glass)`} />
            <circle cx="60" cy="60" r="34" fill="none" stroke="#111111" strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="2 4" />
            <path d="M53 60h14M60 53v14" stroke="#111111" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {kind === 'progressive' && (
          <>
            <rect width="120" height="120" fill="#a9a9a9" />
            <path
              d="M0 0H120V54C100 58 78 60 70 64C66 68 66 76 68 82C76 88 96 94 120 104V120H0V104C24 94 44 88 52 82C54 76 54 68 50 64C42 60 20 58 0 54Z"
              fill={`url(#${id}-glass)`}
              filter={`url(#${id}-blur)`}
            />
            <path d="M0 0H120V50C96 56 80 58 72 62C66 66 65 76 66 84C76 90 98 98 120 108V120H0V108C22 98 44 90 54 84C55 76 54 66 48 62C40 58 24 56 0 50Z" fill={`url(#${id}-glass)`} />
            <text x="60" y="34" textAnchor="middle" fontSize="14" fontWeight="700" fill="#111111" opacity="0.8">∞</text>
            <circle cx="60" cy="71" r="2.4" fill="#111111" opacity="0.8" />
            <path d="M50 100h20" stroke="#111111" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {kind === 'screen' && (
          <>
            <rect width="120" height="120" fill={`url(#${id}-glass)`} />
            <path d="M22 44a44 44 0 0 1 50-28" stroke="#7d8fd8" strokeOpacity="0.8" strokeWidth="7" strokeLinecap="round" fill="none" filter={`url(#${id}-blur)`} />
            <rect x="40" y="52" width="40" height="26" rx="3" fill="#ffffff" stroke="#111111" strokeOpacity="0.8" strokeWidth="2" />
            <path d="M52 85h16" stroke="#111111" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {kind === 'photo' && (
          <>
            <rect width="120" height="120" fill={`url(#${id}-photo)`} />
            <circle cx="34" cy="34" r="9" fill="none" stroke="#ffffff" strokeWidth="2" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <path key={a} d="M34 19v-5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 34 34)`} />
            ))}
          </>
        )}
        {kind === 'sun' && (
          <>
            <rect width="120" height="120" fill="#333333" />
            {Array.from({ length: 13 }, (_, k) => (
              <path key={k} d={`M0 ${10 + k * 8}H120`} stroke="#ffffff" strokeOpacity="0.2" strokeWidth="1" />
            ))}
            <path d="M24 40a40 40 0 0 1 30-18" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" fill="none" />
          </>
        )}
        {kind === 'thin' && (
          <>
            <rect width="120" height="120" fill="#ffffff" />
            <path d="M34 26 Q 46 60 34 94 L 52 94 Q 43 60 52 26 Z" fill="#d6d6d6" stroke="#111111" strokeOpacity="0.4" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M74 26 Q 82 60 74 94 L 82 94 Q 86 60 82 26 Z" fill="#9b9b9b" stroke="#111111" strokeOpacity="0.8" strokeWidth="1.6" strokeLinejoin="round" />
          </>
        )}
      </g>
      {ring}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Coatings                                                             */
/* ------------------------------------------------------------------ */
const COAT_ICON: Record<CoatingId, ComponentType<{ className?: string }>> = {
  ar: Eye,
  hard: Shield,
  uv: SunMedium,
  blue: MonitorSmartphone,
  photo: SunMoon,
  polar: Waves,
};
const COAT_POST: Partial<Record<CoatingId, string>> = {
  blue: '/keshilla/lentet-per-ekran-drita-blu',
  uv: '/keshilla/polarizim-apo-uv400',
  polar: '/keshilla/polarizim-apo-uv400',
};

export function Coatings({ lenses }: { lenses: Product[] }) {
  const t = useDict(LG);
  const l = useL();
  return (
    // (-mb-3 pb-5: room for cards that are still coming in, 20px lower; without it a focused link pushed the strip up)
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 -mb-3 pb-5 sm:mx-0 sm:mb-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-5">
      {COATINGS.map((c, i) => {
        const Icon = COAT_ICON[c.id];
        const inPk = lenses.filter((p) => coatingIn(p, c));
        const post = COAT_POST[c.id];
        return (
          <Reveal key={c.id} as="article" delay={(i % 3) * 60} className="flex w-[84%] shrink-0 snap-start flex-col rounded-[20px] bg-white p-6 ring-1 ring-line sm:w-auto sm:rounded-[24px] sm:p-7">
            <div className="flex items-center gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ink text-paper">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="display text-[24px] leading-tight text-ink">{l(c.name)}</h3>
            </div>
            <div className="mt-5 space-y-4 text-[14.5px] leading-relaxed">
              <div className="flex gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-paper" aria-hidden>
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <p className="text-ink-soft">
                  <span className="sr-only">{t('does')}: </span>
                  {l(c.does)}
                </p>
              </div>
              <div className="flex gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-ink ring-1 ring-ink/25" aria-hidden>
                  <X className="h-3 w-3" strokeWidth={3} />
                </span>
                <p className="text-muted">
                  <span className="sr-only">{t('doesnt')}: </span>
                  {l(c.doesnt)}
                </p>
              </div>
            </div>
            <div className="mt-auto pt-6">
              {inPk.length > 0 && (
                <div>
                  <div className="meta">{t('inPackages')}</div>
                  {/* (room for two lines of packages, so that this label stands level in a row of cards) */}
                  <div className="mt-2.5 flex flex-wrap content-start gap-1.5 sm:min-h-[64px]">
                    {inPk.map((p) => (
                      <Link key={p.id} to={`/produkt/${p.slug}`} className="rounded-full bg-sand px-2.5 py-1 text-[12px] font-semibold text-ink-soft ring-1 ring-line transition hover:ring-ink/30">
                        {shortName(p, l)}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {post ? (
                <Link to={post} className="group mt-4 inline-flex h-5 items-center gap-1.5 text-[13.5px] font-semibold text-ink">
                  <span className="link-u">{t('readMore')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              ) : (
                <span aria-hidden className="mt-4 hidden h-5 sm:block" />
              )}
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Materials / index table                                              */
/* ------------------------------------------------------------------ */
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

  const rows = INDEX_ROWS.map((r) => ({ ...r, where: where(r.n) }));
  const chips = (list: ReturnType<typeof where>) =>
    list.length ? (
      <span className="flex flex-wrap gap-1.5">
        {list.map(({ p, extra }) => (
          <Link key={p.id} to={`/produkt/${p.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-sand px-2.5 py-1 text-[12.5px] font-semibold text-ink-soft ring-1 ring-line transition hover:ring-ink/30">
            {shortName(p, l)} <span className="font-medium text-muted tabular-nums">{extra}</span>
          </Link>
        ))}
      </span>
    ) : (
      <span className="text-muted">—</span>
    );

  return (
    <div className="overflow-hidden rounded-[20px] bg-white ring-1 ring-line sm:rounded-[24px]">
      <table className="hidden w-full text-left md:table">
        <thead>
          <tr className="meta border-b border-line bg-sand">
            <th scope="col" className="px-6 py-4 font-medium">{t('colIndex')}</th>
            <th scope="col" className="px-4 py-4 font-medium">{t('colThinner')}</th>
            <th scope="col" className="px-4 py-4 font-medium">{t('colFor')}</th>
            <th scope="col" className="px-4 py-4 font-medium">{t('colNote')}</th>
            <th scope="col" className="px-6 py-4 font-medium">{t('colWhere')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-[14.5px]">
          {rows.map((r) => (
            <tr key={r.n} className="align-middle">
              <th scope="row" className="px-6 py-5">
                <span className="display text-[28px] leading-none text-ink tabular-nums">{r.n.toFixed(2)}</span>
              </th>
              <td className="px-4 py-5 font-semibold text-brand-700 tabular-nums">{l(r.thinner)}</td>
              <td className="px-4 py-5 font-semibold text-ink tabular-nums">{l(r.forRx)}</td>
              <td className="px-4 py-5 text-ink-soft">{l(r.note)}</td>
              <td className="px-6 py-5">{chips(r.where)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((r) => (
          <li key={r.n} className="p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="display text-[30px] leading-none text-ink tabular-nums">{r.n.toFixed(2)}</span>
              <span className="text-[13px] font-semibold text-ink tabular-nums">{l(r.forRx)}</span>
            </div>
            <p className="mt-2 text-[14px] text-ink-soft">
              {l(r.note)}
              {r.n !== 1.5 && <span className="font-semibold text-brand-700"> · {t('colThinner').toLowerCase()}: {l(r.thinner)}</span>}
            </p>
            <div className="mt-3 text-[13px]">{chips(r.where)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Prescription explainer                                               */
/* ------------------------------------------------------------------ */
const RX_COLS: RxTerm[] = ['sph', 'cyl', 'axis', 'add', 'pd'];
const RX_ROWS: { eye: 'OD' | 'OS'; label: 'rxRight' | 'rxLeft'; values: Record<Exclude<RxTerm, 'eye'>, string> }[] = [
  { eye: 'OD', label: 'rxRight', values: { sph: '−2.25', cyl: '−0.50', axis: '180', add: '+1.50', pd: '32.0' } },
  { eye: 'OS', label: 'rxLeft', values: { sph: '−1.75', cyl: '−0.75', axis: '170', add: '+1.50', pd: '31.5' } },
];

export function RxExplainer() {
  const t = useDict(LG);
  const l = useL();
  const [term, setTerm] = useState<RxTerm>('sph');
  const info = RX_TERMS.find((x) => x.id === term)!;
  const hl = (col: RxTerm) => (term === col ? 'bg-ink text-paper' : '');

  return (
    // min-w-0 on both columns: a grid column is otherwise never narrower than its widest content, and the example
    // table pushed the whole explainer past the screen edge (cut off, not scrollable) on phones below about 390 px
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
      <div className="min-w-0">
        <ChoiceGroup
          ariaLabel={t('rxTitle').replace(/\*/g, '')}
          variant="pill"
          value={term}
          onChange={setTerm}
          className="flex flex-wrap gap-2"
          options={RX_TERMS.map((x) => ({ id: x.id, label: <span className="tabular-nums">{x.short}</span> }))}
        />
        <figure className="mt-5 rounded-[20px] bg-white p-4 shadow-card ring-1 ring-line sm:rounded-[24px] sm:p-7">
          <figcaption className="flex items-center justify-between gap-3 meta border-b border-line pb-3">
            <span>{t('rxExample')}</span>
            <span className="text-[14px] normal-case tracking-normal text-brand-700">Rx</span>
          </figcaption>
          {/* compact on phones so all six columns fit a 320 px screen; the scroll box stays only as a safety net */}
          <div className="no-scrollbar mt-4 overflow-x-auto">
            <table className="w-full border-separate border-spacing-x-0.5 border-spacing-y-1.5 text-center text-[13px] tabular-nums sm:border-spacing-x-1 sm:text-[14px]">
              <thead>
                <tr className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-muted [&>th]:font-medium">
                  <th scope="col" className={cn('rounded-lg px-0.5 min-[360px]:px-1 sm:px-1.5 py-1.5 text-left transition-colors motion-reduce:transition-none', hl('eye'))}>
                    <span className="sr-only">OD / OS</span>
                  </th>
                  {RX_COLS.map((c) => (
                    <th key={c} scope="col" className={cn('rounded-lg px-0.5 min-[360px]:px-1 sm:px-1.5 py-1.5 transition-colors motion-reduce:transition-none', hl(c))}>
                      {RX_TERMS.find((x) => x.id === c)!.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RX_ROWS.map((r) => (
                  <tr key={r.eye}>
                    <th scope="row" className={cn('rounded-lg px-0.5 min-[360px]:px-1 sm:px-1.5 py-2 text-left transition-colors motion-reduce:transition-none', term === 'eye' ? 'bg-ink text-paper' : 'text-ink')}>
                      <span className="block text-[14px] font-bold">{r.eye}</span>
                      <span className={cn('block text-[10.5px] font-semibold', term === 'eye' ? 'text-white/75' : 'text-muted')}>{t(r.label)}</span>
                    </th>
                    {RX_COLS.map((c) => (
                      <td key={c} className={cn('rounded-lg px-0.5 min-[360px]:px-1 sm:px-1.5 py-2 font-mono text-[12px] font-medium tracking-tight transition-colors min-[360px]:text-[13px] motion-reduce:transition-none', term === c ? 'bg-sand text-ink ring-1 ring-ink' : 'text-ink-soft')}>
                        {r.values[c as Exclude<RxTerm, 'eye'>]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="rounded-[20px] bg-ink p-6 text-white sm:rounded-[24px] sm:p-7" aria-live="polite">
          <div className="flex items-baseline gap-3">
            <span className="display text-[34px] leading-none text-brand-400">{info.short}</span>
            <span className="meta meta-dark">{l(info.name)}</span>
          </div>
          <p className="mt-4 text-[16px] leading-relaxed text-paper/85">{l(info.text)}</p>
        </div>
        <p className="relative mt-5 overflow-hidden rounded-[20px] bg-white p-5 pl-7 text-[14.5px] leading-relaxed text-ink-soft ring-1 ring-line before:absolute before:inset-y-5 before:left-0 before:w-[3px] before:rounded-r-full before:bg-brand-600 sm:rounded-[24px]">{t('rxTip')}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <ButtonLink to="/faqe/receta-dhe-pd" variant="dark" size="sm" iconRight={<ArrowRight className="h-4 w-4" />}>
            {t('rxGuide')}
          </ButtonLink>
          <ButtonLink to="/keshilla/si-ta-lexoni-receten" variant="outline" size="sm" iconRight={<ArrowUpRight className="h-4 w-4" />}>
            {t('rxPost')}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Optical Lab block                                                    */
/* ------------------------------------------------------------------ */
export function LabBlock() {
  const t = useDict(LG);
  const l = useL();
  return (
    <div className="relative isolate grid gap-10 overflow-hidden rounded-[24px] bg-ink p-6 text-white sm:rounded-[32px] sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:p-14">
      <Img src="/images/s/laboratori.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-30" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-ink via-ink/90 to-ink/60" />
      <div className="bg-grain pointer-events-none absolute inset-0 -z-10" />
      <div className="flex flex-col">
        <div className="eyebrow eyebrow-dark">{t('labEyebrow')}</div>
        <h2 className="display mt-4 text-[34px] leading-[1.05] sm:text-[48px]">
          <Accent text={t('labTitle')} accentClassName="text-brand-400!" />
        </h2>
        <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-paper/70">{t('labText')}</p>
        <div className="mt-8">
          <ButtonLink to="/optical-lab" variant="light" iconRight={<ArrowRight className="h-4 w-4" />}>
            {t('labCta')}
          </ButtonLink>
        </div>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2">
        {LAB_STEPS.map((s, i) => (
          <li key={i} className="rounded-[20px] bg-ink/70 p-5 ring-1 ring-white/12">
            <span className="display text-[30px] leading-none text-brand-400">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="mt-3 text-[16px] font-bold text-white">{l(s.title)}</h3>
            <p className="mt-1.5 text-[14px] leading-relaxed text-paper/70">{l(s.text)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
