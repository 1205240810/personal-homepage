'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import {
  CARD_SUITS,
  cardLabel,
  cardRank,
  cardSuit,
  rankHand,
} from '@/lib/games/holdem-cards';
import { bestFive, HOLD_EM_STUDIES, VOYAGE } from '@/lib/games/holdem-lessons';
import { useLocalRecords } from './kit';
import { useGameDialog } from './atlas/use-game-dialog';
import './holdem-salon.css';

export function Portrait({ seat }: { seat: number }) {
  return (
    <span
      className="poker-person-window"
      aria-hidden="true"
      style={{
        backgroundPosition: `${(seat % 3) * 50}% ${Math.floor(seat / 3) * 50}%`,
      }}
    />
  );
}

export function PlayingCard({
  card,
  hidden = false,
  small = false,
  inHand = false,
}: {
  card?: number;
  hidden?: boolean;
  small?: boolean;
  inHand?: boolean;
}) {
  const base = small ? 'poker-card is-small' : 'poker-card';
  if (hidden || card === undefined)
    return (
      <span className={base + ' is-back'}>
        <span className="sr-only">未亮出的牌</span>
        <i aria-hidden="true" />
      </span>
    );
  const rank = cardRank(card);
  const suit = cardSuit(card);
  const face = cardLabel(card).slice(0, -1);
  return (
    <span
      className={base + (suit === 1 || suit === 3 ? ' is-red' : '')}
      data-rank={face}
      data-best={inHand || undefined}
    >
      <span className="sr-only">{cardLabel(card)}</span>
      <span className="poker-card-corner" aria-hidden="true">
        {face}
        <small>{CARD_SUITS[suit]}</small>
      </span>
      {rank > 10 && rank < 14 ? (
        <i aria-hidden="true" />
      ) : (
        <strong aria-hidden="true">{CARD_SUITS[suit]}</strong>
      )}
    </span>
  );
}

export function WagerCheck({
  call,
  cost,
  seconds,
  confirm,
  cancel,
}: {
  call: boolean;
  cost: number;
  seconds?: number | null;
  confirm: () => void;
  cancel: () => void;
}) {
  const popup = useGameDialog();
  useEffect(() => {
    popup.current?.showModal();
  }, [popup]);
  return (
    <dialog
      ref={popup}
      className="poker-confirm"
      aria-label="确认全下"
      onClose={cancel}
    >
      <h3>{call ? '跟注将用完筹码' : '确认全下？'}</h3>
      <p>
        再投入 <b>{cost.toLocaleString()}</b> 枚虚拟筹码，本手剩余
        0。后续发牌时无需再行动。
      </p>
      {seconds != null && <strong>计时继续，还剩 {seconds} 秒</strong>}
      <div>
        <button type="button" onClick={cancel}>
          取消
        </button>
        <button type="button" onClick={confirm}>
          确认全下
        </button>
      </div>
    </dialog>
  );
}

const empty: number[] = [];
const readProgress = (value: unknown) =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (i): i is number =>
              Number.isInteger(i) && i >= 0 && i < HOLD_EM_STUDIES.length,
          ),
        ),
      ]
    : null;

