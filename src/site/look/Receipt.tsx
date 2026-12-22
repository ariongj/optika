import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/lib/router-links';
import { Img } from '@/components/ui/misc';
import { useSettings } from '@/store/hooks';
import { cn } from '@/lib/utils';
import { focusStyle } from './frameFocus';
import { Roll } from './Roll';
import './tokens.css';
import './receipt.css';

/**
 * The paper that runs from the bag over the checkout to the tracking page: typewriter letters, dotted lines, a torn
 * lower edge. It stands on a grey ground (`--lk-grey`) and is as wide as its place, at most 560 px.
 *
 *   <Receipt note="Porosia MV-1042 · 12 janar">
 *     <ReceiptItem photo={p.images[0]} to={`/produkt/${p.slug}`} name={l(p.name)} price={money(line)} note="E zezë · me dioptri">
 *       …stepper, remove…
 *     </ReceiptItem>
 *     <ReceiptRule />
 *     <ReceiptLine label="Dërgesa" value="Falas" />
 *     <ReceiptLine label="Syze dielli −20%" value="−24,20 €" tone="minus" />
 *     <ReceiptTotal label="Gjithsej" value="321,20 €" note="Me TVSH" />
 *     <ReceiptStamp>Porosia u pranua</ReceiptStamp>
 *   </Receipt>
 *
 * `head`  the letter-spaced line at the top: the shop's name unless given, `null` for none
 * `flat`  without paper and edge, for use inside something that is paper already (the drawer)
 */
export function Receipt({ head, note, flat, className, children, ...rest }: { head?: ReactNode; note?: ReactNode; flat?: boolean; className?: string; children: ReactNode; 'aria-label'?: string }) {
  const settings = useSettings();
  const top = head === undefined ? settings.companyName : head;
  return (
    <section {...rest} className={cn('lk-receipt', className)} data-flat={flat || undefined}>
      {(top || note) && (
        <header className="lk-receipt-head">
          {top && <div>{top}</div>}
          {note && <p>{note}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

/** One pair on the paper: its photo as a strip, name and price in one line, what was chosen under it, then the controls (`children`). */
export function ReceiptItem({
  photo,
  to,
  onOpen,
  name,
  price,
  was,
  note,
  small,
  children,
  className,
}: {
  photo?: string;
  to?: string;
  /** e.g. to close the drawer when the product is opened */
  onOpen?: () => void;
  name: ReactNode;
  price: ReactNode;
  /** the price before a reduction */
  was?: ReactNode;
  note?: ReactNode;
  /** a photo of 72 px at the side instead of the strip */
  small?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const picture = photo && <Img src={photo} small alt="" style={focusStyle(photo, { ratio: small ? 1.2 : 2.6, fill: small ? 0.94 : 0.7 })} />;
  return (
    <div className={cn('lk-receipt-item', className)} data-small={small || undefined}>
      {picture &&
        (to ? (
          <Link to={to} onClick={onOpen} tabIndex={-1} aria-hidden className="lk-receipt-photo">
            {picture}
          </Link>
        ) : (
          <div className="lk-receipt-photo">{picture}</div>
        ))}
      <div className="lk-receipt-what">
        <div className="lk-receipt-row">
          {to ? (
            <Link to={to} onClick={onOpen} className="lk-receipt-name">
              {name}
            </Link>
          ) : (
            <span className="lk-receipt-name">{name}</span>
          )}
          <span className="lk-receipt-sum">
            {was && <s>{was}</s>} {typeof price === 'string' ? <Roll value={price} /> : price}
          </span>
        </div>
        {note && <div className="lk-receipt-note">{note}</div>}
        {children && <div className="lk-receipt-do">{children}</div>}
      </div>
    </div>
  );
}

/** Label, dots, value. `minus`: a reduction; `quiet`: an aside. */
export function ReceiptLine({ label, value, tone, className }: { label: ReactNode; value: ReactNode; tone?: 'minus' | 'quiet'; className?: string }) {
  return (
    <div className={cn('lk-receipt-line', className)} data-tone={tone}>
      <span>{label}</span>
      <i aria-hidden />
      <span>{typeof value === 'string' ? <Roll value={value} /> : value}</span>
    </div>
  );
}

export const ReceiptRule = ({ className }: { className?: string }) => <div aria-hidden className={cn('lk-receipt-rule', className)} />;

/** The sum in 40 px; its digits roll when it changes. */
export function ReceiptTotal({ label, value, note, className }: { label: ReactNode; value: string; note?: ReactNode; className?: string }) {
  return (
    <div className={cn('lk-receipt-total', className)}>
      <div>
        <span>{label}</span>
        <strong>
          <Roll value={value} />
        </strong>
      </div>
      {note && <p>{note}</p>}
    </div>
  );
}

/** The gold stamp for the state of an order. `turn` in degrees. */
export const ReceiptStamp = ({ children, turn = -6, className }: { children: ReactNode; turn?: number; className?: string }) => (
  <div className={cn('lk-receipt-stamp', className)} style={{ '--turn': `${turn}deg` } as CSSProperties}>
    {children}
  </div>
);
