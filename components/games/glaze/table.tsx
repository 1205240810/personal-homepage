'use client';

import { useRef, useState, type ReactNode } from 'react';
import {
  COLORS,
  FLOOR,
  lineAccepts,
  wallCol,
  wallColor,
  type Board,
  type Color,
  type GlazeView,
  type Move,
  type Side,
} from '@/lib/games/glaze';
import { layOut, type Batch } from '@/lib/games/glaze-studies';
import { useCue, useMoveCue } from '../atlas/sound';
import './glaze.css';

// 五色釉砖各有一种原创纹样：天青卷云、霁红梅花、鹅黄方胜、墨玉回纹、月白水波。
const MOTIFS = [
  <path
    key={0}
    d="M4 12a3 3 0 0 1 3-3 4 4 0 0 1 7.5 1A2.5 2.5 0 0 1 16 15H6a2 2 0 0 1-2-3zm4 0a1.5 1.5 0 0 1 2.5-1"
  />,
  <g key={1}>
    <circle cx="10" cy="5.6" r="2.6" />
    <circle cx="14.2" cy="8.7" r="2.6" />
    <circle cx="12.6" cy="13.6" r="2.6" />
    <circle cx="7.4" cy="13.6" r="2.6" />
    <circle cx="5.8" cy="8.7" r="2.6" />
    <circle cx="10" cy="10" r="1.6" className="gz-m-core" />
  </g>,
  <path
    key={2}
    d="M10 2l4 4-4 4-4-4zM10 10l4 4-4 4-4-4zM6 6l4 4-4 4-4-4zM14 6l4 4-4 4-4-4z"
  />,
  <path
    key={3}
    d="M3 3h14v14H5V5h10v10H7V7h6v6H9V9h2"
    fill="none"
    strokeWidth="1.2"
  />,
  <path
    key={4}
    d="M2 8c2-2 4-2 6 0s4 2 6 0 4-2 4 0M2 12c2-2 4-2 6 0s4 2 6 0 4-2 4 0M2 16c2-2 4-2 6 0s4 2 6 0 4-2 4 0"
    fill="none"
    strokeWidth="1"
  />,
];

export function Tile({
  c,
  ghost,
  className = '',
}: {
  c: Color | 'first';
  ghost?: boolean;
  className?: string;
}) {
  if (c === 'first')
    return (
      <span className={`gz-tile is-first ${className}`}>
        <span className="sr-only">开窑</span>令
      </span>
    );
  return (
    <span className={`gz-tile c${c}${ghost ? ' is-ghost' : ''} ${className}`}>
      <svg viewBox="0 0 20 20" aria-hidden={ghost || undefined}>
        <title>{COLORS[c].name}</title>
        {MOTIFS[c]}
      </svg>
    </span>
  );
}

