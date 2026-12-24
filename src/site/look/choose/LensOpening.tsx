// The first screen of a lens: what it does, tried out at once. On a phone a picture to the edges with one control under it, and
// only then the name, on black; on a computer a light page, with name and control at the left and the picture beside them. Which lens has which picture is decided by its id; a lens that the CMS adds opens like a pair of
// glasses, with its own photo (ProductPage.tsx). Nothing here is a measurement: the word "Ilustrim" stands beside it.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { useDict, useL, useLang } from '@/i18n';
import { common } from '@/i18n/common';
import { asset } from '@/lib/paths';
import { defaultOptions, priceOnRequest, unitPrice } from '@/lib/pricing';
import { LG } from '@/site/components/guides/lensDict';
import { eur } from '@/site/components/product/dict';
import { COATINGS, TYPES } from '@/site/components/guides/lensData';
import { isLensPackage } from '@/site/components/product/optical';
import { useGround, useWide } from '../ground';
import { LensScene, TINTS, type Sharp } from '../LensScene';
import { Crumbs, type Crumb } from '../openings';
import { PIECES } from '../piecesTexts';
import { SplitView } from '../SplitView';
import { Title } from '../Title';
import { Glass } from './glass';
import { Slide } from './Slide';
import { CHOOSE } from './texts';
import './lens.css';

export type LensKind = 'coat' | 'all' | 'screen' | 'photo' | 'sun' | 'thin';
const KINDS: Record<string, LensKind> = {
  'p-lens-single': 'coat',
  'p-lens-progressive': 'all',
  'p-lens-screen': 'screen',
  'p-lens-photochromic': 'photo',
  'p-lens-sun-rx': 'sun',
  'p-lens-thin': 'thin',
};
export const lensKind = (p: Product): LensKind | undefined => (isLensPackage(p) ? KINDS[p.id] : undefined);

/** The colour chosen in the bill below, as it is seen through the lens. */
type Look = { product: Product; options: Record<string, string> };
const tintOf = ({ product, options }: Look) => {
  const v = product.options.find((o) => o.id === 'tint')?.values.find((x) => x.id === options.tint);
  return TINTS[(v?.id ?? 'grey') as keyof typeof TINTS] ?? v?.swatch ?? TINTS.grey;
};

/** (on a computer the picture is as wide as the right part of the page: lens.css) */
const SIZES = '(min-width: 1024px) max(57vw, 115vh), max(100vw, 110vh)';

/** The picture, and under it the control with one sentence. */
function Test({ picture, control, say, glass }: { picture: ReactNode; control?: ReactNode; say: string; glass?: boolean }) {
  const t = useDict(PIECES);
  return (
    <>
      <div className="lk-choose-test" data-glass={glass || undefined}>
        {picture}
      </div>
      <div className="lk-choose-control lk-wrap">
        {control}
        <p>
          <span aria-live="polite">{say}</span>
          <small>{t('illustration')}</small>
        </p>
      </div>
    </>
  );
}

function Choices<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <div role="group" aria-label={label} className="lk-choose-set">
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** Light on bare glass, and on the same glass with its coating. */
function Coat({ product }: Look) {
  const t = useDict(CHOOSE);
  const l = useL();
  const [on, setOn] = useState(true);
  const picture = (name: 'bounce' | 'antireflex', shown: boolean) => (
    <picture data-on={shown || undefined} aria-hidden={!shown}>
      <source media="(max-width: 1023.98px)" srcSet={asset(`/images/anatomy/${name}-m.webp`)} />
      <Img src={`/images/anatomy/${name}.webp`} alt={t(name === 'bounce' ? 'coatOffSay' : 'coatOnSay')} eager fetchPriority={shown ? 'high' : undefined} />
    </picture>
  );
  return (
    <Test
      picture={
        <div className="lk-choose-coat">
          {picture('bounce', !on)}
          {picture('antireflex', on)}
        </div>
      }
      control={
        <Choices
          label={l(product.name)}
          value={on ? 'on' : 'off'}
          onChange={(v) => setOn(v === 'on')}
          options={[
            ['off', t('coatOff')],
            ['on', t('coatOn')],
          ]}
        />
      }
      say={t(on ? 'coatOnSay' : 'coatOffSay')}
    />
  );
}

/** Three distances: with an ordinary lens one of them is clear, with a progressive one all. It goes through them once. */
const TOUR: Sharp[] = ['far', 'mid', 'near', 'all'];
function All({ product }: Look) {
  const t = useDict(CHOOSE);
  const l = useL();
  const [sharp, setSharp] = useState<Sharp>('all');
  const timers = useRef<number[]>([]);
  const stop = () => timers.current.forEach(window.clearTimeout);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timers.current = TOUR.map((s, i) => window.setTimeout(() => setSharp(s), 900 + i * 1100));
    return stop;
  }, []);
  return (
    <Test
      picture={<LensScene scene="street" sharp={sharp} look={[0.47, 0.5]} sizes={SIZES} eager />}
      control={
        <Choices
          label={l(product.name)}
          value={sharp}
          onChange={(v) => {
            stop();
            setSharp(v);
          }}
          options={[
            ['far', t('far')],
            ['mid', t('mid')],
            ['near', t('near')],
            ['all', t('every')],
          ]}
        />
      }
      say={sharp === 'all' ? l(product.name) : t('oneSay')}
    />
  );
}

