// On computers a dark stage rises out of the light page as the upper edge of a lens, and closes as its lower one, each with a
// golden rim. On phones, where the pages around a stage may be dark too, there is nothing to see of it.
import type { CSSProperties } from 'react';

/** `way`: "in" goes before the stage, "out" after it. `room`: the colour of the page on that side. */
export const LensEdge = ({ way, stage, room }: { way: 'in' | 'out'; stage: string; room?: string }) => (
  <div aria-hidden className="lk-lens" data-way={way} style={{ '--stage': stage, ...(room ? { '--room': room } : {}) } as CSSProperties} />
);
