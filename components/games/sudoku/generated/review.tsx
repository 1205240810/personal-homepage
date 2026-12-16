// Synced from standalone/sudoku/src by scripts/sync-standalone-games.mjs. Edit the standalone source.
import { useMemo, useState } from 'react';
import {
  applyDeduction,
  deduction,
  fresh,
  pos,
  type Deduction,
  type Grid,
} from './logic';

// The same deductions that drive the coach, replayed from the givens. Never
// consult the player's notes or history, or write to their saved snapshot.
export function explainPuzzle(givens: Grid) {
  const trace: { grid: Grid; move: Deduction }[] = [];
  let state = fresh(givens);
  for (let i = 0; i < 400 && state.grid.includes(0); i++) {
    const move = deduction(state.grid, state.excluded);
    if (!move) break;
    trace.push({ grid: state.grid, move });
    state = applyDeduction(state, move);
  }
  return { trace, solved: state.grid };
}

export function SudokuReview({
  givens,
  titleId,
  close,
}: {
  givens: Grid;
  titleId: string;
  close?: () => void;
}) {
  const { trace, solved } = useMemo(() => explainPuzzle(givens), [givens]);
  const [step, seek] = useState(0);
  const row = trace[step],
    move = row?.move,
    grid = row?.grid ?? solved;
  const [highlight, setHighlight] = useState(false);
  const nextInteresting = trace.findIndex(
    (v, i) => i > step && v.move.kind !== 'naked',
  );
  return (
    <>
      <div className="sg-review-heading">
        <h2 id={titleId}>逐步推理</h2>
        {close && (
          <button type="button" onClick={close}>
            回到终局
          </button>
        )}
      </div>
      <p>
        从原题开始，看教练的一种推导顺序。粗体为题目给定，彩色为已经推导出的数字。
      </p>
      <div className="sg-review">
        <div
          className="sg-replay-grid"
          /* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- This is a grid of live digits drawn with HTML. */
          role="img"
          aria-label={'推理棋盘，已完成 ' + step + ' 步'}
        >
          {grid.map((v, i) => {
            const target =
              !!move &&
              (move.eliminate ? move.eliminate.includes(i) : move.target === i);
            return (
              <span
                key={i}
                className={[
                  givens[i] ? 'given' : '',
                  move?.unit.includes(i) ? 'unit' : '',
                  move?.premises.includes(i) ? 'premise' : '',
                  target ? 'target' : '',
                  target && move?.eliminate ? 'eliminated' : '',
                ].join(' ')}
              >
                {v || (target && highlight ? move.digit : '')}
              </span>
            );
          })}
        </div>
        <div className="sg-review-info">
          <div className="sg-tag">
            {move
              ? '第 ' + (step + 1) + ' / ' + trace.length + ' 步'
              : '本题推理结束'}
          </div>
          <div aria-live="polite">
            {move ? (
              <>
                <h3>{move.title}</h3>
                <p>
                  {move.eliminate ? '排除候选 ' + move.digit : pos(move.target)}
                </p>
                <p>
                  {highlight
                    ? move.explanation
                    : '先看浅色区域和带点的依据格，试着推导框中的数字。'}
                </p>
              </>
            ) : (
              <>
                <h3>
                  {grid.includes(0) ? '已列出可推导步骤' : '九宫格已填满'}
                </h3>
                <p>
                  填数 {trace.filter((t) => !t.move.eliminate).length}{' '}
                  次，利用锁定候选排除{' '}
                  {trace.filter((t) => t.move.eliminate).length} 次。
                </p>
              </>
            )}
          </div>
          <div className="sg-review-tools">
            <input
              aria-label="推理进度"
              type="range"
              min={0}
              max={trace.length}
              value={step}
              onChange={(e) => seek(+e.target.value)}
            />
            <div className="sg-modal-actions">
              <button
                type="button"
                disabled={!step}
                onClick={() => seek(step - 1)}
              >
                上一步
              </button>
              {move ? (
                <button
                  type="button"
                  className="sg-primary"
                  onClick={() => seek(step + 1)}
                >
                  下一步
                </button>
              ) : (
                <button
                  type="button"
                  className="sg-primary"
                  onClick={() => seek(0)}
                >
                  从头再看
                </button>
              )}
            </div>
            {move && (
              <button
                type="button"
                aria-pressed={highlight}
                onClick={() => setHighlight(!highlight)}
              >
                {highlight ? '隐藏解释' : '显示解释'}
              </button>
            )}
            {nextInteresting >= 0 && (
              <button type="button" onClick={() => seek(nextInteresting)}>
                跳至下一处{trace[nextInteresting].move.title}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
