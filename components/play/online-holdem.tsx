'use client';

import { useEffect, useRef, useState } from 'react';
import { Anchor, Layers, LockKeyhole } from 'lucide-react';
import { useMoveCue } from '@/components/games/atlas/sound';
import {
  PlayingCard,
  Portrait,
  WagerCheck,
} from '@/components/games/holdem-salon';
import { bestFive, potRaiseTo, wagerPreview } from '@/lib/games/holdem-lessons';
import type { PokerAction } from '@/lib/games/holdem-engine';
import '@/components/games/kit.css';
import type {
  HoldemOnlineView,
  HoldemSeatView,
} from '@/lib/multiplayer/holdem-online';
import { Lobby } from './lobby';
import type { PlayClock } from '@/lib/multiplayer/clock';
import { TableTimer, useCountdown, useTableDeadline } from './online-blackjack';
import { useRoom } from './use-room';
import './table.css';

const STYLE_LABELS: Record<string, string> = {
  balanced: '均衡',
  careful: '稳健',
  active: '积极',
  tricky: '灵活',
};
const STREETS: Record<string, string> = {
  preflop: '翻牌前',
  flop: '翻牌',
  turn: '转牌',
  river: '河牌',
  complete: '本手结束',
};
export function HoldemOnline({
  fromExplore = false,
}: {
  fromExplore?: boolean;
}) {
  const [snap, client] = useRoom<HoldemOnlineView>('holdem');
  const [bots, setBots] = useState(2);
  const [styles, setStyles] = useState(['careful', 'active', 'tricky']);
  const diff = useRef<HTMLSelectElement>(null);
  const v = snap.view;
  return (
    <div className="kit play-table-page ph-salon">
      <header className="kit-head">
        <div>
          <p className="kit-kicker">
            {"HOLD'EM · 双人同桌"}
            {v?.hand
              ? ` · 盲注 ${v.blinds[0]}/${v.blinds[1]} · 第 ${v.hand} 手`
              : ''}
          </p>
          <h2 className="kit-sr">德州联机</h2>
        </div>
        <a
          className="play-back"
          href={`/games/holdem-lab${fromExplore ? '?from=explore' : ''}`}
        >
          返回单机
        </a>
      </header>
      <Lobby
        snap={snap}
        client={client}
        game="holdem"
        createLabel="开一张德州桌"
        options={{
          node: (
            <>
              <label>
                AI 对手
                <select
                  value={bots}
                  onChange={(e) => setBots(Number(e.target.value))}
                  aria-label="AI 数量"
                >
                  <option value="1">1 位（灯塔）</option>
                  <option value="2">2 位（灯塔、疾风）</option>
                  <option value="3">3 位（灯塔、疾风、帷幕）</option>
                </select>
              </label>
              {['灯塔', '疾风', '帷幕'].slice(0, bots).map((name, i) => (
                <label key={name}>
                  {name}的风格
                  <select
                    aria-label={`${name}的风格`}
                    value={styles[i]}
                    onChange={(e) =>
                      setStyles(
                        styles.map((s, j) => (j === i ? e.target.value : s)),
                      )
                    }
                  >
                    {Object.entries(STYLE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                AI 难度
                <select ref={diff} defaultValue="standard" aria-label="AI 难度">
                  <option value="casual">入门</option>
                  <option value="standard">标准</option>
                  <option value="advanced">进阶</option>
                </select>
              </label>
            </>
          ),
          value: () => ({
            bots,
            styles: styles.slice(0, bots),
            difficulty: diff.current?.value ?? 'standard',
          }),
        }}
      >
        {v && (
          <Table
            v={v}
            clock={snap.clock}
            connected={snap.status === 'open'}
            names={snap.seats.map((s) => s.name)}
            act={(a) =>
              client.act({ ...a, positionRevision: v.positionRevision })
            }
          />
        )}
      </Lobby>
    </div>
  );
}

function seatName(s: HoldemSeatView, names: string[]) {
  return s.kind === 'ai' ? s.name : names[s.player!] || `玩家 ${s.player! + 1}`;
}
function Seat({
  s,
  i,
  v,
  names,
  marked,
}: {
  s: HoldemSeatView;
  i: number;
  v: HoldemOnlineView;
  names: string[];
  marked?: readonly number[];
}) {
  const mine = i === v.me;
  const name = seatName(s, names);
  const winner = v.result?.winners.includes(i);
  const waiting = !v.started;
  const active = v.toAct === i;
  const portrait =
    s.kind === 'ai' ? 2 + ['灯塔', '疾风', '帷幕'].indexOf(s.name) : s.player!;
  const last = v.log.findLast(
    (line) => line.seat === i && line.street === v.street,
  );
  const status = waiting
    ? '准备中'
    : s.folded
      ? '已弃牌'
      : winner
        ? '赢得 ' + s.won
        : (s.label ??
          (s.allIn
            ? '全下'
            : active
              ? '行动中'
              : (last?.text ?? (s.bet ? '已下盲注' : '等待行动'))));
  return (
    <div
      className={`pt-seat ph-seat${active ? ' is-acting' : ''}${s.folded ? ' is-folded' : ''}${winner ? ' is-winner' : ''}${mine ? ' is-me' : ''}`}
      data-human={s.kind === 'human'}
      aria-label={name + (mine ? '，你' : '') + (s.folded ? '，已弃牌' : '')}
    >
      <Portrait seat={portrait} />
      <div className="ph-id">
        <div className="pt-seat-head">
          {v.button === i && (
            <span className="pt-role" title="按钮位">
              D
            </span>
          )}
          <b className="pt-name">
            {name}
            {mine ? '（你）' : ''}
          </b>
          {s.kind === 'ai' && (
            <span className="ph-style">AI · {STYLE_LABELS[s.style!]}</span>
          )}
        </div>
        <div className="pt-chips">
          <strong>{s.stack.toLocaleString()}</strong> 筹码{' '}
          {s.rebuys > 0 && <small className="ph-rebuy">补码 ×{s.rebuys}</small>}
        </div>
      </div>
      {!waiting && (mine || !s.folded) && (
        <div
          className="pt-cards ph-hole"
          aria-label={mine ? '你的两张底牌' : name + '的底牌'}
        >
          {s.cards === null ? (
            <>
              <PlayingCard hidden />
              <PlayingCard hidden />
            </>
          ) : (
            s.cards.map((c) => (
              <PlayingCard key={c} card={c} inHand={marked?.includes(c)} />
            ))
          )}
        </div>
      )}
      <div className="ph-status">
        <b>{status}</b>
        {s.label && winner && <span>{s.label}</span>}
        {!waiting && !v.result && s.bet > 0 && <span>已投 {s.bet}</span>}
        {mine && v.started && !v.result && (
          <small>
            <LockKeyhole size={12} />
            底牌仅你可见
          </small>
        )}
      </div>
    </div>
  );
}

function Table({
  v,
  clock,
  names,
  act,
  connected,
}: {
  v: HoldemOnlineView;
  clock: PlayClock | null;
  names: string[];
  connected: boolean;
  act: (a: Record<string, unknown>) => void;
}) {
  const left = useCountdown(v.deadline, clock);
  const order = v.seats.map((_, i) => i);
  const me = v.me ?? 0;
  const others =
    v.me === null ? order : [...order.slice(me + 1), ...order.slice(0, me)];
  const myTurn = !!v.legal;
  const live = connected && v.you !== null && left !== 0;
  const [highlight, show] = useState(false);
  const mine = v.me !== null && !v.seats[me].folded ? v.seats[me].cards : null;
  const combo =
    mine?.length === 2 && v.board.length >= 3
      ? bestFive([...v.board, ...mine])
      : null;
  const marked = highlight ? combo?.five : undefined;
  const actorName = (seat: number) =>
    seat === v.me ? '你' : seatName(v.seats[seat], names);
  const final = v.result?.winners.map(actorName).join('、');
  const latest = v.log.at(-1);
  const thinking = v.toAct !== null && v.seats[v.toAct].kind === 'ai';
  useTableDeadline(left, live && myTurn);
  useMoveCue(
    v.positionRevision,
    v.result
      ? v.result.winners.includes(me)
        ? 'win'
        : 'lose'
      : !latest
        ? 'deal'
        : myTurn
          ? 'turn'
          : latest.street !== v.street
            ? 'flip'
            : /跟注|加注|下注/.test(latest.text)
              ? 'chip'
              : 'pass',
  );
  const status = !v.started
    ? '等朋友入座'
    : !connected
      ? '正在恢复连接'
      : left === 0
        ? '等待服务器结算'
        : myTurn
          ? '轮到你'
          : v.toAct === null
            ? '发牌中'
            : actorName(v.toAct) + (thinking ? '正在思考' : '行动中');
  const focus = useRef<HTMLDivElement>(null);
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (
      !myTurn ||
      seen.current === v.positionRevision ||
      document.querySelector('dialog[open]')
    )
      return;
    seen.current = v.positionRevision;
    const deck = focus.current;
    if (deck && deck.getBoundingClientRect().bottom > window.innerHeight)
      deck.scrollIntoView({
        block: 'nearest',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
  }, [myTurn, v.positionRevision]);
  return (
    <div className="pt-felt ph-felt" data-turn={myTurn}>
      <div className="ph-others">
        {others.map((i) => (
          <Seat key={i} s={v.seats[i]} i={i} v={v} names={names} />
        ))}
      </div>
      <div className="pt-center ph-center">
        {v.started && (
          <>
            <div className="ph-midline">
              <span>
                {v.street ? STREETS[v.street] : ''} · 底池{' '}
                <strong className="ph-pot">{v.pot.toLocaleString()}</strong>
              </span>
              {combo && (
                <button
                  type="button"
                  aria-pressed={highlight}
                  onClick={() => show(!highlight)}
                >
                  <Layers size={15} />
                  {combo.rank.label} · {highlight ? '取消标记' : '看五张'}
                </button>
              )}
            </div>
            <div className="ph-board" aria-label="公共牌">
              {[0, 1, 2, 3, 4].map((k) =>
                v.board[k] === undefined ? (
                  <span key={k} className="poker-card-slot">
                    <Anchor size={15} />
                  </span>
                ) : (
                  <PlayingCard
                    key={v.hand + '-' + v.board[k]}
                    card={v.board[k]}
                    inHand={marked?.includes(v.board[k])}
                  />
                ),
              )}
            </div>
          </>
        )}
        {v.result ? (
          <div className="pt-outcome" aria-live="polite">
            <strong>
              {final}
              {v.result.winners.length > 1 ? ' 分别赢得底池' : ' 赢下底池'}
            </strong>
            <span>{v.result.reason === 'fold' ? '其他人弃牌' : '摊牌'}</span>
            <button
              type="button"
              className="kit-primary"
              data-shortcut="n"
              disabled={!live || v.you === null || v.ready[v.you]}
              onClick={() => act({ type: 'next' })}
            >
              {v.you !== null && v.ready[v.you] ? '已准备' : '下一手'}
              {left !== null ? '（' + left + 's）' : ''}
            </button>
          </div>
        ) : (
          <>
            <div className="pt-clockline">
              <output>{status}</output>
              {!thinking && <TableTimer left={left} />}
            </div>
            {v.log.length > 0 && (
              <small className="pt-log">
                {v.log
                  .slice(-3)
                  .map((line) => actorName(line.seat) + ' ' + line.text)
                  .join(' · ')}
              </small>
            )}
          </>
        )}
      </div>
      {v.me !== null && (
        <Seat s={v.seats[me]} i={me} v={v} names={names} marked={marked} />
      )}
      {v.started && !v.result && (
        <div ref={focus} className="ph-dock">
          <Actions
            key={v.positionRevision + '-' + live}
            v={v}
            act={act}
            live={live}
            left={left}
          />
        </div>
      )}
      {v.started && !v.result && (
        <div className="pt-footnote">
          每步 30 秒。掉线或查看说明时继续计时，超时自动过牌或弃牌。
        </div>
      )}
    </div>
  );
}

function Actions({
  v,
  act,
  live,
  left,
}: {
  v: HoldemOnlineView;
  act: (a: Record<string, unknown>) => void;
  live: boolean;
  left: number | null;
}) {
  const l = live ? v.legal : null;
  const [to, setTo] = useState<number | null>(null);
  const [pending, confirm] = useState<{
    choice: PokerAction;
    cost: number;
  } | null>(null);
  const paid = v.me === null ? 0 : v.seats[v.me].bet;
  const raiseTo = l ? Math.min(l.maxTo, Math.max(l.minTo, to ?? l.minTo)) : 0;
  const preview = l?.canRaise
    ? wagerPreview(l, paid, { type: 'raise', to: raiseTo })
    : null;
  const send = (a: PokerAction, accepted = false) => {
    if (!l) return;
    const { cost, allIn } = wagerPreview(l, paid, a);
    if (allIn && !accepted) {
      confirm({ choice: a, cost });
      return;
    }
    confirm(null);
    setTo(null);
    act({ ...a });
  };
  return (
    <div className="ph-actions" role="toolbar" aria-label="行动">
      <div className="kit-row pt-actions">
        <button
          type="button"
          data-shortcut="f"
          disabled={!l}
          onClick={() => send({ type: 'fold' })}
        >
          弃牌
        </button>
        <button
          type="button"
          data-shortcut="c"
          disabled={!l}
          onClick={() =>
            send(l?.canCheck ? { type: 'check' } : { type: 'call' })
          }
        >
          {l && !l.canCheck ? '跟注 ' + l.call : '过牌'}
        </button>
        <button
          type="button"
          className="kit-primary"
          data-shortcut="r"
          disabled={!l?.canRaise}
          onClick={() => send({ type: 'raise', to: raiseTo })}
        >
          {preview?.allIn
            ? '全下至'
            : paid === 0 && !l?.call
              ? '下注'
              : '加注到'}{' '}
          {l?.canRaise ? raiseTo : ''}
        </button>
      </div>
      {l?.canRaise && preview ? (
        <div className="ph-sizer">
          <label>
            本轮总额
            <input
              type="range"
              min={Math.min(l.minTo, l.maxTo)}
              max={l.maxTo}
              step={1}
              value={raiseTo}
              aria-label="加注额"
              onChange={(e) => setTo(Number(e.target.value))}
            />
            <b>{raiseTo}</b>
          </label>
          <div>
            <button type="button" onClick={() => setTo(l.minTo)}>
              最小
            </button>
            <button
              type="button"
              onClick={() => setTo(potRaiseTo(l, paid, 0.5))}
            >
              ½ 池
            </button>
            <button type="button" onClick={() => setTo(potRaiseTo(l, paid, 1))}>
              1 池
            </button>
            <button type="button" onClick={() => setTo(l.maxTo)}>
              全下
            </button>
          </div>
          <output>
            本轮已投 {paid} · 需再投 <b>{preview.cost}</b> · 余{' '}
            <b>{preview.left}</b>
          </output>
        </div>
      ) : l && !l.canCheck ? (
        <output>
          跟注需再投 {l.call} · 余 {l.maxTo - paid - l.call}
        </output>
      ) : null}
      {pending && (
        <WagerCheck
          call={pending.choice.type === 'call'}
          cost={pending.cost}
          seconds={left}
          confirm={() => send(pending.choice, true)}
          cancel={() => confirm(null)}
        />
      )}
    </div>
  );
}
