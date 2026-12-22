// One spare renderer for the whole site. The smart-glasses page and the home page's exploded pair both show a 3D scene
// that comes and goes with the scroll. A new renderer costs a WebGL context, the studio environment and every shader (a
// few hundred ms on a phone, felt as a jolt mid-scroll), so a stage leaving the screen keeps its canvas and renderer
// here for the next one of its kind instead of destroying them. At most one waits here, for at most a minute; a stage
// of the other kind frees it first, so two scenes never hold several WebGL contexts between them.
import type { WebGLRenderer } from 'three';

export interface SpareStage {
  readonly renderer: WebGLRenderer;
  dispose(): void;
}
interface Spare {
  canvas: HTMLCanvasElement;
  stage: SpareStage;
  key: string;
  timer: number;
}
let spare: Spare | null = null;
const SPARE_MS = 60_000;

/** The waiting stage made with this key (kind and options), or null. One that does not fit is freed. */
export function takeSpare<T extends SpareStage>(key: string): { canvas: HTMLCanvasElement; stage: T } | null {
  const s = spare;
  if (!s) return null;
  spare = null;
  window.clearTimeout(s.timer);
  if (s.key !== key || s.stage.renderer.getContext().isContextLost()) {
    s.stage.dispose();
    return null;
  }
  return { canvas: s.canvas, stage: s.stage as T };
}

export function keepSpare(canvas: HTMLCanvasElement, stage: SpareStage, key: string) {
  if (spare) {
    window.clearTimeout(spare.timer);
    spare.stage.dispose();
  }
  canvas.remove();
  const s: Spare = { canvas, stage, key, timer: 0 };
  s.timer = window.setTimeout(() => {
    if (spare !== s) return;
    spare = null;
    s.stage.dispose();
  }, SPARE_MS);
  spare = s;
}
