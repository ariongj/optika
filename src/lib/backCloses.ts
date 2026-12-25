// The Back button of a phone (or a swipe from the edge) belongs to what lies over the page: it closes the menu, the filters,
// the large photo, the story or the booking window, and the page under it stays where it is, with what was chosen in the layer.
// While such a layer is open the history holds one entry more, with the page's own address; closed in another way (cross,
// Escape, sent), the layer takes that entry back. The router never hears of these steps: for it nothing has changed.
import { useContext, useEffect, useLayoutEffect, useRef, type ContextType } from 'react';
import { UNSAFE_DataRouterContext as DataRouterContext, useLocation } from 'react-router';

/** What the router has written into an entry, and its address: a layer can change both (filters, a story) */
interface Spot {
  usr?: unknown;
  key?: string;
  path: string;
}

interface Layer {
  mark: string;
  /** The marks its entry carries: those of the layers under it, then its own */
  marks: string[];
  /** The router's number of the entry: a step to another page has a higher one */
  idx?: number;
  close: () => void;
}

/** `told`: what a layer changed in the address has been given to the page under it */
type Entry = { layers?: string[]; idx?: number; usr?: unknown; key?: string; told?: boolean } | null;

/** A step made here, waiting for its event, which is nobody's business */
interface Step {
  /** Where it began: the router's number of the entry, and the key of the page the router shows */
  idx?: number;
  key?: string;
  /** What is done on arrival; `left`: another page has been opened in the meantime */
  then?: (left?: boolean) => void;
}

/** Open layers that have an entry of their own, the one on top last */
const open: Layer[] = [];
const steps: Step[] = [];
/** On the way back to a page whose layer was left by a link in it: what that layer had changed in the address */
let carried: (Spot & { idx?: number }) | undefined;
let router: NonNullable<ContextType<typeof DataRouterContext>>['router'] | undefined;
/** Entries of closed layers: `ahead` of the page they belonged to, or `passed`, between it and the next page */
const closed = new Map<string, 'ahead' | 'passed'>();
/** The router's number of the page the visitor is on */
let here: number | undefined;
let count = 0;

