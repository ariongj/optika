// "Të gjitha produktet, për të gjithë, çdo formë, çdo çmim.": the headline is the filter. Its four parts can be pressed;
// whatever else is chosen goes on behind them, each part with a cross. The parts stand side by side with commas and never
// change each other's endings, so the sentence is right in all three languages.
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Img } from '@/components/ui/misc';
import { useDict, useL, useLang } from '@/i18n';
import { common } from '@/i18n/common';
import { money } from '@/lib/format';
import { cn, thumb } from '@/lib/utils';
import { T, countLabel } from '@/site/components/shop/dict';
import { FAMILY_SWATCH, passes, type Filters } from '@/site/components/shop/filters';
import { useShapeLabel } from '@/site/components/shop/FilterPanel';
import { PriceRange } from '@/site/components/shop/PriceRange';
import { focusStyle } from '@/site/look/frameFocus';
import { Choice, Picker } from './Picker';
import { byPopularity, pairOfShape } from './shapes';
import { WALL } from './texts';
import { focusList } from './useGoOn';
import type { ShopList } from './useShop';

type Part = 'cat' | 'who' | 'shape' | 'price';
const low = (s: string) => s.charAt(0).toLocaleLowerCase() + s.slice(1);
const high = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const joined = (list: string[]) => list.join(' + ');

/** A part of the sentence, with the comma behind it: it stays on one line as long as it fits there. */
function Word({ text, after, chosen, open, onPress, at }: { text: string; after: string; chosen: boolean; open: boolean; onPress: () => void; at: (el: HTMLElement | null) => void }) {
  // a new word comes in, the one the page opened with stands there from the start
  const [was, setWas] = useState(text);
  const [fresh, setFresh] = useState(false);
  if (was !== text) {
    setWas(text);
    setFresh(true);
  }
  return (
    <button ref={at} type="button" data-part="" data-chosen={chosen || undefined} aria-haspopup="dialog" aria-expanded={open} onClick={onPress} className="lk-wall-word">
      <span key={text} className={fresh ? 'lk-wall-new' : undefined}>
        {text}
      </span>
      {after}
    </button>
  );
}

const STEPS = [50, 75, 100, 150, 200, 300, 500, 1000];

function PriceChoices({ list, onDone }: { list: ShopList; onDone: () => void }) {
  const t = useDict(T);
  const w = useDict(WALL);
  const lang = useLang();
  const { filters: f, setFilters, facets, sale, setSale, scope, ctx } = list;
  const { prices, bounds } = facets;
  const upTo = (n: number) => prices.filter((p) => p <= n).length;
  // the round sums that part these products into something: not nearly none of them, not nearly all
  const steps = STEPS.filter((n) => n > bounds[0] && n < bounds[1] && upTo(n) >= Math.max(1, prices.length * 0.02) && upTo(n) < prices.length * 0.97);
  const set = (price: [number, number] | null) => setFilters({ ...f, price });
  return (
    <>
      <Choice
        on={!f.price}
        // (with the products whose price is given on the phone: they show again as well)
        count={scope.filter((p) => passes(p, f, ctx, 'price')).length}
        onClick={() => {
          set(null);
          onDone();
        }}
      >
        {high(w('priceAll'))}
      </Choice>
      {steps.slice(0, 4).map((n) => (
        <Choice
          key={n}
          on={!!f.price && f.price[0] <= bounds[0] && f.price[1] === n}
          count={upTo(n)}
          onClick={() => {
            // (from nothing on: the cheapest of this moment is no limit anybody asked for)
            set([0, n]);
            onDone();
          }}
        >
          {high(w('priceTo', { b: money(n, lang, { decimals: false }) }))}
        </Choice>
      ))}
      <div className="lk-wall-pick-price">
        <PriceRange bounds={bounds} value={f.price} onChange={set} prices={prices} />
        {(facets.anySale || sale) && (
          <button type="button" className="lk-chip" aria-pressed={sale} onClick={() => setSale(!sale)}>
            {t('onSale')} <i>{facets.sale}</i>
          </button>
        )}
      </div>
    </>
  );
}

/**
 * `as`     h1 on the page of all products, h2 below the opening of a category
 * `onMore` opens the panel with every filter
 */
