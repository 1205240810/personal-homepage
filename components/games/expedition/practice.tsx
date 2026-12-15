'use client';
import { useState } from 'react';
import { ChevronRight, Undo2 } from 'lucide-react';
import { cardName, isWager, ROUTE_INFO, valueOf } from '@/lib/games/expedition';
import { CARAVANS, plan, type Caravan } from '@/lib/games/expedition-caravans';
import { StudyPicker, useStudyBook } from '../atlas/study-book';
import { useCue } from '../atlas/sound';
import { Account, RouteArt, signed } from './art';

const face = (card: number) => (isWager(card) ? '契' : valueOf(card));

export function CaravanPractice() {
  const book = useStudyBook('expedition', CARAVANS);
  return (
    <section className="ex-orders" aria-label="商队委托">
      <StudyPicker title="商队委托" book={book} />
      <Delivery
        key={book.index}
        order={CARAVANS[book.index]}
        solve={book.solve}
        next={book.next}
      />
    </section>
  );
}

function Delivery({
  order,
  solve,
  next,
}: {
  order: Caravan;
  solve: () => void;
  next: () => void;
}) {
  const [plays, set] = useState<number[]>([]);
  const [hint, show] = useState(false);
  const cue = useCue();
  const { roads, points, won, left } = plan(order, plays);
  const over = won || !left || !roads.some((s) => s.open.length);
  function travel(card: number) {
    const path = [...plays, card];
    set(path);
    const after = plan(order, path);
    if (after.won) {
      cue('win');
      solve();
    } else cue('place', valueOf(card));
  }
  return (
    <>
      <div className="ex-orders-title">
        <h3>
          {order.turns} 步内，两路合计 {order.target} 分
        </h3>
        <p>
          点牌送到同色商路，数字只能越走越大。「契」要在数字之前用，每张多算一倍盈亏。本题只用眼前的牌。
        </p>
      </div>
      <div className="ex-waypoints">
        {roads.map(({ r, bank, played, start, open }) => (
          <section
            key={r}
            className={'ex-leg r' + r}
            aria-label={ROUTE_INFO[r].name + '商路'}
          >
            <div className="ex-leg-top">
              <RouteArt r={r} />
              <div className="ex-stamps">
                {played.length ? (
                  played.map((c, i) => (
                    <span key={c} data-new={i >= start.length}>
                      {face(c)}
                    </span>
                  ))
                ) : (
                  <small>未开路 · 首张扣 20</small>
                )}
              </div>
            </div>
            <Account r={r} before={played} />
            <div className="ex-supply">
              {bank.map((c) => (
                <button
                  type="button"
                  key={c}
                  disabled={over || !open.includes(c)}
                  data-used={plays.includes(c)}
                  data-card={c}
                  aria-label={
                    cardName(c) +
                    (plays.includes(c)
                      ? '，已送达'
                      : !open.includes(c)
                        ? '，已错过'
                        : '')
                  }
                  onClick={() => travel(c)}
                >
                  <RouteArt r={r} wager={isWager(c)} />
                  <b>{isWager(c) ? '投契' : valueOf(c)}</b>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="ex-manifest">
        <output>
          <strong>
            {won
              ? '委托达成'
              : over
                ? '还差 ' + (order.target - points) + ' 分'
                : '还余 ' + left + ' 步'}
          </strong>
          {'　'}合计 {signed(points)} / {order.target} 分
          {over && !won && left > 0 ? ' · 余牌都已错过' : ''}
        </output>
        <div className="kit-row">
          {won && (
            <button type="button" className="kit-primary" onClick={next}>
              下一题
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={!plays.length}
            onClick={() => {
              set(plays.slice(0, -1));
              cue('undo');
            }}
          >
            <Undo2 size={16} aria-hidden="true" />
            撤回
          </button>
          {over && !won ? (
            <button
              type="button"
              onClick={() => {
                cue('reset');
                set([]);
              }}
            >
              重新规划
            </button>
          ) : null}
          {!won && (
            <button
              type="button"
              aria-pressed={hint}
              onClick={() => {
                cue('hint');
                show(!hint);
              }}
            >
              {hint ? '收起提示' : '给点提示'}
            </button>
          )}
        </div>
      </div>
      {(hint || won) && <p className="ex-tip">{order.hint}</p>}
    </>
  );
}
