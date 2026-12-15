import { useState } from 'react';
import {
  ROUTE_INFO,
  canPlay,
  routeScore,
  routeOf,
  isWager,
  valueOf,
} from '@/lib/games/expedition';
import { useCue } from '../atlas/sound';

// The sixth painting represents a contract, the last two the card back and journal.
export function RouteArt({ r, wager }: { r: number; wager?: boolean }) {
  const i = wager ? 5 : r;
  return (
    <span
      className="ex-art"
      aria-hidden="true"
      style={{
        backgroundPosition:
          ((i % 4) * 100) / 3 + '% ' + (i >= 4 ? 100 : 0) + '%',
      }}
    />
  );
}
export const signed = (score: number) =>
  score > 0 ? '+' + score : String(score);
export function Account({
  r,
  before,
  card,
  hand = [],
}: {
  r: number;
  before: number[];
  card?: number;
  hand?: number[];
}) {
  const cards = card === undefined ? before : [...before, card];
  const wagers = cards.filter(isWager).length;
  const total = cards.reduce((n, c) => n + valueOf(c), 0);
  const loss =
    card === undefined
      ? []
      : hand.filter(
          (c) =>
            c !== card &&
            routeOf(c) === r &&
            canPlay(before, c) &&
            !canPlay(cards, c),
        );
  return (
    <div className={'ex-ledger r' + r} aria-live="polite">
      <div>
        <b>{ROUTE_INFO[r].name}路</b>
        <strong>
          {card !== undefined && signed(routeScore(before)) + ' → '}
          {signed(routeScore(cards))} 分
        </strong>
        {cards.length !== 0 && (
          <span>
            （{total} − 20）× {1 + wagers}
            {cards.length >= 8 ? ' + 20' : ''}
          </span>
        )}
      </div>{' '}
      {loss.length > 0 ? (
        <small>
          走这一步后，手里的同路
          {loss.map((c) => (isWager(c) ? '投契' : valueOf(c))).join('、')}
          只能弃到驿站。
        </small>
      ) : (
        <small>
          {cards.length} 张
          {cards.length >= 8 ? ' · 已含长途奖励 20 分' : ' · 满 8 张另加 20 分'}
          {wagers ? '，投契 ' + wagers + ' 张' : ''}
        </small>
      )}
    </div>
  );
}

export function Postcards() {
  const [r, pick] = useState(1);
  const [route, setRoute] = useState<number[]>([]);
  const cue = useCue();
  function select(i: number) {
    pick(i);
    setRoute(route.map((c) => i * 12 + (c % 12)));
    cue('select', i);
  }
  const first = route.filter(isWager).length;
  return (
    <div className="ex-intro">
      <div className="ex-prints">
        {ROUTE_INFO.map((t, i) => (
          <button
            className={'r' + i}
            type="button"
            key={t.name}
            aria-pressed={r === i}
            onClick={() => select(i)}
          >
            <RouteArt r={i} />
            <b>{t.name}</b>
          </button>
        ))}
      </div>
      <section className="ex-journal">
        <div>
          <h3>试算一条商路</h3>
          <p>
            出第一张就要付 20
            点。驿站牌按面值递增，投契要在第一张数字牌之前出。每多一张投契，盈亏就多算一倍。
          </p>
        </div>
        <div>
          <div className="ex-bank">
            {[0, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => {
              const c = r * 12 + (n || first);
              const used = n !== 0 && route.includes(c);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    cue('place', valueOf(c));
                    setRoute([...route, c]);
                  }}
                  disabled={(n === 0 && first >= 3) || !canPlay(route, c)}
                  data-played={used || (n === 0 && first > 0)}
                >
                  {n === 0 ? '投契 ' + first + '/3' : n - 1}
                </button>
              );
            })}
          </div>
          <div className="ex-calc">
            <Account r={r} before={route} />
            <button
              type="button"
              onClick={() => {
                cue('undo');
                setRoute(route.slice(0, -1));
              }}
              disabled={!route.length}
            >
              撤回
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
