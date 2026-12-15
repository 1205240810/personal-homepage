'use client';
import { useState } from 'react';
import { GIFTS, PATRONS, VALUES } from '@/lib/games/hanami';
import {
  invitation,
  divide,
  giftCount,
  INVITATIONS,
  type Invitation,
} from '@/lib/games/hanami-invitations';
import { StudyPicker, useStudyBook } from '../atlas/study-book';
import { useCue } from '../atlas/sound';
import { GiftIcon, GuestPortrait, Ribbon } from './art';

export function InvitationPractice() {
  const book = useStudyBook('hanami', INVITATIONS);
  return (
    <section className="hn-study" aria-label="分礼练习">
      <StudyPicker title="分礼练习" book={book} />
      <LastGift
        key={book.index}
        data={INVITATIONS[book.index]}
        next={book.next}
        solve={book.solve}
      />
    </section>
  );
}

function LastGift({
  data,
  solve,
  next,
}: {
  data: Invitation;
  solve: () => void;
  next: () => void;
}) {
  const [choice, pick] = useState<number | null>(null);
  const [hint, show] = useState(false);
  const cue = useCue();
  const s = invitation(data),
    options = divide(s);
  const result = choice === null ? null : options[choice];
  const counts = result?.counts ?? giftCount(s),
    ties = result?.favour ?? s.favour;
  const won = result?.winner === 0;
  const reason =
    result?.reason === 'points'
      ? '达到 11 分，优先于四席。'
      : result?.reason === 'patrons'
        ? '双方都不到 11 分，集齐四席即胜。'
        : result?.reason === 'final'
          ? '三轮结束，先比分数，再比席数。'
          : '没有人够 11 分或四席，还得再开一轮。';
  const before = giftCount(s);
  const change = s.offer!.cards.filter(
    (v, i, a) =>
      a.indexOf(v) === i &&
      (before[0][v] === before[1][v] ||
        options.some((o) => o.favour[v] !== options[0].favour[v])),
  );
  return (
    <>
      <div className="hn-study-head">
        <h3>最后{data.last === 'gift' ? '一赠' : '两盘'}，怎样赢下这局？</h3>
        <p>
          第 {s.round} 轮 · 双方藏牌已计入。你先选
          {data.last === 'gift' ? '一份' : '一盘'}
          ，剩下的全给对方。每席礼多者得绸，平手彩绸不动。
        </p>
      </div>
      <div className="hn-study-seats">
        {PATRONS.map((name, i) => {
          const side = ties[i] === 0 ? '你' : ties[i] === 1 ? '对手' : '未定';
          return (
            <div
              key={i}
              className={'hn-p' + i}
              data-offer={s.offer!.cards.includes(i)}
            >
              <GuestPortrait p={i} className="hn-portrait" />
              <strong>
                {name} · {VALUES[i]} 分
              </strong>
              <span>
                <GiftIcon g={i} />
                {GIFTS[i]}
              </span>
              <b>
                <span className="kit-sr">你 </span>
                {counts[0][i]} <i>∶</i> <span className="kit-sr">对手 </span>
                {counts[1][i]}
              </b>
              <small data-side={ties[i] ?? 2}>
                <Ribbon />
                <span className="kit-sr">彩绸归属</span>
                {side}
              </small>
            </div>
          );
        })}
      </div>
      <p className="hn-read">
        {result ? '分礼后' : '分礼前'} · 礼数按「你 ∶ 对手」排列，绸结标记
        {result ? '结算后' : '原先'}的归属。
      </p>
      <div className="hn-gift-options">
        {options.map(({ tray }, i) => (
          <button
            type="button"
            key={i}
            disabled={!!result}
            onClick={() => {
              pick(i);
              if (options[i].winner === 0) {
                solve();
                cue('win');
              } else cue('block');
            }}
            aria-pressed={i === choice}
            aria-label={'收下' + tray.map((c) => GIFTS[c]).join('和')}
          >
            {tray.map((g, j) => (
              <span key={j} className={'hn-p' + g}>
                <GiftIcon g={g} />
                {GIFTS[g]}
              </span>
            ))}
          </button>
        ))}
      </div>
      <output className="hn-verdict">
        {result ? (
          <span>
            <strong>
              {won ? '赢下这局' : result.winner === 1 ? '对手获胜' : '还没赢'}　
            </strong>
            你 {result.me.points} 分 / {result.me.patrons} 席，对手{' '}
            {result.other.points} 分 / {result.other.patrons} 席。{reason}
          </span>
        ) : hint ? (
          <span>
            留意{change.map((i) => PATRONS[i]).join('、')}
            的彩绸。把没选的礼物也加到对手那边，再算一遍。
          </span>
        ) : (
          <span>
            先看谁够 11 分，再看谁拿到四席。
            {s.round === 3 ? '最后一轮还分不出胜负时，分高者赢。' : ''}
          </span>
        )}
      </output>
      <div className="kit-row">
        {won && (
          <button type="button" className="kit-primary" onClick={next}>
            下一题
          </button>
        )}
        {result ? (
          <button
            type="button"
            onClick={() => {
              cue('undo');
              pick(null);
            }}
          >
            {won ? '重看分礼' : '再试一次'}
          </button>
        ) : (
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
    </>
  );
}
