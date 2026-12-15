'use client';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  CalendarDays,
  Check,
  Flag,
  RotateCcw,
  Lightbulb,
  ScanSearch,
  Shuffle,
  Zap,
} from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  FLAGGED,
  REVEALED,
  SWEEPER_LEVELS,
  countNearby,
  createSweeper,
  dailySweeperSeed,
  faultsRemaining,
  generateSweeperField,
  getSweeperLevel,
  loadSweeperRecords,
  mergeSweeperRecord,
  scanClue,
  revealCell,
  saveSweeperRecords,
  toggleFlag,
  type SweeperField,
  type SweeperLevelId,
  type SweeperRecords,
} from '@/lib/games/mech-sweeper';
import { useCue } from './atlas/sound';
import { TRACKS } from '@/lib/games/tracks';
import { TrackPicker, useTrack } from './atlas/track';
import './atlas/diagnostics.css';
import './mech-sweeper.css';

const subscribeHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
// Deterministic field for SSR and the first hydration pass.
const PREVIEW_SEED = 20_261_009;
const LONG_PRESS_MS = 420;
const DEFAULT_LEVEL: SweeperLevelId = 'cadet';

type Board = {
  level: SweeperLevelId;
  seed: number;
  daily: boolean;
  stop?: number;
};
type Today = { year: number; month: number; day: number };

