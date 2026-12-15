'use client';

import { useRef, useState, type ReactNode } from 'react';
import {
  CAMEL,
  GOODS,
  HAND_LIMIT,
  cardLabel,
  type BazaarView,
  type Card,
  type Good,
  type Move,
  type Side,
} from '@/lib/games/bazaar';
import { useCue, useMoveCue } from '../atlas/sound';
import { PriceStrip, saleText, WareArt } from './art';
import './bazaar.css';

// CSS, art and text form a single illustrated card.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
export function Ware({ c, small }: { c: Card; small?: boolean }) {
  return (
    <span
      className={`bz-card g${c}${small ? ' is-small' : ''}`}
      role="img"
      aria-label={cardLabel(c)}
    >
      <WareArt c={c} />
      <i aria-hidden="true">{cardLabel(c)}</i>
    </span>
  );
}

/* oxlint-enable jsx-a11y/prefer-tag-over-role */

const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);
const pts = (v: BazaarView, p: Side) => {
  if (v.roundResult) return v.roundResult.points[p];
  const b = v.bonusWon[p];
  return sum(v.won[p]) + (Array.isArray(b) ? sum(b) : 0);
};

/**
 * 刺桐市集牌桌。选中市集里的货、手里的货或驼队，再点下方的动作按钮：
 * 拿一件、牵走全部骆驼、换货（换入换出件数相等）、卖出同一种货。
 */
