// The opening of one pair of smart glasses: the pair itself in 3D, turned with a finger, in front of a round light in the
// colour that is chosen. Colour and lenses are chosen here and seen at once.
// A model without a 3D pair (new in the CMS, or with other photos) shows its photo in the same place.
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Product, ProductOption, ProductOptionValue } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { comboOff } from '@/lib/inventory';
import { Price } from '@/site/components/Price';
import { WishButton } from '@/site/components/product/BuyBox';
import { PD } from '@/site/components/product/dict';
import { LENS_INFO } from '@/site/components/product/optical';
import type { Configurator } from '@/site/components/product/useConfigurator';
import { BOOK_SMART } from '@/site/components/smart/data';
import { Stage, framingAt, placeIn, preload3D, type Place, type StageState } from '@/site/components/smart/Stage';
import type { EngineProps, SmartEngine } from '@/site/components/smart/three/SmartGlasses3D';
import { ProductBadges } from '@/site/look/Tile';
import { More } from '@/site/look/Rows';
import { useGround } from '@/site/look/ground';
import { Crumbs, type Crumb } from '@/site/look/openings';
import { useDict, useL } from '@/i18n';
import { MACHINE } from '../texts';
import { lookFor, turnModel, turnPicture } from './looks';
import './turn.css';

type View = 'front' | 'side' | 'inside';
const POSE: Record<View, { yaw: number; pitch: number }> = { front: { yaw: 0, pitch: 0.03 }, side: { yaw: -1.28, pitch: 0.06 }, inside: { yaw: -0.62, pitch: 0.14 } };
/** Seen from the side they reach further back, open they are wider: smaller then, so that nothing is cut off. */
const fitted = (at: Place, view: View | null): Place => (view === 'inside' ? { ...at, w: at.w * 0.8 } : view === 'side' ? { ...at, x: at.x - at.w * 0.085, w: at.w * 0.84 } : at);
/** How dark the lenses are with each choice (left out: as the model comes). */
const TINT: Record<string, number> = { 'sg-rx': 0.12, 'sg-photo': 0.62 };

/** "Ray-Ban Meta Wayfarer (Gen 3)": what stands in brackets is small. */
export function ModelName({ name }: { name: string }) {
  const m = /^(.+?)\s*(\([^)]*\))$/.exec(name);
  // (Ray-Ban stays on one line)
  const words = (m ? m[1] : name).split(' ').map((w, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      {w.includes('-') ? <span className="whitespace-nowrap">{w}</span> : w}
    </Fragment>
  ));
  return m ? (
    <>
      {words} <small>{m[2]}</small>
    </>
  ) : (
    words
  );
}

/**
 * For smart glasses that the CMS adds (those of the shop stand in the table of look/ground.ts): the frame of the site knows
 * their page as dark only once the page has said so (useGround), and on a first visit it listens a moment too late: the page
 * would be painted below the header and then jump under it. A state set here has React finish that before it paints.
 */
function BeforePaint() {
  const [, set] = useState(false);
  useLayoutEffect(() => set(true), []);
  return null;
}

