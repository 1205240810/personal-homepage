'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Eraser,
  Flag,
  MapPin,
  Mountain,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { gridSearch } from '@/lib/studio/algorithms';
import { Playback, Principle, usePlayback } from './controls';

const width = 13;
const terrain = [
  '.....#.......',
  '.....#.~~~~..',
  '...#.#.~..#..',
  '..~#...~~.#..',
  '..~#.##.~~#..',
  '...#..#...#..',
  '...##.#.#.#..',
  '......#.#....',
  '........#....',
]
  .join('')
  .split('')
  .map((c) => (c === '#' ? 0 : c === '~' ? 4 : 1));
const tools = [
  { title: '墙', icon: Square, value: 0 },
  { title: '山地', icon: Mountain, value: 4 },
  { title: '擦除', icon: Eraser, value: 1 },
  { title: '起点', icon: MapPin, value: -1 },
  { title: '终点', icon: Flag, value: -2 },
];
const from = width * 4 + 1,
  to = width * 4 + width - 2;
export function Paths() {
  const [grid, setGrid] = useState<number[]>(terrain),
    [start, setStart] = useState(from),
    [end, setEnd] = useState(to);
  const [pen, setPen] = useState(0),
    [astar, setAstar] = useState(false);
  // Keep the 117-cell editor to a single tab stop. Arrows move, Space paints.
  const [focus, setFocus] = useState(from);
  const drawing = useRef<number | null>(null);
  const a = gridSearch(grid, width, start, end, true),
    b = gridSearch(grid, width, start, end, false),
    trace = astar ? a : b;
  const play = usePlayback(trace.steps.length, 55);
  const finish = play.step === trace.steps.length,
    visited = new Set(trace.steps.slice(0, play.step));
  useEffect(() => {
    const up = () => {
      drawing.current = null;
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', up);
    };
  }, []);
  function paint(p: number) {
    if (
      !Number.isInteger(p) ||
      p < 0 ||
      p >= grid.length ||
      p === start ||
      p === end
    )
      return;
    play.seek(0);
    if (pen === -1) setStart(p);
    else if (pen === -2) setEnd(p);
    setGrid((prev) => prev.map((v, i) => (i === p ? (pen < 0 ? 1 : pen) : v)));
  }
  function moveFocus(e: React.KeyboardEvent<HTMLButtonElement>, i: number) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const column = i % width;
    let next = i;
    switch (e.key) {
      case 'ArrowRight':
        if (column < width - 1) next++;
        break;
      case 'ArrowLeft':
        if (column) next--;
        break;
      case 'ArrowUp':
        if (i >= width) next -= width;
        break;
      case 'ArrowDown':
        if (i + width < grid.length) next += width;
        break;
      case 'Home':
        next -= column;
        break;
      case 'End':
        next += width - 1 - column;
        break;
      default:
        return;
    }
    e.preventDefault();
    if (i !== next)
      e.currentTarget.parentElement
        ?.querySelector<HTMLButtonElement>('[data-cell="' + next + '"]')
        ?.focus();
  }
  function reset(clear = false) {
    play.seek(0);
    setGrid(clear ? terrain.map(() => 1) : terrain);
    setPen(0);
    setStart(from);
    setEnd(to);
  }
  return (
    <>
      <div className="algo-split">
        <div>
          <fieldset
            className="algo-board grid-map"
            style={{ gridTemplateColumns: 'repeat(' + width + ',1fr)' }}
            aria-label="地形编辑器，方向键移动，空格绘制"
            onPointerMove={(e) => {
              if (!e.isPrimary || drawing.current === null || pen < 0) return;
              const target = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest<HTMLElement>('[data-cell]');
              if (!target || !e.currentTarget.contains(target)) return;
              const cell = Number(target.dataset.cell);
              if (cell !== drawing.current) {
                drawing.current = cell;
                paint(cell);
              }
            }}
          >
            {grid.map((v, i) => {
              const tip =
                i === start
                  ? '起点'
                  : i === end
                    ? '终点'
                    : v === 4
                      ? '山地'
                      : !v
                        ? '墙'
                        : '平地';
              return (
                <button
                  key={i}
                  data-cell={i}
                  tabIndex={focus === i ? 0 : -1}
                  onFocus={() => setFocus(i)}
                  onKeyDown={(e) => moveFocus(e, i)}
                  aria-label={
                    Math.floor(i / width) +
                    1 +
                    ' 行 ' +
                    ((i % width) + 1) +
                    ' 列 ' +
                    tip
                  }
                  className={[
                    v === 0 ? 'wall' : v === 4 ? 'hill' : '',
                    visited.has(i) ? 'visited' : '',
                    finish && trace.path.includes(i) ? 'on-path' : '',
                    trace.steps[play.step - 1] === i ? 'cursor' : '',
                    i === start || i === end ? 'endpoint' : '',
                  ].join(' ')}
                  onClick={(e) => {
                    if (!e.detail) paint(i);
                  }}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || !e.isPrimary) return;
                    drawing.current = i;
                    paint(i);
                  }}
                >
                  {i === start ? (
                    <MapPin />
                  ) : i === end ? (
                    <Flag />
                  ) : v === 4 ? (
                    <Mountain />
                  ) : null}
                </button>
              );
            })}
          </fieldset>
          <div className="st-row map-actions">
            <div className="st-actions">
              {tools.map(({ title, icon: Icon, value }) => (
                <button
                  key={value}
                  className="st-btn"
                  aria-pressed={pen === value}
                  onClick={() => setPen(value)}
                >
                  <Icon size={15} />
                  {title}
                </button>
              ))}
            </div>
            <div className="st-actions">
              <button
                className="st-btn square plain"
                onClick={() => reset(true)}
                aria-label="清空地图"
                title="清空地图"
              >
                <Trash2 size={16} />
              </button>
              <button
                className="st-btn square plain"
                onClick={() => reset()}
                aria-label="恢复地图"
                title="恢复地图"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
        <section className="algo-side">
          <h3>从起点到旗帜</h3>
          <p>
            选一支画笔，点按或拖动画地图。只能上下左右走，进平地花 1
            点体力，进山地花 4 点，墙不能穿过。
          </p>
          <div className="st-actions">
            {['Dijkstra', 'A*'].map((name, i) => (
              <button
                className="st-btn"
                key={name}
                aria-pressed={astar === !!i}
                onClick={() => {
                  setAstar(!!i);
                  play.seek(0);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="algo-metrics">
            <span>
              已检查
              <strong>
                {play.step}
                <small> 格</small>
              </strong>
            </span>
            <span>
              最少消耗
              <strong>
                {finish
                  ? Number.isFinite(trace.cost)
                    ? trace.cost
                    : '无路'
                  : '—'}
                <small>{finish && trace.path.length ? ' 点' : ''}</small>
              </strong>
            </span>
          </div>
          <Playback play={play} unit="格" />
          <div className="algo-comment" aria-live="polite">
            {finish
              ? trace.path.length
                ? '两种算法都能找到最省体力的路线。Dijkstra 检查了 ' +
                  b.steps.length +
                  ' 格，A* 检查了 ' +
                  a.steps.length +
                  ' 格。'
                : '终点被封住了。用橡皮擦出一个缺口，再试一次。'
              : astar
                ? 'A* 把走到这里的消耗和距终点的估计消耗相加，优先检查总和小的格子。'
                : 'Dijkstra 总是先检查目前到达代价最小的格子。'}
          </div>
        </section>
      </div>
      <Principle title="为什么可以少走弯路？">
        <p>
          A* 用横向格数加纵向格数估算余下的体力。这里每步至少花 1
          点，又不能斜走，所以这个估计绝不会高于实际所需。两种算法可能走出不同的路，最小消耗相同。
        </p>
      </Principle>
    </>
  );
}
