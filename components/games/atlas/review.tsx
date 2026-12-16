/* oxlint-disable nextjs/no-html-link-for-pages -- The lab is its own document. */
'use client';
import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Route,
  ScanEye,
} from 'lucide-react';
import { BLACK, coord, type GomokuState } from '@/lib/games/gomoku';
import { gomokuReview, mazeReview } from '@/lib/games/review';
import type { Maze } from '@/lib/games/maze';
import { GomokuBoard } from '../gomoku-board';
import './review.css';

function StepBar({
  min,
  max,
  step,
  seek,
  unit,
  children,
}: {
  min: number;
  max: number;
  step: number;
  seek: (n: number) => void;
  unit: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="review-steps">
      {children}
      <button
        type="button"
        disabled={step === min}
        aria-label="上一步"
        onClick={() => seek(step - 1)}
      >
        <ChevronLeft size={16} />
      </button>
      <input
        aria-label="复盘进度"
        type="range"
        min={min}
        max={max}
        value={step}
        onChange={(e) => seek(+e.target.value)}
      />
      <button
        type="button"
        disabled={step === max}
        aria-label="下一步"
        onClick={() => seek(step + 1)}
      >
        <ChevronRight size={16} />
      </button>
      <span>
        {step} / {max} {unit}
      </span>
    </div>
  );
}
export function MazeReview({
  maze,
  walk,
  finished,
  step,
  playing,
  seek,
  toggle,
}: {
  maze: Maze;
  walk: number[];
  finished: boolean;
  step: number;
  playing: boolean;
  seek: (n: number) => void;
  toggle: () => void;
}) {
  const { shortest, firstDetour, revisits, onBest } = useMemo(
    () => mazeReview(maze, walk),
    [maze, walk],
  );
  const length = walk.length - 1,
    cell = walk[step];
  return (
    <div className="game-review">
      <div className="review-top">
        <h3>
          <Route size={16} />
          本局路线
        </h3>
        <a href="/lab?experiment=path">
          试试最短路 <ArrowUpRight size={14} />
        </a>
      </div>
      <p>
        实际 {length} 格，最短 {shortest.length - 1} 格。
        {finished
          ? length === shortest.length - 1
            ? '全程没有绕路。'
            : '多走 ' +
              (length + 1 - shortest.length) +
              ' 格，其中 ' +
              revisits +
              ' 格是重访。'
          : '实线保留已走过的路，虚线通往终点。'}
      </p>
      <StepBar min={0} max={length} step={step} seek={seek} unit="格">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? '暂停复盘' : '播放复盘'}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
      </StepBar>
      <div className="review-top">
        <span>
          第 {Math.floor(cell / maze.width) + 1} 行，第{' '}
          {(cell % maze.width) + 1} 列 ·{' '}
          {onBest.has(cell) ? '在最短路上' : '已离开最短路'}
        </span>
        {firstDetour > 0 && (
          <button type="button" onClick={() => seek(firstDetour)}>
            首次绕路
          </button>
        )}
      </div>
      <details>
        <summary>虚线是怎么找到的？</summary>
        从起点按距离逐层检查相邻的可通行格，每格第一次被找到时，记下它的上一格。到达终点后倒着追溯，就得到虚线标出的最短路。每次移动一格的代价相同。
      </details>
    </div>
  );
}

export function GomokuReview({
  state,
  numbers,
  initialPly,
}: {
  initialPly?: number;
  state: GomokuState;
  numbers: boolean;
}) {
  const [ply, setPly] = useState(initialPly ?? state.moves.length);
  const view = useMemo(() => gomokuReview(state, ply), [state, ply]);
  if (!view) return null;
  const { after, side, actual, score, top } = view;
  const alternative = top[0]?.cell === actual ? null : top[0]?.cell;
  return (
    <>
      <div className="game-review">
        <div className="review-top">
          <h3>
            <ScanEye size={17} />
            落点评分
          </h3>
          <span>
            {side === BLACK ? '黑' : '白'}棋 {coord(actual)} ·{' '}
            {score === undefined ? '禁手' : score + ' 分'}
          </span>
        </div>
        <StepBar
          min={1}
          max={state.moves.length}
          step={ply}
          seek={setPly}
          unit="手"
        />
        <div className="review-ranks">
          {top.map(({ cell, score: s }) => (
            <span key={cell} data-played={cell === actual}>
              {coord(cell)} <b>{s}</b>
            </span>
          ))}
        </div>
        <p>
          {score === undefined
            ? '实战落在了禁手点。'
            : score === top[0]?.score
              ? '这一手达到了当前最高静态分。'
              : '落子前，' + coord(top[0].cell) + ' 的静态分更高。'}
          {alternative != null ? '蓝点标出另一个候选位置。' : ''}
        </p>
        <details>
          <summary>候选分数怎么算？</summary>
          对落子前的每个合法空位，沿四个方向检查包含它的五格组合。自己的连线和拦下对手的机会都会得分。这里按分数列出前三个位置，同分按棋盘顺序排列。这个分数只衡量当前棋形，不能代表胜率或完整搜索结果。
        </details>
      </div>
      <GomokuBoard
        label={'复盘棋盘，第 ' + ply + ' 手'}
        cells={after.cells}
        marks={numbers ? after.moves : undefined}
        last={actual}
        line={after.line}
        hint={alternative}
        disabled
        onPlay={() => {}}
      />
    </>
  );
}