export function BazaarTable({
  v,
  disabled,
  names,
  onMove,
  status,
  footer,
  positionKey,
}: {
  v: BazaarView;
  disabled?: boolean;
  names: [string, string];
  onMove: (m: Move) => void | boolean;
  positionKey?: string | number;
  status?: ReactNode;
  footer?: ReactNode;
}) {
  const me = (v.you ?? 0) as Side;
  const opp = (1 - me) as Side;
  const position = JSON.stringify([
    positionKey,
    v.you,
    v.round,
    v.phase,
    v.toPlay,
    v.hand,
    v.market,
    v.camels,
    v.sold,
    !!disabled,
  ]);
  const empty = (generation: number) => ({
    position,
    generation,
    take: [] as number[],
    give: [] as number[],
    camelsOut: 0,
    sending: false,
  });
  const [draft, setDraft] = useState(() => empty(0));
  let current = draft;
  if (draft.position !== position) {
    current = empty(draft.generation + 1);
    setDraft(current);
  }
  const { take, give, camelsOut, sending, generation } = current;
  const submitted = useRef<number | null>(null);
  const live =
    !disabled &&
    !sending &&
    v.you !== null &&
    v.phase === 'play' &&
    v.toPlay === me;
  const [inspect, setInspect] = useState<Good | null>(null);
  const cue = useCue();
  useMoveCue(
    v.round + '/' + v.toPlay + '/' + v.phase,
    v.last?.move.t === 'sell'
      ? 'chip'
      : v.last?.move.t === 'swap'
        ? 'flip'
        : 'deal',
  );
  const reset = () => {
    cue('undo');
    setDraft(empty(generation));
  };
  const act = (m: Move) => {
    if (!live || submitted.current === generation) return;
    submitted.current = generation;
    if (onMove(m) === false) {
      submitted.current = null;
      return;
    }
    setDraft({ ...empty(generation), sending: true });
  };
  const toggle = (field: 'take' | 'give', i: number) => {
    if (!live) return;
    cue(current[field].includes(i) ? 'erase' : 'lift', i);
    setDraft((previous) => {
      const arr = previous[field];
      return {
        ...previous,
        [field]: arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i],
      };
    });
  };
  const marketCamels = v.market.filter((c) => c === CAMEL).length;
  const takenGoods = take.map((i) => v.market[i]);
  const giveCards: Card[] = [
    ...give.map((i) => v.hand[i]),
    ...Array.from({ length: camelsOut }, () => CAMEL as Card),
  ];
  const sellType =
    give.length &&
    !take.length &&
    !camelsOut &&
    give.every((i) => v.hand[i] === v.hand[give[0]])
      ? (v.hand[give[0]] as Good)
      : null;
  const canSell = sellType !== null && give.length >= GOODS[sellType].min;
  const canTakeOne =
    take.length === 1 && !giveCards.length && v.hand.length < HAND_LIMIT;
  const swapOk =
    take.length >= 2 &&
    giveCards.length === take.length &&
    !giveCards.some((c) => takenGoods.includes(c)) &&
    v.hand.length - give.length + take.length <= HAND_LIMIT;
  const editing = live && (take.length > 0 || giveCards.length > 0);
  const advice = () => {
    const received = takenGoods.length;
    const offered = giveCards.length;
    const size = v.hand.length - give.length + received;
    if (sellType !== null)
      return canSell
        ? GOODS[sellType].name + ' · ' + saleText(v, sellType, give.length)
        : GOODS[sellType].name + '至少两件起售。也可再选市集里的两件货来交换。';
    if (canTakeOne)
      return (
        '拿走' +
        cardLabel(takenGoods[0]) +
        '，手里将有 ' +
        size +
        ' 件货。' +
        (v.deckCount === 0 ? '货栈已空，拿走后本局结束。' : '')
      );
    if (received === 1 && !offered)
      return '手里已满 7 件。先卖出一些，或同时换入换出至少 2 件。';
    if (!received)
      return (
        '已选 ' +
        offered +
        ' 件换出物。再选市集里的不同货物，双方各出至少 2 件。'
      );
    if (giveCards.some((c) => takenGoods.includes(c)))
      return '同一种货不能同时换入和换出。';
    if (received < 2) return '换货要拿两件以上。再选一件市集里的货。';
    if (offered !== received)
      return (
        '换入 ' +
        received +
        '，换出 ' +
        offered +
        '。' +
        (offered > received
          ? '还要拿 ' + (offered - received) + ' 件货。'
          : '还要交回 ' + (received - offered) + ' 件货或骆驼。')
      );
    if (size > HAND_LIMIT)
      return (
        '换完将有 ' + size + ' 件货，超出上限。少用骆驼，改用手中的货交换。'
      );
    return (
      '换入 ' +
      received +
      ' 件，交回 ' +
      give.length +
      ' 件货和 ' +
      camelsOut +
      ' 头骆驼。手里将有 ' +
      size +
      ' 件。'
    );
  };
  const lastSwap =
    v.last?.move.t === 'swap' && v.last.side === opp ? v.last.move : null;
  return (
    <div className="bz-table">
      <div className="bz-who">
        <strong>{names[opp]}</strong>
        <span
          className="bz-backs"
          aria-label={`手里 ${v.handCounts[opp]} 件货`}
        >
          {Array.from({ length: v.handCounts[opp] }, (_, k) => (
            <i key={k} />
          ))}
        </span>
        <span>驼 {v.camels[opp]}</span>
        <span>
          银两 {pts(v, opp)}
          {!Array.isArray(v.bonusWon[opp]) && (v.bonusWon[opp] as number) > 0
            ? ` + ${v.bonusWon[opp]} 枚暗赏`
            : ''}
        </span>
        <span className="bz-seals" aria-label={`市舶印 ${v.seals[opp]} 枚`}>
          {[0, 1].map((k) => (
            <i key={k} className={k < v.seals[opp] ? 'is-on' : ''} />
          ))}
        </span>
      </div>
      <div className="bz-tokens" aria-label="货物银牌">
        {GOODS.map((g, i) => (
          <button
            type="button"
            aria-pressed={inspect === i}
            aria-label={g.name + ' · 查看剩余银牌'}
            onClick={() => {
              setInspect(inspect === i ? null : (i as Good));
              cue('tick', i);
            }}
            key={g.name}
            className={`bz-pile g${i}`}
            title={`${g.name}：${v.tokens[i].join('、') || '已售罄'}`}
          >
            <b key={v.tokens[i].length}>{v.tokens[i][0] ?? '—'}</b>
            <i>
              {g.name} <span>余 {v.tokens[i].length}</span>
            </i>
          </button>
        ))}
        <span className="bz-pile is-bonus">
          <b title="五件及以上用同一档赏银">赏</b>
          <i>
            <span>三件余 {v.bonusLeft[3]}</span>
            <span>四件余 {v.bonusLeft[4]}</span>
            <span>五件余 {v.bonusLeft[5]}</span>
          </i>
        </span>
      </div>
      {inspect !== null && (
        <div className="bz-price-book">
          <PriceStrip good={inspect} list={v.tokens[inspect]} />
          <button type="button" onClick={() => setInspect(null)}>
            收起
          </button>
        </div>
      )}
      <div className="bz-market-wrap">
        <span className="bz-awning" aria-hidden="true" />
        <span className="bz-deck" aria-label={`货栈剩 ${v.deckCount} 张`}>
          <i aria-hidden="true" />
          货栈 {v.deckCount}
        </span>
        <strong className="bz-banner">刺桐港</strong>
        <fieldset className="bz-market" aria-label="市集">
          {v.market.map((c, i) => {
            const fresh = lastSwap
              ? lastSwap.give.length > 0 &&
                i >= v.market.length - lastSwap.give.length
              : false;
            return (
              <button
                key={`${i}-${c}`}
                type="button"
                className={`bz-slot${take.includes(i) ? ' is-selected' : ''}${fresh ? ' is-fresh' : ''}`}
                disabled={!live || c === CAMEL}
                aria-pressed={take.includes(i)}
                aria-label={`市集第 ${i + 1} 件：${cardLabel(c)}`}
                onClick={() => toggle('take', i)}
              >
                <Ware c={c} />
              </button>
            );
          })}
        </fieldset>
      </div>
      {editing ? (
        <div className="bz-status is-quote" aria-live="polite">
          <span>{advice()}</span>
          <button type="button" onClick={reset}>
            清空选择
          </button>
        </div>
      ) : (
        status && (
          <p className="bz-status" aria-live="polite">
            {status}
          </p>
        )
      )}
      {live && (
        <div className="kit-row bz-actions bz-trade">
          <button
            type="button"
            className={canTakeOne ? 'kit-primary' : undefined}
            disabled={!canTakeOne}
            data-shortcut="t"
            onClick={() => act({ t: 'take', i: take[0] })}
          >
            {take.length === 1
              ? `拿走${cardLabel(v.market[take[0]])}`
              : '拿一件'}
          </button>
          <button
            type="button"
            disabled={!marketCamels}
            data-shortcut="c"
            onClick={() => act({ t: 'camels' })}
          >
            牵走骆驼 ×{marketCamels}
            {marketCamels > v.deckCount ? '（收市）' : ''}
          </button>
          <button
            type="button"
            className={swapOk ? 'kit-primary' : undefined}
            disabled={!swapOk}
            data-shortcut="e"
            onClick={() => act({ t: 'swap', take, give: giveCards })}
          >
            换货 {take.length >= 2 ? `${giveCards.length}/${take.length}` : ''}
          </button>
          <button
            type="button"
            className={canSell ? 'kit-primary' : undefined}
            disabled={!canSell}
            data-shortcut="s"
            onClick={() =>
              sellType !== null &&
              act({ t: 'sell', good: sellType, n: give.length })
            }
          >
            {sellType !== null
              ? `卖出 ${give.length} 件${GOODS[sellType].name}`
              : '卖货'}
          </button>
        </div>
      )}
      <div className="bz-mine">
        <button
          type="button"
          className={`bz-herd${camelsOut ? ' is-selected' : ''}`}
          disabled={!live || !v.camels[me]}
          onClick={() => {
            cue('chip');
            setDraft({
              ...current,
              camelsOut:
                camelsOut >= Math.min(v.camels[me], 5) ? 0 : camelsOut + 1,
            });
          }}
          aria-label={`驼队 ${v.camels[me]} 头${camelsOut ? `，换出 ${camelsOut} 头` : ''}（点击增加换出的骆驼）`}
        >
          <Ware c={CAMEL} small />
          <span>
            驼队 {v.camels[me]}
            {camelsOut ? <em> 换出 {camelsOut}</em> : null}
          </span>
        </button>
        <fieldset className="bz-hand" aria-label="你的货">
          {v.hand.map((c, i) => (
            <button
              key={`${i}-${c}`}
              type="button"
              className={`bz-slot${give.includes(i) ? ' is-selected' : ''}`}
              disabled={!live}
              aria-pressed={give.includes(i)}
              aria-label={`手牌第 ${i + 1} 件：${cardLabel(c)}`}
              onClick={() => toggle('give', i)}
            >
              <Ware c={c} />
            </button>
          ))}
          {!v.hand.length && <span className="kit-help">手里没有货</span>}
        </fieldset>
      </div>
      <div className="bz-who is-me">
        <strong>{names[me]}</strong>
        <span>货 {v.hand.length}/7</span>
        <span>银两 {pts(v, me)}</span>
        <span className="bz-seals" aria-label={`市舶印 ${v.seals[me]} 枚`}>
          {[0, 1].map((k) => (
            <i key={k} className={k < v.seals[me] ? 'is-on' : ''} />
          ))}
        </span>
      </div>
      {footer}
    </div>
  );
}
