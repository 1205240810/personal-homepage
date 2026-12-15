'use client';

import { Hand, Layers, LockKeyhole, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import '@/components/games/kit.css';
import { countdownSeconds, type PlayClock } from '@/lib/multiplayer/clock';
import type { Card, DuelView } from '@/lib/multiplayer/blackjack-duel';
import { Lobby } from './lobby';
import { useRoom } from './use-room';
import { useCue, useMoveCue } from '@/components/games/atlas/sound';
import './table.css';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = [
  '',
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

export function PlayingCard({ c }: { c: Card | null }) {
  if (!c)
    return (
      <span className="pc pc-back">
        <span className="kit-sr">暗牌</span>
        <span aria-hidden="true" />
      </span>
    );
  const red = c.s === 1 || c.s === 2;
  return (
    <span className={`pc${red ? ' is-red' : ''}`} data-rank={RANKS[c.r]}>
      <span className="kit-sr">
        {['黑桃', '红桃', '方块', '梅花'][c.s]} {RANKS[c.r]}
      </span>
      <b aria-hidden="true">
        {RANKS[c.r]}
        <small>{SUITS[c.s]}</small>
      </b>
      {c.r >= 11 ? (
        <span className="pc-figure" aria-hidden="true" />
      ) : (
        <i aria-hidden="true">{SUITS[c.s]}</i>
      )}
    </span>
  );
}

export function useCountdown(deadline: number | null, clock: PlayClock | null) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (deadline === null || clock === null) return;
    const id = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(id);
  }, [deadline, clock]);
  return countdownSeconds(deadline, clock, now);
}

/** Warn on the player's last seconds without a fresh sound on every render. */
export function useTableDeadline(left: number | null, active: boolean) {
  const remaining = active && left !== null && left > 0 && left <= 5 ? left : 0;
  const cue = useCue();
  const prev = useRef(0);
  useEffect(() => {
    if (remaining > 0 && remaining !== prev.current) cue('tick', 5 - remaining);
    prev.current = remaining;
  }, [remaining, cue]);
}
export function TableTimer({ left }: { left: number | null }) {
  if (left === null) return null;
  return (
    <span
      className="pt-time"
      data-urgent={left <= 5}
      aria-label={'剩余 ' + left + ' 秒'}
    >
      <svg viewBox="0 0 28 28" aria-hidden="true">
        <circle
          cx="14"
          cy="14"
          r="11"
          fill="none"
          stroke="currentColor"
          strokeOpacity=".24"
          strokeWidth="3"
        />
        <circle
          cx="14"
          cy="14"
          r="11"
          fill="none"
          pathLength="30"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={Math.min(30, left) + ' 30'}
          transform="rotate(-90 14 14)"
        />
      </svg>
      <span className="pt-timer kit-mono">{left}s</span>
    </span>
  );
}
function totalLabel(cards: (Card | null)[], points: number | null) {
  if (points === null) return '暗牌未公开';
  if (points > 21) return points + ' 点 · 爆牌';
  if (points === 21 && cards.length === 2) return '天然 21 点';
  const minimum = cards.reduce((sum, c) => sum + Math.min(c?.r ?? 0, 10), 0);
  return (minimum < points ? '软 ' : '') + points + ' 点';
}

