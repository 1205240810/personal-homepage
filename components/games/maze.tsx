'use client';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Flag,
  RotateCcw,
  Shuffle,
  SkipForward,
} from 'lucide-react';
import { dailyKey, todayParts, type Today } from '@/lib/games/kit';
import {
  ALGORITHMS,
  E,
  MAZE_RECORDS_KEY,
  MAZE_SIZES,
  N,
  S,
  W,
  applyCarves,
  dailyMaze,
  emptyMazeRecords,
  generateMaze,
  mergeMazeRecord,
  move,
  run,
  solve,
  validateMazeRecords,
  type Algorithm,
  type Carve,
  type Maze,
  type MazeSize,
} from '@/lib/games/maze';
import {
  useDailyLaunch,
  useHydrated,
  useLocalRecords,
  useReducedMotion,
  useThemeName,
} from './kit';
import './kit.css';
import { useCue } from './atlas/sound';
import { TRACKS } from '@/lib/games/tracks';
import { TrackPicker, useTrack } from './atlas/track';
import './atlas/puzzle.css';
import { MazeReview } from './atlas/review';
import { paintMaze } from './atlas/maze-paint';
import './maze.css';
import { focusResultBoard, GameResult } from './result';

const EMPTY = emptyMazeRecords();
const clock = () => performance.now();
const fmt = (s: number) =>
  `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
type Pick =
  | {
      kind: 'random';
      size: MazeSize;
      alg: Algorithm;
      seed: number;
      stop?: number;
    }
  | { kind: 'daily'; day: Today };
type Phase = 'building' | 'ready' | 'running' | 'done' | 'gave-up';
const KEY_DIR: Record<string, number> = {
  ArrowUp: N,
  w: N,
  W: N,
  ArrowRight: E,
  d: E,
  D: E,
  ArrowDown: S,
  s: S,
  S: S,
  ArrowLeft: W,
  a: W,
  A: W,
};
const DIR_NAME: Record<number, string> = {
  [N]: '上',
  [E]: '右',
  [S]: '下',
  [W]: '左',
};

function build(
  pick: Pick,
  ready: boolean,
): { steps: Carve[]; maze: Maze; alg: Algorithm; size: MazeSize } {
  if (pick.kind === 'daily' && ready) {
    const d = dailyMaze(pick.day);
    return { steps: d.steps, maze: d.maze, alg: d.alg, size: 'medium' };
  }
  const p =
    pick.kind === 'random'
      ? pick
      : { size: 'small' as MazeSize, alg: 'backtracker' as Algorithm, seed: 1 };
  return { ...generateMaze(p.alg, p.size, p.seed), alg: p.alg, size: p.size };
}

export function MazeRace({
  initialDaily = false,
}: { initialDaily?: boolean } = {}) {
  const ready = useHydrated();
  const track = useTrack('maze');
  const cue = useCue();
  const reduced = useReducedMotion();
  const theme = useThemeName();
  const [records, saveRecords] = useLocalRecords(
    MAZE_RECORDS_KEY,
    validateMazeRecords,
    EMPTY,
  );
  const [pick, setPick] = useState<Pick>({
    kind: 'random',
    size: 'small',
    alg: 'backtracker',
    seed: 20261013,
  });
  const [size, setSize] = useState<MazeSize>('small');
  const [alg, setAlg] = useState<Algorithm>('backtracker');
  const [animatePick, setAnimate] = useState<boolean | null>(null);
  const animate = animatePick ?? !reduced;
  const game = useMemo(() => build(pick, ready), [pick, ready]);
  const { maze, steps } = game;
  const goal = maze.cells.length - 1;
  const [phase, setPhase] = useState<Phase>('ready');
  const [pos, setPos] = useState(0);
  const [route, setRoute] = useState([0]);
  const [dash, setDash] = useState(true);
  const [walk, setWalk] = useState([0]);
  const distance = walk.length - 1;
  const [bump, setBump] = useState('');
  const stop = pick.kind === 'random' ? pick.stop : undefined;
  const [trail, setTrail] = useState<number[]>([0]);
  // The live trail erases backtracking. Keep the exact walk for the finish screen.
  const [reviewAt, setReviewAt] = useState<number | null>(null);
  const [requested, setPlaying] = useState(false);
  const playing = requested && reviewAt !== null && reviewAt < distance;
  function seek(n: number | null) {
    setPlaying(false);
    setReviewAt(n);
  }
  function replay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (reviewAt === distance || reviewAt === null) setReviewAt(0);
    setPlaying(true);
  }
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(
      () => setReviewAt((step) => Math.min((step ?? 0) + 1, distance)),
      Math.max(43, Math.min(180, 11500 / distance)),
    );
    return () => window.clearInterval(id);
  }, [playing, distance]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [showPath, setShowPath] = useState(false);
  const [announce, setAnnounce] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const built = useRef(steps.length);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const today = ready ? todayParts() : null;
  const todayBest = today ? records.daily[dailyKey(today)] : undefined;

  useEffect(() => {
    if (phase !== 'running' || startedAt === null) return;
    const id = setInterval(() => setElapsed((clock() - startedAt) / 1000), 100);
    return () => clearInterval(id);
  }, [phase, startedAt]);

  // During play only the short dash animation needs a frame loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const started = clock();
    const duration =
      route.length < 2 || reduced ? 0 : Math.min(445, 65 + route.length * 18);
    const answer = showPath || reviewAt !== null ? solve(maze, 0, goal) : [];
    let raf = 0;
    const draw = () => {
      const ms = clock() - started;
      if (reviewAt !== null) {
        paintMaze(canvas, maze, theme === 'tech', {
          trail: walk.slice(0, reviewAt + 1),
          answer,
          route: [walk[reviewAt]],
          progress: 1,
        });
        return;
      }
      if (phase === 'building') {
        built.current = Math.min(
          steps.length,
          Math.ceil((steps.length * ms) / 1570),
        );
        paintMaze(
          canvas,
          applyCarves(maze.width, maze.height, steps, built.current),
          theme === 'tech',
          null,
        );
        if (built.current >= steps.length) {
          setPhase('ready');
          cue('ready');
          return;
        }
        raf = requestAnimationFrame(draw);
        return;
      }
      const progress =
        duration === 0 ? 1 : Math.min(1, Math.max(0, ms / duration));
      paintMaze(canvas, maze, theme === 'tech', {
        trail,
        answer,
        route,
        progress: 1 - (1 - progress) ** 2,
      });
      if (progress < 1) raf = requestAnimationFrame(draw);
    };
    const fresh = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    const obs =
      typeof ResizeObserver === 'function' ? new ResizeObserver(fresh) : null;
    obs?.observe(canvas);
    window.addEventListener('resize', fresh);
    fresh();
    return () => {
      cancelAnimationFrame(raf);
      obs?.disconnect();
      window.removeEventListener('resize', fresh);
    };
  }, [
    cue,
    goal,
    maze,
    phase,
    route,
    reduced,
    showPath,
    steps,
    theme,
    trail,
    reviewAt,
    walk,
  ]);

  function load(next: Pick) {
    focusResultBoard(canvasRef.current);
    const g = build(next, ready);
    cue('reset');
    setPick(next);
    setAlg(g.alg);
    setSize(g.size);
    setBump('');
    setRoute([0]);
    setPos(0);
    setTrail([0]);
    setWalk([0]);
    seek(null);
    setStartedAt(null);
    setElapsed(0);
    setResult(null);
    setShowPath(false);
    built.current = animate ? 0 : g.steps.length;
    setPhase(animate ? 'building' : 'ready');
    setAnnounce(
      `${MAZE_SIZES[g.size].name} 迷宫，${ALGORITHMS[g.alg].name}生成${animate ? '中' : '完成'}`,
    );
  }

  useDailyLaunch(initialDaily, ready, () =>
    load({ kind: 'daily', day: todayParts() }),
  );

  function startStop(index: number) {
    const { option, seed } = TRACKS.maze.stops[index];
    load({ kind: 'random', ...option, seed, stop: index });
  }
  function skipBuild() {
    cue('ready');
    built.current = steps.length;
    setPhase('ready');
  }
  function go(dir: number, dash: boolean) {
    if (phase === 'building' || phase === 'done' || phase === 'gave-up') return;
    const to = dash ? run(maze, pos, dir) : move(maze, pos, dir);
    if (to === pos) {
      cue('block');
      setBump(DIR_NAME[dir] + '边是墙，换个方向。');
      setAnnounce(`${DIR_NAME[dir]}侧被挡住了`);
      return;
    }
    const now = clock();
    const start = startedAt ?? now;
    if (startedAt === null) {
      setStartedAt(now);
      setPhase('running');
    }
    setPos(to);
    const path = solve(maze, pos, to);
    setBump('');
    setRoute(path);
    const hops = path.slice(1);
    setWalk((previous) => previous.concat(hops));
    if (to !== goal) cue(hops.length > 1 ? 'lift' : 'move', to % 5);
    setTrail((t) => {
      let next = t;
      for (const c of hops) {
        const k = next.lastIndexOf(c);
        next = k >= 0 ? next.slice(0, k + 1) : [...next, c];
      }
      return next;
    });
    if (to === goal) {
      const secs = Math.max(0.1, (now - start) / 1000);
      setResult(secs);
      setElapsed(secs);
      setPhase('done');
      track.finish(stop, secs);
      saveRecords(
        mergeMazeRecord(
          records,
          game.size,
          secs,
          pick.kind === 'daily' ? dailyKey(pick.day) : undefined,
        ),
      );
      setAnnounce(`到达终点！用时 ${fmt(secs)}`);
    } else
      setAnnounce(
        `第 ${Math.floor(to / maze.width) + 1} 行第 ${(to % maze.width) + 1} 列`,
      );
  }
  function giveUp() {
    setBump('');
    setShowPath(true);
    if (phase !== 'done') setPhase('gave-up');
  }

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e) => {
      const t = e.target as HTMLElement | null;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (t && /INPUT|SELECT|TEXTAREA/.test(t.tagName))
      )
        return;
      const d = KEY_DIR[e.key];
      if (d !== undefined) {
        e.preventDefault();
        go(d, e.shiftKey);
        return;
      }
      if (e.key === 'r' || e.key === 'R') load(pick);
    };
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const on = (e: KeyboardEvent) => keyRef.current(e);
    root.addEventListener('keydown', on);
    return () => root.removeEventListener('keydown', on);
  }, []);

  function onDown(e: RPointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    swipe.current = { x: e.clientX, y: e.clientY };
  }
  function onUp(e: RPointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary) return;
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x,
      dy = e.clientY - s.y;
    if (Math.hypot(dx, dy) < 18) return;
    go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? E : W) : dy > 0 ? S : N, dash);
  }

  const best = records.best[game.size];
  return (
    <div className="kit maze puzzle-workshop" ref={rootRef}>
      <div className="puzzle-wing">
        <div className="puzzle-plate" aria-hidden="true" />
        <header className="kit-head">
          <div>
            <p className="kit-kicker">
              MAZE · {MAZE_SIZES[game.size].name} ·{' '}
              {ALGORITHMS[game.alg].name.toUpperCase()}
            </p>
            <h2 className="kit-sr">迷宫竞速</h2>
          </div>
          <button
            type="button"
            aria-pressed={pick.kind === 'daily'}
            disabled={!ready}
            onClick={() => load({ kind: 'daily', day: todayParts() })}
          >
            <CalendarDays size={15} aria-hidden="true" /> 今日迷宫
            {todayBest ? ` · 最快 ${fmt(todayBest)}` : ''}
          </button>
        </header>
        <div className="kit-row maze-options">
          <select
            aria-label="尺寸"
            value={size}
            onChange={(e) => setSize(e.target.value as MazeSize)}
          >
            {(Object.keys(MAZE_SIZES) as MazeSize[]).map((s) => (
              <option key={s} value={s}>
                {MAZE_SIZES[s].name}
              </option>
            ))}
          </select>
          <select
            aria-label="生成算法"
            value={alg}
            onChange={(e) => setAlg(e.target.value as Algorithm)}
          >
            {(Object.keys(ALGORITHMS) as Algorithm[]).map((a) => (
              <option key={a} value={a}>
                {ALGORITHMS[a].name}
              </option>
            ))}
          </select>
          <label>
            <input
              type="checkbox"
              checked={animate}
              onChange={(e) => setAnimate(e.target.checked)}
            />{' '}
            动画生成
          </label>
          <button
            type="button"
            className="kit-primary"
            onClick={() =>
              load({
                kind: 'random',
                size,
                alg,
                seed: Math.floor(Math.random() * 1e9),
              })
            }
          >
            <Shuffle size={15} aria-hidden="true" /> 生成新迷宫
          </button>
        </div>
        <TrackPicker
          id="maze"
          active={stop}
          progress={track}
          start={startStop}
        />
        <p className="maze-method">{ALGORITHMS[game.alg].note}</p>
        <div className="kit-row puzzle-actions">
          <span className="kit-stats">
            <span>
              用时{' '}
              <strong className="kit-mono" data-testid="maze-time">
                {fmt(result ?? elapsed)}
              </strong>
            </span>
            {best !== undefined && <span>本档最快 {fmt(best)}</span>}
            <span>
              路程 <strong>{distance}</strong> 格
            </span>
          </span>
          <button
            type="button"
            onClick={() => load(pick)}
            aria-label="重新开始 (R)"
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={giveUp}
            disabled={phase === 'building' || showPath}
            title="显示最短路，本次不计成绩"
          >
            <Flag size={15} aria-hidden="true" /> 看答案
          </button>
        </div>
      </div>
      <div className="puzzle-bench">
        <div className="maze-instructions">
          {phase === 'building' ? (
            <button type="button" onClick={skipBuild}>
              <SkipForward size={15} aria-hidden="true" /> 跳过动画
            </button>
          ) : (
            <span>
              {bump ||
                (showPath
                  ? '虚线标出从起点到终点的最短路线。'
                  : phase === 'done'
                    ? '到达旗帜，计时结束。'
                    : phase === 'ready'
                      ? '从左上走到旗帜，迈出第一步开始计时。'
                      : '可走方向 · ' +
                        [N, E, S, W]
                          .filter((d) => maze.cells[pos] & d)
                          .map((d) => DIR_NAME[d])
                          .join('、'))}
            </span>
          )}
          <button
            type="button"
            aria-pressed={dash}
            onClick={() => {
              setDash(!dash);
              cue('select');
            }}
            title="切换滑动和方向按钮的移动方式"
          >
            {dash ? '跑到岔口' : '一步一格'}
          </button>
        </div>
        {phase === 'done' && result !== null && (
          <GameResult
            tone="win"
            title={`到达终点！用时 ${fmt(result)}`}
            actions={[
              ...(distance
                ? [
                    {
                      label: reviewAt === null ? '路线复盘' : '收起复盘',
                      onClick: () => seek(reviewAt === null ? distance : null),
                    },
                  ]
                : []),
              {
                label: '再来一局',
                primary: true,
                shortcut: 'R',
                onClick: () => load(pick),
              },
            ]}
          >
            {best !== undefined && result <= best
              ? '本档最快纪录'
              : `本档最快 ${best !== undefined ? fmt(best) : '—'}`}
          </GameResult>
        )}
        {phase === 'gave-up' && (
          <GameResult
            tone="lose"
            title="已显示最短路"
            actions={[
              ...(distance
                ? [
                    {
                      label: reviewAt === null ? '路线复盘' : '收起复盘',
                      onClick: () => seek(reviewAt === null ? distance : null),
                    },
                  ]
                : []),
              {
                label: '再来一局',
                primary: true,
                shortcut: 'R',
                onClick: () => load(pick),
              },
            ]}
          >
            这局不计成绩。
          </GameResult>
        )}
        {reviewAt !== null && (
          <MazeReview
            maze={maze}
            walk={walk}
            finished={phase === 'done'}
            step={reviewAt}
            playing={playing}
            seek={seek}
            toggle={replay}
          />
        )}
        <canvas
          ref={canvasRef}
          className="kit-canvas"
          tabIndex={0}
          aria-label={
            reviewAt !== null
              ? '迷宫复盘，第 ' +
                reviewAt +
                ' 步。实线是本局路线，虚线是最短路。'
              : `迷宫，从左上角走到右下角。当前在第 ${Math.floor(pos / maze.width) + 1} 行第 ${(pos % maze.width) + 1} 列。方向键移动，Shift+方向键快跑到岔路`
          }
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={() => {
            swipe.current = null;
          }}
        />
        {reviewAt === null && (
          <fieldset className="maze-pad" aria-label="方向键">
            {(
              [
                [N, ArrowUp, '上', 'n'],
                [W, ArrowLeft, '左', 'w'],
                [S, ArrowDown, '下', 's'],
                [E, ArrowRight, '右', 'e'],
              ] as const
            ).map(([d, Icon, name, cls]) => (
              <button
                key={d}
                type="button"

                className={`is-${cls}`}
                data-open={phase !== 'building' && !!(maze.cells[pos] & d)}
                onClick={() => go(d, dash)}
                aria-label={`向${name}${dash ? '跑' : '走'}`}
              >
                <Icon size={18} aria-hidden="true" />
              </button>
            ))}
          </fieldset>
        )}
      </div>
      <p className="kit-help">
        方向键或 WASD 一步一格，按住 Shift
        一路跑到岔路口；手机上在迷宫上滑动或用下方方向键。点「跑到岔口」可切换为一步一格。走回头路会自动擦掉足迹。看答案会结束本局计时。R
        重新开始。
      </p>
      <p className="kit-sr" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
