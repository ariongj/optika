// One picture of the story, rendered off screen (development only: scripts/anatomy-stills.mjs calls it, the site does not).
import { bestProgress, type Station } from '../timeline';
import { createAnatomyStage, type StageView } from './stage';

export interface StillSpec {
  station?: Station;
  progress?: number;
  width: number;
  height: number;
  view?: Partial<StageView>;
  detail?: number;
  type?: 'image/png' | 'image/webp';
  quality?: number;
}

/** Renders the pictures one after another with a single renderer; data URLs in the same order. Drawn at twice the size, then
 *  scaled down: finer edges and smaller files. */
export async function renderStills(specs: StillSpec[], scale = 2): Promise<string[]> {
  await Promise.all(['500 54px "JetBrains Mono Variable"', '600 78px "JetBrains Mono Variable"'].map((f) => document.fonts.load(f, '0−.°SPHCYLAX').catch(() => [])));
  const canvas = document.createElement('canvas');
  const stage = createAnatomyStage(canvas, { still: true, detail: specs[0]?.detail ?? 1 });
  while (!stage.build());
  try {
    return specs.map((s) => {
      stage.setSize(s.width, s.height, scale);
      stage.setView({ shiftX: 0, shiftY: 0, zoom: 1, centre: false, ...s.view });
      stage.render({ progress: s.progress ?? bestProgress(s.station ?? 'whole'), time: 0, life: 0, leanX: 0, leanY: 0 });
      const out = document.createElement('canvas');
      out.width = s.width;
      out.height = s.height;
      const ctx = out.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, 0, 0, s.width, s.height);
      return out.toDataURL(s.type ?? 'image/png', s.quality);
    });
  } finally {
    stage.dispose();
  }
}
