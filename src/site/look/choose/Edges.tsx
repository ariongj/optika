// /lentet, below the simulator: the same lens on its edge in four materials, as slices of glass, and one slider for the
// strength. It begins with the strength of the simulator above and follows it; moving this slider changes only this picture.
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { useDict, useL, useLang } from '@/i18n';
import { bandOf } from '@/site/components/guides/simulator/lensMath';
import { INDICES, STRENGTH_POWER, THIN_ID, type Strength } from '@/site/components/guides/lensData';
import { LG } from '@/site/components/guides/lensDict';
import { useWide } from '../ground';
import { More } from '../Rows';
import { Title } from '../Title';
import { Glass, thickOf } from './glass';
import { Slide } from './Slide';
import { CHOOSE } from './texts';
import './guide.css';

const LABELS = INDICES.map((x) => x.label);
const THINNEST = LABELS[LABELS.length - 1];

export function Edges({ strength, lenses }: { strength: Strength | undefined; lenses: Product[] }) {
  const t = useDict(LG);
  const tn = useDict(CHOOSE);
  const l = useL();
  const lang = useLang();
  // black like the simulator on a phone; on a computer the light room begins here (glass is drawn dark there: lens.css)
  const day = useWide();
  const known = strength && strength !== 'unknown' ? strength : undefined;
  const [power, setPower] = useState(STRENGTH_POWER[known ?? 'mid']);
  const [from, setFrom] = useState(known);
  if (known !== from) {
    setFrom(known);
    if (known && bandOf(power) !== known) setPower(STRENGTH_POWER[known]);
  }
  const num = (v: number) => (lang === 'en' ? v.toFixed(2) : v.toFixed(2).replace('.', ','));
  const said = `−${num(power)} D`;
  const thin = lenses.find((p) => p.id === THIN_ID);
  const base = thickOf(-power, LABELS[0]);
  return (
    <section data-ground={day ? 'soft' : 'dark'} className={day ? 'lk-ground lk-lens-edges' : 'lk-ground on-dark lk-lens-edges'}>
      <div className="lk-wrap">
        <div className="lk-lens-edges-words">
          <Title text={tn('edges')} />
          <p className="lk-lens-edges-power">
            <span>{t('power')}</span>
            <output>{said}</output>
          </p>
          <Slide value={power} min={2} max={8} step={0.25} onChange={setPower} label={t('power')} text={said} ends={['−2', '−8']} />
          <p className="lk-lens-edges-note">{t('thickNote', { power: said })}</p>
          {thin && <More to={`/produkt/${thin.slug}`}>{l(thin.name)}</More>}
        </div>
        <Glass power={-power} labels={LABELS} gold={THINNEST} className="lk-lens-four">
          {(label) => <em>{label === LABELS[0] ? '\u00a0' : `−${Math.round((1 - thickOf(-power, label) / base) * 100)}%`}</em>}
        </Glass>
      </div>
    </section>
  );
}
