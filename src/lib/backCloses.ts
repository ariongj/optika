// The Back button of a phone (or a swipe from the edge) belongs to what lies over the page: it closes the menu, the filters,
// the large photo, the story or the booking window, and the page under it stays where it is, with what was chosen in the layer.
// While such a layer is open the history holds one entry more, with the page's own address; closed in another way (cross,
// Escape, sent), the layer takes that entry back. The router never hears of these steps: for it nothing has changed.
import { useContext, useEffect, useLayoutEffect, useRef } from 'react';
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
  spot: () => Spot;
}

type Entry = { layers?: string[]; idx?: number; usr?: unknown; key?: string } | null;

/** Open layers that have an entry of their own, the one on top last */
const open: Layer[] = [];
/** Steps made here, waiting for their event, which is nobody's business: the entry they leave, and what is done on arrival */
const steps: { leaves?: string; then?: () => void }[] = [];
/** Entries of closed layers: `ahead` of the page they belonged to, or `passed`, between it and the next page */
const closed = new Map<string, 'ahead' | 'passed'>();
/** The router's number of the page the visitor is on */
let here: number | undefined;
let count = 0;

const entry = () => window.history.state as Entry;
const markOf = (e: Entry) => e?.layers?.[e.layers.length - 1];
const address = () => window.location.pathname + window.location.search + window.location.hash;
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

function go(by: number, leaves?: string, then?: () => void) {
  steps.push({ leaves, then });
  window.history.go(by);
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
  if (step) {
    e.stopImmediatePropagation();
    if (mark && mark === step.leaves) {
      // another page was opened in the same moment (a link right after the cross): the step began there and must be undone
      note(now!.layers!, 'passed');
      go(1);
    } else if (mark && closed.get(mark) === 'ahead') go(-1, undefined, step.then); // (a layer below that closed before this one)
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
    const arrive = () => tidy(above[0].spot());
    if (mark && closed.get(mark) === 'ahead') go(-1, undefined, arrive);
    else arrive();
  } else if (mark && closed.has(mark)) {
    e.stopImmediatePropagation();
    // on the way between two pages: on to the other one, and that step is the router's
    if (now!.idx! < (here ?? 0)) window.history.go(-1);
    else if (closed.get(mark) === 'passed') window.history.go(1);
    // forward into the entry of a closed layer: nothing to see there
    else go(-1);
  } else here = now?.idx;
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', onPop, true);
  try {
    for (const [mark, where] of JSON.parse(sessionStorage.getItem(KEPT) ?? '[]') as [string, 'ahead' | 'passed'][]) closed.set(mark, where);
  } catch {
    /* nothing kept */
  }
  // the page was loaded again while a layer was open: the layer is gone, and its entry goes too
  const left = entry()?.layers;
  if (left?.length) {
    note(left, 'ahead');
    const leave = () => window.setTimeout(() => markOf(entry()) === left[left.length - 1] && go(-1));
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
    const path = address();
    go(-1, layer.mark, () => tidy({ usr: now?.usr, key: now?.key, path }));
  };
  window.setTimeout(away);
}

/** `on`: the layer is open. `close` is called when the visitor goes back. */
export function useBackCloses(on: boolean, close: () => void) {
  const { key } = useLocation();
  // the router itself knows a filter chosen a moment ago; the page (useLocation) is late while a slow phone still draws it
  const router = useContext(DataRouterContext)?.router;
  const now = useRef(close);
  useLayoutEffect(() => {
    now.current = close;
  });
  useEffect(() => {
    here = entry()?.idx;
    // a filter chosen in the layer has written the entry anew: its marks go back on
    const top = open[open.length - 1];
    if (top && here === top.idx && markOf(entry()) !== top.mark) window.history.replaceState({ ...entry(), layers: top.marks }, '');
  }, [key]);
  useEffect(() => {
    if (!on) return;
    const layer: Layer = {
      mark: '',
      marks: [],
      close: () => now.current(),
      spot: () => {
        const at = router?.state.location;
        return at ? { usr: at.state, key: at.key, path: router.createHref(at) } : { ...entry(), path: address() };
      },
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
      open.push(layer);
      window.history.pushState({ ...entry(), layers: layer.marks }, '');
    };
    id = window.setTimeout(add, 60);
    return () => {
      window.clearTimeout(id);
      drop(layer);
    };
  }, [on, router]);
}
