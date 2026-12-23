// The gold button of phones on a collection. While its photo is on screen: to the products. Below that, what helps there:
// on shelves the shapes to jump to, in a list its order, and after a handful of products all the others.
import { useState, type RefObject } from 'react';
import { useDict, useL } from '@/i18n';
import { site } from '@/i18n/site';
import { scrollToSection } from '@/lib/utils';
import { CT } from '@/site/components/collections/dict';
import { OpeningDock } from './OpeningDock';
import { Choice, Picker } from './Picker';
import { goToShelf, type ShelfOf } from './Shelves';
import { WALL } from './texts';

interface Props<S extends string> {
  of: RefObject<HTMLElement | null>;
  /** The shelves on screen; without any there is a list */
  shelves: ShelfOf[];
  /** A handful of products needs neither */
  few: boolean;
  sorts: readonly { key: S; label: string }[];
  sort: S;
  onSort: (key: S) => void;
}

export function CollectionDock<S extends string>({ of, shelves, few, sorts, sort, onSort }: Props<S>) {
  const t = useDict(CT);
  const w = useDict(WALL);
  const ts = useDict(site);
  const l = useL();
  const [open, setOpen] = useState(false);
  const shapes = shelves.length > 1;
  const toProducts = () => {
    const at = document.getElementById('proizvodi');
    if (at) scrollToSection(at);
  };
  return (
    <>
      <OpeningDock
        of={of}
        first={{ label: t('browse'), onClick: toProducts }}
        then={few ? { label: ts('allProducts'), to: '/produktet' } : { label: shapes ? w('chooseShape') : t('sortBy'), onClick: () => setOpen(true) }}
      />
      <Picker open={open} at={null} onClose={() => setOpen(false)} title={shapes ? w('askShape') : t('sortBy')}>
        {shapes
          ? shelves.map((s) => (
              <Choice
                key={s.key}
                on={false}
                count={s.products.length}
                onClick={() => {
                  setOpen(false);
                  // (once the sheet has let go of the page)
                  window.setTimeout(() => goToShelf(s.key), 60);
                }}
              >
                {s.label ? l(s.label) : w('others')}
              </Choice>
            ))
          : sorts.map((s) => (
              <Choice
                key={s.key}
                on={s.key === sort}
                onClick={() => {
                  setOpen(false);
                  onSort(s.key);
                }}
              >
                {s.label}
              </Choice>
            ))}
      </Picker>
    </>
  );
}
