// The answer of the frame finder: the best frame from edge to edge with its reasons in words, then the second and the third
// beside each other, small enough to be compared at one glance. (The figures behind the order stay where they are used: nobody can say what 87 % of a suit would be.)
import type { CSSProperties, ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { ProductBadges } from '@/site/components/ProductCard';
import { Price } from '@/site/components/Price';
import { tryOnPath } from '@/site/components/product/optical';
import { openBooking } from '@/site/components/utility/Booking';
import { OPTIONS, STEPS, type Answers } from '@/site/components/guides/finderData';
import { FF } from '@/site/components/guides/finderDict';
import type { FrameMatch } from '@/site/components/guides/finderScore';
import { useDict, useL } from '@/i18n';
import { Link } from '@/lib/router-links';
import type { L10n } from '@/lib/types';
import { thumb } from '@/lib/utils';
import { focusStyle } from '../frameFocus';
import { More } from '../Rows';
import { longestWord } from '../Title';
import { cleanPhoto } from './angled';
import { MIRROR } from './texts';

export function FinderResult({
  answers,
  matches,
  headingRef,
  onEdit,
  onRestart,
  onShare,
}: {
  answers: Answers;
  matches: FrameMatch[];
  headingRef: (el: HTMLHeadingElement | null) => void;
  onEdit: (i: number) => void;
  onRestart: () => void;
  onShare: () => void;
}) {
  const t = useDict(FF);
  const m = useDict(MIRROR);
  const l = useL();
  const names = t('stepNames').split('|');
  const sportNote = answers.kind === 'optical' && answers.style === 'sport';
  const allHref = answers.kind === 'sun' ? '/produktet/syze-dielli' : answers.kind === 'optical' ? '/produktet/syze-optike' : '/produktet';
  const title = matches.length ? m('duel_result') : t('resEyebrow');
  const head = (
    <h2 ref={headingRef} tabIndex={-1} className="lk-title lk-mirror-result-title outline-none" data-size="opening" style={{ '--n': longestWord(title), '--len': title.length } as CSSProperties}>
      {title}
    </h2>
  );

  return (
    <section data-ground="white" className="lk-ground lk-mirror-result">
      {matches.length > 0 ? (
        <ol>
          {matches.map((x, i) => (
            <Match key={x.product.id} match={x} rank={i + 1} head={i === 0 ? head : undefined} />
          ))}
        </ol>
      ) : (
        <div className="lk-wrap grid gap-5 pt-10">
          {head}
          <p className="max-w-[56ch]">{t('empty')}</p>
        </div>
      )}
      <div className="lk-wrap lk-mirror-result-more">
        <div>
          <h3 className="text-[22px] font-bold tracking-[-0.02em] text-(--lk-ink) lg:text-[28px]">{t('yourAnswers')}</h3>
          <ul className="mt-4 flex flex-wrap gap-2">
            {STEPS.map((s, i) => {
              const opt = (OPTIONS[s.key] as readonly { id: string; label: L10n }[]).find((o) => o.id === answers[s.key]);
              if (!opt) return null;
              return (
                <li key={s.key}>
                  <button type="button" className="lk-chip" onClick={() => onEdit(i)} aria-label={t('edit', { q: `${names[i]} — ${l(opt.label)}` })}>
                    {l(opt.label)}
                    <Pencil aria-hidden className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="grid content-start gap-5">
          <p>{t('resText')}</p>
          {sportNote && <p className="font-bold text-(--lk-ink)">{t('sportNote')}</p>}
          <p className="text-(--lk-quiet)">{t('honest')}</p>
          <div className="flex flex-wrap gap-x-8 gap-y-1">
            <More arrow={false} onClick={onShare}>
              {t('share')}
            </More>
            <More arrow={false} onClick={onRestart}>
              {t('restart')}
            </More>
            <More onClick={() => openBooking('exam')}>{t('book')}</More>
            <More to={allHref}>{t('seeAll')}</More>
          </div>
        </div>
      </div>
    </section>
  );
}

function Match({ match, rank, head }: { match: FrameMatch; rank: number; head?: ReactNode }) {
  const t = useDict(FF);
  const l = useL();
  const p = match.product;
  const to = `/produkt/${p.slug}`;
  const first = rank === 1;
  const src = cleanPhoto(p.images);
  const reasons = first ? match.reasons : match.reasons.slice(0, 1);
  return (
    <li className="lk-mirror-match" data-first={first || undefined}>
      <Link to={to} tabIndex={-1} aria-hidden className="lk-mirror-match-photo">
        {src && (
          <>
            {/* in a box that is nearly square, and in one that is wide: the glasses are equally large in both */}
            <img className="lk-small" src={thumb(src)} srcSet={`${thumb(src)} 640w, ${src} 1536w`} sizes={first ? '110vw' : '56vw'} alt="" loading={first ? 'eager' : 'lazy'} style={focusStyle(src, { ratio: first ? 1.15 : 1, fill: first ? 0.86 : 0.9 })} />
            <img className="lk-large" src={src} alt="" loading={first ? 'eager' : 'lazy'} style={focusStyle(src, { ratio: first ? 1.12 : 1.6, fill: first ? 0.74 : 0.66, max: 1.2 })} />
          </>
        )}
        <span aria-hidden className="lk-mirror-match-rank">
          {rank}
        </span>
      </Link>
      <div className="lk-mirror-match-words" data-rank={rank}>
        {head}
        <div className="grid gap-1.5">
          <ProductBadges product={p} />
          <h3>
            <Link to={to} className="after:hidden">
              {l(p.name)}
            </Link>
          </h3>
          <Price product={p} size={first ? 'lg' : 'md'} />
        </div>
        <div>
          <p className={first ? 'font-bold text-(--lk-ink)' : 'sr-only'}>{t('why')}</p>
          <ul className="lk-mirror-match-why">
            {reasons.map((r, i) => (
              <li key={i}>{l(r)}</li>
            ))}
          </ul>
        </div>
        <div className="lk-mirror-match-go">
          {first ? (
            <ButtonLink to={tryOnPath(p.slug)} size="lg">
              {t('tryOn')}
            </ButtonLink>
          ) : (
            <More to={tryOnPath(p.slug)}>{t('tryOn')}</More>
          )}
          <More to={to}>{t('view')}</More>
        </div>
      </div>
    </li>
  );
}
