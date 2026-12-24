import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { useLocation } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Img } from '@/components/ui/misc';
import { scrollToId } from '@/site/components/company/data';
import { LB } from '@/site/components/group/labDict';
import { PartnerForm, type Interest, type Market } from '@/site/components/group/PartnerForm';
import { Band } from '@/site/look/Band';
import { useDockOver } from '@/site/look/dock';
import { Fold } from '@/site/look/Fold';
import { Title } from '@/site/look/Title';
import { useDict } from '@/i18n';

type Key = keyof typeof LB.sq;
type Pair = { t: Key; d: Key };

/** Per-market copy keys (Kosovo first — the home market; EU = cross-border partners). */
const MARKETS: Record<Market, { tab: Key; code: string; title: Key; text: Key; caps: Pair[]; steps: Pair[]; docs: Pair[] }> = {
  xk: {
    tab: 'tabXk',
    code: 'XK',
    title: 'xkTitle',
    text: 'xkText',
    caps: [
      { t: 'xk1t', d: 'xk1' },
      { t: 'xk2t', d: 'xk2' },
      { t: 'xk3t', d: 'xk3' },
    ],
    steps: [
      { t: 'xkS1t', d: 'xkS1' },
      { t: 'xkS2t', d: 'xkS2' },
      { t: 'xkS3t', d: 'xkS3' },
    ],
    docs: [
      { t: 'xkD1t', d: 'xkD1' },
      { t: 'xkD2t', d: 'xkD2' },
      { t: 'xkD3t', d: 'xkD3' },
    ],
  },
  eu: {
    tab: 'tabEu',
    code: 'EU',
    title: 'euTitle',
    text: 'euText',
    caps: [
      { t: 'eu1t', d: 'eu1' },
      { t: 'eu2t', d: 'eu2' },
      { t: 'eu3t', d: 'eu3' },
    ],
    steps: [
      { t: 'euS1t', d: 'euS1' },
      { t: 'euS2t', d: 'euS2' },
      { t: 'euS3t', d: 'euS3' },
    ],
    docs: [
      { t: 'euD1t', d: 'euD1' },
      { t: 'euD2t', d: 'euD2' },
      { t: 'euD3t', d: 'euD3' },
      { t: 'euD4t', d: 'euD4' },
    ],
  },
};

/** Anchor of the offer to other opticians (`/optical-lab#partneritet`) and of the application itself. */
export const PARTNER_ID = 'partneritet';
export const PARTNER_FORM_ID = `${PARTNER_ID}-form`;

/** "For opticians (B2B)": the two markets, how the partnership starts, documents; then the application on white. */
export function LabPartners({ apply }: { /** opens the application and brings it on screen */ apply?: Ref<() => void> }) {
  const t = useDict(LB);
  const [market, setMarket] = useState<Market>('xk');
  const [interests, setInterests] = useState<Interest[]>([]);
  const m = MARKETS[market];
  // on a phone the form begins with its first question; the others come with it, with the gold button or with a link to it
  const { hash } = useLocation();
  const [open, setOpen] = useState(false);
  if (hash === `#${PARTNER_FORM_ID}` && !open) setOpen(true);
  const rest = useRef<HTMLDivElement>(null);
  useDockOver(rest, false);
  const go = () => {
    setOpen(true);
    scrollToId(PARTNER_FORM_ID);
  };
  useImperativeHandle(apply, () => go);

  const requestDocs = () => {
    if (!interests.includes('docs')) setInterests([...interests, 'docs']);
    go();
  };

  return (
    <>
      <Band id={PARTNER_ID} ground="dark" day="grey" wide className="lk-machine-offer">
        <div className="lk-machine-offer-photo">
          <Img src="/images/s/b2b.webp" alt="" />
        </div>
        <div className="lk-machine-offer-in">
          <Title text={t('b2bTitle')} className="lk-machine-offer-title" />
          <p>{t('b2bText')}</p>
          <div role="tablist" aria-label={t('market')} className="lk-machine-offer-tabs">
            {(Object.keys(MARKETS) as Market[]).map((k) => (
              <button key={k} type="button" role="tab" id={`treg-${k}`} aria-selected={market === k} aria-controls="treg-panel" onClick={() => setMarket(k)}>
                <small>{MARKETS[k].code}</small> {t(MARKETS[k].tab)}
              </button>
            ))}
          </div>
          <div id="treg-panel" role="tabpanel" aria-labelledby={`treg-${market}`} key={market} className="lk-machine-offer-panel">
            <Title as="h3" text={t(m.title)} />
            <p>{t(m.text)}</p>
            <ul className="lk-machine-offer-caps">
              {m.caps.map((c) => (
                <li key={c.t}>
                  <h4>{t(c.t)}</h4>
                  <p>{t(c.d)}</p>
                </li>
              ))}
            </ul>
            <Fold size="s" title={t('howItStarts')}>
              <ol className="lk-machine-offer-list">
                {m.steps.map((s) => (
                  <li key={s.t}>
                    <b>{t(s.t)}.</b> {t(s.d)}
                  </li>
                ))}
              </ol>
            </Fold>
            <Fold size="s" title={t('docsTitle').replace(/\*/g, '')}>
              <p>{t('docsText')}</p>
              <ul className="lk-machine-offer-list">
                {m.docs.map((d) => (
                  <li key={d.t}>
                    <b>{t(d.t)}.</b> {t(d.d)}
                  </li>
                ))}
              </ul>
              <p>{t('docNote')}</p>
            </Fold>
            <button type="button" className="lk-more" onClick={requestDocs}>
              {t('requestDocs')} <ArrowRight aria-hidden />
            </button>
          </div>
        </div>
      </Band>
      <Band id={PARTNER_FORM_ID} className="lk-machine-apply">
        <PartnerForm market={market} marketLabel={t(m.tab)} interests={interests} onInterests={setInterests} open={open} onOpen={() => setOpen(true)} rest={rest} />
      </Band>
    </>
  );
}
