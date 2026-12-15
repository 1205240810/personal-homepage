// Synced from standalone/blackjack/src by scripts/sync-blackjack.mjs. Edit the standalone source.
'use client';
import { useEffect, useRef, useState } from 'react';
import type { Card } from './engine';
import {
  HILO_DECKS,
  HILO_ROUND_SIZES,
  HILO_SPEEDS,
  createShoe,
  hiLoValue,
  readHiLoRecord,
  remainingDecksLabel,
  runningCount,
  saveHiLoRecord,
  scoreHiLo,
  trueCount,
  type HiLoDecks,
  type HiLoSpeed,
} from './hilo';
import { PlayingCard } from './PlayingCard';
import './theme.css';
import './hilo.css';
import { useCardSound } from './chimes';

type Phase = 'setup' | 'dealing' | 'answer' | 'result';
const tag = (v: number) => (v > 0 ? `+${v}` : `${v}`);

/**
 * Optional Hi-Lo counting drill. The standard table reshuffles six decks every
 * round, so counting there has no value; this drill keeps one shoe across
 * rounds and only checks the player's running count.
 */
export function HiLoTrainer({
  persist = true,
  hostPaused = false,
}: {
  persist?: boolean;
  hostPaused?: boolean;
}) {
  const [paused, setPaused] = useState(false);
  const [enabled, toggle] = useState(false);
  const { prime, play } = useCardSound(enabled, paused || hostPaused);
  const [review, inspect] = useState<number | null>(null);
  const root = useRef<HTMLElement>(null);
  const blocked = paused || hostPaused;
  const [decks, setDecks] = useState<HiLoDecks>(2);
  const [speed, setSpeed] = useState<HiLoSpeed>('medium');
  const [size, setSize] = useState<number>(20);
  const [shoe, setShoe] = useState<Card[]>([]);
  const [dealt, setDealt] = useState(0);
  const [roundStart, setRoundStart] = useState(0);
  const [phase, setPhase] = useState<Phase>('setup');
  const [guess, setGuess] = useState('');
  const [showTags, setShowTags] = useState(false);
  const [record, setRecord] = useState(() =>
    persist ? readHiLoRecord() : readHiLoRecord({ getItem: () => null }),
  );
  const [saved, setSaved] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const ms = HILO_SPEEDS.find((s) => s.id === speed)!.ms;
  const roundEnd = Math.min(shoe.length, roundStart + size);
  // `dealt` passes the round end only when the player (or timer) moves on
  // from the final card, so every card stays visible for its full turn.
  const shown = Math.min(dealt, roundEnd);
  const view: Phase =
    phase === 'dealing' && dealt > roundEnd ? 'answer' : phase;
  const seen = shoe.slice(0, shown);
  const current = shown > roundStart ? shoe[shown - 1] : undefined;
  const running = runningCount(seen);
  const remaining = shoe.length - shown;
  const needsShuffle = remaining < size + 13;

  useEffect(() => {
    const change = () => {
      if (document.hidden && view === 'dealing') setPaused(true);
    };
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, [view]);
  useEffect(() => {
    if (view === 'dealing' && current) play('deal');
  }, [current, play, view]);
  useEffect(() => {
    if (view === 'dealing' && shown === roundStart + (ms === 0 ? 1 : 0)) {
      root.current
        ?.querySelector('.hilo-table')
        ?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [view, shown, roundStart, ms]);
  useEffect(() => {
    if (blocked || view !== 'dealing' || ms === 0) return;
    const timer = setInterval(
      () => setDealt((d) => Math.min(d + 1, roundEnd + 1)),
      ms,
    );
    return () => clearInterval(timer);
  }, [view, ms, roundEnd, blocked]);
  useEffect(() => {
    if (blocked || view !== 'dealing' || ms !== 0) return;
    const key = (event: KeyboardEvent) => {
      if (
        event.repeat ||
        event.key !== ' ' ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.target instanceof HTMLInputElement
      )
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target !== document.body &&
        (!root.current?.contains(event.target) ||
          event.target.closest('button:not(.hilo-primary)'))
      )
        return;
      event.preventDefault();
      setDealt((d) => Math.min(d + 1, roundEnd + 1));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [view, ms, roundEnd, blocked]);
  useEffect(() => {
    if (view === 'answer') input.current?.focus();
    if (view === 'result') next.current?.focus();
  }, [view]);

  const startRound = (fresh: boolean) => {
    if (hostPaused) return;
    setPaused(false);
    inspect(null);
    let s = shoe;
    let d = shown;
    // Reshuffle at a fresh start or when fewer than a round + ¼ deck remain.
    if (fresh || needsShuffle) {
      s = createShoe(decks);
      d = 0;
      setShoe(s);
      setDealt(0);
    }
    setRoundStart(d);
    setDealt(d);
    setGuess('');
    setPhase('dealing');
    if (ms === 0) setDealt(d + 1);
  };
  const submit = () => {
    if (hostPaused || view !== 'answer') return;
    const value = Number(guess);
    if (guess.trim() === '' || !Number.isInteger(value)) return;
    const nextRecord = scoreHiLo(record, value === running);
    play(value === running ? 'rise' : 'fall');
    setRecord(nextRecord);
    if (persist) setSaved(saveHiLoRecord(nextRecord));
    setDealt(shown);
    setPhase('result');
  };
  const correct = Number(guess) === running;
  const roundCards = shoe.slice(roundStart, roundEnd);

  return (
    <section ref={root} className="hilo" aria-labelledby="hilo-title">
      <header className="hilo-head">
        <div>
          <span className="hilo-eyebrow">METEOR SHOWER</span>
          <h2 id="hilo-title">Hi-Lo 记牌练习</h2>
          <p>
            2–6 记 +1，7–9 记 0，10 / 人头 / A 记
            −1。看完一组牌后，报出当前的「流水数」。同一牌靴会跨轮延续，就像真实牌桌。
          </p>
        </div>
        <div>
          <dl className="hilo-record">
            <div>
              <dt>答对</dt>
              <dd>
                {record.correct} / {record.rounds}
              </dd>
            </div>
            <div>
              <dt>连对</dt>
              <dd>{record.streak}</dd>
            </div>
            <div>
              <dt>最佳连对</dt>
              <dd>{record.bestStreak}</dd>
            </div>
          </dl>
          <button
            type="button"
            className="hilo-sound"
            aria-pressed={enabled}
            onClick={() => {
              if (!enabled) prime();
              toggle(!enabled);
            }}
          >
            音效{enabled ? '开' : '关'}
          </button>
        </div>
      </header>

      {phase === 'setup' && (
        <div className="hilo-setup">
          <div className="hilo-cheat" aria-label="Hi-Lo 三组计数值">
            <b>
              2 至 6 <em>+1</em>
            </b>
            <b>
              7 至 9 <em>0</em>
            </b>
            <b>
              10 至 A <em>−1</em>
            </b>
          </div>
          <fieldset>
            <legend>牌靴副数</legend>
            {HILO_DECKS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={decks === d}
                onClick={() => setDecks(d)}
              >
                {d} 副
              </button>
            ))}
          </fieldset>
          <fieldset>
            <legend>翻牌速度</legend>
            {HILO_SPEEDS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={speed === s.id}
                onClick={() => setSpeed(s.id)}
              >
                {s.label}
              </button>
            ))}
          </fieldset>
          <fieldset>
            <legend>每轮张数</legend>
            {HILO_ROUND_SIZES.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={size === n}
                onClick={() => setSize(n)}
              >
                {n} 张
              </button>
            ))}
          </fieldset>
          <label className="hilo-check">
            <input
              type="checkbox"
              checked={showTags}
              onChange={(e) => setShowTags(e.target.checked)}
            />
            新手辅助：在牌下显示计数值
          </label>
          <button
            type="button"
            className="hilo-primary"
            onClick={() => startRound(true)}
          >
            洗新牌靴，开始练习
          </button>
        </div>
      )}

      {phase !== 'setup' && (
        <div className="hilo-table">
          <div className="hilo-meta">
            <span>
              本轮 {shown - roundStart} / {roundEnd - roundStart} 张
            </span>
            <span>
              牌靴剩余 {remaining} 张 · 约 {remainingDecksLabel(remaining)} 副
            </span>
          </div>
          <div className="hilo-tracker" aria-hidden="true">
            {roundCards.map((card, i) => (
              <i key={card.id} data-on={i + roundStart < shown} />
            ))}
          </div>
          <p className="hilo-shoe-note">
            {roundStart === 0
              ? '新牌靴：流水数从 0 开始。'
              : '继续上一轮牌靴，流水数继续累计。'}
          </p>
          <div
            className="hilo-card-stage"
            aria-live={ms === 0 ? 'polite' : 'off'}
          >
            {view === 'dealing' && paused ? (
              <b>翻牌已暂停，已看 {shown - roundStart} 张</b>
            ) : view === 'dealing' && current ? (
              <div className="hilo-current" key={current.id}>
                <PlayingCard card={current} />
                {showTags && (
                  <span className="hilo-tag" data-v={hiLoValue(current.rank)}>
                    {tag(hiLoValue(current.rank))}
                  </span>
                )}
              </div>
            ) : view === 'dealing' ? (
              <b>准备翻牌…</b>
            ) : view === 'result' && review !== null ? (
              <div className="hilo-selected">
                <PlayingCard card={roundCards[review]} />
                <div>
                  第 {review + 1} 张 · 本张{' '}
                  {tag(hiLoValue(roundCards[review].rank))}
                  <br />
                  <strong>
                    累计{' '}
                    {tag(runningCount(shoe.slice(0, roundStart + review + 1)))}
                  </strong>
                </div>
              </div>
            ) : (
              <div className="hilo-question">
                {view === 'answer' ? '牌翻完了。现在的流水数是多少？' : null}
              </div>
            )}
          </div>
          {view === 'dealing' && (
            <div className="hilo-controls">
              {!paused &&
                (ms === 0 ? (
                  <button
                    type="button"
                    className="hilo-primary"
                    onClick={() =>
                      setDealt((d) => Math.min(d + 1, roundEnd + 1))
                    }
                  >
                    {shown >= roundEnd ? '看完了，作答' : '下一张'}
                    <kbd>Space</kbd>
                  </button>
                ) : (
                  <p>下一张 · {(ms / 1000).toFixed(1)} 秒</p>
                ))}
              <button type="button" onClick={() => setPaused(!paused)}>
                {paused ? '继续翻牌' : '暂停翻牌'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  setPhase('setup');
                }}
              >
                放弃本轮
              </button>
            </div>
          )}
          {view === 'answer' && (
            <form
              className="hilo-answer"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <label htmlFor="hilo-guess">从牌靴洗好后累计的流水数</label>
              <div>
                <button
                  type="button"
                  aria-label="减一"
                  onClick={() => setGuess(String((Number(guess) || 0) - 1))}
                >
                  −
                </button>
                <input
                  id="hilo-guess"
                  ref={input}
                  inputMode="numeric"
                  pattern="-?[0-9]*"
                  value={guess}
                  onChange={(e) =>
                    setGuess(e.target.value.replace(/[^0-9-]/g, ''))
                  }
                  placeholder="0"
                />
                <button
                  type="button"
                  aria-label="加一"
                  onClick={() => setGuess(String((Number(guess) || 0) + 1))}
                >
                  +
                </button>
              </div>
              <button
                type="submit"
                className="hilo-primary"
                disabled={guess.trim() === '' || guess === '-'}
              >
                确认
              </button>
            </form>
          )}
          {phase === 'result' && (
            <div
              className={`hilo-result ${correct ? 'is-correct' : 'is-wrong'}`}
            >
              <output>
                <strong>
                  {correct
                    ? `答对了：流水数 ${tag(running)}`
                    : `差一点：你答 ${tag(Number(guess))}，实际是 ${tag(running)}`}
                </strong>
              </output>
              <p>
                按剩余约 {remainingDecksLabel(remaining)} 副牌换算，真数约{' '}
                {tag(trueCount(running, remaining))}
                。真数越高，剩下的大牌越多，对玩家越有利。
              </p>
              <p>点任意一张牌，回看当时的流水数。</p>
              <ol className="hilo-strip" aria-label="本轮翻过的牌">
                {roundCards.map((c, i) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-label={'第 ' + (i + 1) + ' 张 ' + c.rank}
                      aria-pressed={review === i}
                      onClick={() => {
                        inspect(i);
                        play('turn');
                      }}
                    >
                      <b
                        className={
                          c.suit === 'hearts' || c.suit === 'diamonds'
                            ? 'is-red'
                            : ''
                        }
                      >
                        {c.rank}
                      </b>
                      <span data-v={hiLoValue(c.rank)}>
                        {tag(hiLoValue(c.rank))}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <p className="hilo-sub">
                本轮净变化 {tag(runningCount(roundCards))}，上一轮结束时为{' '}
                {tag(running - runningCount(roundCards))}。
              </p>
              <div className="hilo-controls">
                <button
                  type="button"
                  ref={next}
                  className="hilo-primary"
                  onClick={() => startRound(false)}
                >
                  {needsShuffle ? '洗新牌靴，流水数归零' : '继续这个牌靴'}
                </button>
                <button type="button" onClick={() => setPhase('setup')}>
                  调整设置
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      <p className="hilo-note">
        {saved
          ? '练习成绩只保存在当前浏览器。'
          : '浏览器暂时无法保存成绩，仍可继续练习。'}
        记牌是数学练习，标准牌桌每局重洗六副牌，不会因计数而改变结果。
      </p>
    </section>
  );
}