function todayParts(): Today {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

function dailyBoard(level: SweeperLevelId, today: Today): Board {
  return {
    level,
    seed: dailySweeperSeed(today.year, today.month, today.day, level),
    daily: true,
  };
}

function randomSeed() {
  return Math.floor(Math.random() * 0x1_0000_0000);
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MechSweeper() {
  const ready = useSyncExternalStore(
    subscribeHydration,
    clientSnapshot,
    serverSnapshot,
  );
  return <SweeperDesk key={ready ? 'local' : 'preview'} ready={ready} />;
}

function SweeperDesk({ ready }: { ready: boolean }) {
  const track = useTrack('mech-sweeper');
  const cue = useCue();
  const [today] = useState(() => (ready ? todayParts() : null));
  const [loaded] = useState(() => (ready ? loadSweeperRecords() : null));
  const [records, setRecords] = useState<SweeperRecords>(
    () => loaded?.records ?? {},
  );
  const [storage, setStorage] = useState(() => loaded?.status ?? 'empty');
  const [board, setBoard] = useState<Board>(() =>
    today
      ? dailyBoard(DEFAULT_LEVEL, today)
      : { level: DEFAULT_LEVEL, seed: PREVIEW_SEED, daily: false },
  );
  const field = useMemo(
    () => generateSweeperField(board.level, board.seed),
    [board.level, board.seed],
  );
  // Bumping the round remounts the session on the same field ("重试本张").
  const [round, setRound] = useState(0);

  const pickLevel = (level: SweeperLevelId) => {
    if (!ready || !today) return;
    cue('reset');
    setBoard(
      board.daily
        ? dailyBoard(level, today)
        : { level, seed: randomSeed(), daily: false },
    );
  };

  return (
    <section className="sweeper-game diag-desk" aria-labelledby="sweeper-title">
      <div className="sweeper-console diag-console" aria-busy={!ready}>
        <div className="diag-wing">
          <div className="diag-plate" aria-hidden="true" />
          <header className="sweeper-heading diag-heading">
            <div>
              <span>月面工作站 · 信号扫描</span>
              <h2 id="sweeper-title">把月面上的故障点标出来</h2>
            </div>
            <ScanSearch size={20} strokeWidth={1.5} aria-hidden="true" />
          </header>
          <p id="sweeper-rule">
            数字是周围八格的故障数。右键或长按插旗。旗数与数字相等后，点数字能一次扫开其余格。
          </p>
          <ToggleGroup
            disabled={!ready}
            value={[board.level]}
            onValueChange={(v) => {
              if (v.length) pickLevel(v[0] as SweeperLevelId);
            }}
            aria-label="选择扫描难度"
            className="sweeper-levels diag-levels"
          >
            {SWEEPER_LEVELS.map((level) => (
              <ToggleGroupItem value={level.id} key={level.id}>
                <span>{level.label}</span>
                <small>
                  {level.cols}×{level.rows} · {level.mines} 故障
                </small>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="sweeper-board-switch diag-switch">
            <span>
              {board.daily ? (
                <>
                  <CalendarDays size={13} aria-hidden="true" />
                  今日检修 · {today?.month} 月 {today?.day} 日
                </>
              ) : (
                <>扫描编号 #{board.seed.toString(16).toUpperCase()}</>
              )}
            </span>
            <div>
              {!board.daily && (
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() =>
                    today && setBoard(dailyBoard(board.level, today))
                  }
                >
                  <CalendarDays size={14} aria-hidden="true" />
                  回到今日
                </button>
              )}
              <button
                type="button"
                disabled={!ready}
                onClick={() =>
                  setBoard({
                    level: board.level,
                    seed: randomSeed(),
                    daily: false,
                  })
                }
              >
                <Shuffle size={14} aria-hidden="true" />
                换一张
              </button>
            </div>
          </div>
          <TrackPicker
            id="mech-sweeper"
            progress={track}
            active={board.stop}
            start={(stop) => {
              const { option, seed } = TRACKS['mech-sweeper'].stops[stop];
              cue('reset');
              setBoard({ level: option, seed, stop, daily: false });
            }}
          />
        </div>
        <SweeperSession
          key={`${field.level}:${field.seed}:${round}`}
          field={field}
          ready={ready}
          best={records[field.level]}
          onRetry={() => setRound(round + 1)}
          onWin={(result) => {
            track.finish(board.stop, result.seconds);
            const next = mergeSweeperRecord(records, field.level, result);
            setRecords(next);
            setStorage(saveSweeperRecords(next));
          }}
        />
      </div>
      <output className="sweeper-storage diag-storage">
        {!ready
          ? '正在启动扫描仪…'
          : storage === 'unavailable'
            ? '浏览器暂时无法保存记录，仍可继续玩。'
            : storage === 'invalid'
              ? '旧记录无法读取，已重新开始计分；新记录只保存在当前浏览器。'
              : '各难度的最佳用时与通关次数保存在当前浏览器；进行中的扫描不存档。'}
      </output>
    </section>
  );
}

function SweeperSession({
  field,
  ready,
  best,
  onRetry,
  onWin,
}: {
  field: SweeperField;
  ready: boolean;
  best: SweeperRecords[SweeperLevelId];
  onRetry: () => void;
  onWin: (result: { seconds: number; clean: boolean }) => void;
}) {
  const level = getSweeperLevel(field.level);
  const { cols, rows } = level;
  const cue = useCue();
  const [consult, setConsult] = useState(false);
  const [game, setGame] = useState(() => createSweeper(field));
  const [flagMode, setFlagMode] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [finished, setFinished] = useState<number | null>(null);
  const [focus, setFocus] = useState(field.start);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const press = useRef<{
    index: number;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const suppressClick = useRef<number | null>(null);

  const nearby = useMemo(
    () => countNearby(level, game.mines),
    [level, game.mines],
  );
  const clue = consult ? scanClue(level, game.marks, nearby) : null;
  const description = clue
    ? `第 ${Math.floor(clue.center / cols) + 1} 行第 ${(clue.center % cols) + 1} 列的数字是 ${nearby[clue.center]}，周围有 ${clue.flags} 面旗。` +
      (clue.kind === 'conflict'
        ? '这里的旗数与数字矛盾，先检查插旗位置。'
        : (clue.flags ? '若插旗正确，' : '') +
          '圈出的 ' +
          clue.cells.length +
          ' 格' +
          (clue.kind === 'safe' ? '都可以扫描。' : '都应插旗。'))
    : null;
  const over = game.status === 'won' || game.status === 'lost';
  const elapsed =
    finished ??
    (startedAt === null
      ? 0
      : Math.max(0, Math.floor((now - startedAt) / 1000)));

  useEffect(() => {
    if (startedAt === null || over) return;
    const timer = setInterval(() => setNow(performance.now()), 500);
    return () => clearInterval(timer);
  }, [startedAt, over]);
  useEffect(
    () => () => {
      if (press.current) clearTimeout(press.current.timer);
    },
    [],
  );

  const apply = (next: typeof game, clock: number) => {
    if (next === game) return;
    setConsult(false);
    cue(
      next.status === 'won'
        ? 'win'
        : next.status === 'lost'
          ? 'lose'
          : next.shorted.length > game.shorted.length
            ? 'block'
            : next.moves === game.moves
              ? 'flag'
              : 'open',
      next.moves % 5,
    );
    setGame(next);
    const began = startedAt ?? clock;
    if (startedAt === null && next.moves > 0) setStartedAt(began);
    setNow(clock);
    if (next.status === 'won' || next.status === 'lost') {
      const seconds = Math.max(1, Math.round((clock - began) / 1000));
      setFinished(seconds);
      if (next.status === 'won')
        onWin({ seconds, clean: next.shorted.length === 0 });
    }
  };

  const flag = (index: number, clock: number) => {
    if (!ready) return;
    apply(toggleFlag(game, index), clock);
  };
  const open = (index: number, clock: number) => {
    if (!ready) return;
    if (flagMode && game.marks[index] !== REVEALED) flag(index, clock);
    else apply(revealCell(game, index), clock);
  };

  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };
  const startPress = (
    event: PointerEvent<HTMLButtonElement>,
    index: number,
  ) => {
    suppressClick.current = null;
    if (event.pointerType === 'mouse' || over) return;
    cancelPress();
    const clock = event.timeStamp;
    press.current = {
      index,
      timer: setTimeout(() => {
        press.current = null;
        suppressClick.current = index;
        flag(index, clock + LONG_PRESS_MS);
        navigator.vibrate?.(18);
      }, LONG_PRESS_MS),
    };
  };

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const r = Math.floor(index / cols);
    const c = index % cols;
    if (event.key === 'f' || event.key === 'F') {
      event.preventDefault();
      flag(index, event.timeStamp);
      return;
    }
    const target =
      event.key === 'ArrowUp'
        ? r > 0 && index - cols
        : event.key === 'ArrowDown'
          ? r < rows - 1 && index + cols
          : event.key === 'ArrowLeft'
            ? c > 0 && index - 1
            : event.key === 'ArrowRight'
              ? c < cols - 1 && index + 1
              : null;
    if (target === null) return;
    event.preventDefault();
    if (target === false) return;
    setFocus(target);
    cells.current[target]?.focus();
  };

  const label = (index: number) => {
    const r = Math.floor(index / cols) + 1;
    const c = (index % cols) + 1;
    const mark = game.marks[index];
    const mine = game.mines[index];
    let state: string;
    if (game.status === 'lost' && game.shorted.at(-1) === index)
      state = '短路点';
    else if (mark === FLAGGED)
      state = game.shorted.includes(index)
        ? '保险丝熔断，已暴露的故障'
        : game.status === 'lost' && !mine
          ? '误标的检修旗'
          : '检修旗';
    else if (mark === REVEALED)
      state = nearby[index] ? `信号 ${nearby[index]}` : '安全，周围无故障';
    else if (game.status === 'lost' && mine) state = '故障模块';
    else
      state =
        game.status === 'ready' && index === field.start
          ? '未扫描，扫描起点'
          : '未扫描';
    return `第 ${r} 行第 ${c} 列，${state}`;
  };

  return (
    <div className={`sweeper-play diag-play is-${game.status}`}>
      <div className="sweeper-stats diag-stats">
        <span>
          <strong>{String(faultsRemaining(game)).padStart(2, '0')}</strong>{' '}
          待标故障
        </span>
        <span>
          <strong>{formatTime(elapsed)}</strong>
        </span>
        <span title="保险丝可以吸收一次短路">
          <Zap size={13} aria-hidden="true" />
          <strong>{game.fusesLeft}</strong> 保险丝
        </span>
      </div>
      <fieldset
        className="sweeper-board"
        style={{ '--sweeper-cols': cols } as CSSProperties}
        aria-label={`${cols} × ${rows} 检修舱`}
        aria-describedby="sweeper-rule"
      >
        {game.marks.map((mark, index) => {
          const mine = game.mines[index];
          const boom = game.status === 'lost' && game.shorted.at(-1) === index;
          const showMine = game.status === 'lost' && mine && mark !== FLAGGED;
          const wrongFlag = game.status === 'lost' && mark === FLAGGED && !mine;
          const blown = mark === FLAGGED && game.shorted.includes(index);
          const r = Math.floor(index / cols);
          const c = index % cols;
          const tip =
            clue?.center === index
              ? 'is-readout'
              : clue?.cells.includes(index)
                ? 'is-suggested'
                : '';
          return (
            <button
              key={index}
              ref={(node) => {
                cells.current[index] = node;
              }}
              type="button"
              tabIndex={index === focus ? 0 : -1}
              data-n={mark === REVEALED ? nearby[index] : undefined}
              className={[
                'sweeper-cell',
                tip,
                mark === REVEALED ? 'is-open' : '',
                mark === FLAGGED ? 'is-flag' : '',
                blown ? 'is-blown' : '',
                showMine ? 'is-fault' : '',
                boom ? 'is-boom' : '',
                wrongFlag ? 'is-wrong' : '',
                game.status === 'ready' && index === field.start
                  ? 'is-start'
                  : '',
              ].join(' ')}
              style={{ '--delay': `${(r + c) * 22}ms` } as CSSProperties}
              aria-label={
                label(index) +
                (tip === 'is-readout' ? '，推理依据' : tip ? '，推理涉及' : '')
              }
              aria-disabled={!ready || over || undefined}
              onFocus={() => setFocus(index)}
              onPointerDown={(event) => startPress(event, index)}
              onPointerUp={cancelPress}
              onPointerLeave={cancelPress}
              onPointerCancel={cancelPress}
              onClick={(event) => {
                if (suppressClick.current === index) {
                  suppressClick.current = null;
                  return;
                }
                if (event.shiftKey) flag(index, event.timeStamp);
                else open(index, event.timeStamp);
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                // Touch long-press already flagged this cell.
                if (suppressClick.current === index) return;
                flag(index, event.timeStamp);
              }}
              onKeyDown={(event) => onKey(event, index)}
            >
              {game.status === 'ready' &&
                index === field.start &&
                mark !== FLAGGED && (
                  <svg
                    className="sweeper-radar"
                    viewBox="0 0 40 40"
                    aria-hidden="true"
                  >
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="2"
                    />
                    <circle cx="20" cy="20" r="4" fill="currentColor" />
                    <path
                      d="M20 20V4a16 16 0 0 1 14 24Z"
                      fill="currentColor"
                      opacity=".38"
                    />
                    <path
                      d="M20 8V0M20 40v-8M0 20h8m24 0h8"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                )}
              {mark === REVEALED && nearby[index] ? nearby[index] : null}
              {mark === FLAGGED && (
                <Flag size={13} strokeWidth={2} aria-hidden="true" />
              )}
              {(showMine || boom) && (
                <span className="sweeper-fault" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </fieldset>
      <output className="sweeper-feedback diag-feedback" aria-live="polite">
        {game.status === 'won' ? (
          <>
            <Check size={15} aria-hidden="true" />
            检修完成！用时 {formatTime(elapsed)}
            {game.shorted.length ? '，熔断了 1 根保险丝。' : '，零短路。'}
          </>
        ) : game.status === 'lost' ? (
          '短路了！故障模块已全部显示，可以重试本张或换一张。'
        ) : consult ? (
          (description ??
          '暂时没有只看一个数字就能确定的格子。试着对照相邻数字。')
        ) : game.shorted.length ? (
          '保险丝熔断，替你挡下一次短路。下一次就没有了。'
        ) : flagMode ? (
          '标记模式：点击未扫描的格子插上或拔掉检修旗。'
        ) : game.status === 'ready' ? (
          '从亮着雷达的起点开始。第一次扫描任何格子都安全。'
        ) : faultsRemaining(game) < 0 ? (
          '标记数已超过故障总数，先检查插旗位置。'
        ) : (
          `还有 ${faultsRemaining(game)} 个故障待标记。`
        )}
      </output>
      <div className="sweeper-actions diag-actions">
        <button
          type="button"
          aria-pressed={flagMode}
          className={flagMode ? 'is-active' : ''}
          disabled={!ready || over}
          onClick={() => {
            cue('select');
            setFlagMode(!flagMode);
            setConsult(false);
          }}
        >
          <Flag size={15} aria-hidden="true" />
          标记
        </button>
        <button
          type="button"
          aria-pressed={consult}
          disabled={!ready || game.status !== 'playing'}
          title="根据一个已知数字推理下一步"
          onClick={() => {
            cue(consult ? 'select' : 'hint');
            setConsult(!consult);
          }}
        >
          <Lightbulb size={15} aria-hidden="true" />
          推理
        </button>
        <button
          type="button"
          aria-label="重试本张扫描，故障位置不变"
          disabled={!ready || game.status === 'ready'}
          onClick={() => {
            cue('reset');
            onRetry();
          }}
        >
          <RotateCcw size={15} aria-hidden="true" />
          重试本张
        </button>
      </div>
      <div className="sweeper-progress diag-progress">
        <span>
          {level.label} · {cols}×{rows}
          {level.fuses ? ` · ${level.fuses} 根备用保险丝` : ''}
        </span>
        <span>
          {best
            ? `最佳 ${formatTime(best.seconds)} · 通关 ${best.wins} 次（零短路 ${best.clean}）`
            : '还没有这个难度的记录'}
        </span>
      </div>
    </div>
  );
}
