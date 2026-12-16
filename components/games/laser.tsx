'use client';
import { useRef, useState, type KeyboardEvent } from 'react';
import {
  CalendarDays,
  Eraser,
  Undo2,
  Lightbulb,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { dailyKey, todayParts } from '@/lib/games/kit';
import {
  HANDCRAFTED,
  LASER_RECORDS_KEY,
  SIZES,
  SOURCE_DIR,
  charPiece,
  dailyLaser,
  dims,
  emptyLaserRecords,
  generateLevel,
  hint,
  mergeLaserRecord,
  placementsAllowed,
  starsFor,
  trace,
  validateLaserRecords,
  type Level,
  type Piece,
  type PieceKind,
  type Placements,
  type Size,
} from '@/lib/games/laser';
import { useDailyLaunch, useHydrated, useLocalRecords } from './kit';
import './kit.css';
import { focusResultBoard, GameResult } from './result';
import { useCue } from './atlas/sound';
import { OpticalPlate } from './atlas/optics';
import './atlas/puzzle.css';
import './laser.css';

type Mode =
  | { kind: 'hand'; index: number }
  | { kind: 'random'; size: Size; seed: number }
  | { kind: 'daily' };
type Tool = PieceKind | 'erase';
const EMPTY_RECORDS = emptyLaserRecords();

function levelFor(mode: Mode, ready: boolean): Level {
  if (mode.kind === 'hand') return HANDCRAFTED[mode.index];
  if (mode.kind === 'random') return generateLevel(mode.size, mode.seed);
  return ready ? dailyLaser(todayParts()) : HANDCRAFTED[0];
}
const describe = (level: Level, placed: Placements, i: number) => {
  const { width } = dims(level);
  const c = level.grid[Math.floor(i / width)][i % width];
  const p = placed.get(i) ?? charPiece(c);
  if (p) {
    const name = p.kind === 'mirror' ? '镜子' : '分光镜';
    return `${placed.has(i) ? '' : '固定'}${name}（${p.ori ? '\\' : '/'}）`;
  }
  if (c === '#') return '墙';
  if (c === 'T') return '目标';
  if (c in SOURCE_DIR) return '激光源';
  return '空格';
};

export function LaserMirrors({
  initialDaily = false,
}: { initialDaily?: boolean } = {}) {
  const ready = useHydrated();
  const cue = useCue();
  const [history, setHistory] = useState<
    { placed: Placements; locked: Set<number> }[]
  >([]);
  const [note, setNote] = useState('');
  const [records, saveRecords] = useLocalRecords(
    LASER_RECORDS_KEY,
    validateLaserRecords,
    EMPTY_RECORDS,
  );
  const [mode, setMode] = useState<Mode>({ kind: 'hand', index: 0 });
  const [level, setLevel] = useState<Level>(HANDCRAFTED[0]);
  const [placed, setPlaced] = useState<Placements>(() => new Map());
  const [tool, setTool] = useState<Tool>('mirror');
  const [hints, setHints] = useState(0);
  const [locked, setLocked] = useState<Set<number>>(() => new Set());
  const [focus, setFocus] = useState(0);
  const [announce, setAnnounce] = useState('');
  const [size, setSize] = useState<Size>('medium');
  const gridRef = useRef<HTMLFieldSetElement>(null);

  const { width, height } = dims(level);
  const t = trace(level, placed);
  const used = placed.size;
  const mirrorsLeft =
    level.mirrors -
    [...placed.values()].filter((p) => p.kind === 'mirror').length;
  const splitLeft =
    level.splitters -
    [...placed.values()].filter((p) => p.kind === 'split').length;
  const stars = t.solved ? starsFor(level, used, hints) : 0;
  const today = ready ? todayParts() : null;
  const dailyDone = !!today && records.daily.includes(dailyKey(today));

  function load(next: Mode, replay?: Level) {
    focusResultBoard(gridRef.current?.querySelector<HTMLElement>('button'));
    const fresh = replay ?? levelFor(next, ready);
    cue('reset');
    setMode(next);
    setLevel(fresh);
    setHistory([]);
    setNote('');
    setTool(fresh.mirrors ? 'mirror' : 'split');
    setPlaced(new Map());
    setHints(0);
    setLocked(new Set());
    setFocus(0);
    setAnnounce('');
  }

  useDailyLaunch(initialDaily, ready, () => load({ kind: 'daily' }));

  function warn(message: string, help = '') {
    setNote(message + help);
    setAnnounce(message);
    cue('block');
  }
  function choose(next: Tool) {
    if (
      (next === 'mirror' && !level.mirrors) ||
      (next === 'split' && !level.splitters)
    )
      return;
    setTool(next);
    setNote('');
    cue('select');
  }
  function undo() {
    const prev = history.at(-1);
    if (!prev) return;
    setPlaced(prev.placed);
    setLocked(prev.locked);
    setHistory(history.slice(0, -1));
    setNote('');
    setAnnounce('撤销一步');
    cue('undo');
  }
  function commit(
    next: Placements,
    message: string,
    gesture: 'place' | 'erase' | 'turn' | 'hint',
    nextHints = hints,
  ) {
    const check = placementsAllowed(level, next);
    if (!check.ok) {
      warn(check.reason, '，先移除一块再放。');
      return;
    }
    setHistory((prev) => [...prev.slice(-59), { placed, locked }]);
    setNote('');
    setPlaced(next);
    const after = trace(level, next);
    if (!after.solved)
      cue(after.hit.size > t.hit.size ? 'connect' : gesture, next.size);
    if (after.solved) {
      const s = starsFor(level, next.size, nextHints);
      saveRecords(mergeLaserRecord(records, level.id, s));
      setAnnounce(`全部点亮！${s} 星`);
    } else
      setAnnounce(`${message}。点亮 ${after.hit.size}/${after.targets} 个目标`);
  }
  function act(i: number, remove = false) {
    const x = i % width,
      y = Math.floor(i / width);
    if (level.grid[y][x] !== '.') {
      warn(`${describe(level, placed, i)}，不能放`, '。请点空格。');
      return;
    }
    if (locked.has(i)) {
      warn('这块镜片已被提示锁定。');
      return;
    }
    const next = new Map(placed);
    const mine = placed.get(i);
    if (remove || tool === 'erase') {
      if (!mine) return;
      next.delete(i);
      commit(next, '已移除', 'erase');
      return;
    }
    if (mine && mine.kind === tool) {
      next.set(i, { kind: mine.kind, ori: mine.ori ? 0 : 1 });
      commit(next, '已旋转', 'turn');
      return;
    }
    next.set(i, { kind: tool, ori: 0 } as Piece);
    commit(next, `放下${tool === 'mirror' ? '镜子' : '分光镜'}`, 'place');
  }
  function takeHint() {
    if (t.solved) return;
    const h = hint(level, placed);
    if (!h) {
      // A spare mirror may still intercept a beam on a random board.
      const clean = new Map(
        [...placed].filter(([i]) =>
          charPiece(level.solution[Math.floor(i / width)][i % width]),
        ),
      );
      if (clean.size < placed.size) {
        setHints(hints + 1);
        commit(clean, '已移除多余的镜片', 'hint', hints + 1);
      }
      return;
    }
    const next = new Map(placed);
    // Make room if the inventory is full.
    if (
      placementsAllowed(level, new Map(next).set(h.index, h.piece)).ok === false
    )
      for (const [i, p] of next)
        if (p.kind === h.piece.kind && !locked.has(i)) {
          next.delete(i);
          break;
        }
    next.set(h.index, h.piece);
    setHints(hints + 1);
    setLocked(new Set(locked).add(h.index));
    commit(
      next,
      `提示：第 ${Math.floor(h.index / width) + 1} 行第 ${(h.index % width) + 1} 列放${h.piece.kind === 'mirror' ? '镜子' : '分光镜'}`,
      'hint',
      hints + 1,
    );
  }
  function nextLevel() {
    if (mode.kind === 'hand' && mode.index < HANDCRAFTED.length - 1)
      load({ kind: 'hand', index: mode.index + 1 });
    else load({ kind: 'random', size, seed: Math.floor(Math.random() * 1e9) });
  }
  function onKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    let n = focus;
    if (k === 'ArrowRight') n = focus % width === width - 1 ? focus : focus + 1;
    else if (k === 'ArrowLeft') n = focus % width === 0 ? focus : focus - 1;
    else if (k === 'ArrowDown')
      n = focus + width < width * height ? focus + width : focus;
    else if (k === 'ArrowUp') n = focus >= width ? focus - width : focus;
    else if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      act(focus);
      return;
    } else if (k === 'Delete' || k === 'Backspace') {
      e.preventDefault();
      act(focus, true);
      return;
    } else if (k === 'm' || k === 'M') return choose('mirror');
    else if (k === 's' || k === 'S') return choose('split');
    else if (k === 'e' || k === 'E') return choose('erase');
    else if (k === 'z' || k === 'Z') return undo();
    else if (k === 'h' || k === 'H') return takeHint();
    else return;
    e.preventDefault();
    setFocus(n);
    (gridRef.current?.children[n] as HTMLElement | undefined)?.focus();
  }

  const levelName =
    mode.kind === 'hand'
      ? `第 ${mode.index + 1} 关 · ${level.name}`
      : mode.kind === 'daily'
        ? '今日光路'
        : `随机 ${SIZES[mode.size].name}`;

  return (
    <div className="kit laser puzzle-workshop">
      <div className="puzzle-wing">
        <div className="puzzle-plate" aria-hidden="true" />
        <header className="kit-head">
          <div>
            <p className="kit-kicker">
              光学实验 · 已通关{' '}
              {HANDCRAFTED.filter((l) => records.stars[l.id]).length} /{' '}
              {HANDCRAFTED.length}
            </p>
            <h2 className="kit-sr">光线反射</h2>
          </div>
          <div className="kit-row">
            <button
              type="button"
              aria-pressed={mode.kind === 'daily'}
              disabled={!ready}
              onClick={() => load({ kind: 'daily' })}
            >
              <CalendarDays size={15} aria-hidden="true" /> 今日光路
              {dailyDone ? ' ✓' : ''}
            </button>
            <select
              aria-label="随机关卡尺寸"
              value={size}
              onChange={(e) => setSize(e.target.value as Size)}
            >
              {(Object.keys(SIZES) as Size[]).map((s) => (
                <option key={s} value={s}>
                  {SIZES[s].name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                load({
                  kind: 'random',
                  size,
                  seed: Math.floor(Math.random() * 1e9),
                })
              }
            >
              <Shuffle size={15} aria-hidden="true" /> 随机一关
            </button>
          </div>
        </header>

        <fieldset className="laser-levels kit-row" aria-label="手工关卡">
          {HANDCRAFTED.map((l, i) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={mode.kind === 'hand' && mode.index === i}
              onClick={() => load({ kind: 'hand', index: i })}
              aria-label={`第 ${i + 1} 关 ${l.name}${records.stars[l.id] ? `，最佳 ${records.stars[l.id]} 星` : ''}`}
            >
              <span>{i + 1}</span>
              <small aria-hidden="true">
                {'★'.repeat(records.stars[l.id] ?? 0) || '·'}
              </small>
            </button>
          ))}
        </fieldset>
      </div>
      <div className="puzzle-bench">
        <div className="kit-brief">
          <p>
            <strong>{levelName}</strong> <span>参考解 {level.par} 块</span>
          </p>
          <p className="kit-stats">
            <span>
              点亮 <strong data-testid="laser-hit">{t.hit.size}</strong>/
              {t.targets}
            </span>
            <span>
              已放 <strong>{used}</strong> 块
            </span>
            <span>
              提示 <strong>{hints}</strong>
            </span>
          </p>
          {t.solved && (
            <GameResult
              tone="win"
              title={`全部点亮！${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`}
              actions={[{ label: '下一关', primary: true, onClick: nextLevel }]}
            >
              用了 {used} 块{hints ? `，${hints} 次提示` : ''}
            </GameResult>
          )}
        </div>

        <div className="kit-row" role="toolbar" aria-label="工具">
          <button
            type="button"
            aria-label={`镜子 (M)，还剩 ${mirrorsLeft} 块`}
            aria-keyshortcuts="M"
            title="镜子 (M)"
            disabled={!level.mirrors}
            aria-pressed={tool === 'mirror'}
            onClick={() => choose('mirror')}
          >
            <span className="laser-icon" aria-hidden="true">
              ／
            </span>{' '}
            镜子 <b>{mirrorsLeft}</b>
          </button>
          <button
            type="button"
            aria-pressed={tool === 'split'}
            onClick={() => choose('split')}
            aria-label={`分光镜 (S)，还剩 ${splitLeft} 块`}
            aria-keyshortcuts="S"
            title="分光镜 (S)"
            disabled={level.splitters === 0}
          >
            <span className="laser-icon" aria-hidden="true">
              ⧄
            </span>{' '}
            分光镜 <b>{splitLeft}</b>
          </button>
          <button
            type="button"
            aria-pressed={tool === 'erase'}
            onClick={() => choose('erase')}
          >
            <Eraser size={15} aria-hidden="true" /> 移除
          </button>
          <button type="button" onClick={takeHint} disabled={t.solved}>
            <Lightbulb size={15} aria-hidden="true" /> 提示
          </button>
          <button
            type="button"
            title="撤销 (Z)"
            aria-label="撤销"
            disabled={!history.length}
            onClick={undo}
          >
            <Undo2 size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => load(mode, level)}
            aria-label="重来"
            title="重来 (R)"
            data-shortcut="r"
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>
        </div>

        <div
          className="laser-board"
          data-tool={tool}
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          <OpticalPlate level={level} placed={placed} t={t} locked={locked} />
          <fieldset
            ref={gridRef}
            className="laser-grid"
            aria-label={`${levelName} 棋盘`}
            style={{ gridTemplateColumns: `repeat(${width}, 1fr)` }}
          >
            {Array.from({ length: width * height }, (_, i) => (
              <button
                key={i}
                type="button"
                className={
                  level.grid[Math.floor(i / width)][i % width] === '.' &&
                  !placed.has(i)
                    ? 'is-empty'
                    : undefined
                }
                onKeyDown={onKey}
                tabIndex={i === focus ? 0 : -1}
                aria-label={`第 ${Math.floor(i / width) + 1} 行第 ${(i % width) + 1} 列，${describe(level, placed, i)}${t.lit.has(i) ? '，有光' : ''}`}
                onFocus={() => setFocus(i)}
                onClick={() => act(i)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  act(i, true);
                }}
              />
            ))}
          </fieldset>
        </div>
        <div className="laser-note" data-warn={!!note}>
          {note ||
            (tool === 'erase'
              ? '点自己放下的镜片即可移除。'
              : tool === 'split'
                ? '分光镜让光同时直行和转弯。再点一次旋转。'
                : mode.kind === 'hand' && mode.index === 0
                  ? '试着在光线与金色目标的同一列放镜子。再点一次旋转。'
                  : '点空格放镜子，再点一次旋转。金色锁标记固定镜片。')}
        </div>
      </div>
      <p className="kit-help">
        点空格放镜子，再点一下旋转 90°；右键或 Delete
        移除。键盘：方向键移动，回车/空格放置或旋转，M/S/E 切换工具，H 提示，R
        重来。光会穿过目标继续前进；分光镜让光一半直行、一半转弯。 Z
        撤销。参考件数不一定是最少件数。不用提示且用块数不超过参考解可得三星。
      </p>
      <p className="kit-sr" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