/** The same desk without and with the coating: only a little warmer, because that is all one sees of it. */
function Screen() {
  const t = useDict(CHOOSE);
  const l = useL();
  return (
    <Test
      picture={
        <SplitView
          names={[t('without'), t('with')]}
          left={<LensScene scene="desk" look={[0.6, 0.42]} sizes={SIZES} eager />}
          right={<LensScene scene="desk" look={[0.6, 0.42]} tint="screen" strength={0.6} sizes={SIZES} decor eager />}
          arrive
          className="lk-choose-split"
        />
      }
      say={l(COATINGS.find((c) => c.id === 'blue')!.does)}
    />
  );
}

/** From indoors into the sun: the colour comes with the slider. */
function Photo(look: Look) {
  const t = useDict(CHOOSE);
  const [sun, setSun] = useState(0);
  return (
    <Test
      picture={<LensScene scene="street" look={[0.47, 0.42]} tint={tintOf(look)} strength={(sun / 100) * 0.88} sizes={SIZES} eager />}
      control={<Slide value={sun} min={0} max={100} onChange={setSun} label={t('sunLabel')} text={`${sun}%`} ends={[t('inside'), t('outside')]} />}
      say={t(sun < 40 ? 'insideSay' : 'outsideSay')}
    />
  );
}

/** Behind the wheel in the sun: bright and out of focus without, calm and clear with it. */
function Sun(look: Look) {
  const t = useDict(CHOOSE);
  const l = useL();
  return (
    <Test
      picture={
        <SplitView
          names={[t('without'), t('with')]}
          left={
            <LensScene scene="drive" sharp="none" look={[0.45, 0.36]} sizes={SIZES} eager>
              <i className="lk-choose-glare" />
            </LensScene>
          }
          right={<LensScene scene="drive" look={[0.45, 0.36]} tint={tintOf(look)} strength={0.62} sizes={SIZES} decor eager />}
          arrive
          className="lk-choose-split"
        />
      }
      say={l(TYPES.find((x) => x.zone === 'sun')!.forWho)}
    />
  );
}

const THIN = ['1.50', '1.74'];
/** Two edges of the same strength. */
function Thin() {
  const t = useDict(CHOOSE);
  const tg = useDict(LG);
  const lang = useLang();
  const [power, setPower] = useState(8);
  const shown = `−${power.toFixed(2).replace('.', lang === 'en' ? '.' : ',')}`;
  return (
    <Test
      glass
      picture={<Glass power={-power} labels={THIN} gold="1.74" className="lk-choose-two-glass" />}
      control={<Slide value={power} min={2} max={8} step={0.25} onChange={setPower} label={tg('power')} text={shown} ends={['−2', '−8']} />}
      say={`${t('sameLens')} ${shown}`}
    />
  );
}

/** How high a line of the name may be on a computer, so that the control below it is on the first screen as well. */
const lineHeight = (name: string) => (name.length <= 24 ? '13svh' : name.length <= 32 ? '10svh' : '8.6svh');

const TESTS: Record<LensKind, (look: Look) => ReactNode> = { coat: Coat, all: All, screen: Screen, photo: Photo, sun: Sun, thin: Thin };

export function LensOpening({ kind, product, options, crumbs }: Look & { kind: LensKind; crumbs: Crumb[] }) {
  useGround('dark', { wide: 'light' });
  const day = useWide();
  const l = useL();
  const lang = useLang();
  const tc = useDict(common);
  const Try = TESTS[kind];
  return (
    <section data-ground={day ? 'white' : 'dark'} data-kind={kind} style={{ '--fit': lineHeight(l(product.name)) } as CSSProperties} className={day ? 'lk-ground lk-choose-scene' : 'lk-ground lk-choose-scene on-dark'}>
      <Try product={product} options={options} />
      <div className="lk-choose-scene-words lk-wrap">
        <Title as="h1" text={l(product.name)} max={0} />
        <p>
          {priceOnRequest(product) ? (
            <b>{tc('priceOnRequest')}</b>
          ) : (
            <>
              {tc('from')} <b>{eur(unitPrice(product, defaultOptions(product)), lang)}</b>
            </>
          )}
        </p>
      </div>
      <div className="lk-wrap">
        <Crumbs items={crumbs} ground={day ? undefined : 'dark'} />
      </div>
    </section>
  );
}