export function Turn({ product, cfg, crumbs, onAsk }: { product: Product; cfg: Configurator; crumbs: Crumb[]; onAsk: () => void }) {
  const t = useDict(PD);
  const tm = useDict(MACHINE);
  const l = useL();
  useGround('dark');
  const colour = product.options.find((o) => o.type === 'swatch');
  const chosen = colour?.values.find((v) => v.id === cfg.options[colour.id]);
  const lens = cfg.options.lenses;

  const model = turnModel(product);
  const look = model && lookFor(model, chosen?.swatch);
  const [before, setBefore] = useState(look);
  const [state, setState] = useState<StageState>('still');
  const [view, setView] = useState<View | null>(null);
  /** the lenses are being shown indoors before they darken in the sun */
  const [indoors, setIndoors] = useState(false);

  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const engine = useRef<SmartEngine | null>(null);
  const now = useRef({ w: 1, h: 1, at: null as Place | null, swing: 0, look, view, tint: undefined as number | undefined });
  if (look) now.current.look = look;
  now.current.view = view;
  now.current.tint = lens === 'sg-photo' && indoors ? 0.1 : TINT[lens ?? ''];

  const props = useCallback((): EngineProps => {
    const { w, h, at, swing, look, view, tint } = now.current;
    const m = model!;
    const place = at ?? { x: w / 2, y: h / 2, w: w * 0.9 };
    return {
      variant: m.variant,
      shape: m.shape,
      colorway: look!.colorway,
      finish: look!.finish,
      exploded: view === 'inside' ? 1 : 0,
      spread: 1.2,
      zoom: 0,
      rotation: view ? POSE[view] : null,
      greet: true,
      interactive: true,
      activePart: null,
      showDisplayHud: m.variant === 'display',
      background: 'transparent',
      framing: framingAt(w, h, fitted(place, view)),
      wantParts: false,
      prepare: m.looks.map(({ colorway, finish }) => ({ variant: m.variant, colorway, finish })),
      swing,
      tint,
    };
  }, [model]);
  useEffect(() => engine.current?.set(props()), [props, look, view, lens, indoors]);
  // a colour the 3D pair cannot have takes it off the page; it comes back as a picture first
  useEffect(() => {
    if (!look) setState((s) => (s === 'live' ? 'still' : s));
  }, [look]);

  useEffect(() => {
    if (!model) return;
    void preload3D();
    const measure = () => {
      if (!stage.current || !box.current) return;
      const n = now.current;
      n.w = stage.current.clientWidth;
      n.h = stage.current.clientHeight;
      n.at = placeIn(stage.current, box.current);
      engine.current?.set(props());
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, [model, props]);

  const paint = (v: ProductOptionValue) => {
    if (!colour || v.id === chosen?.id) return;
    now.current.swing++;
    setBefore(look);
    cfg.setOption(colour.id, v.id);
  };
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const glaze = (o: ProductOption, id: string) => {
    cfg.setOption(o.id, id);
    if (o.id !== 'lenses') return;
    window.clearTimeout(timer.current);
    // photochromic lenses: clear indoors, then the sun comes out
    setIndoors(id === 'sg-photo');
    if (id === 'sg-photo') timer.current = window.setTimeout(() => setIndoors(false), 1100);
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: l(product.name), url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(t('linkCopied'));
      }
    } catch {
      /* closed again, or not allowed */
    }
  };

  const name = l(product.name);
  const live = model && look && state !== 'none';
  return (
    <section className="sm-turn on-dark" data-ground="dark" data-3d-state={model ? state : undefined} data-view={view ?? undefined} data-lens={lens}>
      <BeforePaint />
      <Crumbs ground="dark" items={crumbs} />
      <header className="sm-turn-name">
        <h1>
          <ModelName name={name} />
        </h1>
        {l(product.short) && <p>{l(product.short)}</p>}
      </header>

      <div ref={stage} className="sm-turn-stage">
        {model && look ? (
          <>
            <div aria-hidden className="sm-turn-light">
              <i style={{ background: (before ?? look).light }} />
              <i key={look.light} data-in={before ? '' : undefined} style={{ background: look.light }} />
            </div>
            {/* the picture is there from the first moment; the live pair lies exactly over it */}
            <div ref={box} className="sm-turn-still" data-photo-main>
              {model.looks.map((x) =>
                x === look || x === before ? (
                  <img key={x.name} src={turnPicture(model, x)} alt={x === look ? name : ''} width={1400} height={700} data-on={x === look || undefined} fetchPriority={x === model.looks[0] ? 'high' : 'auto'} decoding={x === model.looks[0] ? 'sync' : 'async'} />
                ) : null,
              )}
            </div>
            <Stage first={props} engine={engine} onState={setState} className="sm-turn-live" />
          </>
        ) : (
          <div className="sm-turn-photo" data-photo-main>
            <Img src={product.images[0]} alt={name} eager fetchPriority="high" decoding="sync" />
          </div>
        )}
        {live && (
          <div role="group" aria-label={tm('viewLabel')} className="sm-turn-views">
            {(['front', 'side', 'inside'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(view === v ? null : v)}>
                {tm(`view_${v}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="sm-turn-choose">
        {product.options.map((o) => (
          <Choice key={o.id} option={o} cfg={cfg} colour={o === colour} onChoose={(v) => (o === colour ? paint(v) : glaze(o, v.id))} />
        ))}
      </div>

      <div className="sm-turn-ask">
        <div>
          <div className="sm-turn-price">
            <Price product={product} size="xl" />
            <ProductBadges product={product} />
          </div>
          <p>{t('sg_priceNote')}</p>
          {cfg.notSold && <p role="status">{t('comboOff')}</p>}
        </div>
        <div className="sm-turn-do">
          <Button size="lg" onClick={onAsk} className="lk-large">
            {t('sg_request')}
          </Button>
          <WishButton productId={product.id} className="sm-turn-wish" />
          <button type="button" onClick={share} aria-label={t('share')} title={t('share')} className="sm-turn-share">
            <Share2 aria-hidden />
          </button>
          <More to={BOOK_SMART} arrow={false}>
            {t('sg_book')}
          </More>
        </div>
      </div>
    </section>
  );
}

/** One option: the colour as large round buttons, everything else as lines of text. */
function Choice({ option: o, cfg, colour, onChoose }: { option: ProductOption; cfg: Configurator; colour: boolean; onChoose: (v: ProductOptionValue) => void }) {
  const t = useDict(PD);
  const l = useL();
  const { variants } = cfg.product;
  const some = variants?.some((x) => !x.enabled);
  /** in no combination on sale: cannot be chosen. Off with the other choices: said, but it can be chosen */
  const gone = (v: ProductOptionValue) => !!some && !variants!.some((x) => x.enabled && x.values[o.id] === v.id);
  const off = (v: ProductOptionValue) => !!some && (gone(v) || comboOff(cfg.product, { ...cfg.options, [o.id]: v.id }));
  const at = o.values.findIndex((v) => v.id === cfg.options[o.id]);
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = o.values.length;
    for (let i = 1; i <= n; i++) {
      const k = (at + d * i + n * i) % n;
      if (gone(o.values[k])) continue;
      onChoose(o.values[k]);
      (e.currentTarget.children[k] as HTMLElement).focus();
      return;
    }
  };
  const says = (v: ProductOptionValue): ReactNode => {
    if (off(v)) return t('optOff');
    const info = o.id === 'lenses' && LENS_INFO[v.id];
    return info ? l(info) : null;
  };
  return (
    <div className="sm-turn-choice" data-colour={colour || undefined}>
      <h2>
        <b>{l(o.name)}</b>
        {colour && at >= 0 && (
          <span>
            <span className="sr-only">: </span>
            {l(o.values[at].label)}
          </span>
        )}
      </h2>
      <div role="radiogroup" aria-label={l(o.name)} onKeyDown={keys}>
        {o.values.map((v, i) => (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={i === at}
            aria-label={colour ? (off(v) ? `${l(v.label)}, ${t('optOff')}` : l(v.label)) : undefined}
            title={colour ? l(v.label) : undefined}
            tabIndex={i === at || (at < 0 && !i) ? 0 : -1}
            disabled={gone(v)}
            data-off={off(v) || undefined}
            onClick={() => onChoose(v)}
            style={v.swatch ? ({ '--c': v.swatch } as CSSProperties) : undefined}
          >
            {colour ? (
              <Check aria-hidden />
            ) : (
              <>
                <i aria-hidden />
                <span>
                  {l(v.label)}
                  {says(v) && <small>{says(v)}</small>}
                </span>
              </>
            )}
          </button>
        ))}
      </div>
      {o.id === 'lenses' && <p>{t('sg_lensHint')}</p>}
    </div>
  );
}
