'use client';
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Hourglass,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import {
  LEVELS,
  TIMELOOP_RECORDS_KEY,
  emptyTimeloopRecords,
  key,
  mergeTimeloopRecord,
  parseMap,
  simulate,
  validateTimeloopRecords,
  type Move,
} from '@/lib/games/timeloop';
import { useLocalRecords, useReducedMotion } from './kit';
import './kit.css';
import { focusResultBoard, GameResult } from './result';
import './palette.css';
import { Traveller } from './atlas/stage-pieces';
import { Walkthrough, RouteStrip } from './atlas/route-strip';
import { useCue } from './atlas/sound';
import './timeloop.css';

const EMPTY = emptyTimeloopRecords();
const KEY_MOVE: Record<string, Move> = {
  ArrowUp: 'U',
  ArrowDown: 'D',
  ArrowLeft: 'L',
  ArrowRight: 'R',
  w: 'U',
  s: 'D',
  a: 'L',
  d: 'R',
  W: 'U',
  S: 'D',
  A: 'L',
  D: 'R',
  ' ': 'W',
  '.': 'W',
};
const MOVE_NAME: Record<Move, string> = {
  U: '上',
  D: '下',
  L: '左',
  R: '右',
  W: '等待',
};

export function TimeLoop() {
  const cue = useCue();
  const reduced = useReducedMotion();
  const [records, saveRecords] = useLocalRecords(
    TIMELOOP_RECORDS_KEY,
    validateTimeloopRecords,
    EMPTY,
  );
  const [level, setLevel] = useState(0);
  const [loops, setLoops] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [announce, setAnnounce] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const lv = LEVELS[level];
  const map = parseMap(lv.rows);
  const sim = simulate(map, loops, current);
  const won = sim.won;
  const outOfTime = !won && current.length >= lv.loopLen;
  const canRewind =
    !won && current.length > 0 && loops.length + 1 < lv.maxLoops;

  function load(i: number) {
    focusResultBoard(rootRef.current?.querySelector<HTMLElement>('.tl-board'));
    const k = (i + LEVELS.length) % LEVELS.length;
    cue('reset');
    setLevel(k);
    setLoops([]);
    setCurrent('');
    setAnnounce(`第 ${k + 1} 关：${LEVELS[k].name}。${LEVELS[k].tip}`);
  }
  function act(mv: Move) {
    if (won) return;
    if (outOfTime) {
      setAnnounce('这一轮的时间用完了：回溯（T）或撤销（Z）');
      return;
    }
    const next = current + mv;
    const s = simulate(map, loops, next);
    if (mv !== 'W' && s.me.x === sim.me.x && s.me.y === sim.me.y) {
      cue('block');
      setAnnounce(`向${MOVE_NAME[mv]}走不通`);
      return;
    }
    if (!s.won)
      cue(
        s.open.size > sim.open.size
          ? 'connect'
          : s.open.size < sim.open.size
            ? 'erase'
            : mv === 'W'
              ? 'tick'
              : 'move',
      );
    setCurrent(next);
    if (s.won) {
      const total = [...loops, next].reduce((n, l) => n + l.length, 0);
      saveRecords(mergeTimeloopRecord(records, lv.id, loops.length + 1, total));
      setAnnounce(`逃出去了！用了 ${loops.length + 1} 轮`);
    } else if (s.stuck.length > sim.stuck.length)
      setAnnounce('有个过去的自己被门挡住了，和录像对不上');
    else if (next.length >= lv.loopLen) setAnnounce('时间到，按 T 回溯');
  }
  function rewind() {
    if (!canRewind) {
      setAnnounce(
        loops.length + 1 >= lv.maxLoops
          ? `本关最多 ${lv.maxLoops} 轮`
          : '这一轮还没有动作',
      );
      return;
    }
    cue('rewind');
    setLoops([...loops, current]);
    setCurrent('');
    setAnnounce(
      `回溯！第 ${loops.length + 2} 轮开始，${loops.length + 1} 个过去的自己会重演`,
    );
  }
  function undo() {
    if (current || loops.length) cue('undo');
    if (current) setCurrent(current.slice(0, -1));
    else if (loops.length) {
      setCurrent(loops[loops.length - 1]);
      setLoops(loops.slice(0, -1));
      setAnnounce('撤回到上一轮的结尾');
    }
  }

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
      if (t?.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter'))
        return;
      const mv = KEY_MOVE[e.key];
      if (mv) {
        e.preventDefault();
        act(mv);
      } else if (e.key === 't' || e.key === 'T' || e.key === 'Enter') {
        e.preventDefault();
        rewind();
      } else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') {
        e.preventDefault();
        undo();
      } else if (e.key === 'r' || e.key === 'R') load(level);
      else if ((e.key === 'n' || e.key === 'N') && won) load(level + 1);
    };
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const on = (e: KeyboardEvent) => keyRef.current(e);
    root.addEventListener('keydown', on);
    return () => root.removeEventListener('keydown', on);
  }, []);

  function onDown(e: RPointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    swipe.current = { x: e.clientX, y: e.clientY };
  }
  function onUp(e: RPointerEvent<HTMLDivElement>) {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.hypot(dx, dy) < 18) return;
    act(
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U',
    );
  }

  const cells: React.ReactNode[] = [];
  lv.rows.forEach((row, y) =>
    Array.from(row).forEach((ch, x) => {
      const k = key(x, y);
      const plate = map.plates.get(k);
      const door = map.doors.get(k);
      let cls = 'tl-cell';
      let label = '';
      if (ch === '#') cls += ' is-wall';
      else if (plate) {
        cls += ` is-plate${sim.open.has(plate) ? ' is-down' : ''}`;
        label = plate;
      } else if (door) {
        const inv = door.startsWith('!');
        const letter = door.replace('!', '');
        const open = inv ? !sim.open.has(letter) : sim.open.has(letter);
        cls += ` is-door${inv ? ' is-inverse' : ''}${open ? ' is-open' : ''}`;
        label = inv ? ch : letter.toUpperCase();
      } else if (ch === 'E') {
        cls += ' is-exit';
        label = '出';
      } else if (ch === 'S') cls += ' is-start';
      if (ch !== '#' && ch !== '.' && ch !== 'S')
        cells.push(
          <span
            key={k}
            className={cls}
            data-letter={door?.replace('!', '') ?? plate}
            title={
              door
                ? door.startsWith('!')
                  ? '反向门，踏板 ' + door.slice(1) + ' 空着才开'
                  : '踩住踏板 ' + door + ' 开门'
                : plate
                  ? '踏板 ' + plate
                  : '出口'
            }
            style={{ gridColumn: x + 1, gridRow: y + 1 }}
          >
            {label}
          </span>,
        );
      else if (ch === '#' || ch === 'S')
        cells.push(
          <span
            key={k}
            className={cls}
            style={{ gridColumn: x + 1, gridRow: y + 1 }}
          />,
        );
    }),
  );

  const best = records.best[lv.id];
  const aligned =
    loops.every((v, i) => v === lv.solution[i]) &&
    lv.solution[loops.length]?.startsWith(current);
  const nextFrame = simulate(map, loops, current + 'W');
  const stateTip = sim.stuck.length
    ? '影子的路线被挡住了，撤销或重录可以调整时机。'
    : won
      ? '出口已抵达。'
      : outOfTime
        ? '时间用完了。'
        : canRewind && map.plates.has(key(sim.me.x, sim.me.y))
          ? '现在回溯，录像中的你会留在踏板上。'
          : loops.length
            ? '每走一步，过去的你也会向前一拍。'
            : '移动会开始录像，点「等」可以多留一拍。';
  const solved = LEVELS.filter((l) => records.best[l.id]).length;
  const doorText = [...map.doors.entries()]
    .map(([k, d]) => {
      const letter = d.replace('!', '');
      const open = d.startsWith('!')
        ? !sim.open.has(letter)
        : sim.open.has(letter);
      return `${d.startsWith('!') ? '反向门' : '门'}${letter.toUpperCase()}${open ? '开' : '关'}（第 ${Number(k.split(',')[1]) + 1} 行第 ${Number(k.split(',')[0]) + 1} 列）`;
    })
    .join('，');
  return (
    <div className="kit timeloop theatre" ref={rootRef}>
      <div className="theatre-wing">
        <div className="theatre-plate" aria-hidden="true" />
        <header className="kit-head">
          <div>
            <p className="kit-kicker">
              {level < 10 ? '初识回溯' : '钟楼深处'} · {level + 1}/
              {LEVELS.length} · 已通关 {solved}
            </p>
            <h2>
              {level + 1}. {lv.name}
            </h2>
          </div>
          <div className="kit-row">
            <button
              type="button"
              onClick={() => load(level - 1)}
              aria-label="上一关"
            >
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <select
              aria-label="选择关卡"
              value={level}
              onChange={(e) => load(Number(e.target.value))}
            >
              {LEVELS.map((l, i) => (
                <option key={l.id} value={i}>
                  {i + 1}. {l.name}
                  {records.best[l.id] ? ' ✓' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => load(level + 1)}
              aria-label="下一关"
            >
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </header>
        <p className="kit-brief">{lv.tip}</p>
        <div className="kit-row">
          <span className="kit-stats">
            <span>
              第 <strong className="kit-mono">{loops.length + 1}</strong>/
              {lv.maxLoops} 轮
            </span>
            <span>
              时间{' '}
              <strong className="kit-mono" data-testid="tl-time">
                {current.length}
              </strong>
              /{lv.loopLen}
            </span>
            {best && (
              <span>
                最佳 {best.loops} 轮 · {best.moves} 步
              </span>
            )}
          </span>
          <button
            type="button"
            className="kit-primary"
            onClick={rewind}
            disabled={!canRewind}
          >
            <Hourglass size={15} aria-hidden="true" /> 回溯 (T)
          </button>
          <button
            type="button"
            onClick={undo}
            disabled={!current && !loops.length}
          >
            <Undo2 size={15} aria-hidden="true" /> 撤销 (Z)
          </button>
          <button type="button" onClick={() => load(level)}>
            <RotateCcw size={15} aria-hidden="true" /> 重来 (R)
          </button>
        </div>
        <Walkthrough
          key={lv.id}
          solution={lv.solution}
          loop={loops.length}
          next={aligned ? current.length : -1}
        />
      </div>
      <div className="theatre-pit">
        {won && (
          <GameResult
            tone="win"
            title={`逃出去了！用了 ${loops.length + 1} 轮`}
            actions={[
              { label: '重玩', shortcut: 'R', onClick: () => load(level) },
              {
                label: '下一关',
                primary: true,
                shortcut: 'N',
                onClick: () => load(level + 1),
              },
            ]}
          />
        )}
        {outOfTime && (
          <output className="kit-bad">
            时间到。
            {canRewind
              ? '按 T 回溯，让这一轮成为过去的自己。'
              : '轮数用完了，撤销或重来吧。'}
          </output>
        )}
        {sim.stuck.length > 0 && !won && (
          <p className="kit-help">
            ⚠ 第 {sim.stuck.map((i) => i + 1).join('、')}{' '}
            轮的自己被门挡住，没能照录像走。
          </p>
        )}
        <div
          className={`tl-board${reduced ? ' is-still' : ''}`}
          style={{ ['--w' as string]: map.w, ['--h' as string]: map.h }}
          // Keyboard-driven game surface, same as the maze canvas.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          aria-label={`时间回溯棋盘，${map.w}×${map.h}。你在第 ${sim.me.y + 1} 行第 ${sim.me.x + 1} 列，出口在第 ${map.exit.y + 1} 行第 ${map.exit.x + 1} 列。${doorText}。方向键移动，空格等待，T 回溯。`}
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={() => {
            swipe.current = null;
          }}
        >
          {cells}
          {!outOfTime &&
            !won &&
            nextFrame.past.map((p, i) =>
              p.x === sim.past[i].x && p.y === sim.past[i].y ? null : (
                <i
                  key={i}
                  className="tl-echo"
                  style={{ gridRow: p.y + 1, gridColumn: p.x + 1 }}
                  aria-hidden="true"
                />
              ),
            )}
          {sim.past.map((p, i) => (
            <span
              key={`past-${i}`}
              className={`tl-self is-past${sim.stuck.includes(i) ? ' is-stuck' : ''}`}
              style={{ transform: `translate(${p.x * 100}%, ${p.y * 100}%)` }}
              title={`第 ${i + 1} 轮的自己`}
            >
              <Traveller />
              <small>{i + 1}</small>
            </span>
          ))}
          <span
            className="tl-self is-me"
            style={{
              transform: `translate(${sim.me.x * 100}%, ${sim.me.y * 100}%)`,
            }}
            title="现在的你"
          >
            <Traveller />
          </span>
        </div>
        <fieldset className="maze-pad tl-pad" aria-label="方向键">
          {(
            [
              ['U', ArrowUp, 'n'],
              ['L', ArrowLeft, 'w'],
              ['D', ArrowDown, 's'],
              ['R', ArrowRight, 'e'],
            ] as const
          ).map(([d, Icon, cls]) => (
            <button
              key={d}
              type="button"
              className={`is-${cls}`}
              onClick={() => act(d)}
              aria-label={`向${MOVE_NAME[d]}`}
            >
              <Icon size={18} aria-hidden="true" />
            </button>
          ))}
          <button type="button" className="is-wait" onClick={() => act('W')}>
            等
          </button>
        </fieldset>
        <div
          className="tl-clock"
          style={{
            ['--ticks' as string]:
              lv.loopLen > 16 ? Math.ceil(lv.loopLen / 2) : lv.loopLen,
          }}
        >
          <p>{stateTip}</p>
          {loops.map((tape, i) => (
            <RouteStrip
              key={i}
              tape={tape}
              label={'影子 ' + (i + 1)}
              index={current.length}
              length={lv.loopLen}
            />
          ))}
          <RouteStrip
            tape={current}
            label="现在"
            index={current.length}
            length={lv.loopLen}
          />
        </div>
        <div className="tl-codes">
          {[...new Set(map.doors.values())].map((d) => {
            const inverted = d.startsWith('!'),
              letter = d.replace('!', ''),
              on = sim.open.has(letter),
              open = inverted ? !on : on;
            return (
              <span key={d} data-open={open}>
                <b>{letter}</b>
                {inverted ? ' 松开 → ' : ' 踩下 → '}
                {inverted
                  ? ({ a: 'X', b: 'Y', c: 'Z' } as Record<string, string>)[
                      letter
                    ]
                  : letter.toUpperCase()}{' '}
                {open ? '已开' : '已关'}
              </span>
            );
          })}
        </div>
      </div>
      <p className="kit-help">
        方向键/WASD 走一格，空格或「等」原地等一拍；T（或
        Enter）回溯：这一轮的录像交给“过去的自己”，
        你从起点重新出发，所有人同时开跑。下一拍的位置用虚线圈标出。踩住小写踏板打开同字母的门，红框反向门
        X、Y、Z 要分别松开 a、b、c。Z 撤销，R 重来。
      </p>
      <p className="kit-sr" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
