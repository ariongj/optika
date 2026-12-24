import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { copyText } from '@/site/components/content/posts';
import { useDock } from '@/site/look/dock';
import { useGround, useWide } from '@/site/look/ground';
import { Title } from '@/site/look/Title';
import { Duel } from '@/site/look/mirror/Duel';
import { duelAt, frameFor, kindPair, NO_PICKS, rack, rounds, stepsOf, type Duelled, type Picks } from '@/site/look/mirror/duel-steps';
import { FinderResult } from '@/site/look/mirror/FinderResult';
import { Question, type PhotoOf } from '@/site/look/mirror/Question';
import { MIRROR } from '@/site/look/mirror/texts';
import { More } from '@/site/look/Rows';
import { tryOnPath } from '@/site/components/product/optical';
import { Button } from '@/components/ui/Button';
import { useDict } from '@/i18n';
import { useActiveProducts } from '@/store/hooks';
import { canOrder } from '@/lib/inventory';
import { href } from '@/lib/paths';
import { cn, scrollMotion } from '@/lib/utils';
import { FF } from './finderDict';
import { STEPS, type Answers, type StepKey } from './finderData';
import { answersFromParams, answersToQuery, clearSaved, isComplete, loadSaved, save, scoreFrames } from './finderScore';

interface QuizState {
  answers: Answers;
  /** Comparing frames: where on the way (duel-steps.ts) */
  at: number;
  picks: Picks;
  done: boolean;
  /** The five questions answered directly, one after the other: which one is on screen */
  own: boolean;
  step: number;
  /** Changing one answer from the result: the next choice goes straight back to it */
  edit?: boolean;
}

const LAST = STEPS.length - 1;
const START: QuizState = { answers: {}, at: 0, picks: NO_PICKS, done: false, own: false, step: 0 };
const firstMissing = (a: Answers) => {
  const i = STEPS.findIndex((s) => !a[s.key]);
  return i < 0 ? LAST : i;
};

/** URL answers win (shared links), then the last saved quiz, then a fresh start. */
function initialState(params: URLSearchParams): QuizState {
  const fromUrl = answersFromParams(params);
  if (Object.keys(fromUrl).length) {
    const done = isComplete(fromUrl);
    // a link with only some of the answers: the rest is asked one by one
    return { ...START, answers: fromUrl, step: done ? LAST : firstMissing(fromUrl), done, own: !done };
  }
  const s = loadSaved();
  return s ? { answers: s.answers, step: s.step, done: s.done, at: s.at ?? 0, picks: s.picks ?? NO_PICKS, own: !!s.own } : START;
}

