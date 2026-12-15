// Synced from standalone/blackjack/src by scripts/sync-blackjack.mjs. Edit the standalone source.
'use client';
import { useMemo, useRef, useState } from 'react';
import type { Card } from './engine';
import { PlayingCard } from './PlayingCard';
import {
  actionLabels,
  draws,
  pointLabel,
  prepare,
  readStars,
  sections,
  studies,
  studyKey,
} from './practice';
import { useCardSound } from './chimes';

export function DrawLens({ cards }: { cards: Card[] }) {
  const values = draws(cards);
  return (
    <details key={cards.map((card) => card.id).join('-')} className="bj-draws">
      <summary>再拿一张会怎样？</summary>
      <div aria-label="按牌面试算" className="bj-grid-draws">
        {values.map(({ rank, total, soft }) => (
          <span data-bust={total > 21} key={rank}>
            <b>{rank}</b>
            {total > 21 ? '爆' : (soft ? '软' : '') + total}
          </span>
        ))}
      </div>
      <p>这里只试算 13 种点数，不代表概率。A 会自动按 1 或 11 计点。</p>
    </details>
  );
}

export function StarCourse({
  persist = true,
  hostPaused = false,
}: {
  persist?: boolean;
  hostPaused?: boolean;
}) {
  const [done, record] = useState(() => readStars(persist));
  const [index, go] = useState(() =>
    Math.max(
      0,
      studies.findIndex((_, i) => !done.includes(i)),
    ),
  );
  const [choice, pick] = useState<string | null>(null);
  const [failed, fail] = useState(false);
  const [enabled, toggle] = useState(false);
  const { prime, play } = useCardSound(enabled, hostPaused);
  const result = useMemo(() => prepare(index), [index]);
  const group = Math.floor(index / 6);
  const correct = choice === result.correct;
  const next =
    Array.from(
      { length: studies.length },
      (_, offset) => (index + 1 + offset) % studies.length,
    ).find((i) => !done.includes(i)) ?? (index + 1) % studies.length;
  const body = useRef<HTMLHeadingElement>(null);
  function select(n: number, focus = false) {
    if (hostPaused) return;
    go(n);
    pick(null);
    play('deal');
    if (focus) {
      body.current?.focus({ preventScroll: true });
      body.current?.closest('.bj-lesson')?.scrollIntoView?.({ block: 'start' });
    }
  }
  function accept(value: string) {
    if (choice !== null || hostPaused) return;
    pick(value);
    play(value === result.correct ? 'rise' : 'lock');
    if (value === result.correct && !done.includes(index)) {
      const scores = done.concat([index]);
      record(scores);
      if (persist)
        try {
          localStorage.setItem(studyKey, JSON.stringify(scores));
          fail(false);
        } catch {
          fail(true);
        }
    }
  }
  const info = result.observation;
  return (
    <main className="bj-course" aria-label="21 点决策课">
      <div className="bj-study-head">
        <h1>
          星图练习 <small>{done.length} / 24</small>
        </h1>
        <button
          type="button"
          aria-pressed={enabled}
          onClick={() => {
            if (!enabled) prime();
            toggle(!enabled);
          }}
        >
          音效{enabled ? '开' : '关'}
        </button>
      </div>
      <nav aria-label="练习章节" className="bj-modules">
        {sections.map((label, g) => {
          const steps = studies.map((_, i) => i).slice(g * 6, g * 6 + 6);
          return (
            <button
              key={label}
              type="button"
              aria-pressed={group === g}
              onClick={() =>
                select(steps.find((i) => !done.includes(i)) ?? steps[0])
              }
            >
              {label}
              <small>{steps.filter((i) => done.includes(i)).length} / 6</small>
            </button>
          );
        })}
      </nav>
      <nav aria-label="本章题目" className="bj-questions">
        {Array.from({ length: 6 }, (_, i) => group * 6 + i).map((n) => (
          <button
            key={n}
            type="button"
            aria-label={
              '第 ' + (n + 1) + ' 题' + (done.includes(n) ? '，已通过' : '')
            }
            aria-pressed={n === index}
            data-complete={done.includes(n)}
            onClick={() => select(n)}
          >
            {n + 1}
            {done.includes(n) && ' ✓'}
          </button>
        ))}
      </nav>
      <section className="bj-lesson">
        <div className="bj-study-table" key={index}>
          {info && (
            <div>
              <b>庄家亮牌</b>
              <div className="bj-practice-hand">
                <PlayingCard card={info.dealerUpcard} />
                <PlayingCard card={info.dealerUpcard} hidden />
              </div>
            </div>
          )}
          <div>
            <b>你的手牌{info && ' · ' + pointLabel(result.cards)}</b>
            <div className="bj-practice-hand">
              {result.cards.map((card, i) => (
                <PlayingCard key={card.id} card={card} index={i} />
              ))}
            </div>
          </div>
          <small>
            {info
              ? '本手下注 ' +
                info.wager +
                ' · 剩余筹码 ' +
                info.availableChips +
                ' · ' +
                (info.negativePeek ? '庄家已排除天然' : '尚未检查暗牌')
              : 'A 可作 1 或 11。若仍有 A 作 11，就是软点。'}
          </small>
        </div>
        <div className="bj-study-choose">
          <h2 tabIndex={-1} ref={body}>
            {!info
              ? '这手牌算多少点？'
              : info.negativePeek
                ? '哪种操作的估计收益最高？'
                : '要不要另付半注买保险？'}
          </h2>
          <div className="bj-study-actions">
            {result.options.map((v) => (
              <button
                type="button"
                key={v}
                aria-pressed={choice === v}
                aria-disabled={choice !== null}
                data-key={choice !== null && v === result.correct}
                onClick={() => accept(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="bj-study-note" aria-live="polite">
            {choice !== null ? (
              <>
                <strong>
                  {correct ? '判断正确' : '再想一想'} · {result.correct}
                </strong>
                <p>{result.why}</p>
              </>
            ) : (
              <p>
                {info
                  ? '采用标准桌规则。答题后可比较各选项的长期估计收益。分牌等情况使用近似计算。'
                  : '先找 A，再把 J、Q、K 当成 10。超过 21 前试着把 A 降为 1。'}
              </p>
            )}
          </div>
          {choice !== null && (
            <>
              {info && result.advice && (
                <details className="bj-study-values">
                  <summary>比较各选项的估计收益</summary>
                  {info.legalActions.map((a) => (
                    <div key={a}>
                      <span>{actionLabels[a]}</span>
                      <b>{result.advice.values[a]?.toFixed(3)}</b>
                    </div>
                  ))}
                  <small>
                    以本手一注为单位，沿用标准教练的独立抽牌近似。只用公开信息。
                    {info.negativePeek
                      ? '单局可能输赢。'
                      : '这里只比较附加的保险注。'}
                  </small>
                </details>
              )}
              <button
                type="button"
                className="bj-study-next"
                onClick={() => (correct ? select(next, true) : pick(null))}
              >
                {correct
                  ? done.length === studies.length
                    ? '全部通过 · 再练一题'
                    : '下一题'
                  : '重新判断'}
              </button>
            </>
          )}
        </div>
      </section>
      <p className="bj-study-tip">
        {failed
          ? '浏览器未能保存练习进度。'
          : persist
            ? '答对后会在本机记下进度。'
            : ''}
        练习不扣筹码，也不影响实战记录。
      </p>
    </main>
  );
}
