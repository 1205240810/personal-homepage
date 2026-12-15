'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import {
  A,
  N,
  moveName,
  wallFits,
  withWall,
  cellName,
  pawnMoves,
  wallLegal,
  type Move,
  type Orient,
  type QuoridorState,
  type Side,
} from '@/lib/games/quoridor';
import { Route } from 'lucide-react';
import { pathLengths } from '@/lib/games/quoridor-passes';
import { MountainPawn, RidgePaths } from './atlas/ridge';
import { useCue, useMoveCue } from './atlas/sound';
import { useBoardViewport } from './kit';
import './quoridor.css';

const G = 0.28; // groove width relative to a cell
const U = 100 / (N + (N - 1) * G);
const pos = (i: number) => i * (1 + G) * U;

export type BoardMode = 'move' | Orient;

/** 步步为营棋盘：走子模式高亮可达格；放墙模式点交叉点预览，再点一次落墙。 */
export function QuoridorBoard({
  state,
  mode,
  disabled,
  onMove,
  hint,
  you,
  label = '步步为营棋盘',
}: {
  state: QuoridorState;
  mode: BoardMode;
  disabled?: boolean;
  onMove: (m: Move) => void;
  hint?: Move | null;
  you?: Side | null;
  label?: string;
}) {
  const ref = useRef<HTMLFieldSetElement>(null);
  useBoardViewport(ref);
  const live = !disabled && state.winner === null;
  const [draft, setDraft] = useState<{
    state: QuoridorState;
    mode: BoardMode;
    live: boolean;
    ghost: { x: number; y: number } | null;
  }>(() => ({ state, mode, live, ghost: null }));
  const pointerType = useRef('');
  // Invalidate a preview on every position/mode/connection transition, including
  // disconnect → reconnect to the same board. Keep the board DOM for motion.
  if (draft.state !== state || draft.mode !== mode || draft.live !== live)
    setDraft({ state, mode, live, ghost: null });
  const ghost =
    draft.state === state && draft.mode === mode && draft.live === live
      ? draft.ghost
      : null;
  const setGhost = (ghost: { x: number; y: number } | null) =>
    setDraft({ state, mode, live, ghost });
  const targets =
    live && mode === 'move' ? new Set(pawnMoves(state)) : new Set<number>();
  const last = state.history[state.history.length - 1];
  const cue = useCue();
  const [trails, show] = useState(false);
  const [cursor, aim] = useState(27);
  useMoveCue(
    state.history.length,
    last?.t === 'w' ? 'block' : last ? 'move' : 'reset',
  );
  const draftMove =
    ghost && mode !== 'move'
      ? { t: 'w' as const, o: mode, x: ghost.x, y: ghost.y }
      : null;
  const valid =
    draftMove && wallLegal(state, draftMove.o, draftMove.x, draftMove.y);
  const conflict =
    draftMove && !wallFits(state, draftMove.o, draftMove.x, draftMove.y);
  const tentative = valid
    ? { ...state, ...withWall(state, draftMove.o, draftMove.x, draftMove.y) }
    : state;
  const distance = pathLengths(state);
  const after = pathLengths(tentative);
  const difference = (p: Side) =>
    after[p] === distance[p] ? distance[p] : distance[p] + ' → ' + after[p];
  function moveFocus(e: KeyboardEvent<HTMLButtonElement>, k: number) {
    pointerType.current = '';
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'Escape') {
      setGhost(null);
      return;
    }
    const d: Record<string, number> = {
      ArrowUp: -A,
      ArrowDown: A,
      ArrowLeft: k % A ? -1 : 0,
      ArrowRight: k % A === A - 1 ? 0 : 1,
    };
    if (!(e.key in d)) return;
    e.preventDefault();
    const next = k + d[e.key];
    if (next < 0 || next >= A * A) return;
    ref.current
      ?.querySelector<HTMLButtonElement>('[data-anchor="' + next + '"]')
      ?.focus();
  }
  const walls: { o: Orient; x: number; y: number; k: string }[] = [];
  for (let k = 0; k < A * A; k++) {
    if (state.h[k])
      walls.push({ o: 'h', x: k % A, y: Math.floor(k / A), k: `h${k}` });
    if (state.v[k])
      walls.push({ o: 'v', x: k % A, y: Math.floor(k / A), k: `v${k}` });
  }
  const wallStyle = (o: Orient, x: number, y: number) =>
    o === 'h'
      ? {
          left: `${pos(x)}%`,
          top: `${pos(y + 1) - G * U}%`,
          width: `${(2 + G) * U}%`,
          height: `${G * U}%`,
        }
      : {
          left: `${pos(x + 1) - G * U}%`,
          top: `${pos(y)}%`,
          width: `${G * U}%`,
          height: `${(2 + G) * U}%`,
        };
  const isLast = (o: Orient, x: number, y: number) =>
    last?.t === 'w' && last.o === o && last.x === x && last.y === y;
  return (
    <div className="qd-scene">
      <div className="qd-readout">
        <button
          type="button"
          aria-pressed={trails}
          onClick={() => {
            show(!trails);
            cue('tick');
          }}
        >
          <Route size={16} aria-hidden="true" />
          路线
        </button>
        <span>到岸格数</span>
        <b className="p0">朱 {difference(0)}</b>
        <b className="p1">黛 {difference(1)}</b>
      </div>
      <div className="qd-ledge">
        <fieldset
          ref={ref}
          className={`qd-board is-${mode}${live ? '' : ' is-idle'}`}
          aria-label={`${label}。${mode === 'move' ? '点高亮的格子走棋' : '点交叉点预览墙，再点一次放下'}`}
        >
          {(trails || valid) && (
            <RidgePaths state={tentative} size={U} step={pos(1)} />
          )}
          {Array.from({ length: N * N }, (_, i) => {
            const x = i % N;
            const y = Math.floor(i / N);
            const goal =
              y === 0 ? ' is-goal-0' : y === N - 1 ? ' is-goal-1' : '';
            const target = targets.has(i);
            const hinted = hint?.t === 'm' && hint.to === i;
            return (
              <button
                key={i}
                type="button"
                data-cell={cellName(i)}
                className={`qd-cell${goal}${target ? ' is-target' : ''}${hinted ? ' is-hint' : ''}`}
                style={{
                  left: `${pos(x)}%`,
                  top: `${pos(y)}%`,
                  width: `${U}%`,
                  height: `${U}%`,
                }}
                tabIndex={target ? 0 : -1}
                aria-disabled={!target || undefined}
                aria-label={`${cellName(i)}${state.pawns[0] === i ? ' 朱方棋子' : state.pawns[1] === i ? ' 黛方棋子' : ''}${target ? ' 可走' : ''}`}
                onClick={() => target && onMove({ t: 'm', to: i })}
              >
                {target && <i className="qd-spot" aria-hidden="true" />}
              </button>
            );
          })}
          {walls.map(({ o, x, y, k }) => (
            <i
              key={k}
              className={`qd-wall is-${o}${isLast(o, x, y) ? ' is-last' : ''}`}
              style={wallStyle(o, x, y)}
            />
          ))}
          {hint?.t === 'w' && (
            <i
              className="qd-wall is-hint"
              style={wallStyle(hint.o, hint.x, hint.y)}
            />
          )}
          {([0, 1] as Side[]).map((p) => {
            const i = state.pawns[p];
            return (
              <span
                key={p}
                className={`qd-pawn p${p}${state.toPlay === p && state.winner === null ? ' is-turn' : ''}${you === p ? ' is-you' : ''}`}
                style={{
                  left: `${pos(i % N)}%`,
                  top: `${pos(Math.floor(i / N))}%`,
                  width: `${U}%`,
                  height: `${U}%`,
                }}
                aria-hidden="true"
              >
                <MountainPawn key={i} side={p} />
              </span>
            );
          })}
          {live && mode !== 'move' && state.left[state.toPlay] > 0 && (
            <>
              {ghost && (
                <i
                  className={`qd-wall is-ghost${wallLegal(state, mode, ghost.x, ghost.y) ? '' : ' is-bad'}`}
                  style={wallStyle(mode, ghost.x, ghost.y)}
                />
              )}
              {Array.from({ length: A * A }, (_, k) => {
                const x = k % A;
                const y = Math.floor(k / A);
                const c = pos(x + 1) - (G * U) / 2;
                const r = pos(y + 1) - (G * U) / 2;
                const s = (1 + G) * U;
                const ok = wallLegal(state, mode, x, y);
                return (
                  <button
                    key={k}
                    type="button"
                    className="qd-anchor"
                    data-anchor={k}
                    tabIndex={cursor === k ? 0 : -1}
                    style={{
                      left: `${c - s / 2}%`,
                      top: `${r - s / 2}%`,
                      width: `${s}%`,
                      height: `${s}%`,
                    }}
                    aria-label={`${mode === 'h' ? '横' : '竖'}墙 ${'abcdefgh'[x]}${N - 1 - y}${ok ? '' : ' 不可放'}`}
                    aria-disabled={!ok || undefined}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setGhost({ x, y });
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType === 'mouse') setGhost(null);
                    }}
                    onPointerDown={(e) => {
                      pointerType.current = e.pointerType;
                    }}
                    onKeyDown={(e) => moveFocus(e, k)}
                    onFocus={() => {
                      aim(k);
                      // A touch focus precedes click: it must not count as tap one.
                      if (
                        pointerType.current !== 'touch' &&
                        pointerType.current !== 'pen'
                      )
                        setGhost({ x, y });
                    }}
                    onClick={() => {
                      if (!ok) {
                        cue('erase');
                        return setGhost({ x, y });
                      }
                      // Touch: first tap previews, second tap places.
                      if (ghost?.x === x && ghost.y === y) {
                        setGhost(null);
                        onMove({ t: 'w', o: mode, x, y });
                      } else {
                        cue('select');
                        setGhost({ x, y });
                      }
                    }}
                  />
                );
              })}
            </>
          )}
        </fieldset>
      </div>
      <div className="qd-path-note">
        {draftMove ? (
          <output data-bad={!valid}>
            {moveName(draftMove)} ·{' '}
            {valid
              ? '再点此处放下，或移到其他交叉点。'
              : conflict
                ? '墙不能重叠或交叉。'
                : '会堵住去路，请给双方各留一条通道。'}
          </output>
        ) : trails ? (
          '虚线是双方各一条最短路线。到岸格数只计算墙，不考虑跳子。'
        ) : mode === 'move' ? (
          last ? (
            '刚才走了 ' + moveName(last) + '。到岸格数不考虑跳子。'
          ) : (
            '朱向上，黛向下。到岸格数不考虑跳子。'
          )
        ) : (
          '触屏点一次预览，再点一次放下。方向键选点，回车放墙。'
        )}
      </div>
    </div>
  );
}
