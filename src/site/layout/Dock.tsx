// The black bar at the bottom of phones and tablets (below 1024 px): menu, search, bag, and the one gold button that
// belongs to the page on screen (look/dock.ts). It goes away while someone types and under every open layer; the menu
// draws the same bar in its own foot, so that nothing moves when it opens.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Link, slashed } from '@/lib/router-links';
import { Img } from '@/components/ui/misc';
import { useDict, useLang } from '@/i18n';
import { site } from '@/i18n/site';
import { money, num } from '@/lib/format';
import { useDockWish, type DockWish } from '@/site/look/dock';
import { useMenu } from '@/site/look/menu';
import { LK } from '@/site/look/texts';
import { useCart, useProduct } from '@/store/hooks';
import { useUi } from '@/store/ui';
import { cn } from '@/lib/utils';

/** Where the glasses are in each photo of the shop: a table that only comes along once something lies in the bag. */
let table: typeof import('@/site/look/frameFocus') | undefined;

/** The photo in the round window of the bag: the glasses as large as they fit, not the table they lie on. */
function BagPhoto({ src }: { src: string }) {
  const [focus, setFocus] = useState(() => table);
  useEffect(() => {
    if (!focus) import('@/site/look/frameFocus').then((m) => setFocus(() => (table = m)), () => undefined);
  }, [focus]);
  return <span className="lk-bag-photo">{focus && <Img key={src} src={src} small eager alt="" style={focus.focusStyle(src, { ratio: 1, fill: 0.94, max: 1.9 })} />}</span>;
}

/** The bag: the photo of what went in last, with the number of things in it; an icon while it is empty. */
export function BagMark({ className }: { className?: string }) {
  const lang = useLang();
  const count = useUi((s) => s.cart.length);
  const last = useProduct(useUi((s) => s.cart[s.cart.length - 1]?.productId));
  const photo = last?.images[0];
  return (
    <span className={cn('lk-bag', className)}>
      {count > 0 && photo ? <BagPhoto src={photo} /> : <ShoppingBag aria-hidden className="lk-ico" />}
      {count > 0 && (
        <span key={count} className="lk-count">
          {num(count, lang)}
        </span>
      )}
    </span>
  );
}

/** The booking page with its calendar of free times: the same as "Rezervo" in the header of a computer. */
const BOOK = '/rezervo';

/** The gold button: what the page asks for, else the bag with its sum, else a booking. */
function useGold(): DockWish {
  const wish = useDockWish();
  const t = useDict(LK);
  const lang = useLang();
  const cart = useCart();
  const setCartOpen = useUi((s) => s.setCartOpen);
  return useMemo(() => {
    if (wish) return wish;
    if (cart.lines.length > 0) return { label: `${t('bag')} · ${money(cart.total, lang, { decimals: cart.total % 1 !== 0 })}`, onClick: () => setCartOpen(true) };
    return { label: t('book'), to: BOOK };
  }, [wish, cart, t, lang, setCartOpen]);
}

/** What is in the bar. `inMenu`: drawn in the foot of the open menu, where its first button closes it. */
export function DockRow({ inMenu = false }: { inMenu?: boolean }) {
  const t = useDict(site);
  const tk = useDict(LK);
  const show = useMenu((s) => s.show);
  const hide = useMenu((s) => s.hide);
  const away = useMenu((s) => s.leave);
  const setCartOpen = useUi((s) => s.setCartOpen);
  const setSearchOpen = useUi((s) => s.setSearchOpen);
  const navigate = useNavigate();
  const page = useGold();
  // over the menu the page's own button (add to bag, continue …) would come out of nowhere: there it is always the booking
  const gold: DockWish = inMenu ? { label: tk('book'), to: BOOK, onClick: away } : page;
  const leave = (then: () => void) => () => {
    if (inMenu) hide();
    then();
  };
  return (
    <div role="group" aria-label={tk('quick')} className="lk-dock-row on-dark">
      <button type="button" className="lk-dock-btn" onClick={() => (inMenu ? hide() : show())} aria-label={inMenu ? tk('closeMenu') : tk('menu')} aria-haspopup={inMenu ? undefined : 'dialog'}>
        {inMenu ? <X className="lk-ico" /> : <Menu className="lk-ico" />}
      </button>
      <button type="button" className="lk-dock-btn" onClick={leave(() => setSearchOpen(true))} aria-label={t('searchPlaceholder')}>
        <Search className="lk-ico" />
      </button>
      <button type="button" className="lk-dock-btn" onClick={leave(() => setCartOpen(true))} aria-label={t('cart')}>
        <BagMark />
      </button>
      {gold.to !== undefined && !gold.disabled ? (
        <Link to={gold.to} className="lk-gold" onClick={gold.onClick} aria-label={gold.aria} data-dock-gold>
          <span>{gold.label}</span>
        </Link>
      ) : (
        <button type="button" className="lk-gold" disabled={gold.disabled} onClick={leave(() => (gold.to !== undefined ? navigate(slashed(gold.to)) : gold.onClick?.()))} aria-label={gold.aria} data-dock-gold>
          <span>{gold.label}</span>
        </button>
      )}
    </div>
  );
}

const FIELD = 'textarea, [contenteditable="true"], input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"], [type="file"], [type="color"])';

/** Someone is typing: on a phone the keyboard is up, and a bar floating over it would be in the way. (Not in an open layer:
 * that covers the bar, and gives the focus back to the button it was opened with, which has to be there then.) */
function useTyping() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    let id = 0;
    const read = () => {
      window.clearTimeout(id);
      const at = document.activeElement;
      const on = !!at?.matches(FIELD) && !at.closest('[role="dialog"]');
      // from one field to the next the bar stays away
      if (on) setTyping(true);
      else id = window.setTimeout(() => setTyping(false), 120);
    };
    document.addEventListener('focusin', read);
    document.addEventListener('focusout', read);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('focusin', read);
      document.removeEventListener('focusout', read);
    };
  }, []);
  return typing;
}

export function Dock() {
  const gone = useDockWish() === null;
  const typing = useTyping();
  return (
    <div className="lk-dock" data-dock data-gone={gone || undefined} data-hidden={gone || typing || undefined}>
      <DockRow />
    </div>
  );
}
