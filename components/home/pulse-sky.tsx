'use client';

import { useEffect, useRef } from 'react';
import { Lightbulb, RotateCcw, Undo2, ArrowRight } from 'lucide-react';
import {
  SKY_LEVELS,
  skyBoard,
  playSky,
  type SkySession,
} from '@/lib/pulse-sky';
import { solveDaily, starsFor } from '@/lib/pulse-daily';
import { useCue } from '../games/atlas/sound';
import { PulsePad } from './pulse-view';

function Motif({ board }: { board: number[] }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36">
      {board.map((v, i) =>
        v ? (
          <circle
            fill="currentColor"
            key={i}
            cx={(i % 6) * 6 + 3}
            cy={Math.floor(i / 6) * 6 + 3}
            r={2.2}
          />
        ) : null,
      )}
    </svg>
  );
}
function stars(index: number, moves: number) {
  const n = starsFor(moves, SKY_LEVELS[index].par);
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}
export function PulseSky({
  state,
  keep,
  stored,
}: {
  state: SkySession;
  keep: (s: SkySession) => void;
  stored: boolean;
}) {
  const cue = useCue();
  const { index, best, presses, hint } = state;
  const level = SKY_LEVELS[index];
  const board = skyBoard(state);
  const won = board.every((v) => v === 0);
  const moves = presses.length;
  const complete = Object.keys(best).length;
  const total = SKY_LEVELS.reduce(
    (n, l, i) => n + (best[i] ? starsFor(best[i], l.par) : 0),
    0,
  );
  const area = useRef<HTMLDivElement>(null);
  const focus = useRef(false);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focus.current) return;
    if (won) next.current?.focus();
    else area.current?.querySelector<HTMLButtonElement>('.pulse-cell')?.focus();
    focus.current = false;
  }, [won, index, moves]);
  function changeLevel(i: number) {
    keep({ ...state, index: i, presses: [], hint: null });
    cue('reset');
  }
  function press(i: number) {
    const after = playSky(state, i);
    const cleared = skyBoard(after).every((v) => v === 0);
    if (cleared) focus.current = true;
    cue(cleared ? 'win' : board[i] ? 'flip' : 'open', i % 6);
    keep(after);
  }
  const remaining = SKY_LEVELS.findIndex((_, i) => !best[i]);
  const dest =
    index + 1 < SKY_LEVELS.length ? index + 1 : Math.max(0, remaining);
  return (
    <>
      <p id="pulse-rule">
        按一格，同时翻转自己和上下左右相邻的灯。把 6 × 6
        星图全部熄灭，试试最短解。
      </p>
      <div className={'pulse-console' + (won ? ' is-solved' : '')} ref={area}>
        <fieldset className="pulse-sky-map" aria-label="选择星图">
          {SKY_LEVELS.map(({ board: b, name }, i) => (
            <button
              type="button"
              key={name}
              aria-label={name + (best[i] ? '，最佳 ' + best[i] + ' 步' : '')}
              title={name}
              aria-pressed={index === i}
              onClick={() => {
                if (i !== index) changeLevel(i);
              }}
            >
              <Motif board={b} />
              {best[i] ? <span aria-hidden="true">✓</span> : null}
            </button>
          ))}
        </fieldset>
        <div className="pulse-level-title">
          <strong>
            {String(index + 1).padStart(2, '0')} · {level.name}
          </strong>
          <span>最短 {level.par} 步</span>
          <span className="pulse-moves">
            <strong>{moves}</strong> 步
          </span>
        </div>
        <PulsePad
          key={index}
          size={6}
          lit={(i) => !!board[i]}
          hint={hint}
          disabled={won}
          press={press}
        />
        <output className="pulse-feedback">
          {won
            ? stars(index, moves) +
              '　' +
              (moves === level.par
                ? '达成最短解'
                : '星图归零，还能再少 ' + (moves - level.par) + ' 步')
            : hint !== null
              ? '试试第 ' +
                (Math.floor(hint / 6) + 1) +
                ' 行第 ' +
                ((hint % 6) + 1) +
                ' 列。'
              : moves === 0
                ? '上方图案可切换关卡。试按只预览，确认后才计步。'
                : '同一格按两次，效果会抵消。按亮着的灯和熄灭的灯都有效。'}
        </output>
        <div className="pulse-actions">
          <button
            type="button"
            disabled={!moves}
            onClick={() => {
              cue('undo');
              keep({ ...state, presses: presses.slice(0, -1), hint: null });
            }}
          >
            <Undo2 size={15} aria-hidden="true" />
            撤回
          </button>
          <button type="button" onClick={() => changeLevel(index)}>
            <RotateCcw size={15} aria-hidden="true" />
            重来
          </button>
          <button
            type="button"
            disabled={won || hint !== null}
            onClick={() => {
              cue('hint');
              keep({ ...state, hint: solveDaily(board, 6)?.[0] ?? null });
            }}
          >
            <Lightbulb size={15} aria-hidden="true" />
            提示
          </button>
        </div>
        {won && (
          <button
            type="button"
            className="pulse-next"
            ref={next}
            onClick={() => {
              focus.current = true;
              changeLevel(dest);
            }}
          >
            {index + 1 < SKY_LEVELS.length
              ? '下一幅星图'
              : remaining < 0
                ? '从头再玩'
                : '去未完成的星图'}
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="pulse-progress">
        <span>
          已完成 {complete} / {SKY_LEVELS.length} · {total} 星
        </span>
        {best[index] ? (
          <span>
            本关最佳 {best[index]} 步 · {stars(index, best[index])}
          </span>
        ) : null}
      </div>
      <output className="pulse-storage">
        {stored
          ? '切换星图会重新开始所选关卡，最佳成绩保留。当前盘面可刷新续玩。'
          : '当前进度暂时无法保存，仍可继续玩。'}
      </output>
    </>
  );
}
