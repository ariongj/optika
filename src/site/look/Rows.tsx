import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from '@/lib/router-links';
import { cn } from '@/lib/utils';
import './tokens.css';
import './rows.css';

/**
 * Large lines of text, one thin line between them, instead of cards.
 *
 *   <Rows>
 *     <Row title="Kontroll i syve" note="30 min · 15 €" value="E enjte 14:00" onClick={book} />
 *     <Row title="Lente progresive" note="5–7 ditë pune" value="nga 210 €" to="/produkt/lente-progresive" />
 *     <Row title="Telefoni" value="+383 …" href="tel:+383…" />
 *   </Rows>
 *
 * `size`     m: 20 and 24 px, l: 24 and 44 px
 * `numbers`  the rows are numbered 1, 2, 3 in typewriter figures (steps)
 */
export function Rows({ children, size = 'm', numbers, className }: { children: ReactNode; size?: 'm' | 'l'; numbers?: boolean; className?: string }) {
  const List = numbers ? 'ol' : 'ul';
  return (
    <List className={cn('lk-rows', className)} data-size={size} data-numbers={numbers || undefined}>
      {children}
    </List>
  );
}

/** `value` stands at the right end; `lead` before the words (a small photo, an icon); `gold`: the value is what counts. */
export function Row({
  title,
  note,
  value,
  lead,
  gold,
  to,
  href,
  onClick,
  current,
  className,
  children,
}: {
  title: ReactNode;
  note?: ReactNode;
  value?: ReactNode;
  lead?: ReactNode;
  gold?: boolean;
  to?: string;
  /** another website, a phone number, an e-mail address */
  href?: string;
  onClick?: () => void;
  /** the chosen one */
  current?: boolean;
  className?: string;
  /** below the line of the row (always shown) */
  children?: ReactNode;
}) {
  const out = href && /^https?:/.test(href);
  const Arrow = out ? ArrowUpRight : ArrowRight;
  const inner = (
    <>
      {lead && <span className="lk-row-lead">{lead}</span>}
      <span className="lk-row-text">
        <span className="lk-row-title">{title}</span>
        {note && <span className="lk-row-note">{note}</span>}
      </span>
      {value !== undefined && value !== null && (
        <span className="lk-row-value" data-gold={gold || undefined}>
          {value}
        </span>
      )}
      {(to || href || onClick) && <Arrow aria-hidden className="lk-row-arrow" />}
    </>
  );
  return (
    <li className={cn('lk-row', className)} data-current={current || undefined}>
      {to ? (
        <Link to={to} onClick={onClick} className="lk-row-in">
          {inner}
        </Link>
      ) : href ? (
        <a href={href} onClick={onClick} className="lk-row-in" {...(out ? { target: '_blank', rel: 'noreferrer' } : {})}>
          {inner}
        </a>
      ) : onClick ? (
        <button type="button" onClick={onClick} aria-pressed={current} className="lk-row-in">
          {inner}
        </button>
      ) : (
        <div className="lk-row-in">{inner}</div>
      )}
      {children}
    </li>
  );
}

/**
 * The second action of a screen: an underlined word with an arrow (the first is a button).
 *
 *   <More to="/lentet">Cila lente më duhet?</More>    <More onClick={openForm}>Na shkruani</More>
 */
export function More({ to, href, onClick, children, arrow = true, className }: { to?: string; href?: string; onClick?: () => void; children: ReactNode; arrow?: boolean; className?: string }) {
  const out = href && /^https?:/.test(href);
  const Arrow = out ? ArrowUpRight : ArrowRight;
  const inner = (
    <>
      <span>{children}</span>
      {arrow && <Arrow aria-hidden />}
    </>
  );
  const c = cn('lk-more', className);
  if (to)
    return (
      <Link to={to} onClick={onClick} className={c}>
        {inner}
      </Link>
    );
  if (href)
    return (
      <a href={href} onClick={onClick} className={c} {...(out ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {inner}
      </a>
    );
  return (
    <button type="button" onClick={onClick} className={c}>
      {inner}
    </button>
  );
}