export function BoardView({
  b,
  name,
  me,
  batch,
  onLine,
  placed,
  small,
}: {
  b: Board;
  name: ReactNode;
  me?: boolean;
  batch?: Batch | null;
  onLine?: (line: number) => void;
  placed?: number[][];
  small?: boolean;
}) {
  const pick = batch?.color;
  const floorDrop = batch && layOut(b, batch, -1);
  const fresh = new Set((placed ?? []).map(([r, c]) => r * 5 + c));
  return (
    <section
      className={`gz-board${small ? ' is-small' : ''}${me ? ' is-me' : ''}`}
      aria-label={`${typeof name === 'string' ? name : ''}的工坊`}
    >
      <header>
        <strong>{name}</strong>
        <span key={b.score} className="gz-score">
          {b.score} 分
        </span>
      </header>
      <div className="gz-key">
        <span>料架</span>
        <span>照壁</span>
      </div>
      <div className="gz-work">
        <div className="gz-lines">
          {b.lines.map((l, r) => {
            const preview = batch && layOut(b, batch, r);
            const ok = !!(preview && onLine);
            const remaining = r + 1 - l.n;
            const tips = preview
              ? preview.broken
                ? '碎 ' + preview.broken
                : preview.missing
                  ? '差 ' + preview.missing
                  : '正好'
              : remaining === 0
                ? '已满'
                : l.color !== null
                  ? COLORS[l.color].name
                  : batch
                    ? '已有'
                    : '';
            const text = preview
              ? '放 ' +
                preview.put +
                ' 块，' +
                (preview.missing ? '还差 ' + preview.missing + ' 块' : '满层') +
                '，碎 ' +
                preview.broken +
                ' 块，新增扣分 ' +
                -preview.extra
              : '';
            return (
              <button
                key={r}
                type="button"
                className={`gz-line${ok ? ' can-drop' : ''}`}
                disabled={!ok}
                aria-label={`料架第 ${r + 1} 层，${l.n}/${r + 1}${l.color !== null ? ` ${COLORS[l.color].name}` : ''}${ok ? '：放这里，' + tips + '，' + text : ''}`}
                title={text || tips || undefined}
                onClick={() => ok && onLine!(r)}
              >
                {!small && (
                  <span
                    className="gz-forecast"
                    data-break={!!preview?.broken}
                    aria-hidden="true"
                  >
                    {tips || r + 1}
                  </span>
                )}
                {Array.from({ length: r + 1 }, (_, k) =>
                  k < l.n && l.color !== null ? (
                    <Tile key={k} c={l.color} />
                  ) : (
                    <span
                      key={k}
                      className={
                        'gz-slot' +
                        (preview && k - l.n < preview.put
                          ? ' is-plan c' + pick
                          : '')
                      }
                    />
                  ),
                )}
              </button>
            );
          })}
        </div>
        <section className="gz-wall" aria-label="照壁">
          {b.wall.map((row, r) =>
            row.map((on, c) => (
              <span
                key={`${r}${c}`}
                className={
                  'gz-cell' +
                  (pick != null &&
                  wallCol(r, pick) === c &&
                  lineAccepts(b, r, pick)
                    ? ' is-destination'
                    : '')
                }
              >
                <Tile
                  c={wallColor(r, c)}
                  ghost={!on}
                  className={fresh.has(r * 5 + c) ? 'is-fresh' : ''}
                />
              </span>
            )),
          )}
        </section>
      </div>
      <button
        title={
          floorDrop ? '直接弃掉，本手新增扣分 ' + -floorDrop.extra : undefined
        }
        type="button"
        className={`gz-floor${pick != null && onLine ? ' can-drop' : ''}`}
        disabled={pick == null || !onLine}
        onClick={() => onLine?.(-1)}
        aria-label={
          floorDrop && onLine
            ? `全弃 ${floorDrop.extra || '±0'} 分，碎瓷区已有 ${b.floor.length} 块`
            : `碎瓷区已有 ${b.floor.length} 块`
        }
      >
        {!small && (
          <span className="gz-shards">
            {floorDrop ? '全弃 ' + (floorDrop.extra || '±0') : '碎瓷'}
          </span>
        )}
        {FLOOR.map((p, k) => (
          <span key={k} className="gz-floor-slot">
            {b.floor[k] !== undefined ? <Tile c={b.floor[k]} /> : null}
            <i aria-hidden="true" data-penalty={p} />
          </span>
        ))}
      </button>
      {b.floor.slice(FLOOR.length).includes('first') && (
        <p className="kit-help gz-held-first">
          持有 <Tile c="first" />
          ：下轮先手（碎瓷扣分已封顶）
        </p>
      )}
    </section>
  );
}

