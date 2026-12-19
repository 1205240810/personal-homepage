'use client';
import { StoneLines } from './atlas/stone-lines';

import { coord } from '@/lib/games/gomoku';
import { useRef, useState, type KeyboardEvent } from 'react';
import { useBoardViewport } from './kit';
import './go.css';
import './gomoku.css';

const STARS = new Set([
  3 * 15 + 3,
  3 * 15 + 11,
  11 * 15 + 3,
  11 * 15 + 11,
  7 * 15 + 7,
]);

export function GomokuBoard({
  cells,
  size = 15,
  last,
  line,
  forbidden,
  disabled,
  onPlay,
  label = '五子棋棋盘',
  hint,
  wins,
  marks,
  miss,
  onForbidden,
}: {
  cells: readonly number[];
  size?: number;
  last?: number;
  line?: readonly number[] | null;
  forbidden?: ReadonlySet<number>;
  disabled?: boolean;
  onPlay: (i: number) => void;
  label?: string;
  hint?: number | null;
  wins?: readonly number[];
  marks?: readonly number[];
  miss?: number | null;
  onForbidden?: (p: number) => void;
}) {
  const board = useRef<HTMLFieldSetElement>(null);
  const [focus, setFocus] = useState(Math.floor(cells.length / 2));
  useBoardViewport(board);
  const win = new Set(line ?? []);
  const ranks = new Map(marks?.map((p, i) => [p, i + 1]));
  const from = line?.[0],
    to = line?.at(-1);
  const rays = from !== undefined && to !== undefined && from !== to;
  const point = (i: number) => [(i % size) + 0.5, Math.floor(i / size) + 0.5];
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const x = i % size;
    const y = Math.floor(i / size);
    const next =
      e.key === 'ArrowLeft'
        ? y * size + Math.max(0, x - 1)
        : e.key === 'ArrowRight'
          ? y * size + Math.min(size - 1, x + 1)
          : e.key === 'ArrowUp'
            ? Math.max(0, y - 1) * size + x
            : e.key === 'ArrowDown'
              ? Math.min(size - 1, y + 1) * size + x
              : e.key === 'Home'
                ? y * size
                : e.key === 'End'
                  ? y * size + size - 1
                  : null;
    if (next === null) return;
    e.preventDefault();
    board.current
      ?.querySelector<HTMLButtonElement>(`[data-pt="${next}"]`)
      ?.focus();
  };
  return (
    <fieldset
      ref={board}
      className="go-board gomoku-board"
      style={{ '--n': size } as React.CSSProperties}
      aria-label={
        disabled
          ? label + '。方向键查看棋盘。'
          : `${label}。方向键移动，回车或空格落子。`
      }
    >
      <StoneLines size={size} />
      {cells.map((c, i) => {
        const rank = c ? ranks.get(i) : undefined;
        const pointLabel = [
          coord(i, size),
          c === 1 ? '黑' : c === 2 ? '白' : '',
          rank && '第 ' + rank + ' 手',
          !c && forbidden?.has(i) && '禁手',
          !c && hint === i && '候选落点',
          !c && wins?.includes(i) && '赢点',
          !c && miss === i && '上次尝试',
        ]
          .filter(Boolean)
          .join(' ');
        const cls = [
          'go-pt',
          STARS.has(i) && 'is-star',
          !c && forbidden?.has(i) && 'is-forbidden',
          !c && hint === i && 'is-hint',
          !c && wins?.includes(i) && 'is-answer',
          !c && miss === i && 'is-miss',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <button
            key={i}
            type="button"
            data-pt={i}
            className={cls}
            tabIndex={focus === i ? 0 : -1}
            aria-disabled={
              disabled || c !== 0 || forbidden?.has(i) || undefined
            }
            aria-label={pointLabel}
            onClick={() => {
              if (disabled || c !== 0) return;
              if (forbidden?.has(i)) onForbidden?.(i);
              else onPlay(i);
            }}
            onKeyDown={(e) => onKey(e, i)}
            onFocus={() => setFocus(i)}
          >
            {c !== 0 && (
              <span
                className={`go-stone ${c === 1 ? 'is-black' : 'is-white'}${i === last && !win.size ? ' is-last' : ''}${win.has(i) ? ' is-win' : ''}`}
                data-n={rank}
                data-marked={rank !== undefined}
                aria-hidden="true"
              >
                {rank}
              </span>
            )}
          </button>
        );
      })}
      {rays && (
        <svg
          className="gm-thread"
          aria-hidden="true"
          viewBox={'0 0 ' + size + ' ' + size}
        >
          <line
            pathLength="1"
            x1={point(from)[0]}
            y1={point(from)[1]}
            x2={point(to)[0]}
            y2={point(to)[1]}
          />
          {line?.map((p) => (
            <circle key={p} cx={point(p)[0]} cy={point(p)[1]} r=".105" />
          ))}
        </svg>
      )}
    </fieldset>
  );
}