export function Sentence({ list, as: Tag = 'h1', onMore, className }: { list: ShopList; as?: 'h1' | 'h2'; onMore: () => void; className?: string }) {
  const t = useDict(T);
  const w = useDict(WALL);
  const tc = useDict(common);
  const l = useL();
  const lang = useLang();
  const shapeName = useShapeLabel();
  const { filters: f, setFilters, facets, categories, category, sale, setSale, results, clearAll, nActive } = list;
  const [open, setOpen] = useState<Part | null>(null);
  // (the sheet keeps its content while it goes away)
  const [last, setLast] = useState<Part>('cat');
  const words = useRef<Partial<Record<Part, HTMLElement | null>>>({});
  // a part taken out of the sentence, or all of them: the keyboard goes on at the next one, or at the start
  const box = useRef<HTMLHeadingElement>(null);
  const goal = useRef<{ at: number; active: number } | null>(null);
  useEffect(() => {
    if (!goal.current || nActive > goal.current.active) return;
    const all = box.current?.querySelectorAll('button');
    all?.[Math.min(goal.current.at, all.length - 1)]?.focus({ preventScroll: true });
    goal.current = null;
  }, [nActive]);
  // (where the sentence itself goes with the last filter)
  useEffect(
    () => () => {
      if (goal.current) requestAnimationFrame(focusList);
    },
    [],
  );
  const euro = (n: number) => money(n, lang, { decimals: false });

  const show = (p: Part) => {
    setLast(p);
    setOpen((o) => (o === p ? null : p));
  };
  const choose = (patch: Partial<Filters>) => {
    setFilters({ ...f, ...patch });
    setOpen(null);
  };

  /* ---- the four parts ---- */
  const some = (x: { count: number }[]) => x.some((y) => y.count > 0);
  const parts: { id: Part; text: string; chosen: boolean }[] = [];
  if (!category) parts.push({ id: 'cat', text: joined(f.cats.map((id) => l(categories.find((c) => c.id === id)?.name)).filter(Boolean)) || w('catAll'), chosen: f.cats.length > 0 });
  if (some(facets.who) || f.who.length) parts.push({ id: 'who', text: f.who.length ? joined(f.who.map((x) => w(`who_${x}`))) : w('whoAll'), chosen: f.who.length > 0 });
  if ((facets.shapes.length > 1 && some(facets.shapes)) || f.shapes.length)
    parts.push({ id: 'shape', text: f.shapes.length ? joined(f.shapes.map((s) => low(shapeName(s, facets.shapes.find((x) => x.id === s)?.label)))) : w('shapeAll'), chosen: f.shapes.length > 0 });
  if (facets.prices.length || f.price) {
    const [lo, hi] = facets.bounds;
    const [a, b] = f.price ?? [lo, hi];
    parts.push({ id: 'price', text: !f.price ? w('priceAll') : a <= lo ? w('priceTo', { b: euro(b) }) : b >= hi ? w('priceFrom', { a: euro(a) }) : `${euro(a)}–${euro(b)}`, chosen: !!f.price });
  }

  /* ---- and the rest ---- */
  const without = <V,>(all: V[], v: V) => all.filter((x) => x !== v);
  const extra: { key: string; text: string; lead?: ReactNode; off: () => void }[] = [
    ...f.lens.map((x) => ({ key: `l-${x}`, text: w(`lens_${x}`), off: () => setFilters({ ...f, lens: without(f.lens, x) }) })),
    ...f.colors.map((c) => ({ key: `c-${c}`, text: low(t(`c_${c}`)), lead: <i style={{ background: FAMILY_SWATCH[c] }} />, off: () => setFilters({ ...f, colors: without(f.colors, c) }) })),
    ...f.feats.map((x) => ({ key: `f-${x}`, text: low(t(`feat_${x}`)), off: () => setFilters({ ...f, feats: without(f.feats, x) }) })),
    ...f.badges.map((b) => ({ key: `b-${b}`, text: low(tc(`badge_${b}`)), off: () => setFilters({ ...f, badges: without(f.badges, b) }) })),
    ...f.avail.map((a) => ({ key: `a-${a}`, text: low(t(a === 'stock' ? 'inStock' : a === 'request' ? 'onRequestAvail' : 'toOrder')), off: () => setFilters({ ...f, avail: without(f.avail, a) }) })),
    ...(sale ? [{ key: 'sale', text: low(t('onSale')), off: () => setSale(false) }] : []),
  ];

  // the first word of the sentence is written large, whichever it is
  const texts = [...parts.map((p) => p.text), ...extra.map((e) => e.text)];
  const letters = texts.join(', ').length;
  const first = (s: string, i: number) => (i ? s : high(s));

  /* ---- what the sheet shows ---- */
  const others = (skip: 'cats' | 'who' | 'shapes') => list.scope.filter((p) => passes(p, f, list.ctx, skip));
  const title = w(last === 'cat' ? 'askCat' : last === 'who' ? 'askWho' : last === 'shape' ? 'askShape' : 'askPrice');
  const sheet = () => {
    if (last === 'cat')
      return (
        <>
          <Choice on={!f.cats.length} count={others('cats').length} onClick={() => choose({ cats: [] })}>
            {w('catAll')}
          </Choice>
          {facets.cats.map(({ id, count }) => {
            const c = categories.find((x) => x.id === id);
            return (
              c && (
                <Choice key={id} on={f.cats.includes(id)} count={count} onClick={() => choose({ cats: [id] })}>
                  {l(c.name)}
                </Choice>
              )
            );
          })}
        </>
      );
    if (last === 'who')
      return (
        <>
          <Choice on={!f.who.length} count={others('who').length} onClick={() => choose({ who: [] })}>
            {high(w('whoAll'))}
          </Choice>
          {facets.who.map(({ id, count }) => (
            <Choice key={id} on={f.who.includes(id)} count={count} onClick={() => choose({ who: [id] })}>
              {high(w(`who_${id}`))}
            </Choice>
          ))}
        </>
      );
    if (last === 'shape') {
      const popular = others('shapes').sort(byPopularity);
      const whole = [...list.scope].sort(byPopularity);
      return (
        <>
          <Choice on={!f.shapes.length} count={popular.length} onClick={() => choose({ shapes: [] })}>
            {high(w('shapeAll'))}
          </Choice>
          <div className="lk-wall-shapes">
            {facets.shapes.map(({ id, label, count }) => {
              const src = (pairOfShape(popular, id) ?? pairOfShape(whole, id))?.images[0];
              const on = f.shapes.includes(id);
              return (
                <button key={id} type="button" aria-pressed={on} disabled={!count && !on} onClick={() => choose({ shapes: [id] })}>
                  <span className="lk-wall-shape-photo">{src && <Img src={thumb(src)} alt="" style={focusStyle(src, { ratio: 1.7, fill: 0.8 })} />}</span>
                  <span className="lk-wall-shape-name">
                    {shapeName(id, label)} <i>{count}</i>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      );
    }
    return <PriceChoices list={list} onDone={() => setOpen(null)} />;
  };

  return (
    <div className={cn('lk-wall-say', className)}>
      <Tag ref={box} className="lk-title lk-wall-sentence" data-as={Tag} data-long={letters > 118 ? '2' : letters > 74 ? '1' : undefined}>
        {parts.map((p, i) => (
          <Fragment key={p.id}>
            {i > 0 && ' '}
            <Word
              text={first(p.text, i)}
              after={i + 1 < texts.length ? ',' : '.'}
              chosen={p.chosen}
              open={open === p.id}
              onPress={() => show(p.id)}
              at={(el) => {
                words.current[p.id] = el;
              }}
            />
          </Fragment>
        ))}
        {extra.map((e, i) => (
          <Fragment key={e.key}>
            {i + parts.length > 0 && ' '}
            <button
              type="button"
              onClick={() => {
                goal.current = { at: i + parts.length, active: nActive - 1 };
                e.off();
              }}
              title={t('removeFilter')} className="lk-wall-off">
              {e.lead}
              <span>{first(e.text, i + parts.length)}</span>
              <X aria-hidden />
              {i + parts.length + 1 < texts.length ? ',' : '.'}
            </button>
          </Fragment>
        ))}
      </Tag>
      {nActive > 0 && (
        <button
          type="button"
          onClick={() => {
            goal.current = { at: 0, active: 0 };
            clearAll();
          }}
          className="lk-more lk-wall-clear"
        >
          {t('clear')}
        </button>
      )}
      <Picker
        open={!!open}
        at={open ? (words.current[open] ?? null) : null}
        onClose={() => setOpen(null)}
        title={title}
        size={last === 'shape' ? 'l' : last === 'price' ? 'w' : 'm'}
        footer={
          <>
            <button
              type="button"
              className="lk-more"
              onClick={() => {
                setOpen(null);
                onMore();
              }}
            >
              {w('moreFilters')}
            </button>
            {last === 'price' && (
              <Button variant="primary" onClick={() => setOpen(null)}>
                {t('showResults', { what: countLabel(t, lang, results.length) })}
              </Button>
            )}
          </>
        }
      >
        {sheet()}
      </Picker>
    </div>
  );
}