/** 琉璃坊牌桌：先点窑口或案台上的一块釉砖（选中同色全部），再点自己料架的一层或碎瓷区。 */
export function GlazeTable({
  v,
  positionKey,
  disabled,
  names,
  onMove,
  status,
  footer,
}: {
  v: GlazeView;
  positionKey?: unknown;
  disabled?: boolean;
  names: [string, string];
  onMove: (m: Move) => boolean | void;
  status?: ReactNode;
  footer?: ReactNode;
}) {
  const me = (v.you ?? 0) as Side;
  const opp = (1 - me) as Side;
  const live = !disabled && v.phase === 'play' && v.toPlay === me;
  const position = positionKey ?? v;
  type Pick = { src: number; color: Color } | null;
  const [draft, setDraft] = useState({
    position,
    live,
    generation: 0,
    pick: null as Pick,
  });
  let current = draft;
  if (draft.position !== position || draft.live !== live) {
    current = { position, live, generation: draft.generation + 1, pick: null };
    setDraft(current);
  }
  const submitted = useRef<number | null>(null);
  const sel = live ? current.pick : null;
  const cue = useCue();
  useMoveCue(
    v.round + '/' + v.toPlay + '/' + v.phase,
    v.phase === 'over'
      ? 'place'
      : v.lastRound && v.factories.every((f) => f.length === 4)
        ? 'connect'
        : v.last?.move.line === -1
          ? 'erase'
          : 'place',
  );
  const batch: Batch | null = sel
    ? {
        color: sel.color,
        count: (sel.src === -1 ? v.center : v.factories[sel.src]).filter(
          (c) => c === sel.color,
        ).length,
        first: sel.src === -1 && v.firstInCenter,
      }
    : null;
  const choose = (src: number, color: Color) => {
    if (!live || submitted.current === current.generation) return;
    cue(sel?.src === src && sel.color === color ? 'erase' : 'lift', color);
    setDraft({
      ...current,
      pick:
        sel && sel.src === src && sel.color === color ? null : { src, color },
    });
  };
  const place = (line: number) => {
    if (!live || !sel || submitted.current === current.generation) return;
    submitted.current = current.generation;
    setDraft({ ...current, pick: null });
    if (onMove({ src: sel.src, color: sel.color, line }) === false)
      submitted.current = null;
  };
  const lastOpp = v.last?.side === opp ? v.last.move : null;
  const tileBtn = (src: number, c: Color, k: number, n: number) => (
    <button
      key={k}
      type="button"
      className={`gz-pick${sel && sel.src === src && sel.color === c ? ' is-selected' : ''}`}
      disabled={!live}
      aria-pressed={sel?.src === src && sel.color === c}
      aria-label={`${src === -1 ? '案台' : `第 ${src + 1} 窑`}的${COLORS[c].name}，共 ${n} 块`}
      onClick={() => choose(src, c)}
    >
      <Tile c={c} />
      {src === -1 && n > 1 && <b aria-hidden="true">×{n}</b>}
    </button>
  );
  return (
    <div className="gz-table">
      <div className="gz-scape" aria-hidden="true" />
      <BoardView
        b={v.boards[opp]}
        name={names[opp]}
        small
        placed={v.lastRound?.placed[opp]}
      />
      <div className="gz-market">
        <div className="gz-kilns">
          {v.factories.map((f, i) => (
            <div
              key={i}
              className={`gz-kiln${lastOpp && lastOpp.src === i ? ' was-taken' : ''}`}
              aria-label={`第 ${i + 1} 窑`}
              data-number={i + 1}
            >
              {f.map((c, k) =>
                tileBtn(i, c, k, f.filter((x) => x === c).length),
              )}
            </div>
          ))}
        </div>
        <div className="gz-center" aria-label="案台">
          <b>案台</b>
          {v.firstInCenter && <Tile c="first" />}
          {[...new Set(v.center)].map((c) =>
            tileBtn(-1, c, c, v.center.filter((x) => x === c).length),
          )}
          {!v.center.length && !v.firstInCenter && (
            <span className="kit-help">案台空了</span>
          )}
        </div>
        <p className="gz-meta">
          第 {v.round} 轮 · 袋中 {v.bagCount} 块 · 令牌到手，下轮先行
        </p>
      </div>
      {batch && sel ? (
        <div aria-live="polite" className="gz-status is-pick">
          <Tile c={batch.color} />{' '}
          <span>
            {COLORS[batch.color].name} × {batch.count}　
            {batch.first
              ? '连令牌一起拿，令牌占一格碎瓷。'
              : '选一层料架，余砖进碎瓷。'}
          </span>
          <button type="button" onClick={() => choose(sel.src, sel.color)}>
            取消
          </button>
        </div>
      ) : (
        status && (
          <p className="gz-status" aria-live="polite">
            {status}
          </p>
        )
      )}
      <BoardView
        b={v.boards[me]}
        name={names[me]}
        me
        batch={batch}
        onLine={live ? place : undefined}
        placed={v.lastRound?.placed[me]}
      />
      {footer && <div className="gz-foot">{footer}</div>}
    </div>
  );
}
