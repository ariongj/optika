// The three kinds in one table: what each function does, and which glasses have it. Choosing a kind names its models.
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { Img } from '@/components/ui/misc';
import { useDict, useL } from '@/i18n';
import { Band } from '@/site/look/Band';
import { More } from '@/site/look/Rows';
import { Title } from '@/site/look/Title';
import { SG, type SGKey } from './dict';
import { KINDS, kindOf, type Kind } from './data';
import { STAND_IN } from './Hero';

/** A cell: yes / no / depends on the model / a short value. */
type Cell = boolean | 'model' | SGKey;
const ROWS: { key: SGKey; note?: SGKey; cells: Record<Kind, Cell> }[] = [
  { key: 'row_camera', note: 'can1Text', cells: { camera: true, audio: false, display: 'model' } },
  { key: 'row_audio', note: 'can2Text', cells: { camera: true, audio: true, display: 'model' } },
  { key: 'row_assistant', note: 'can3Text', cells: { camera: true, audio: true, display: true } },
  { key: 'row_display', note: 'can4Text', cells: { camera: false, audio: false, display: true } },
  { key: 'row_rx', cells: { camera: 'model', audio: true, display: 'model' } },
  { key: 'row_battery', cells: { camera: 'b_9', audio: 'b_12', display: 'model' } },
];
const NAME: Record<Kind, SGKey> = { camera: 'type1Name', audio: 'type2Name', display: 'type3Name' };
const TEXT: Record<Kind, SGKey> = { camera: 'type1Text', audio: 'type2Text', display: 'type3Text' };

export const shortName = (name: string) => name.replace(/\s*\(Gen 3\)$/, '');

export function SmartCompare({ products }: { products: Product[] }) {
  const t = useDict(SG);
  const l = useL();
  const [kind, setKind] = useState<Kind>('camera');
  const models = products.filter((p) => kindOf(p) === kind);
  const cell = (v: Cell) => (v === true ? t('v_yes') : v === false ? t('v_no') : v === 'model' ? t('v_model') : t(v));

  // (the roles are written out: on phones the rows are not laid out as a table)
  return (
    <Band id="llojet" ground="grey" className="sg-kinds">
      <div className="sg-kinds-head">
        <Title text={t('typesTitle')} />
        <p>{t('typesText')}</p>
      </div>
      <table role="table">
        <caption className="sr-only">{t('typesTitle').replace(/\*/g, '')}</caption>
        <thead role="rowgroup">
          <tr role="row">
            <td role="cell" className="sg-kinds-corner" />
            {KINDS.map((k) => (
              <th key={k} role="columnheader" scope="col" data-on={k === kind || undefined}>
                <button type="button" onClick={() => setKind(k)} aria-pressed={k === kind}>
                  <Img src={STAND_IN[k]} small alt="" width={760} height={380} />
                  <span>{t(NAME[k])}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {ROWS.map((row) => (
            <tr key={row.key} role="row">
              <th role="rowheader" scope="row">
                {t(row.key)}
                {row.note && <span>{t(row.note)}</span>}
              </th>
              {KINDS.map((k) => (
                <td key={k} role="cell" data-on={k === kind || undefined} data-v={typeof row.cells[k] === 'boolean' ? (row.cells[k] ? 'yes' : 'no') : undefined}>
                  <span>{cell(row.cells[k])}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="sg-kinds-more" aria-live="polite">
        <h3>{t(NAME[kind])}</h3>
        <p>{t(TEXT[kind])}</p>
        {models.length > 0 && (
          <div>
            {models.map((p) => (
              <More key={p.id} to={`/produkt/${p.slug}`} arrow={false}>
                {shortName(l(p.name))}
              </More>
            ))}
          </div>
        )}
      </div>
    </Band>
  );
}
