'use client';
import { useState } from 'react';
import {
  GOODS,
  BONUS,
  HAND_LIMIT,
  type Good,
  type BazaarView,
} from '@/lib/games/bazaar';
import { useCue } from '../atlas/sound';

export function WareArt({ c }: { c: number }) {
  return (
    <span
      aria-hidden="true"
      className="bz-art"
      style={{
        backgroundPosition:
          ((c % 4) * 100) / 3 + '% ' + (c >= 4 ? 100 : 0) + '%',
      }}
    />
  );
}

type Prices = {
  tokens: readonly (readonly number[])[];
  bonusLeft: BazaarView['bonusLeft'];
};
export function saleText(prices: Prices, good: Good, qty: number) {
  const list = prices.tokens[good].slice(0, qty);
  const cost = list.reduce((a, b) => a + b, 0);
  const reward =
    qty < 3
      ? ''
      : prices.bonusLeft[qty >= 5 ? 5 : qty === 4 ? 4 : 3] > 0
        ? '，另得一枚暗赏'
        : '，这档赏银已发完';
  const ending =
    prices.tokens[good].length > 0 &&
    list.length === prices.tokens[good].length &&
    prices.tokens.filter((t) => !t.length).length >= 2;
  return (
    (list.length > 1 ? list.join(' + ') + ' = ' : '') +
    cost +
    ' 两' +
    reward +
    (ending ? '。第三种银牌售罄，本局结束' : '')
  );
}

export function PriceStrip({
  good,
  list,
}: {
  good: Good;
  list: readonly number[];
}) {
  const g = GOODS[good];
  return (
    <div className={'bz-strip g' + good}>
      <strong>
        {g.name} · {g.min} 件起售
      </strong>
      <span>{list.length ? '依次领取' : '银牌已空'}</span>
      <div>
        {list.map((n, i) => (
          <b key={i}>{n}</b>
        ))}
      </div>
    </div>
  );
}

export function Customs() {
  const [good, choose] = useState<Good>(3);
  const [n, set] = useState(3);
  const cue = useCue();
  const example = {
    tokens: GOODS.map((g) => g.tokens),
    bonusLeft: { 3: BONUS[3].length, 4: BONUS[4].length, 5: BONUS[5].length },
  };
  return (
    <section className="bz-intro">
      <div className="bz-waterfront" aria-hidden="true" />
      <div className="bz-trial">
        <h3>开市行情</h3>
        <p>
          选一种货，看看一次卖几件能拿多少银两。市集里越早出手，拿到的银牌越值钱。
        </p>
        <div className="bz-samples">
          {GOODS.map((g, i) => (
            <button
              type="button"
              key={g.name}
              aria-pressed={good === i}
              onClick={() => {
                choose(i as Good);
                cue('flip', i);
                set(Math.min(g.count, Math.max(n, g.min)));
              }}
            >
              <WareArt c={i} />
              <span>{g.name}</span>
            </button>
          ))}
        </div>
        <PriceStrip good={good} list={GOODS[good].tokens} />
        <div className="bz-fee">
          <div>
            <button
              type="button"
              aria-label="少卖一件"
              disabled={n <= GOODS[good].min}
              onClick={() => {
                set(n - 1);
                cue('erase');
              }}
            >
              −
            </button>
            <b>{n} 件</b>
            <button
              type="button"
              aria-label="多卖一件"
              disabled={n >= Math.min(HAND_LIMIT, GOODS[good].count)}
              onClick={() => {
                set(n + 1);
                cue('chip');
              }}
            >
              +
            </button>
          </div>
          <output>{saleText(example, good, n)}</output>
        </div>
      </div>
    </section>
  );
}