export function BlackjackOnline({
  fromExplore = false,
}: {
  fromExplore?: boolean;
}) {
  const [snap, client] = useRoom<DuelView>('blackjack-duel');
  const stake = useRef<HTMLSelectElement>(null);
  const v = snap.view;
  return (
    <div className="kit play-table-page pt-observatory">
      <header className="kit-head">
        <div>
          <p className="kit-kicker">
            BLACKJACK · 单挑{v ? ` · 底注 ${v.stake} · 第 ${v.round} 局` : ''}
          </p>
          <h2 className="kit-sr">21 点单挑</h2>
        </div>
        <a
          className="play-back"
          href={`/games/blackjack${fromExplore ? '?from=explore' : ''}`}
        >
          返回单机
        </a>
      </header>
      <Lobby
        snap={snap}
        client={client}
        game="blackjack-duel"
        createLabel="开一张单挑桌"
        options={{
          node: (
            <label>
              底注（每人起始 1000 筹码）
              <select ref={stake} defaultValue="20" aria-label="底注">
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </select>
            </label>
          ),
          value: () => ({ stake: Number(stake.current?.value ?? 20) }),
        }}
      >
        {v && (
          <Table
            v={v}
            connected={snap.status === 'open'}
            clock={snap.clock}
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

function Table({
  v,
  connected,
  clock,
  names,
  act,
}: {
  v: DuelView;
  connected: boolean;
  clock: PlayClock | null;
  names: string[];
  act: (a: Record<string, unknown>) => void;
}) {
  const me = v.you ?? 0;
  const opp = me === 0 ? 1 : 0;
  const left = useCountdown(v.deadline, clock);
  const myTurn =
    (v.phase === 'player' && v.banker !== me) ||
    (v.phase === 'banker' && v.banker === me);
  const live = connected && v.you !== null && left !== 0;
  const mult = v.doubled.reduce((m, d) => (d ? m * 2 : m), 1);
  const stake = v.stake * mult;
  const latest = v.log.at(-1);
  useTableDeadline(left, myTurn && live);
  useMoveCue(
    v.positionRevision,
    v.result
      ? v.result.winner === null
        ? 'pass'
        : v.result.winner === me
          ? 'win'
          : 'lose'
      : !latest
        ? 'deal'
        : latest.endsWith('加倍')
          ? 'chip'
          : latest.endsWith('要牌')
            ? 'flip'
            : myTurn
              ? 'turn'
              : 'pass',
  );
  const role = (s: number) => (s === v.banker ? '庄' : '闲');
  const seatBox = (s: number, mine: boolean) => (
    <div
      data-mine={mine}
      className={`pt-seat${(v.phase === 'player' && v.banker !== s) || (v.phase === 'banker' && v.banker === s) ? ' is-acting' : ''}`}
    >
      <div className="pt-seat-head">
        <span
          className="pt-avatar"
          aria-hidden="true"
          data-banker={s === v.banker}
        />
        <span className="pt-role">{role(s)}</span>
        <span className="pt-name">
          {names[s] || `玩家 ${s + 1}`}
          {mine && '（你）'}
        </span>
        <span className="pt-chips">
          <strong>{v.chips[s]}</strong> 筹码
        </span>
        {v.doubled[s] && <span className="pt-tag">加倍</span>}
      </div>
      <div className="pt-cards">
        {v.hands[s].map((c, i) => (
          <span className="pt-dealt" key={v.round + '-' + i}>
            <PlayingCard c={c} />
            {i === 0 && mine && !v.result && (
              <span className="pt-lock">
                <span className="kit-sr">仅自己可见</span>
                <LockKeyhole size={11} aria-hidden="true" />
              </span>
            )}
          </span>
        ))}
      </div>
      <p className="pt-total">
        {v.hands[s].length > 0 && (
          <strong>{totalLabel(v.hands[s], v.totals[s])}</strong>
        )}
        {mine && v.started && !v.result && <span>第一张只有你能看到</span>}
      </p>
    </div>
  );
  return (
    <div className="pt-felt pt-night" data-turn={myTurn}>
      <div className="pt-night-head">
        <span>
          {v.started ? (
            <>
              第 {v.round} 局 · 你是{role(me)}家
            </>
          ) : (
            '双人牌桌'
          )}
        </span>
        <span>
          底注 {v.stake} × {mult} <b>{stake} 筹码</b>
        </span>
      </div>
      {seatBox(opp, false)}
      <div className="pt-center">
        {!v.started ? (
          <span>等待对手入座…</span>
        ) : v.result ? (
          <Outcome v={v} me={me} act={act} connected={live} />
        ) : (
          <div className="pt-clockline">
            <output>
              {!connected
                ? '正在恢复连接'
                : left === 0
                  ? '等待服务器结算行动'
                  : myTurn
                    ? '轮到你'
                    : `等${role(opp)}家行动`}
            </output>
            <TableTimer left={left} />
          </div>
        )}
        {v.log.length > 0 && (
          <small className="pt-log">{v.log.slice(-3).join(' · ')}</small>
        )}
      </div>
      {seatBox(me, true)}
      {!v.result && v.started && (
        <>
          <div className="kit-row pt-actions" role="toolbar" aria-label="行动">
            <button
              type="button"
              className="kit-primary"
              data-shortcut="h"
              disabled={!live || !myTurn}
              onClick={() => act({ type: 'hit' })}
            >
              <span>
                <Plus size={15} aria-hidden="true" /> 要牌
              </span>
              <small>再拿一张</small>
            </button>
            <button
              type="button"
              data-shortcut="s"
              disabled={!live || !myTurn}
              onClick={() => act({ type: 'stand' })}
            >
              <span>
                <Hand size={15} aria-hidden="true" /> 停牌
              </span>
              <small>保留点数</small>
            </button>
            <button
              type="button"
              data-shortcut="d"
              disabled={!live || !v.canDouble}
              onClick={() => act({ type: 'double' })}
            >
              <span>
                <Layers size={15} aria-hidden="true" /> 加倍
              </span>
              <small>{v.canDouble ? '变为 ' + stake * 2 : '起手两张'}</small>
            </button>
          </div>
          <small className="pt-footnote">
            {v.canDouble
              ? '加倍只补一张，双方都加倍按四倍底注结算。'
              : '闲家先行，庄家后行。'}{' '}
            每步 30 秒，超时自动停牌。
          </small>
        </>
      )}
    </div>
  );
}

function Outcome({
  v,
  connected,
  me,
  act,
}: {
  v: DuelView;
  connected: boolean;
  me: number;
  act: (a: Record<string, unknown>) => void;
}) {
  const r = v.result;
  if (!r) return null;
  const over = v.phase === 'over';
  const title =
    r.winner === null
      ? '平局'
      : r.winner === me
        ? `你赢 ${r.delta[me]}`
        : `你输 ${-r.delta[me]}`;
  return (
    <div
      aria-live="polite"
      className={`pt-outcome ${r.winner === me ? 'kit-ok' : r.winner === null ? '' : 'kit-bad'}`}
    >
      <strong>
        {over
          ? v.chips[me] > v.chips[me === 0 ? 1 : 0]
            ? '比赛胜利'
            : '比赛结束'
          : title}
      </strong>
      <span>{r.why}</span>
      <button
        type="button"
        className="kit-primary"
        data-shortcut="n"
        disabled={!connected || v.ready[me]}
        onClick={() => act({ type: over ? 'rematch' : 'next' })}
      >
        {v.ready[me] ? '等对方…' : over ? '再比一场' : '下一局（交换庄闲）'}
      </button>
      {v.ready[me === 0 ? 1 : 0] && !v.ready[me] && <span>对方已准备</span>}
    </div>
  );
}
