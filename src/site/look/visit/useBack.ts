// The Back button of a phone (or a swipe from the edge) belongs to what lies over the page: it closes the details or the
// booking window, and the page under it stays where it is. While such a layer is open the history holds one entry more, with
// the page's own address; closed in another way (cross, Escape, sent), the layer takes that entry back. The router never
// hears of these steps: for it nothing has changed.
import { useEffect, useLayoutEffect, useRef } from 'react';

interface Layer {
  mark: string;
  close: () => void;
}

/** Open layers that have an entry of their own, the one on top last */
const layers: Layer[] = [];
/** Steps back that were made here: their event is nobody's business */
let own = 0;
let count = 0;

const markNow = () => (window.history.state as { layer?: string } | null)?.layer;

function onPop(e: PopStateEvent) {
  const mark = markNow();
  if (own > 0) {
    own--;
    e.stopImmediatePropagation();
    return;
  }
  // back from a layer: everything above the entry we are on now is closed
  const above = layers.splice(layers.findIndex((x) => x.mark === mark) + 1);
  if (above.length) {
    e.stopImmediatePropagation();
    for (const x of above.reverse()) x.close();
  } else if (mark && !layers.some((x) => x.mark === mark)) {
    // forward into the entry of a layer that is closed: nothing to see there
    e.stopImmediatePropagation();
    stepBack(1);
  }
}

function stepBack(n: number) {
  own++;
  window.history.go(-n);
}

if (typeof window !== 'undefined') window.addEventListener('popstate', onPop, true);

function drop(layer: Layer) {
  const i = layers.indexOf(layer);
  if (i < 0) return; // (closed by the Back button: its entry is gone already)
  const gone = layers.splice(i);
  // (after a step to another page the entries lie further back in the history and stay there)
  if (gone.some((x) => x.mark === markNow())) stepBack(gone.length);
}

/** `on`: the layer is open. `close` is called when the visitor goes back. */
export function useBackCloses(on: boolean, close: () => void) {
  const now = useRef(close);
  useLayoutEffect(() => {
    now.current = close;
  });
  useEffect(() => {
    if (!on) return;
    const layer: Layer = { mark: '', close: () => now.current() };
    let id = 0;
    // a moment later: the router may still be tidying the address that opened the layer (#rezervo), and an entry that is being
    // taken back must be gone first
    const add = () => {
      if (own > 0) {
        id = window.setTimeout(add, 40);
        return;
      }
      layer.mark = `${Date.now().toString(36)}-${++count}`;
      layers.push(layer);
      window.history.pushState({ ...(window.history.state as object | null), layer: layer.mark }, '');
    };
    id = window.setTimeout(add, 60);
    return () => {
      window.clearTimeout(id);
      drop(layer);
    };
  }, [on]);
}
