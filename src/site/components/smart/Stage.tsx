// The live 3D glasses over a whole screen, for the smart glasses page and for the page of one model. The caller has a still
// picture of the same glasses in the same place (public/images/smart/stand-*.webp): it is there from the first moment, the live
// ones take over when they are drawn, and where they can't be drawn the picture stays.
import { Suspense, useEffect, useState, type RefObject } from 'react';
import { lazyRetry } from '@/site/pages/lazy';
import type { EngineProps, SmartEngine, SmartPartPoints } from './three/SmartGlasses3D';
import { canWebGL, lightMode } from './data';

/** three.js stays out of the page chunk: the model loads on demand. */
const SmartGlasses3D = lazyRetry(() => import('./three/SmartGlasses3D'));
/** Whether the live glasses can and should come at all (a visitor who saves data keeps the picture). */
const comes = () => canWebGL() && !lightMode();
/** Fetch the 3D component and its engine (three.js) together, before the stage mounts. */
export const preload3D = async () => {
  if (comes()) await Promise.all([import('./three/SmartGlasses3D'), import('./three/engine')]).catch(() => undefined);
};

/** still: the picture, the glasses are on their way · live · none: the picture for good */
export type StageState = 'still' | 'live' | 'none';

/** How the glasses stand at rest. The still pictures were taken like this: change it only together with them. */
export const REST = { distance: 4.6, restYaw: -0.42, restPitch: 0.1 };
/** The glasses take this share of the width of a still picture (2:1), in its middle. */
const STAND = 0.92;

/** A place on the screen: the middle of a still picture and its width, in px of the stage. */
export interface Place {
  x: number;
  y: number;
  w: number;
}
export const placeIn = (stage: Element, box: Element): Place => {
  const s = stage.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  return { x: b.left - s.left + b.width / 2, y: b.top - s.top + b.height / 2, w: b.width };
};
/** The framing that puts the live glasses exactly over a still picture at this place. */
export const framingAt = (width: number, height: number, at: Place): NonNullable<EngineProps['framing']> => ({
  ...REST,
  fill: (STAND * at.w) / width,
  fillHeight: 99,
  offsetX: at.x / width - 0.5,
  offsetY: 0.5 - at.y / height,
});

export function Stage({
  first,
  engine,
  onState,
  onParts,
  className,
}: {
  /** what the first picture shows */
  first: () => EngineProps;
  /** where the page finds the engine to move the glasses with */
  engine: RefObject<SmartEngine | null>;
  onState: (s: StageState) => void;
  onParts?: (pts: SmartPartPoints) => void;
  className?: string;
}) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (comes()) setOn(true);
    else onState('none');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once
  }, []);
  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <SmartGlasses3D
        first={first}
        engine={engine}
        onReady={() => onState('live')}
        onGone={() => {
          setOn(false);
          onState('none');
        }}
        onParts={onParts}
        className={className}
      />
    </Suspense>
  );
}
