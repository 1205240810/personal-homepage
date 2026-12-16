/* oxlint-disable nextjs/no-html-link-for-pages -- Keep demonstrations independent from play sessions. */
'use client';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { generateMaze, DIRS, move, solve } from '@/lib/games/maze';
import { newGame, play } from '@/lib/games/gomoku';
import { useThemeName } from '@/components/games/kit';
import { paintMaze } from '@/components/games/atlas/maze-paint';
import { MazeReview, GomokuReview } from '@/components/games/atlas/review';
import { SudokuReview } from '@/components/games/sudoku/generated/review';
import '@/components/games/kit.css';
import '@/components/games/sudoku/generated/sudoku.css';
import './behind.css';

// Hand-authored examples use no live, daily or saved game data.
const { maze } = generateMaze('prim', 'small', 893);
const best = solve(maze, 0, maze.cells.length - 1);
const branch = best.findIndex((cell) =>
  DIRS.some((d) => !best.includes(move(maze, cell, d))),
);
const spur = solve(maze, best[branch], 1);
const walk = [
  ...best.slice(0, branch),
  ...spur,
  ...spur.slice(0, -1).reverse(),
  ...best.slice(branch + 1),
];
const match = [110, 95, 111, 96, 112, 97, 113, 98, 114].reduce(
  (state, i) => play(state, i),
  newGame(),
);
const example = Array.from(
  '000450009400089000780003400034000890007800034000230007300078000670002300012000670',
  Number,
);
const stories = [
  {
    id: 'maze',
    name: '迷宫竞速',
    title: '岔路多走了几步？',
    note: '从起点到旗帜，虚线给出最短路。拖动进度条，看看跑进岔路后，原路返回要多走多少格。',
  },
  {
    id: 'gomoku',
    name: '五子棋',
    title: '落子前，电脑看到了什么？',
    note: '回到第八手，白棋选择了 J9。观察蓝点，看看只算当前棋形时，为什么防守的分数会更高。',
  },
  {
    id: 'sudoku',
    name: '九间数独',
    title: '下一格，为什么只能是它？',
    note: '先观察框出的格子，再打开解释。你也可以回到上一步，逐一检查推导依据。',
  },
];
function DemoMaze() {
  const [step, seek] = useState(walk.length - 1);
  const [playing, run] = useState(false);
  const active = playing && step < walk.length - 1;
  const board = useRef<HTMLCanvasElement>(null),
    night = useThemeName() === 'tech';
  useEffect(() => {
    if (!active) return;
    const id = setInterval(
      () => seek((s) => Math.min(walk.length - 1, s + 1)),
      240,
    );
    return () => clearInterval(id);
  }, [active]);
  useEffect(() => {
    const canvas = board.current;
    if (!canvas) return;
    const draw = () =>
      paintMaze(canvas, maze, night, {
        trail: walk.slice(0, step + 1),
        answer: best,
        route: [walk[step]],
        progress: 1,
      });
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw();
    return () => observer.disconnect();
  }, [step, night]);
  return (
    <div className="kit backstage-pair">
      <canvas ref={board} aria-label={'迷宫路线，第 ' + step + ' 格'} />
      <MazeReview
        maze={maze}
        finished
        walk={walk}
        step={step}
        playing={active}
        seek={(n) => {
          run(false);
          seek(n);
        }}
        toggle={() => {
          if (step === walk.length - 1) seek(0);
          run(!active);
        }}
      />
    </div>
  );
}
export function Backstage({ game }: { game?: string }) {
  const item = stories.find((story) => story.id === game) ?? stories[0];
  return (
    <>
      <nav className="behind-nav" aria-label="游戏示例">
        {stories.map((v, i) => (
          <a
            key={v.id}
            href={'/games/behind?game=' + v.id}
            aria-current={v === item ? 'page' : undefined}
          >
            <span>0{i + 1}</span>
            {v.name}
          </a>
        ))}
      </nav>
      <div className="behind-intro">
        <div>
          <h2>{item.title}</h2>
          <p>{item.note}</p>
        </div>
        <a className="st-btn" href={'/games/' + item.id}>
          去玩{item.name}
          <ArrowUpRight size={15} />
        </a>
      </div>
      {item.id === 'maze' ? (
        <DemoMaze />
      ) : item.id === 'gomoku' ? (
        <div className="kit gomoku backstage-pair">
          <GomokuReview state={match} numbers initialPly={8} />
        </div>
      ) : (
        <div className="sg behind-sudoku">
          <SudokuReview titleId="example-title" givens={example} />
        </div>
      )}
      <p className="st-note behind-note">
        这里使用独立示例，不会影响你的存档。到游戏室完成一局，也可以打开自己的复盘。
      </p>
    </>
  );
}