const entry = () => window.history.state as Entry;
const markOf = (e: Entry) => e?.layers?.[e.layers.length - 1];
const address = () => window.location.pathname + window.location.search + window.location.hash;
/** The entry the visitor is on, as it stands in the history */
const written = (): Spot => ({ usr: entry()?.usr, key: entry()?.key, path: address() });
/** The page as the router has it. It knows a filter chosen a moment ago; the page itself is late while a slow phone still draws it. */
const spot = (): Spot => {
  const at = router?.state.location;
  return at ? { usr: at.state, key: at.key, path: router!.createHref(at) } : written();
};
/** (the router writes the home page without its last slash) */
const bare = (path: string) => path.replace(/\/(?=$|[?#])/, '');

// A phone throws away a tab that lies in the background and loads it again later: the entries are still there then.
const KEPT = 'optika-layers';
function note(marks: string[], where: 'ahead' | 'passed') {
  for (const m of marks) closed.set(m, where);
  try {
    sessionStorage.setItem(KEPT, JSON.stringify([...closed].slice(-50)));
  } catch {
    /* storage unavailable: only a reload in between would notice */
  }
}

function go(by: number, then?: Step['then'], key = router?.state.location.key) {
  const step: Step = { idx: entry()?.idx, key, then };
  steps.push(step);
  window.history.go(by);
  // (should its event never come, nothing may wait for it for ever)
  window.setTimeout(() => steps.includes(step) && steps.splice(steps.indexOf(step), 1), 3000);
}

/** The entry of the page gets what the layer has changed in the address: closing it takes nothing back. */
function tidy({ usr, key, path }: Spot) {
  const now = entry();
  if (bare(address()) !== bare(path) || (now?.key ?? 'default') !== (key ?? 'default')) window.history.replaceState({ ...now, usr, key }, '', path);
}

function onPop(e: PopStateEvent) {
  const now = entry();
  const mark = markOf(now);
  const step = steps.shift();
  const page = router?.state;
  if (step && page?.historyAction === 'PUSH' && page.location.key !== step.key) {
    // another page was opened in the same moment (a link right after the cross): on to its entry, over those in between
    e.stopImmediatePropagation();
    if (now?.layers) note(now.layers, 'passed');
    else if (now?.idx === step.idx) step.then?.(true);
    if (now?.key !== page.location.key) go(1, undefined, step.key);
    return;
  }
  // (with another number the visitor went back in the same moment, two steps arrive as one, and the rest of the way is the router's)
  if (step && now?.idx === step.idx) {
    e.stopImmediatePropagation();
    if (mark && closed.get(mark) === 'ahead') go(-1, step.then); // (a layer below that closed before this one)
    else step.then?.();
    return;
  }
  // back from a layer: everything above the entry we are on now is closed
  const above = open.filter((x) => !now?.layers?.includes(x.mark));
  open.splice(0, open.length, ...open.filter((x) => !above.includes(x)));
  note(above.map((x) => x.mark), 'ahead');
  for (const x of [...above].reverse()) x.close();
  if (above.length && now?.idx === above[0].idx) {
    e.stopImmediatePropagation();
    // (asked after closing, which may have written the address too: a story takes its ?p= away)
    const arrive = () => tidy(spot());
    if (mark && closed.get(mark) === 'ahead') go(-1, arrive);
    else arrive();
  } else if (mark && closed.has(mark)) {
    e.stopImmediatePropagation();
    // on the way between two pages: on to the other one, and that step is the router's
    if (now!.idx! < (here ?? 0)) {
      if (!now!.told) {
        carried ??= { ...written(), idx: now!.idx };
        window.history.replaceState({ ...now, told: true }, '');
      }
      window.history.go(-1);
    } else if (closed.get(mark) === 'passed') window.history.go(1);
    // forward into the entry of a closed layer: nothing to see there
    else go(-1);
  } else {
    if (carried && carried.idx === now?.idx) tidy(carried);
    carried = undefined;
    here = now?.idx;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', onPop, true);
  try {
    for (const [mark, where] of JSON.parse(sessionStorage.getItem(KEPT) ?? '[]') as [string, 'ahead' | 'passed'][]) closed.set(mark, where);
  } catch {
    /* nothing kept */
  }
  // the page was loaded again while a layer was open: the layer is gone, and its entry goes too; the filters chosen in it stay
  const left = entry()?.layers;
  if (left?.length) {
    note(left, 'ahead');
    const leave = () =>
      window.setTimeout(() => {
        if (markOf(entry()) !== left[left.length - 1]) return;
        const was = written();
        go(-1, (away) => tidy(away || !router ? was : spot()));
      });
    if (document.readyState === 'complete') leave();
    else window.addEventListener('load', leave, { once: true });
  }
}

/** Takes the entry of a closed layer out of the history. (Closed by the Back button, it is gone already.) */
function drop(layer: Layer) {
  // a moment later: what closed the layer may also write the address or open another page, and that comes first
  const away = () => {
    const at = open.indexOf(layer);
    if (at < 0) return;
    if (steps.length) return void window.setTimeout(away, 40);
    open.splice(at, 1);
    const now = entry();
    // after a step to another page the entry lies further back in the history and stays there
    if (now?.idx !== layer.idx) return note(layer.marks, 'passed');
    note([layer.mark], 'ahead');
    if (at < open.length) return; // (something still lies over it: its entry goes with that one)
    const was = written();
    // (a filter can reach the address while the step is on its way)
    go(-1, (left) => tidy(left ? was : spot()));
  };
  window.setTimeout(away);
}

/** `on`: the layer is open. `close` is called when the visitor goes back. */
export function useBackCloses(on: boolean, close: () => void) {
  const { key } = useLocation();
  const own = useContext(DataRouterContext)?.router;
  const now = useRef(close);
  useLayoutEffect(() => {
    now.current = close;
  });
  useEffect(() => {
    router = own;
    here = entry()?.idx;
    // a filter chosen in the layer has written the entry anew: its marks go back on
    const top = open[open.length - 1];
    if (top && here === top.idx && markOf(entry()) !== top.mark) window.history.replaceState({ ...entry(), layers: top.marks }, '');
  }, [key, own]);
  useEffect(() => {
    // (not in the preview of the CMS: a frame shares the history of the screen around it)
    if (!on || window.parent !== window) return;
    const layer: Layer = {
      mark: '',
      marks: [],
      close: () => now.current(),
    };
    let id = 0;
    // a moment later: the router may still be tidying the address that opened the layer (#rezervo), and an entry that is being
    // taken back must be gone first
    const add = () => {
      if (steps.length) {
        id = window.setTimeout(add, 40);
        return;
      }
      layer.mark = `${Date.now().toString(36)}-${++count}`;
      layer.marks = [...(entry()?.layers ?? []), layer.mark];
      layer.idx = entry()?.idx;
      // (Safari refuses more than 100 changes in 30 seconds: the layer has no entry then, and must not take one back)
      window.history.pushState({ ...entry(), layers: layer.marks }, '');
      open.push(layer);
    };
    id = window.setTimeout(add, 60);
    return () => {
      window.clearTimeout(id);
      drop(layer);
    };
  }, [on]);
}