/** /gjej-kornizen: "Better 1 or 2?". Real frames are compared two by two until three are left; the five questions behind it can also be answered directly. */
export function FrameQuiz({ onDone }: { onDone?: (done: boolean) => void }) {
  const t = useDict(FF);
  const m = useDict(MIRROR);
  const all = useActiveProducts();
  const products = useMemo(() => all.filter(canOrder), [all]);
  const [params, setParams] = useSearchParams();
  const [state, setState] = useState<QuizState>(() => initialState(params));
  const { answers, picks, done, own, step } = state;
  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const focusPending = useRef(false);

  // Persist the last answers (wrapped — storage may be unavailable).
  useEffect(() => save(state), [state]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Shareable result: mirror finished answers into the query string (and clear it on restart).
  const query = done ? answersToQuery(answers) : '';
  useEffect(() => {
    const current = answersToQuery(answersFromParams(params));
    if (current === query) return;
    const next = new URLSearchParams(params);
    for (const s of STEPS) next.delete(s.param);
    if (query) new URLSearchParams(query).forEach((v, k) => next.set(k, v));
    setParams(next, { replace: true, preventScrollReset: true });
  }, [query, params, setParams]);

  useLayoutEffect(() => onDone?.(done), [done, onDone]);
  const matches = useMemo(() => (done ? scoreFrames(all, answers).slice(0, 3) : []), [done, all, answers]);

  /* ---- the way by comparing ---- */
  const shelf = useMemo(() => rack(products, answers.kind), [products, answers.kind]);
  const steps = useMemo(() => stepsOf(shelf), [shelf]);
  const at = Math.min(state.at, steps.length - 1);
  const here = steps[at];
  const pair = useMemo(() => {
    if (done || own) return null;
    if (here.key === 'kind') return kindPair(products);
    return here.round === undefined ? null : duelAt(shelf, products, answers, picks, here);
  }, [done, own, here, shelf, products, answers, picks]);
  /** The frame that shows an answer chosen in words: on the faces always the same one, so that only they differ. */
  const photoOf = useMemo<PhotoOf>(() => {
    const worn = kindPair(products)?.[answers.kind === 'sun' ? 1 : 0].product.images[0];
    return (q, id) => (q === 'face' || q === 'fit' ? worn : frameFor(shelf, q, id, products)?.images[0]);
  }, [products, shelf, answers.kind]);
  const answered = here.round === undefined ? answers[here.key] : (picks[here.key as Duelled][here.round] ?? (picks[here.key as Duelled].length ? undefined : answers[here.key]));

  /** The state after `v` has been chosen at step `i` of the way. */
  const after = (s: QuizState, i: number, v: string): QuizState => {
    const st = steps[i];
    const a: Answers = { ...s.answers };
    let p = s.picks;
    if (st.key === 'kind' && a.kind !== v) {
      // other frames: the comparisons start again
      p = NO_PICKS;
      delete a.style;
      delete a.material;
    }
    if (st.round === undefined || !pair) (a as Record<string, string>)[st.key] = v;
    else {
      const key = st.key as Duelled;
      const mine = p[key];
      const list = mine[st.round] === v ? mine : [...mine.slice(0, st.round), v];
      p = { ...p, [key]: list };
      const end = rounds(shelf[key].size);
      if (list.length >= end) (a as Record<string, string>)[key] = list[end - 1];
      else delete a[key];
    }
    const next = i + 1;
    if (st.key === 'kind' || next < steps.length) return { ...s, answers: a, picks: p, at: next };
    if (isComplete(a)) return { ...s, answers: a, picks: p, at: i, step: LAST, done: true };
    return { ...s, answers: a, picks: p, at: steps.findIndex((x) => !a[x.key]) };
  };
  // the photos of the next pair are fetched while this one is being looked at
  const ahead = useMemo(() => {
    if (!pair) return [];
    return pair.flatMap((side) => {
      const s = after(state, at, side.id);
      const nextShelf = here.key === 'kind' ? rack(products, s.answers.kind) : shelf;
      const next = stepsOf(nextShelf)[here.key === 'kind' ? 3 : s.at];
      if (s.done || next?.round === undefined) return [];
      return duelAt(nextShelf, products, s.answers, s.picks, next)?.map((x) => x.product.images[0]) ?? [];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows from the pair on screen
  }, [pair]);

  /** Keep the top of the quiz in view after a step (phones scroll past the choices), and tell screen readers where they are. */
  const settle = (focus = true) => {
    focusPending.current = focus;
    const el = rootRef.current;
    if (el && el.getBoundingClientRect().top < -40) el.scrollIntoView({ behavior: scrollMotion(), block: 'start' });
  };
  const choose = (v: string) => {
    const s = after(state, at, v);
    setState(s);
    // from pair to pair the pressed window keeps the focus, and the new pair is read out; any other step begins at its headline
    settle(s.done || steps[s.at]?.round === undefined);
  };
  const back = () => {
    if (done || own) return;
    setState((s) => ({ ...s, at: Math.max(0, at - 1) }));
    settle();
  };
  const onward = () => {
    if (!answered) return;
    if (at + 1 < steps.length) {
      setState((s) => ({ ...s, at: at + 1 }));
      settle();
    } else if (isComplete(answers)) finish();
  };
  const finish = () => {
    setState((s) => ({ ...s, step: LAST, done: true, edit: false }));
    settle();
  };

  /* ---- the five questions, one by one ---- */
  const key = STEPS[step].key;
  const goTo = (i: number, finished = false, edit = false) => {
    window.clearTimeout(timer.current);
    setState((s) => ({ ...s, step: Math.max(0, Math.min(LAST, i)), done: finished, own: !finished, edit }));
    settle();
  };
  const toResult = !!state.edit && isComplete(answers);
  const next = () => (toResult || step >= LAST ? goTo(LAST, isComplete(answers)) : goTo(step + 1));
  const set = (k: StepKey, v: string) => setState((s) => ({ ...s, answers: { ...s.answers, [k]: v }, picks: k === 'face' || k === 'fit' ? s.picks : NO_PICKS }));
  const pick = (k: StepKey, v: string) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setState((s) => {
        if (!s.own) return after(s, at, v);
        const a = { ...s.answers, [k]: v };
        const i = STEPS.findIndex((x) => x.key === k);
        const over: QuizState = { ...s, answers: a, step: LAST, done: true, own: false, edit: false };
        if (s.edit && isComplete(a)) return over;
        if (i >= LAST) return isComplete(a) ? over : { ...s, answers: a, step: firstMissing(a) };
        return { ...s, answers: a, step: i + 1 };
      });
      settle();
    }, 260);
  };
  const byPairs = () => {
    setState((s) => ({ ...s, own: false, at: 0 }));
    settle();
  };
  const restart = () => {
    window.clearTimeout(timer.current);
    clearSaved();
    setState(START);
    settle();
  };
  const share = async () => {
    const url = `${window.location.origin}${href(`/gjej-kornizen?${answersToQuery(answers)}`)}`;
    try {
      await copyText(url);
      toast.success(t('copied'));
    } catch {
      toast.error(t('copyFail'));
    }
  };

  const headingRef = (el: HTMLHeadingElement | null) => {
    if (el && focusPending.current) {
      focusPending.current = false;
      el.focus({ preventScroll: true });
    }
  };

  // black on a phone, a white table on a computer
  const wide = useWide();
  useGround(done ? 'light' : 'dark', { under: !done, wide: 'light' });
  const best = matches[0]?.product;
  useDock(
    done
      ? best && { label: t('tryOn'), to: tryOnPath(best.slug) }
      : own
        ? answers[key]
          ? { label: toResult || step >= LAST ? t('seeResult') : t('next'), onClick: next }
          : { label: t('next'), disabled: true, onClick: next }
        : answered
          ? { label: at + 1 < steps.length ? t('next') : t('seeResult'), onClick: onward }
          : // (nothing chosen yet: the next step of the finder, not the shop's general "Rezervo")
            { label: t('next'), disabled: true, onClick: onward },
  );

  if (done)
    return (
      <div ref={rootRef} className="scroll-mt-(--head)">
        <h1 className="sr-only">{m('duel_title')}</h1>
        <FinderResult answers={answers} matches={matches} headingRef={headingRef} onEdit={(i) => goTo(i, false, true)} onRestart={restart} onShare={share} />
      </div>
    );

  const names = t('stepNames').split('|');
  const title = <Title as="h1" text={m('duel_title')} className={own || !pair ? 'lk-mirror-duel-small' : undefined} />;
  return (
    <div ref={rootRef} data-ground={wide ? 'white' : 'dark'} className={cn('lk-ground lk-mirror-quiz lk-mirror-day', !wide && 'on-dark')}>
      {own ? (
        <Question
          key={key}
          head={title}
          q={key}
          value={answers[key]}
          photoOf={photoOf}
          headingRef={headingRef}
          onChange={(v) => set(key, v)}
          onPick={(v) => pick(key, v)}
          above={
            <>
              <p className="lk-mirror-quiz-step">{t('step', { n: step + 1, total: STEPS.length })}</p>
              <ol className="lk-mirror-words" aria-label={t('progress')}>
                {STEPS.map((s, i) => (
                  <li key={s.key}>
                    <button type="button" disabled={i > firstMissing(answers)} onClick={() => goTo(i, false, state.edit)} aria-current={i === step ? 'step' : undefined}>
                      <span>{names[i]}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          }
          below={
            <>
              <div className="flex items-center gap-x-7">
                {step > 0 ? <More arrow={false} onClick={() => goTo(step - 1, false, state.edit)}>{t('back')}</More> : <More arrow={false} onClick={byPairs}>{m('duel_title')}</More>}
              </div>
              <Button size="lg" variant="dark" onClick={next} disabled={!answers[key]} className="max-lg:hidden">
                {toResult || step >= LAST ? t('seeResult') : t('next')}
              </Button>
            </>
          }
        />
      ) : pair ? (
        <Duel head={title} step={here} pair={pair} chosen={answered} at={at} total={steps.length} ahead={ahead} headingRef={headingRef} onChoose={choose} onBack={at > 0 ? back : undefined} onOwn={() => goTo(firstMissing(answers))} onNext={answered ? onward : undefined} />
      ) : (
        <Question
          key={here.key}
          head={title}
          q={here.key}
          value={answers[here.key]}
          photoOf={photoOf}
          headingRef={headingRef}
          onChange={(v) => setState((s) => ({ ...s, answers: { ...s.answers, [here.key]: v } }))}
          onPick={(v) => pick(here.key, v)}
          below={
            <>
              <More arrow={false} onClick={back}>
                {t('back')}
              </More>
              <Dots at={at} total={steps.length} />
            </>
          }
        />
      )}
    </div>
  );
}

/** Where on the way: one point for every press. */
export function Dots({ at, total }: { at: number; total: number }) {
  const t = useDict(FF);
  return (
    <span className="lk-mirror-dots" role="img" aria-label={t('step', { n: at + 1, total })}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} data-on={i <= at || undefined} />
      ))}
    </span>
  );
}