export function VoyageCourse({
  cue,
}: {
  cue: (kind: 'deal' | 'chip' | 'won' | 'pass') => void;
}) {
  const [progress, save] = useLocalRecords(
    'tscjj:holdem:best-five:v1',
    readProgress,
    empty,
  );
  const [offline, setOffline] = useState<number[] | null>(null);
  const done = offline ?? progress;
  const [index, select] = useState(() =>
    Math.max(
      0,
      HOLD_EM_STUDIES.findIndex((_, n) => !done.includes(n)),
    ),
  );
  const [picks, setPicks] = useState<number[]>([]);
  const [status, mark] = useState<'choosing' | 'retry' | 'cleared' | 'shown'>(
    'choosing',
  );
  const stage = Math.floor(index / 6);
  const round = HOLD_EM_STUDIES[index];
  const { rank, five } = bestFive(round.cards);
  const current = picks.length === 5 ? rankHand(picks) : null;
  const solved = status === 'cleared';
  const revealed = status === 'shown';
  const locked = solved || revealed;
  const choose = (i: number) => {
    select(i);
    setPicks([]);
    mark('choosing');
    cue('deal');
  };
  const pick = (c: number) => {
    if (locked) return;
    if (!picks.includes(c) && picks.length === 5) return;
    setPicks(picks.includes(c) ? picks.filter((n) => n !== c) : [...picks, c]);
    mark('choosing');
    cue('chip');
  };
  const check = () => {
    if (!current || locked) return;
    if (current.value !== rank.value) {
      mark('retry');
      cue('pass');
      return;
    }
    mark('cleared');
    cue('won');
    if (!done.includes(index)) {
      const next = [...done, index];
      setOffline(save(next) === 'saved' ? null : next);
    }
  };
  const cardButton = (c: number) => {
    const active = picks.includes(c);
    return (
      <button
        key={c}
        type="button"
        aria-label={cardLabel(c)}
        aria-pressed={active}
        disabled={locked || (!active && picks.length === 5)}
        onClick={() => pick(c)}
      >
        <PlayingCard card={c} />
        {active && <Check size={15} aria-hidden="true" />}
      </button>
    );
  };
  return (
    <section className="poker-course" aria-label="最佳五张练习">
      <div className="poker-lesson-head">
        <p>
          从七张牌里选出最强的五张。底牌可以用两张、一张，也可以一张都不用。
        </p>
        <b>
          {done.length} / {HOLD_EM_STUDIES.length}
        </b>
      </div>
      <div className="poker-chapters">
        {VOYAGE.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={stage === i}
            onClick={() => choose(i * 6)}
          >
            <i
              aria-hidden="true"
              style={{ backgroundPosition: (i * 100) / 3 + '% 0' }}
            />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <fieldset aria-label="选择练习">
        {HOLD_EM_STUDIES.slice(stage * 6, stage * 6 + 6).map(({ name }, i) => {
          const n = i + stage * 6;
          return (
            <button
              key={name}
              type="button"
              aria-label={`第 ${n + 1} 题 ${name}${done.includes(n) ? ' 已通过' : ''}`}
              aria-pressed={index === n}
              onClick={() => choose(n)}
            >
              {n + 1}
              {done.includes(n) && <Check size={12} aria-hidden="true" />}
            </button>
          );
        })}
      </fieldset>
      <div className="poker-lesson-felt">
        <h3>
          {round.name} <small>第 {index + 1} 题</small>
        </h3>
        <div aria-label="公共牌">{round.cards.slice(0, 5).map(cardButton)}</div>
        <span>公共牌</span>
        <div aria-label="你的底牌">{round.cards.slice(5).map(cardButton)}</div>
        <span>你的底牌</span>
      </div>
      <output className="poker-study-reply" aria-live="polite">
        <b>
          {solved
            ? '答对了 · ' + rank.label
            : revealed
              ? '参考选法 · ' + rank.label
              : current
                ? '已选 ' + current.label
                : '已选 ' + picks.length + ' / 5 张'}
        </b>
        {locked
          ? round.note
          : status === 'retry'
            ? current?.category === rank.category
              ? '牌型对了。试着换掉较小的一张，比较主牌和踢脚牌。'
              : '能组成更大的牌型。先点掉一张已选牌，再换上新牌。'
            : current
              ? '点已选牌可以换牌。'
              : '点一下选中，再点一次取消。'}
      </output>
      <div className="poker-study-actions">
        <button type="button" onClick={() => choose(index)}>
          <RotateCcw size={14} />
          {locked ? '重做' : '清空'}
        </button>
        {!locked && (
          <button
            type="button"
            onClick={() => {
              setPicks([...five]);
              mark('shown');
              cue('deal');
            }}
          >
            看解法
          </button>
        )}
        {locked ? (
          <button
            type="button"
            className="poker-primary"
            onClick={() => choose((index + 1) % HOLD_EM_STUDIES.length)}
          >
            {index === HOLD_EM_STUDIES.length - 1 ? '回到首题' : '下一题'}
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="poker-primary"
            disabled={!current}
            onClick={check}
          >
            核对
          </button>
        )}
      </div>
      {offline && <p>无法写入本机，进度暂存在当前面板里。</p>}
    </section>
  );
}
