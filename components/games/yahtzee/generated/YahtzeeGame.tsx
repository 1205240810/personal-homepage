// Synced from standalone/yahtzee/src by scripts/sync-standalone-games.mjs. Edit the standalone source.
import {
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  type CSSProperties,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  bonusFor,
  categories,
  Category,
  descriptions,
  Difficulty,
  initial,
  labels,
  options,
  restore,
  roll,
  score,
  State,
  STORAGE,
  total,
  upper,
  bestScore,
} from './logic';
import {
  courses,
  harbors,
  goals,
  goalName,
  odds,
  keepMask,
  percent,
  bestRoute,
  printStyle,
  restoreCourses,
  routeKey,
  type Goal,
} from './regatta';
import { createAudio, type AudioEvent } from './audio';
import { requestHold, type HoldDecision } from './ai';
import './styles.css';
// Phones and touch screens get a compact score picker right under the dice, so
// players do not have to scroll down to the score card after every roll.
const QUICK_QUERY = '(max-width: 690px), (pointer: coarse)';
const subscribeQuick = (notify: () => void) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia(QUICK_QUERY);
  mq.addEventListener?.('change', notify);
  return () => mq.removeEventListener?.('change', notify);
};
const quickSnapshot = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.(QUICK_QUERY).matches;
const quickServerSnapshot = () => false;
export type YahtzeeGameProps = {
  onExit?: () => void;
  onComplete?: (result: {
    player: number;
    ai: number;
    winner: 'player' | 'ai' | 'draw';
  }) => void;
  persist?: boolean;
  className?: string;
  globalKeyboard?: boolean;
  hostPaused?: boolean;
  /** Individual harbor views for the website. The portable edition uses its embedded sheet. */
  sceneUrl?: (index: number) => string;
};
const pipPlaces: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
// Opposite faces add up to seven. Reorient the whole cube for each roll.
const faceAngles = [
  '0deg 0deg',
  '0deg -90deg',
  '90deg 0deg',
  '-90deg 0deg',
  '0deg 90deg',
  '0deg 180deg',
];
function Die({
  value,
  held,
  index,
  disabled,
  rolling,
  onClick,
  caption,
  rollKey,
  canHold,
}: {
  value: number;
  held: boolean;
  index: number;
  disabled: boolean;
  rolling: boolean;
  onClick: () => void;
  caption?: string;
  rollKey?: string;
  canHold?: boolean;
}) {
  const [rx, ry] = faceAngles[value - 1].split(' ');
  return (
    <button
      type="button"
      className={`yd-die ${held ? 'is-held' : ''} ${rolling && !held ? 'is-rolling' : ''}`}
      aria-label={`骰子 ${index + 1}，${value} 点，${held ? '已保留' : '未保留'}`}
      aria-pressed={held}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="yd-perspective" aria-hidden="true">
        <span
          key={held ? 'kept' : rollKey}
          className="yd-cube"
          style={
            {
              '--rx': rx,
              '--ry': ry,
              '--drift': (index - 2) * 12 + 'px',
            } as CSSProperties
          }
        >
          {Array.from({ length: 6 }, (_, face) => (
            <span
              className="yd-face"
              key={face}
              data-front={face + 1 === value}
              data-face={face + 1}
            >
              {Array.from({ length: 9 }, (_, i) => (
                <i
                  key={i}
                  className={pipPlaces[face + 1].includes(i) ? 'pip' : ''}
                />
              ))}
            </span>
          ))}
        </span>
      </span>
      <span className="yd-hold" aria-hidden="true">
        {held ? '已保留' : (caption ?? (canHold ? '点击保留' : '·'))}
      </span>
    </button>
  );
}
type SceneUrl = YahtzeeGameProps['sceneUrl'];
function viewStyle(index: number, sceneUrl: SceneUrl) {
  return sceneUrl
    ? {
        backgroundImage: `url(${sceneUrl(index)})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : printStyle(index);
}

function Seascape({ index, sceneUrl }: { index: number; sceneUrl: SceneUrl }) {
  return (
    <div className="yd-sea" aria-hidden="true">
      <div key={index} style={viewStyle(index, sceneUrl)} />
    </div>
  );
}
function SailingSchool({
  sceneUrl,
  index,
  done,
  setIndex,
  finish,
  sound,
}: {
  sceneUrl: SceneUrl;
  index: number;
  done: number[];
  setIndex: (i: number) => void;
  finish: (i: number) => void;
  sound: (e: AudioEvent) => void;
}) {
  const [mask, keep] = useState(0);
  const [checked, check] = useState(false);
  const question = courses[index];
  const best = useMemo(() => bestRoute(question), [question]);
  const picked = keepMask(question.dice, mask);
  const chance = odds(picked, question.goal);
  const success = best.wins * chance.all === chance.wins * best.all;
  const port = Math.floor(index / 2);
  function select(i: number) {
    keep(0);
    check(false);
    setIndex(i);
  }
  const next =
    [...courses.keys()].find((i) => i > index && !done.includes(i)) ??
    [...courses.keys()].find((i) => !done.includes(i));
  return (
    <div className="yd-school">
      <div className="yd-chart" aria-label="选择航段">
        {harbors.map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={port === i}
            aria-label={
              name +
              ' · 已过 ' +
              [i * 2, i * 2 + 1].filter((n) => done.includes(n)).length +
              ' 题'
            }
            onClick={() =>
              select(
                i * 2 +
                  Number(done.includes(i * 2) && !done.includes(i * 2 + 1)),
              )
            }
          >
            <span style={viewStyle(i, sceneUrl)} />
            <b>{name}</b>
            <small>
              {[0, 1].map((n) => (
                <i key={n} data-lit={done.includes(i * 2 + n)} />
              ))}
            </small>
          </button>
        ))}
      </div>
      <div className="yd-school-sub">
        <span>
          {harbors[port]} · {index + 1} / {courses.length}
        </span>
        {[0, 1].map((i) => (
          <button
            key={i}
            type="button"
            aria-pressed={index % 2 === i}
            onClick={() => select(port * 2 + i)}
          >
            第 {i + 1} 题{done.includes(port * 2 + i) ? ' ✓' : ''}
          </button>
        ))}
      </div>
      <div className="yd-felt">
        <Seascape index={port} sceneUrl={sceneUrl} />
        <h3>目标 · {goalName(question.goal)}</h3>
        <div className="yd-dices">
          {question.dice.map((d, i) => (
            <Die
              value={d}
              index={i}
              disabled={false}
              canHold
              key={i}
              rolling={false}
              held={!!(mask & (1 << i))}
              onClick={() => {
                keep(mask ^ (1 << i));
                check(false);
                sound('tap');
              }}
            />
          ))}
        </div>
        <p className="yd-dice-hint">
          只剩一次重掷，点选要保留的骰子。也可以全留或全掷。
        </p>
      </div>
      <div className="yd-proof" aria-live="polite">
        <strong>
          {checked
            ? success
              ? '已达到最高命中率'
              : '还可以提高命中率'
            : '已保留 ' + picked.length + ' 枚'}
        </strong>
        <span>
          {checked
            ? '你的命中率 ' + percent(chance) + ' · 最高 ' + percent(best)
            : '找出命中率最高的留法'}
        </span>
        {checked && (
          <p>
            {question.why}{' '}
            {success
              ? ''
              : '试试留 ' +
                keepMask(question.dice, best.mask).join('、') +
                '。'}
          </p>
        )}
      </div>
      <div className="yd-try">
        <button
          type="button"
          onClick={() => {
            check(false);
            keep(0);
          }}
        >
          重选
        </button>
        <button
          type="button"
          className="yd-roll"
          onClick={() => {
            if (checked && success) {
              if (next !== undefined) select(next);
              else select((index + 1) % courses.length);
              return;
            }
            check(true);
            sound(success ? 'success' : 'error');
            if (success) finish(index);
          }}
        >
          {checked && success
            ? next === undefined
              ? '已全部通过 · 再练一题'
              : '下一题 →'
            : checked
              ? '再次核对'
              : '检查留法'}
        </button>
      </div>
    </div>
  );
}
function Navigator({ state }: { state: State }) {
  const [target, steer] = useState<Goal>('large');
  const allowed = goals.filter((c) => state.cards[0][c] === undefined);
  const goal = allowed.includes(target) ? target : allowed[0];
  if (!goal || state.rolls === 3 || state.turn !== 'player' || !state.rolls)
    return null;
  const kept = state.dice.filter((_, i) => state.held[i]);
  const result = odds(kept, goal, state.cards[0]);
  return (
    <details className="yd-odds">
      <summary>查下一掷概率</summary>
      <div>
        <select
          aria-label="计算目标"
          value={goal}
          onChange={(e) => steer(e.target.value as Goal)}
        >
          {allowed.map((g) => (
            <option key={g} value={g}>
              {goalName(g)}
            </option>
          ))}
        </select>
        <b aria-live="polite">{percent(result)}</b>
        <small>
          {result.wins} / {result.all} 种
        </small>
      </div>
      <p>
        {kept.length === 5
          ? '已留五颗，按当前结果计算。'
          : '按目前保留的骰子，列出再掷一次能记入目标栏的概率。'}
        上区目标要求对应点数出现至少三次。只看这一掷。
      </p>
    </details>
  );
}
export function YahtzeeGame({
  onExit,
  onComplete,
  sceneUrl,
  persist = true,
  className = '',
  globalKeyboard = false,
  hostPaused = false,
}: YahtzeeGameProps) {
  // Render the same fresh view on the server/client, then hydrate browser-only
  // progress before the first save. A render-time storage read caused mismatches
  // (and could overwrite a restored game) inside an SSR personal homepage.
  const [state, setState] = useState<State>(() => initial());
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);
  const dialogTitle = useId();
  const ref = useRef(state);
  const [selected, setSelected] = useState<Category | null>(null);
  const quick = useSyncExternalStore(
    subscribeQuick,
    quickSnapshot,
    quickServerSnapshot,
  );
  const [resumedNotice, setResumedNotice] = useState(false),
    [fastAI, setFastAI] = useState(false);
  const [paused, setPaused] = useState(false),
    [rolling, setRolling] = useState(false),
    [dialog, setDialog] = useState<'restart' | 'school' | Category | null>(
      null,
    ),
    [music, setMusic] = useState(false),
    [sfx, setSfx] = useState(false),
    [musicVolume, setMusicVolume] = useState(0.35),
    [sfxVolume, setSfxVolume] = useState(0.45),
    [soundError, setSoundError] = useState(false),
    [saveError, setSaveError] = useState(false),
    [coach, setCoach] = useState(true);
  const [index, setIndex] = useState(0);
  const [done, record] = useState<number[]>([]);
  const [courseError, showCourseError] = useState(false);
  function finish(i: number) {
    if (done.includes(i)) return;
    const next = [...done, i];
    record(next);
    if (persist)
      try {
        localStorage.setItem(routeKey, JSON.stringify(next));
        showCourseError(false);
      } catch {
        showCourseError(true);
      }
  }
  const frozen = paused || hostPaused;
  const mounted = useRef(false),
    pauseRef = useRef(paused);
  useLayoutEffect(() => {
    pauseRef.current = frozen;
  }, [frozen]);
  const modalRef = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  function openDialog(
    next: NonNullable<typeof dialog>,
    button: HTMLButtonElement,
  ) {
    trigger.current = button;
    setDialog(next);
  }
  const audio = useRef<ReturnType<typeof createAudio> | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    busy = useRef(false),
    root = useRef<HTMLElement>(null),
    completed = useRef('');
  const commit = (s: State) => {
    ref.current = s;
    setState(s);
  };
  useEffect(() => {
    mounted.current = true;
    audio.current = createAudio('yahtzee');
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
      audio.current?.dispose();
    };
  }, []);
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    if (persist) {
      try {
        const saved = restore(localStorage.getItem(STORAGE));
        if (saved) {
          const waiting =
            saved.turn !== 'done' &&
            (saved.rolls > 0 || Object.keys(saved.cards[0]).length > 0);
          // oxlint-disable-next-line react/react-compiler -- Restore the client's stored match only after hydration, before writes.
          commit(saved);
          pauseRef.current = waiting;
          setPaused(waiting);
          setResumedNotice(waiting);
        }
      } catch {
        setSaveError(true);
      }
    }
    if (persist)
      try {
        const wins = restoreCourses(localStorage.getItem(routeKey));
        record(wins);
        setIndex([...courses.keys()].find((i) => !wins.includes(i)) ?? 0);
      } catch {
        showCourseError(true);
      }
    setReady(true);
  }, [persist]);
  useEffect(() => {
    if (!ready) return;
    if (persist)
      try {
        localStorage.setItem(STORAGE, JSON.stringify(state));
        // oxlint-disable-next-line react/react-compiler -- Clear the storage warning only after a successful write.
        setSaveError(false);
      } catch {
        setSaveError(true);
      }
  }, [state, persist, ready]);
  useEffect(() => {
    audio.current?.setMusicVolume(musicVolume);
    audio.current?.setSfxVolume(sfxVolume);
  }, [musicVolume, sfxVolume]);
  useEffect(() => {
    if (frozen) audio.current?.pause();
    else void audio.current?.resume();
  }, [frozen]);
  useEffect(() => {
    const f = () => {
      if (document.hidden) {
        pauseRef.current = true;
        audio.current?.pause();
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  const animate = () => {
    busy.current = true;
    setRolling(true);
    timer.current = setTimeout(() => {
      busy.current = false;
      setRolling(false);
    }, 380);
  };
  const playerRoll = () => {
    const s = ref.current;
    if (
      s.turn !== 'player' ||
      !ready ||
      busy.current ||
      pauseRef.current ||
      dialog ||
      s.rolls >= 3 ||
      (s.rolls > 0 && s.held.every(Boolean))
    )
      return;
    setSelected(null);
    root.current?.focus({ preventScroll: true });
    audio.current?.play('roll');
    commit(roll(s));
    animate();
  };
  const hold = (i: number) => {
    const s = ref.current;
    if (
      s.turn !== 'player' ||
      !ready ||
      !s.rolls ||
      s.rolls >= 3 ||
      busy.current ||
      pauseRef.current ||
      dialog
    )
      return;
    setSelected(null);
    root.current?.focus({ preventScroll: true });
    audio.current?.play(s.held[i] ? 'release' : 'tap', s.dice[i]);
    commit({ ...s, held: s.held.map((h, j) => (i === j ? !h : h)) });
  };
  const commitScore = (c: Category) => {
    const s = ref.current;
    if (
      s.turn !== 'player' ||
      !ready ||
      pauseRef.current ||
      busy.current ||
      !s.rolls
    )
      return;
    const next = score(s, c);
    if (next === s) return;
    audio.current?.play(
      (upper(next.cards[0]) >= 63 && upper(s.cards[0]) < 63) ||
        bonusFor(s.dice, s.cards[0])
        ? 'bonus'
        : 'success',
    );
    commit(next);
    setDialog(null);
    setSelected(null);
  };
  const pick = (c: Category, button: HTMLButtonElement) => {
    const s = ref.current;
    if (
      s.turn !== 'player' ||
      !ready ||
      !s.rolls ||
      pauseRef.current ||
      busy.current ||
      dialog
    )
      return;
    const pts = options(s.dice, s.cards[0])[c];
    if (pts === undefined) return;
    setSelected(null);
    audio.current?.play('card');
    if (pts === 0) openDialog(c, button);
    else setSelected(c);
  };
  useEffect(() => {
    if (!ready || state.turn !== 'ai' || frozen || dialog) return;
    let cancel: undefined | (() => void),
      stale = false;
    const t = setTimeout(
      () => {
        const s = ref.current;
        if (
          stale ||
          !mounted.current ||
          pauseRef.current ||
          document.hidden ||
          s.turn !== 'ai'
        )
          return;
        if (s.rolls === 0) {
          commit({
            ...roll(s),
            lastAI: '蓝调掷出了五枚骰子，正在衡量可用分栏。',
          });
          audio.current?.play('roll');
          return;
        }
        const act = (decision: HoldDecision | null) => {
          if (
            stale ||
            !mounted.current ||
            pauseRef.current ||
            document.hidden ||
            ref.current !== s
          )
            return;
          const best = bestScore(s.dice, s.cards[1], s.difficulty);
          if (!decision || decision.held.every(Boolean)) {
            const next = score(s, best.category);
            commit({
              ...next,
              lastAI:
                next.lastAI +
                (decision?.emergency
                  ? ' 策略计算暂不可用，本回合按当前合法分栏记分。'
                  : ` ${s.difficulty === 'normal' ? '兼顾分栏机会成本和上区奖励进度。' : '优先争取眼前分数。'}`),
            });
            audio.current?.play('success');
          } else {
            const values = s.dice.filter((_, i) => decision.held[i]);
            commit({
              ...roll({ ...s, held: decision.held }),
              lastAI: `蓝调保留 ${values.length ? values.join(' · ') : '零枚骰子'}，重掷 ${5 - values.length} 枚。按下一掷的全部点数组合估计收益。`,
            });
            audio.current?.play('roll');
          }
        };
        if (s.rolls >= 3) act(null);
        else cancel = requestHold(s.dice, s.cards[1], s.difficulty, act);
      },
      fastAI ? 120 : 850,
    );
    return () => {
      stale = true;
      clearTimeout(t);
      cancel?.();
    };
  }, [state, frozen, dialog, fastAI, ready]);
  useEffect(() => {
    if (ready && state.turn === 'done' && completed.current !== state.id) {
      completed.current = state.id;
      const player = total(state.cards[0], state.bonus[0]),
        ai = total(state.cards[1], state.bonus[1]);
      onComplete?.({
        player,
        ai,
        winner: player > ai ? 'player' : player < ai ? 'ai' : 'draw',
      });
      audio.current?.play(player >= ai ? 'win' : 'finish');
    }
  }, [state, onComplete, ready]);
  useEffect(() => {
    const target = globalKeyboard ? window : root.current;
    if (!target) return;
    const f = (event: Event) => {
      const e = event as KeyboardEvent;
      if (
        dialog ||
        frozen ||
        e.defaultPrevented ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.isComposing ||
        (e.target instanceof Element &&
          e.target.closest(
            'input,select,textarea,button,a,summary,[contenteditable="true"],[contenteditable=""],[contenteditable="plaintext-only"]',
          ))
      )
        return;
      if (e.code === 'Space') {
        e.preventDefault();
        playerRoll();
      }
      if (/^[1-5]$/.test(e.key)) hold(Number(e.key) - 1);
    };
    target.addEventListener('keydown', f);
    return () => target.removeEventListener('keydown', f);
  });
  useEffect(() => {
    if (!dialog) return;
    const previous = trigger.current;
    const base = root.current;
    const panel = modalRef.current;
    if (panel && !panel.open) {
      if (typeof panel.showModal === 'function') panel.showModal();
      else panel.setAttribute('open', '');
      panel.querySelector('button')?.focus({ preventScroll: true });
    }
    const key = (e: KeyboardEvent) => {
      if (hostPaused) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setDialog(null);
      }
      if (e.key === 'Tab') {
        const buttons =
          modalRef.current?.querySelectorAll<HTMLButtonElement>(
            'button:enabled',
          );
        if (!buttons?.length) return;
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      if (previous?.isConnected && !previous.disabled)
        previous.focus({ preventScroll: true });
      else base?.focus({ preventScroll: true });
    };
  }, [dialog, hostPaused]);
  const toggleSound = async (type: 'music' | 'sfx') => {
    const enabled = type === 'music' ? music : sfx;
    if (!enabled) {
      const ok = await audio.current?.start();
      if (!mounted.current) return;
      if (pauseRef.current) audio.current?.pause();
      if (!ok) {
        setSoundError(true);
        return;
      }
      setSoundError(false);
    }
    if (type === 'music') {
      audio.current?.setMusicEnabled(!enabled);
      setMusic(!enabled);
    } else {
      audio.current?.setSfxEnabled(!enabled);
      setSfx(!enabled);
      if (!enabled) audio.current?.play('tap', 4);
    }
  };
  const restart = () => {
    if (timer.current) clearTimeout(timer.current);
    busy.current = false;
    setRolling(false);
    commit(initial(state.difficulty));
    setDialog(null);
    setPaused(false);
    setResumedNotice(false);
    setSelected(null);
  };
  const active = state.turn === 'player',
    card = state.cards[0],
    available = state.rolls && active ? options(state.dice, card) : {},
    pScore = total(card, state.bonus[0]),
    aScore = total(state.cards[1], state.bonus[1]),
    round = Math.min(13, Object.keys(state.cards[1]).length + 1);
  const port = state.turn === 'done' ? 7 : Math.floor(((round - 1) * 8) / 13);
  const bonusAt = (c: Category) =>
    (upper(card) < 63 && upper({ ...card, [c]: available[c] }) >= 63 ? 35 : 0) +
    bonusFor(state.dice, card);
  const bonusText = (c: Category) =>
    bonusAt(c) ? ' · 奖励 +' + bonusAt(c) : '';
  const quickOptions = categories
    .filter((c) => available[c] !== undefined)
    .sort((x, y) => available[y]! - available[x]!);
  return (
    <main
      ref={root}
      tabIndex={-1}
      className={`yd-game ${className}`}
      aria-label="快艇骰子游戏"
    >
      <div className="yd-shell" inert={Boolean(dialog) || hostPaused}>
        <header className="yd-header">
          <div>
            <h1>
              <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path d="M24 3 8 31h16Z" fill="currentColor" />
                <path d="M28 11v20h13z" fill="#f57538" />
                <path d="M4 34h40l-7 8H13z" fill="currentColor" />
              </svg>
              快艇骰子<span>蓝调帆船赛</span>
            </h1>
          </div>
          <div className="yd-header-actions">
            <span id={`${dialogTitle}-completed`} hidden>
              已完成 {done.length} / {courses.length} 题
            </span>
            <button
              className="yd-training"
              aria-label="留骰练习"
              aria-describedby={`${dialogTitle}-completed`}
              data-progress={`${done.length}/${courses.length}`}
              disabled={!ready}
              onClick={(event) => openDialog('school', event.currentTarget)}
            >
              留骰练习
            </button>
            {onExit && (
              <button
                className="yd-exit"
                onClick={() => {
                  pauseRef.current = true;
                  audio.current?.pause();
                  setPaused(true);
                  onExit();
                }}
              >
                返回
              </button>
            )}
            <button
              onClick={(event) => openDialog('restart', event.currentTarget)}
            >
              新一局
            </button>
            <button
              aria-pressed={paused}
              onClick={() => {
                pauseRef.current = !paused;
                setPaused(!paused);
                setResumedNotice(false);
              }}
            >
              {paused ? '继续' : '暂停'}
            </button>
          </div>
        </header>
        {resumedNotice && (
          <output className="yd-restore-note">
            已恢复上次对局。点「继续」从保留的骰子和投掷次数接着玩。
          </output>
        )}
        <div className="yd-layout">
          <section className="yd-table">
            <section className="yd-scoreline" aria-label="总分">
              <div className={active ? 'active' : ''}>
                <span>你</span>
                <strong>{pScore.toString().padStart(2, '0')}</strong>
                <small>{Object.keys(card).length} / 13 栏</small>
              </div>
              <div className="yd-round">
                <span>{harbors[port]}</span>
                <strong>{round.toString().padStart(2, '0')}</strong>
                <small>/ 13 轮</small>
              </div>
              <div className={state.turn === 'ai' ? 'active' : ''}>
                <span>蓝调</span>
                <strong>{aScore.toString().padStart(2, '0')}</strong>
                <small>{Object.keys(state.cards[1]).length} / 13 栏</small>
              </div>
            </section>

            <output className="yd-turn-label" aria-atomic="true">
              <span
                className={`yd-status-dot ${state.turn === 'ai' ? 'thinking' : ''}`}
              />
              <span>
                {paused
                  ? '对局已暂停'
                  : state.turn === 'done'
                    ? '本局落幕'
                    : active
                      ? '轮到你了'
                      : '蓝调的回合'}
              </span>
              <span className="yd-roll-count">{state.rolls} / 3 次投掷</span>
            </output>
            <div className="yd-felt">
              <Seascape index={port} sceneUrl={sceneUrl} />
              <div className="yd-watermark">
                <span>航段 {port + 1} / 8</span>
                <strong>{harbors[port]}</strong>
                <div>
                  {harbors.map((label, i) => (
                    <i key={label} data-passed={i <= port} />
                  ))}
                </div>
              </div>
              <div className="yd-dices">
                {state.dice.map((value, i) => (
                  <Die
                    key={i}
                    index={i}
                    value={value}
                    held={state.held[i] && state.rolls > 0}
                    disabled={
                      !ready ||
                      !active ||
                      !state.rolls ||
                      state.rolls >= 3 ||
                      frozen ||
                      rolling ||
                      Boolean(dialog)
                    }
                    canHold={Boolean(
                      ready && active && state.rolls && state.rolls < 3,
                    )}
                    caption={
                      !state.rolls
                        ? ''
                        : state.rolls >= 3
                          ? ''
                          : active
                            ? undefined
                            : '重掷'
                    }
                    rollKey={state.turn + '-' + round + '-' + state.rolls}
                    rolling={
                      rolling ||
                      (state.turn === 'ai' && !!state.rolls && !fastAI)
                    }
                    onClick={() => hold(i)}
                  />
                ))}
              </div>
              <p className="yd-dice-hint">
                {state.turn === 'done'
                  ? '十三轮已完成。下方可查看每轮得分。'
                  : paused
                    ? '点击「继续」回到这一轮。'
                    : active
                      ? state.rolls === 0
                        ? '先掷五颗，再点想留下的骰子。最多掷三次，也能提前记分。'
                        : state.rolls >= 3
                          ? '本回合投掷已用完，请在记分簿选择一栏。'
                          : `已保留 ${state.held.filter(Boolean).length} 枚 · 还可重掷 ${3 - state.rolls} 次。点击骰子切换保留。`
                      : '蓝调正在思考。它看不到下一次骰子的结果。'}
              </p>
            </div>
            <button
              className="yd-roll"
              onClick={playerRoll}
              disabled={
                !active ||
                !ready ||
                frozen ||
                rolling ||
                Boolean(dialog) ||
                state.rolls >= 3 ||
                (state.rolls > 0 && state.held.every(Boolean))
              }
            >
              {rolling
                ? '骰子落定中…'
                : state.turn === 'done'
                  ? '本局已结束'
                  : !active
                    ? '蓝调正在行动…'
                    : !ready
                      ? '正在读取进度…'
                      : !state.rolls
                        ? '掷出骰子'
                        : state.rolls >= 3
                          ? '请选择分栏记分'
                          : state.held.every(Boolean)
                            ? '已全部保留，请记分'
                            : `重掷 ${state.held.filter((h) => !h).length} 枚`}
              {active && state.rolls < 3 && <span>SPACE</span>}
            </button>
            <Navigator state={state} />
            {quick && active && state.rolls > 0 && quickOptions.length > 0 && (
              <section className="yd-quick" aria-label="快速记分">
                <div className="yd-quick-head">
                  <span>快速记分</span>
                  <small>按得分排序 · 先选再确认</small>
                </div>
                <div className="yd-quick-list">
                  {quickOptions.map((c) => (
                    <button
                      key={c}
                      aria-pressed={selected === c}
                      aria-label={`快速记分：${labels[c]} ${available[c]} 分`}
                      className={`${available[c] === 0 ? 'zero' : ''} ${selected === c ? 'selected' : ''}`}
                      disabled={paused || rolling || Boolean(dialog)}
                      onClick={(event) => pick(c, event.currentTarget)}
                    >
                      <span>{labels[c]}</span>
                      <b>{available[c]}</b>
                    </button>
                  ))}
                </div>
                {selected && available[selected] !== undefined && (
                  <div className="yd-quick-confirm">
                    <button onClick={() => setSelected(null)}>取消</button>
                    <button
                      disabled={paused || rolling || Boolean(dialog)}
                      onClick={() => commitScore(selected)}
                    >
                      确认：{labels[selected]} {available[selected]} 分
                      {bonusText(selected)}
                    </button>
                  </div>
                )}
              </section>
            )}
            <div className="yd-radio">
              <button
                disabled={frozen}
                aria-pressed={music}
                onClick={() => void toggleSound('music')}
              >
                ♫ 配乐 {music ? '开' : '关'}
              </button>
              <button
                disabled={frozen}
                aria-pressed={sfx}
                onClick={() => void toggleSound('sfx')}
              >
                音效 {sfx ? '开' : '关'}
              </button>
              <button aria-pressed={fastAI} onClick={() => setFastAI(!fastAI)}>
                蓝调 {fastAI ? '快进' : '常速'}
              </button>
            </div>
            {soundError && <p role="alert">暂时无法开启声音，请重试。</p>}
            <div className="yd-ai-note" aria-live="polite">
              <span>蓝调手记</span>
              <p>{state.lastAI}</p>
            </div>
            {state.turn === 'done' && (
              <section className="yd-result">
                <span>
                  FINAL SCORE · {pScore} : {aScore}
                </span>
                <h2>
                  {pScore > aScore
                    ? '这一夜，你赢了。'
                    : pScore < aScore
                      ? '蓝调略胜一筹。'
                      : '旗鼓相当的一局。'}
                </h2>
                <p>
                  你获得上区奖励 {upper(card) >= 63 ? 35 : 0} 分、快艇奖励{' '}
                  {state.bonus[0]} 分。
                </p>
                <button type="button" onClick={restart}>
                  再来一局
                </button>
                {coach && (
                  <details open>
                    <summary>赛后复盘 · 行动记录</summary>
                    <p>
                      记录真实选择；AI
                      采用单步期望和长期启发式，不代表全局最优。
                    </p>
                    <ol>
                      {state.log
                        .slice()
                        .reverse()
                        .map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                    </ol>
                  </details>
                )}
              </section>
            )}
            <details className="yd-settings">
              <summary>桌边设置与玩法</summary>
              <div className="yd-controls">
                <label>
                  <input
                    type="checkbox"
                    checked={fastAI}
                    onChange={(e) => setFastAI(e.target.checked)}
                  />{' '}
                  快速 AI 节奏（决策不变）
                </label>
                <label>
                  对手水平
                  <select
                    value={state.difficulty}
                    disabled={
                      Object.keys(card).length > 0 ||
                      state.rolls > 0 ||
                      state.turn !== 'player'
                    }
                    onChange={(e) =>
                      commit({
                        ...state,
                        difficulty: e.target.value as Difficulty,
                      })
                    }
                  >
                    <option value="easy">轻松 · 眼前收益</option>
                    <option value="normal">标准 · 兼顾分栏</option>
                  </select>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={coach}
                    onChange={(e) => setCoach(e.target.checked)}
                  />{' '}
                  赛后行动复盘
                </label>
                <label>
                  <input
                    type="checkbox"
                    disabled={paused}
                    checked={music}
                    onChange={() => void toggleSound('music')}
                  />{' '}
                  原创背景音乐
                </label>
                <label>
                  音乐音量
                  <input
                    aria-label="音乐音量"
                    type="range"
                    min="0"
                    max="1"
                    step=".05"
                    value={musicVolume}
                    onChange={(e) => setMusicVolume(+e.target.value)}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    disabled={paused}
                    checked={sfx}
                    onChange={() => void toggleSound('sfx')}
                  />{' '}
                  轻触音效
                </label>
                <label>
                  音效音量
                  <input
                    aria-label="音效音量"
                    type="range"
                    min="0"
                    max="1"
                    step=".05"
                    value={sfxVolume}
                    onChange={(e) => setSfxVolume(+e.target.value)}
                  />
                </label>
              </div>

              <p>
                每回合最多掷三次，可提前记分。十三栏各用一次；上区至少 63
                分，奖励 35 分。小顺为四连点，大顺为五连点。葫芦为三同加二同。
              </p>
              <p>
                快艇栏已填后再掷五同：先强制填相应上区；该栏已填则选下区，葫芦/小顺/大顺按固定分计；下区全满才可上区填零。快艇栏原为
                50 时另奖 100 分，原为零则无奖励。
              </p>
              <p>
                标准 AI
                精确枚举下一次重掷的点数组合，权衡分栏机会成本与上区奖励；它不是整局最优解。轻松
                AI 只考虑当下得分。双方均用独立公平随机骰子。
              </p>
              <p>
                键盘：聚焦桌面后空格投掷、1–5
                保留。支持减少动态效果。切到后台会暂停，回来后点“继续”。无真钱交易。
              </p>
              <a
                href="https://www.hasbro.com/common/instruct/yahtzee.pdf"
                target="_blank"
                rel="noreferrer"
              >
                官方规则参考 ↗
              </a>
            </details>
          </section>
          <aside className="yd-card">
            <div className="yd-card-title">
              <h2>记分簿</h2>
              <span>
                {active && state.rolls
                  ? '先选预览，再确认记分'
                  : '粗体为已记入分数'}
              </span>
            </div>
            <div className="yd-columns yd-card-head">
              <span>分栏</span>
              <span>你</span>
              <span>蓝调</span>
            </div>
            {categories.map((c, i) => (
              <div className={`yd-score-row ${i === 6 ? 'lower' : ''}`} key={c}>
                <span>
                  <b>{labels[c]}</b>
                  <small>{descriptions[i]}</small>
                </span>
                <button
                  title={
                    card[c] !== undefined
                      ? '已记分'
                      : available[c] === undefined
                        ? '当前不可记入'
                        : `记入${labels[c]} ${available[c]} 分`
                  }
                  aria-label={`${labels[c]}，${card[c] !== undefined ? '已记入 ' + card[c] : available[c] !== undefined ? '记入 ' + available[c] + ' 分' : '待记分'}`}
                  aria-pressed={selected === c}
                  className={`${card[c] !== undefined ? 'filled' : available[c] !== undefined ? 'preview' : ''} ${selected === c ? 'selected' : ''}`}
                  disabled={
                    card[c] !== undefined ||
                    available[c] === undefined ||
                    paused ||
                    rolling ||
                    Boolean(dialog)
                  }
                  onClick={(event) => pick(c, event.currentTarget)}
                >
                  {card[c] === undefined && available[c] !== undefined && (
                    <small aria-hidden="true">预览</small>
                  )}
                  {card[c] ?? (available[c] === undefined ? '—' : available[c])}
                </button>
                <span className="yd-ai-score">{state.cards[1][c] ?? '—'}</span>
                {selected === c && available[selected] !== undefined && (
                  <div className="yd-score-selection" aria-live="polite">
                    <p>
                      将{labels[selected]}记入 <b>{available[selected]} 分</b>
                      {bonusText(selected)}
                      。本局不能再改。
                    </p>
                    <div>
                      <button onClick={() => setSelected(null)}>
                        取消选择
                      </button>
                      <button
                        disabled={paused || rolling || Boolean(dialog)}
                        onClick={() => commitScore(selected)}
                      >
                        记入{labels[selected]} {available[selected]} 分
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div className="yd-bonus">
              <div>
                <span>上区进度 / 63</span>
                <b>
                  {upper(card)} · {upper(state.cards[1])}
                </b>
              </div>
              <progress
                value={Math.min(63, upper(card))}
                max="63"
                aria-label="你的上区奖励进度"
              />
              <div>
                <span>上区奖励</span>
                <b>
                  {upper(card) >= 63 ? 35 : 0} ·{' '}
                  {upper(state.cards[1]) >= 63 ? 35 : 0}
                </b>
              </div>
              <div>
                <span>快艇奖励</span>
                <b>
                  {state.bonus[0]} · {state.bonus[1]}
                </b>
              </div>
              {bonusFor(state.dice, card) > 0 && active && state.rolls > 0 ? (
                <p>本次记分另奖 100 分！</p>
              ) : null}
            </div>
          </aside>
        </div>
        <footer className="yd-footer">
          <span>《八段风》 · 轻快摇摆曲</span>
          <span>
            {persist
              ? !ready
                ? '正在读取进度…'
                : saveError
                  ? '保存不可用，本局仍可继续'
                  : '进度自动保存在此浏览器'
              : '本局不保存进度'}
          </span>
        </footer>
      </div>
      {dialog && (
        <div className="yd-overlay">
          <dialog
            ref={modalRef}
            onCancel={(e) => {
              e.preventDefault();
              setDialog(null);
            }}
            aria-modal="true"
            aria-labelledby={dialogTitle}
            className={
              'yd-dialog' + (dialog === 'school' ? ' yd-practice' : '')
            }
          >
            {dialog === 'school' ? (
              <>
                <header className="yd-school-top">
                  <h2 id={dialogTitle}>
                    留骰练习{' '}
                    <small>
                      {done.length} / {courses.length}
                    </small>
                  </h2>
                  <button
                    type="button"

                    onClick={() => setDialog(null)}
                  >
                    返回对局
                  </button>
                </header>
                {courseError && <p role="alert">练习记录暂时无法保存。</p>}
                <SailingSchool
                  sceneUrl={sceneUrl}
                  index={index}
                  done={done}
                  setIndex={setIndex}
                  finish={finish}
                  sound={(e) => audio.current?.play(e)}
                />
              </>
            ) : (
              <>
                <h2 id={dialogTitle}>
                  {dialog === 'restart'
                    ? '重新开始这一局？'
                    : `把${labels[dialog]}记为 ${available[dialog] ?? 0} 分？`}
                </h2>
                <p>
                  {dialog === 'restart'
                    ? '当前对局会被清空。'
                    : `确认后，这个分栏本局不能再用。${active && bonusFor(state.dice, card) > 0 ? '本次另加 100 分快艇奖励。' : ''}你也可以返回，再想一想。`}
                </p>
                <div>
                  <button onClick={() => setDialog(null)}>返回对局</button>
                  <button
                    onClick={() =>
                      dialog === 'restart' ? restart() : commitScore(dialog)
                    }
                  >
                    {dialog === 'restart'
                      ? '确认重开'
                      : available[dialog] === 0
                        ? '确认记零'
                        : '确认记分'}
                  </button>
                </div>
              </>
            )}
          </dialog>
        </div>
      )}
    </main>
  );
}

export default YahtzeeGame;
