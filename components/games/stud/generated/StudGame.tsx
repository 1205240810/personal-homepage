// Synced from standalone/stud/src by scripts/sync-standalone-games.mjs. Edit the standalone source.
'use client';
import {
  useCallback,
  useLayoutEffect,
  useEffectEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  act,
  advance,
  analyzeDecision,
  cardLabel,
  decide,
  evaluate,
  face,
  finished,
  initial,
  limits,
  names,
  startHand,
  suit,
  SUITS,
  view,
  type Action,
  type Card,
  PERSONALITIES,
  isPersonality,
  type Personality,
  type Review,
} from './engine';
import {
  mural,
  birds,
  reads,
  restoreReads,
  readKey,
  lastCard,
  visibleName,
} from './reading';
import './stud.css';
import { loadGame, saveGame, SAVE_KEY as KEY } from './save';
import { createAudio, type GameAudio } from './audio';
export interface StudGameProps {
  onExit?: () => void;
  onComplete?: (result: { score: number; hands: number; won: boolean }) => void;
  persist?: boolean;
  className?: string;
  globalKeyboard?: boolean;
  hostPaused?: boolean;
}

function readSettings(persist: boolean) {
  const fallback = { fast: false, musicVolume: 0.28, sfxVolume: 0.35 };
  if (!persist) return fallback;
  try {
    const s = JSON.parse(localStorage.getItem(KEY + '-settings') || 'null');
    if (s?.v !== 1) return fallback;
    return {
      fast: s.fast === true,
      musicVolume:
        typeof s.musicVolume === 'number' && Number.isFinite(s.musicVolume)
          ? Math.min(1, Math.max(0, s.musicVolume))
          : 0.28,
      sfxVolume:
        typeof s.sfxVolume === 'number' && Number.isFinite(s.sfxVolume)
          ? Math.min(1, Math.max(0, s.sfxVolume))
          : 0.35,
    };
  } catch {
    return fallback;
  }
}
const chips = (n: number) => n.toLocaleString('en-US');
const signed = (n: number) => `${n > 0 ? '+' : ''}${chips(n)}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;
function ReviewCard({
  item,
  revealAI = false,
}: {
  item: Review;
  revealAI?: boolean;
}) {
  const a = item.seat === 1 && !revealAI ? undefined : item.advice;
  return (
    <article className="st-review-card">
      <header>
        <span>
          第 {item.street} 轮 · {item.seat === 0 ? '你的选择' : '夜莺 AI'}
        </span>
        <h3>
          {item.seat === 0 ? '你做了' : 'AI 做了'}：{item.action}
        </h3>
      </header>
      {a ? (
        <>
          <div className="st-review-recommendation">
            <small>建议考虑</small>
            <strong>{a.recommended}</strong>
            <p>{a.rangeNote}</p>
          </div>
          {a.snapshot && (
            <dl className="st-review-context">
              <div>
                <dt>{item.seat === 0 ? '当时你的牌' : '当时 AI 自己的牌'}</dt>
                <dd>{a.snapshot.own.map(cardLabel).join(' · ')}</dd>
              </div>
              <div>
                <dt>当时对手明牌</dt>
                <dd>
                  {a.snapshot.exposed.map(cardLabel).join(' · ') || '尚未亮出'}
                </dd>
              </div>
              <div>
                <dt>当时底池</dt>
                <dd>{chips(a.snapshot.pot)}</dd>
              </div>
            </dl>
          )}
          <div className="st-review-metrics">
            <span>
              估计权益 <b>{pct(item.equity)}</b>
            </span>
            <span>
              {a.call > 0 ? '跟注静态门槛' : '无跟注成本'}{' '}
              <b>{pct(item.odds)}</b>
            </span>
          </div>
          {a.call > 0 && (
            <p>
              跟注需 {chips(a.call)}，跟注后底池 {chips(a.potAfterCall)}；
              {chips(a.call)} ÷ {chips(a.potAfterCall)} ≈ {pct(item.odds)}
              。后续下注和对手范围仍会改变判断。
            </p>
          )}
          <div className="st-review-reasons">
            <h4>为什么这样想</h4>
            <ul>
              {a.rationale.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
          <details className="st-review-options">
            <summary>替代行动与尺度</summary>
            {a.alternatives.map((option, i) => (
              <div className="st-review-option" key={i}>
                <strong>{option.label}</strong>
                <p>{option.reason}</p>
                <span>
                  本次投入 {chips(option.paid)} · 模型估计价值{' '}
                  {signed(option.ev)}
                </span>
              </div>
            ))}
            <p>
              实际选择估值 {signed(a.actualEV)} · 建议估值{' '}
              {signed(a.recommendedEV)} · 近似差距 {chips(a.estimatedLoss)}{' '}
              筹码。差距不是本手实际输赢，也不是精确评分。
            </p>
          </details>
          <div className="st-review-next">
            <small>下一步记住</small>
            <p>{a.nextStep}</p>
          </div>
          <details className="st-review-method">
            <summary>模型与边界 · {a.samples} 次抽样</summary>
            <p>{a.model}</p>
            <ul>
              {a.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <>
          {item.seat === 1 && !revealAI ? (
            <p className="st-review-legacy-note">
              对手暗牌保持隐藏，仅展示公开行动与理由。
            </p>
          ) : (
            <>
              <p className="st-review-legacy-note">
                旧记录：当时仅保存行动与权益，没有候选建议和明牌快照。
              </p>
              <div className="st-review-metrics">
                估计权益 <b>{pct(item.equity)}</b> · 跟注底池赔率{' '}
                <b>{pct(item.odds)}</b>
              </div>
            </>
          )}
          <p>{item.reason}</p>
        </>
      )}
    </article>
  );
}

function ReadingDesk({ persist }: { persist: boolean }) {
  const [done, record] = useState(() => {
    try {
      return persist ? restoreReads(localStorage.getItem(readKey)) : [];
    } catch {
      return [];
    }
  });
  const [index, go] = useState(() =>
    Math.max(
      0,
      reads.findIndex((_, i) => !done.includes(i)),
    ),
  );
  const [picked, answer] = useState<number | null>(null);
  const [turned, turn] = useState(false);
  const [error, fail] = useState(false);
  const chapters = useRef<HTMLDivElement>(null);
  const exercise = reads[index],
    open = exercise.dealer !== undefined;
  const options = open
    ? ['你先行动', '夜莺先行动']
    : ['你赢', '夜莺赢', '平分底池'];
  const next =
    [...reads.keys()].find((i) => i > index && !done.includes(i)) ??
    [...reads.keys()].find((i) => !done.includes(i)) ??
    (index + 1) % reads.length;
  function choose(id: number) {
    const modal = chapters.current?.closest('.st-modal');
    if (modal) modal.scrollTop = 0;
    answer(null);
    turn(false);
    go(id);
  }
  function mark(id: number) {
    if (picked !== null || (!open && !turned)) return;
    answer(id);
    if (id === exercise.answer && !done.includes(index)) {
      const cleared = [...done, index];
      record(cleared);
      if (persist)
        try {
          localStorage.setItem(readKey, JSON.stringify(cleared));
          fail(false);
        } catch {
          fail(true);
        }
    }
  }
  return (
    <div className="st-reading">
      <div ref={chapters} className="st-chapters">
        {['明牌顺序', '摊牌比较'].map((name, k) => (
          <button
            type="button"
            key={name}
            aria-pressed={Number(!open) === k}
            onClick={() => choose(k * 8)}
          >
            {name}{' '}
            <small>
              {done.filter((i) => Math.floor(i / 8) === k).length}/8
            </small>
          </button>
        ))}
      </div>
      <div className="st-selector">
        {Array.from({ length: 8 }, (_, n) => n + (open ? 0 : 8)).map((i) => (
          <button
            type="button"
            key={i}
            aria-label={
              '第 ' + (i + 1) + ' 题' + (done.includes(i) ? '，已完成' : '')
            }
            data-done={done.includes(i)}
            aria-pressed={i === index}
            onClick={() => choose(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="st-practice-table">
        <h3>
          {open
            ? '只看明牌，谁先行动？'
            : turned
              ? '双方已摊牌，谁赢得底池？'
              : '先看明牌，再揭开双方暗牌'}
        </h3>
        {[exercise.bird, exercise.you].map((cards, row) => (
          <div key={row}>
            <div className="st-player-caption">
              <b>
                {row === 0 ? '夜莺' : '你'}
                {open && exercise.dealer === 1 - row ? ' · 庄位' : ''}
              </b>
              <span>
                {picked === null
                  ? open
                    ? '明牌 ' + (cards.length - 1) + ' 张'
                    : '五张牌'
                  : visibleName(open ? cards.slice(1) : cards, open)}
              </span>
            </div>
            <div className="st-hand">
              {cards.map((card, i) => (
                <PlayingCard
                  key={index + '-' + i + '-' + Number(turned && i === 0)}
                  index={i}
                  card={
                    i === 0 && (open ? row === 0 : !turned) ? undefined : card
                  }
                  hidden={i === 0 && (open ? row === 0 : !turned)}
                  hole={row === 1 && i === 0 && open}
                  maskedLabel={
                    open
                      ? '对手暗牌，未公开'
                      : (row ? '你的暗牌' : '夜莺暗牌') + '，未公开'
                  }
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="st-reading-choices">
        {!open && !turned ? (
          <button
            type="button"
            className="st-primary"
            onClick={() => turn(true)}
          >
            揭开双方暗牌
          </button>
        ) : (
          options.map((choice, i) => (
            <button
              type="button"
              key={choice}
              aria-pressed={picked === i}
              aria-disabled={picked !== null}
              data-won={picked !== null && exercise.answer === i}
              onClick={() => mark(i)}
            >
              {choice}
            </button>
          ))
        )}
      </div>
      <div className="st-explain" aria-live="polite">
        {picked !== null ? (
          <>
            <strong>
              {picked === exercise.answer ? '判断正确' : '再想一想'} ·{' '}
              {options[exercise.answer]}
            </strong>
            <p>{exercise.why}</p>
          </>
        ) : (
          <p>
            {open
              ? '双方第一张是暗牌，不参与先手比较。'
              : '先比牌型，必要时再逐张比点数。'}{' '}
            练习不计入主对局。
          </p>
        )}
      </div>
      {picked !== null && (
        <button
          type="button"
          className="st-primary"
          onClick={() =>
            picked === exercise.answer ? choose(next) : answer(null)
          }
        >
          {picked === exercise.answer
            ? done.length === reads.length
              ? '全部通过 · 重温下一题'
              : '下一题'
            : '重新判断'}
        </button>
      )}
      {error && <p role="alert">无法保存练习进度，可继续答题。</p>}
    </div>
  );
}
function RiverGuide({ own, exposed }: { own: Card[]; exposed: Card[] }) {
  const choices = lastCard(own, exposed);
  if (!choices.length) return null;
  return (
    <details className="st-draw">
      <summary>最后一张能组成什么？</summary>
      <p>
        从你看到的 7 张牌出发，另有 45
        张未知牌。按牌型列出补牌，不衡量对手胜率。
      </p>
      {choices.map(({ name, cards }) => (
        <details key={name}>
          <summary>
            {name}
            <span>{cards.length} / 45</span>
          </summary>
          <p>{cards.map(cardLabel).join('　')}</p>
        </details>
      ))}
    </details>
  );
}
const centerPips: Record<string, [number, number][]> = {
  '2': [
    [50, 28],
    [50, 72],
  ],
  '3': [
    [50, 25],
    [50, 50],
    [50, 75],
  ],
  '4': [
    [30, 31],
    [70, 31],
    [30, 69],
    [70, 69],
  ],
  '5': [
    [30, 31],
    [70, 31],
    [50, 50],
    [30, 69],
    [70, 69],
  ],
  '6': [
    [30, 27],
    [70, 27],
    [30, 50],
    [70, 50],
    [30, 73],
    [70, 73],
  ],
  '7': [
    [30, 27],
    [70, 27],
    [50, 38],
    [30, 50],
    [70, 50],
    [30, 73],
    [70, 73],
  ],
  '8': [
    [30, 27],
    [70, 27],
    [50, 38],
    [30, 50],
    [70, 50],
    [50, 62],
    [30, 73],
    [70, 73],
  ],
  '9': [
    [30, 24],
    [70, 24],
    [30, 41],
    [70, 41],
    [50, 50],
    [30, 59],
    [70, 59],
    [30, 76],
    [70, 76],
  ],
  '10': [
    [30, 24],
    [70, 24],
    [50, 32],
    [30, 41],
    [70, 41],
    [30, 59],
    [70, 59],
    [50, 68],
    [30, 76],
    [70, 76],
  ],
};
function CardCenter({ value }: { value: Card }) {
  const number = face(value),
    pip = SUITS[suit(value)];
  if (centerPips[number])
    return (
      <span className="st-spots" aria-hidden="true">
        {centerPips[number].map(([x, y], i) => (
          <i
            key={i}
            style={{
              left: x + '%',
              top: y + '%',
              rotate: y > 50 ? '180deg' : undefined,
            }}
          >
            {pip}
          </i>
        ))}
      </span>
    );
  return number === 'A' ? (
    <span aria-hidden="true" className="st-ace">
      {pip}
    </span>
  ) : (
    <span aria-hidden="true" className="st-royal">
      <i style={mural({ K: 0, Q: 1, J: 3 }[number] ?? 0)} />
      <b>{pip}</b>
    </span>
  );
}

function PlayingCard({
  card,
  hidden,
  index = 0,
  hole = false,
  maskedLabel = '对手暗牌，未公开',
}: {
  card?: Card;
  hidden?: boolean;
  index?: number;
  hole?: boolean;
  maskedLabel?: string;
}) {
  const empty = card === undefined && !hidden;
  return (
    <div
      className={`st-card ${hidden ? 'st-back' : empty ? 'st-empty' : suit(card!) === 1 || suit(card!) === 2 ? 'st-red' : 'st-black'}`}
      style={{ '--i': index } as React.CSSProperties}
      aria-label={
        hidden
          ? maskedLabel
          : empty
            ? '等待发牌'
            : `${hole ? '你的暗牌 ' : ''}${cardLabel(card!)}`
      }
    >
      {!hidden && !empty && (
        <>
          <span className="st-corner">
            {face(card!)}
            <i>{SUITS[suit(card!)]}</i>
          </span>
          <CardCenter value={card!} />
          <span className="st-corner st-invert">
            {face(card!)}
            <i>{SUITS[suit(card!)]}</i>
          </span>
          {hole && <span className="st-hole-tag">暗牌</span>}
        </>
      )}
      {hidden && (
        <span className="st-monogram" style={mural(4)} aria-hidden="true" />
      )}
      {empty && <span aria-hidden="true">{index === 0 ? '暗' : '明'}</span>}
    </div>
  );
}
export function StudGame({
  onExit,
  onComplete,
  persist = true,
  className = '',
  globalKeyboard = false,
  hostPaused = false,
}: StudGameProps) {
  const [loaded] = useState(() => loadGame(persist));
  const [g, setG] = useState(loaded.game),
    [difficulty, setDifficulty] = useState<'easy' | 'normal'>(() => {
      try {
        return persist && localStorage.getItem(KEY + '-difficulty') === 'easy'
          ? 'easy'
          : 'normal';
      } catch {
        return 'normal';
      }
    }),
    [wager, setWager] = useState<{
      turn: typeof loaded.game;
      amount: number;
    } | null>(null),
    [rules, setRules] = useState(false),
    [settings, setSettings] = useState(false),
    [review, setReview] = useState(false),
    [paused, setPaused] = useState(loaded.resumed),
    [fast, setFast] = useState(() => readSettings(persist).fast),
    [hidden, setHidden] = useState(false),
    [confirm, setConfirm] = useState(false);
  const [personality, setPersonality] = useState<Personality>(() => {
    try {
      const p = persist ? localStorage.getItem(KEY + '-personality') : null;
      return isPersonality(p) ? p : 'balanced';
    } catch {
      return 'balanced';
    }
  });
  const [pendingBet, setPendingBet] = useState<{
      to: number;
      revision: number;
    } | null>(null),
    [saveFailed, setSaveFailed] = useState(false);
  const betId = useId(),
    modalId = useId(),
    musicId = useId(),
    returnFocus = useRef<HTMLElement | null>(null);
  const [reading, study] = useState(false);
  const dismiss = useCallback(() => {
    setRules(false);
    setSettings(false);
    study(false);
    setConfirm(false);
    setPendingBet(null);
  }, []);
  function showModal(
    button: HTMLButtonElement,
    kind: 'rules' | 'settings' | 'confirm' | 'reading',
  ) {
    if (kind === 'reading') study(true);
    returnFocus.current = button;
    if (kind === 'rules') setRules(true);
    if (kind === 'settings') setSettings(true);
    if (kind === 'confirm') setConfirm(true);
  }
  const [music, setMusic] = useState(false),
    [sfx, setSfx] = useState(false),
    [musicVolume, setMusicVolume] = useState(
      () => readSettings(persist).musicVolume,
    ),
    [sfxVolume, setSfxVolume] = useState(() => readSettings(persist).sfxVolume),
    [audioBusy, setAudioBusy] = useState(false),
    [audioError, setAudioError] = useState(false);
  const modalOpen = reading || rules || settings || confirm || !!pendingBet;
  const inactive = paused || hidden || modalOpen || hostPaused;
  const audioInactive = useRef(inactive);
  const audio = useRef<GameAudio | null>(null),
    root = useRef<HTMLElement>(null),
    modal = useRef<HTMLDialogElement>(null),
    reviewPanel = useRef<HTMLElement>(null),
    current = useRef(g),
    notified = useRef(false);
  useLayoutEffect(() => {
    audioInactive.current = inactive;
    current.current = g;
  }, [inactive, g]);
  useEffect(() => {
    const a = createAudio('stud');
    audio.current = a;
    return () => {
      audio.current = null;
      a.dispose();
    };
  }, []);
  useEffect(() => {
    if (inactive) audio.current?.pause();
    else void audio.current?.resume();
  }, [inactive]);
  useEffect(() => {
    audio.current?.setMusicVolume(musicVolume);
    audio.current?.setSfxVolume(sfxVolume);
    if (persist)
      try {
        localStorage.setItem(
          KEY + '-settings',
          JSON.stringify({ v: 1, fast, musicVolume, sfxVolume }),
        );
      } catch {}
  }, [musicVolume, sfxVolume, fast, persist]);
  useEffect(() => {
    if (g.phase === 'complete')
      audio.current?.play(
        g.winner === 0 ? 'win' : g.winner === 'tie' ? 'success' : 'fold',
      );
    else if (g.phase === 'betting' || g.phase === 'runout')
      audio.current?.play('card');
  }, [g.street, g.phase, g.winner]);
  async function toggleAudio(kind: 'music' | 'sfx', enabled: boolean) {
    const a = audio.current;
    if (!a || audioBusy) return;
    if (enabled) {
      setAudioBusy(true);
      try {
        const ok = await a.start();
        if (audio.current !== a) return;
        setAudioBusy(false);
        if (!ok) {
          setAudioError(true);
          return;
        }
      } catch {
        if (audio.current === a) {
          setAudioBusy(false);
          setAudioError(true);
        }
        return;
      }
    }
    setAudioError(false);
    if (kind === 'music') {
      a.setMusicEnabled(enabled);
      setMusic(enabled);
    } else {
      a.setSfxEnabled(enabled);
      setSfx(enabled);
      if (enabled) a.play('tap');
    }
    if (audioInactive.current) a.pause();
  }
  useEffect(() => {
    if (!modalOpen) return;
    const previous = returnFocus.current;
    const gameRoot = root.current;
    const panel = modal.current;
    if (!panel) return;
    if (!panel.open) {
      if (typeof panel.showModal === 'function') panel.showModal();
      else panel.setAttribute('open', '');
      panel.querySelector('button')?.focus({ preventScroll: true });
    }
    const shade = panel.parentElement;
    const outside = (e: MouseEvent) => {
      if (e.target === shade) {
        dismiss();
        return;
      }
      if (e.target !== panel) return;
      const box = panel.getBoundingClientRect();
      if (
        e.clientX < box.left ||
        e.clientX > box.right ||
        e.clientY < box.top ||
        e.clientY > box.bottom
      )
        dismiss();
    };
    shade?.addEventListener('mousedown', outside);
    const trap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismiss();
      }
      if (e.key === 'Tab') {
        const nodes = [
          ...panel.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a,input:not(:disabled),select:not(:disabled)',
          ),
        ];
        const first = nodes[0],
          last = nodes.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      shade?.removeEventListener('mousedown', outside);
      if (previous?.isConnected && !previous.matches(':disabled'))
        previous.focus();
      else if (gameRoot?.isConnected) gameRoot.focus({ preventScroll: true });
    };
  }, [dismiss, modalOpen]);
  const l = limits(g, 0),
    myTurn =
      g.phase === 'betting' &&
      g.turn === 0 &&
      !paused &&
      !hidden &&
      !hostPaused,
    over = finished(g) && ['ready', 'complete'].includes(g.phase);
  const amount = wager?.turn === g ? wager.amount : Math.min(l.max, l.min);
  function setAmount(amount: number) {
    setWager({ turn: g, amount });
  }
  useEffect(() => {
    if (!persist) return;
    // oxlint-disable-next-line react/react-compiler -- Only the browser write can determine whether this game is safe to resume.
    setSaveFailed(!saveGame(g));
    try {
      localStorage.setItem(KEY + '-difficulty', difficulty);
      localStorage.setItem(KEY + '-personality', personality);
    } catch {}
  }, [g, persist, difficulty, personality]);
  useEffect(() => {
    const f = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', f);
    f();
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  useEffect(() => {
    if (over && !notified.current) {
      notified.current = true;
      onComplete?.({
        score: g.stacks[0],
        hands: g.hand,
        won: g.stacks[0] > 500,
      });
    }
  }, [over, g.stacks, g.hand, onComplete]);
  useEffect(() => {
    if (paused || hidden || modalOpen || hostPaused) return;
    if (
      g.phase === 'ready' ||
      g.phase === 'complete' ||
      (g.phase === 'betting' && g.turn === 0)
    )
      return;
    const revision = g.revision;
    const timer = setTimeout(
      () => {
        if (document.hidden || current.current.revision !== revision) return;
        if (g.phase === 'dealing' || g.phase === 'runout') {
          setG((s) => advance(s, revision));
          return;
        }
        if (g.phase === 'betting' && g.turn === 1) {
          const d = decide(view(g, 1), difficulty, Math.random, personality);
          audio.current?.play(
            d.action.type === 'fold'
              ? 'fold'
              : d.action.type === 'check'
                ? 'check'
                : 'chip',
          );
          setG((s) => act(s, 1, d.action, revision, d.review));
        }
      },
      fast ? 40 : g.phase === 'betting' ? 850 : 650,
    );
    return () => clearTimeout(timer);
  }, [
    g,
    difficulty,
    personality,
    paused,
    hidden,
    fast,
    modalOpen,
    hostPaused,
    confirm,
    rules,
    settings,
    pendingBet,
  ]);
  function requestRaise({
    currentTarget: button,
  }: React.MouseEvent<HTMLButtonElement>) {
    if (amount === l.max) {
      returnFocus.current = button;
      setPendingBet({ to: amount, revision: g.revision });
    } else play({ type: 'raise', to: amount });
  }
  function play(a: Action, approved = false) {
    const s = current.current;
    if (
      s.phase !== 'betting' ||
      s.turn !== 0 ||
      hostPaused ||
      reading ||
      paused ||
      hidden ||
      confirm ||
      rules ||
      settings ||
      (!approved && pendingBet)
    )
      return;
    const next = act(
      s,
      0,
      a,
      s.revision,
      analyzeDecision(view(s, 0), a, difficulty),
    );
    if (next === s) return;
    current.current = next;
    root.current?.focus({ preventScroll: true });
    audio.current?.play(
      a.type === 'fold' ? 'fold' : a.type === 'check' ? 'check' : 'chip',
    );
    setG(next);
  }
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.defaultPrevented ||
      e.repeat ||
      e.isComposing ||
      reading ||
      hostPaused ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      (!globalKeyboard && !root.current?.contains(document.activeElement)) ||
      (e.target instanceof Element &&
        e.target.closest(
          'button,a,input,select,textarea,summary,[contenteditable]:not([contenteditable="false"])',
        )) ||
      rules ||
      settings ||
      confirm ||
      pendingBet
    )
      return;
    const s = current.current;
    if (!myTurn) return;
    const k = e.key.toLowerCase();
    if (k === 'c') {
      e.preventDefault();
      play(limits(s, 0).call ? { type: 'call' } : { type: 'check' });
    }
    if (k === 'f') {
      e.preventDefault();
      play({ type: 'fold' });
    }
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    if (review && g.phase === 'complete') {
      reviewPanel.current?.focus({ preventScroll: true });
      reviewPanel.current?.scrollIntoView?.({
        block: 'start',
        behavior:
          typeof matchMedia === 'function' &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'smooth'
            : 'auto',
      });
    }
  }, [review, g.phase]);
  const opening = g.phase === 'ready' && g.hand === 0;
  const raisePaid = Math.max(0, amount - g.paid[0]),
    matchedPot = g.pot + raisePaid + Math.max(0, amount - g.paid[1]);
  const playerReviews = g.reviews.filter((r) => r.seat === 0),
    aiReviews = g.reviews.filter((r) => r.seat === 1);
  return (
    <main
      className={`stud-game ${!paused && ['ready', 'complete'].includes(g.phase) ? 'st-lobby ' : ''}${className}`}
      ref={root}
      tabIndex={-1}
    >
      <div className="st-shell" inert={modalOpen || hostPaused}>
        <header className="st-header">
          <div className="st-brand">
            <span
              className="st-brand-mark"
              aria-hidden="true"
              style={mural(4)}
            />
            <div>
              <h1>
                绯夜<span>五张梭哈</span>
              </h1>
            </div>
          </div>
          <nav aria-label="游戏菜单">
            {onExit && (
              <button
                onClick={onExit}
                title="返回游戏室"
                aria-label="返回游戏室"
              >
                ←
              </button>
            )}
            <button
              className="st-practice"
              onClick={(e) => showModal(e.currentTarget, 'reading')}
            >
              读牌练习
            </button>
            <button onClick={(e) => showModal(e.currentTarget, 'rules')}>
              规则
            </button>
            <button onClick={(e) => showModal(e.currentTarget, 'settings')}>
              设置
            </button>
            <button onClick={() => setPaused(!paused)} aria-pressed={paused}>
              {paused ? '继续' : '暂停'}
            </button>
          </nav>
        </header>
        <div className="st-meta">
          <div className="st-session">
            <span>
              <i /> 双人对局
            </span>
            <span>
              第 <b>{Math.min(g.hand || 1, 10)}</b> / 10 手
            </span>
            <span>
              {difficulty === 'easy' ? '轻松' : '标准'} AI ·{' '}
              {PERSONALITIES[personality].label}
            </span>
            <button onClick={(e) => showModal(e.currentTarget, 'confirm')}>
              新对局 ↗
            </button>
          </div>
          {saveFailed && (
            <output className="st-save-warning">
              浏览器未能保存进度；请保持本页打开，刷新可能丢失本局。
            </output>
          )}
          <fieldset className="st-soundbar" aria-label="桌边音乐">
            <i aria-hidden="true" className="st-record" style={mural(6)} />
            <button
              className="st-music-toggle"
              aria-label={music ? '关闭背景音乐' : '打开背景音乐'}
              aria-pressed={music}
              disabled={audioBusy || (!music && (paused || hidden))}
              onClick={() => void toggleAudio('music', !music)}
            >
              <span aria-hidden="true">♫</span>
              <span aria-hidden="true">
                {audioBusy ? '正在开启' : music ? '音乐 开' : '音乐 关'}
              </span>
            </button>
            <button
              aria-label={sfx ? '关闭牌桌音效' : '打开牌桌音效'}
              className="st-music-toggle"
              disabled={audioBusy || (!sfx && (hidden || paused))}
              aria-pressed={sfx}
              onClick={() => void toggleAudio('sfx', !sfx)}
            >
              <span aria-hidden="true">音效 {sfx ? '开' : '关'}</span>
            </button>
            <label htmlFor={musicId}>音量</label>
            <input
              id={musicId}
              aria-label="桌边音乐音量"
              type="range"
              min="0"
              max="100"
              step="1"
              value={Math.round(musicVolume * 100)}
              onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
            />
            <output htmlFor={musicId}>{Math.round(musicVolume * 100)}%</output>
            <small>{music && inactive ? '暂停中' : '《夜莺小夜曲》'}</small>
          </fieldset>
        </div>
        {audioError && !settings && (
          <output className="st-audio-warning">
            声音暂时无法开启，可以再试；牌局不受影响。
          </output>
        )}
        <div className="st-layout">
          <section
            className={'st-table' + (g.phase === 'ready' ? ' st-before' : '')}
            aria-label="五张梭哈牌桌"
          >
            <div className="st-table-line" aria-hidden="true" />
            <div
              className={`st-seat st-opponent ${g.phase === 'betting' && g.turn === 1 ? 'st-active' : ''}`}
            >
              <div
                className="st-avatar"
                style={mural(birds.indexOf(personality))}
                aria-hidden="true"
              />
              <div>
                <h2>
                  夜莺 <span>AI · {PERSONALITIES[personality].label}</span>
                </h2>
                <p>
                  {g.phase === 'complete' && g.revealed
                    ? names[evaluate(g.cards[1])[0]]
                    : g.cards[1].length > 1
                      ? '明牌 · ' + visibleName(g.cards[1].slice(1), true)
                      : '只看公开信息 · 不读你的暗牌'}
                </p>
              </div>
              <div className="st-bank" aria-label="夜莺筹码">
                <span>剩余筹码</span>
                <strong>{chips(g.stacks[1])}</strong>
                <small>
                  {g.phase === 'complete' ? (
                    <>
                      本手净变动 <b>{signed(g.stacks[1] - g.startStacks[1])}</b>
                    </>
                  ) : (
                    <>
                      本轮已投 <b>{chips(g.paid[1])}</b>
                    </>
                  )}
                </small>
              </div>
            </div>
            {g.phase === 'ready' && (
              <div className="st-curtain">
                <span aria-hidden="true" />
                <div className="st-display" aria-hidden="true">
                  <div className="st-fan">
                    {[undefined, 37, 49, 22, 13].map((v, i) => (
                      <PlayingCard
                        hidden={i === 0}
                        key={i}
                        card={v}
                        index={i}
                      />
                    ))}
                  </div>
                  <p>一张暗牌 · 四张明牌</p>
                </div>
              </div>
            )}
            {g.phase !== 'ready' && (
              <div className="st-hand st-ai-cards">
                {Array.from({ length: 5 }, (_, i) => (
                  <PlayingCard
                    key={g.hand + '-' + i + '-' + Number(i === 0 && g.revealed)}
                    card={i === 0 && !g.revealed ? undefined : g.cards[1][i]}
                    hidden={i === 0 && g.cards[1].length > 0 && !g.revealed}
                    index={i}
                  />
                ))}
              </div>
            )}
            <div className="st-center">
              <div className="st-streets">
                <strong>
                  {g.street ? (
                    <>
                      第 <b>{g.street}</b> / 4 轮下注
                    </>
                  ) : (
                    '等待发牌'
                  )}
                </strong>
                <ol
                  aria-label={
                    g.street ? `第 ${g.street} 轮，共四轮` : '尚未开始，共四轮'
                  }
                >
                  {[1, 2, 3, 4].map((n) => (
                    <li
                      key={n}
                      className={
                        g.street === n ? 'st-now' : g.street > n ? 'st-lit' : ''
                      }
                      aria-current={g.street === n ? 'step' : undefined}
                    >
                      <span>{n}</span>
                      <small>{n + 1} 张</small>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="st-pot">
                <div className="st-chip-stack" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div>
                  <span>
                    {g.phase === 'complete' ? '已分配底池' : '共同底池'}
                  </span>
                  <strong key={g.pot}>
                    {chips(g.phase === 'complete' ? g.lastPot : g.pot)}
                  </strong>
                </div>
              </div>
              <p className="st-pot-meaning">
                {g.phase === 'complete'
                  ? g.winner === 'tie'
                    ? '双方平分；奇数余筹码归本手庄位'
                    : `${g.winner === 0 ? '全部归你' : '全部归夜莺'}，已计入剩余筹码`
                  : '双方底注与各轮下注汇集于此，尚未分配'}
              </p>
              <output
                className={`st-status ${g.phase === 'complete' ? 'st-result' : ''}`}
              >
                {paused
                  ? '已暂停 · 筹码与牌局保留'
                  : hidden
                    ? '页面已隐藏 · 自动暂停'
                    : g.message}
              </output>
              {!['ready', 'complete'].includes(g.phase) && (
                <div className="st-effective">
                  <span>
                    跟齐后有效筹码{' '}
                    <b>{chips(Math.max(0, l.max - l.current))}</b>
                  </span>
                  <span>
                    本轮总额封顶 <b>{chips(l.max)}</b>
                  </span>
                </div>
              )}
            </div>
            {g.phase !== 'ready' && (
              <div className="st-hand st-my-cards">
                {Array.from({ length: 5 }, (_, i) => (
                  <PlayingCard
                    key={
                      g.hand +
                      '-' +
                      i +
                      '-' +
                      Number(g.cards[0][i] !== undefined)
                    }
                    card={g.cards[0][i]}
                    index={i}
                    hole={i === 0 && g.cards[0].length > 0}
                  />
                ))}
              </div>
            )}
            <div className={`st-seat st-player ${myTurn ? 'st-active' : ''}`}>
              <div
                className="st-avatar st-moon"
                style={mural(5)}
                aria-hidden="true"
              />
              <div>
                <h2>
                  你的席位{' '}
                  <span>
                    {myTurn
                      ? '轮到你'
                      : g.phase === 'complete'
                        ? g.revealed
                          ? '摊牌'
                          : '已结算'
                        : ''}
                  </span>
                </h2>
                <p>
                  {g.cards[0].length
                    ? '含暗牌 · ' + visibleName(g.cards[0])
                    : '第一张仅你可见，其余为明牌'}
                </p>
              </div>
              <div className="st-bank" aria-label="你的筹码">
                <span>剩余筹码</span>
                <strong>{chips(g.stacks[0])}</strong>
                <small>
                  {g.phase === 'complete' ? (
                    <>
                      本手净变动 <b>{signed(g.stacks[0] - g.startStacks[0])}</b>
                    </>
                  ) : (
                    <>
                      本轮已投 <b>{chips(g.paid[0])}</b>
                    </>
                  )}
                </small>
              </div>
            </div>
            <div className="st-bankbar" aria-hidden="true">
              <i style={{ width: `${g.stacks[0] / 10}%` }} />
            </div>
          </section>
          <aside className="st-sidebar">
            {g.phase !== 'ready' && (
              <div className="st-section-label">
                {g.phase === 'complete' ? '本手结算' : '你的下一步'}
                <span>第 {g.hand} 手</span>
              </div>
            )}
            {['ready', 'complete'].includes(g.phase) ? (
              <div className="st-end-panel">
                {g.phase === 'ready' ? (
                  <div className="st-house" aria-hidden="true">
                    <span style={mural(5)} />
                  </div>
                ) : (
                  <span className="st-end-symbol">
                    {g.winner === 0
                      ? '赢得本手'
                      : g.winner === 'tie'
                        ? '双方平分'
                        : '本手结束'}
                  </span>
                )}
                <h2>
                  {over
                    ? '今夜，收官'
                    : opening
                      ? '与夜莺对坐'
                      : g.phase === 'ready'
                        ? '接着上一场玩'
                        : '第 ' + g.hand + ' 手已结算'}
                </h2>
                <p>
                  {over
                    ? `你以 ${g.stacks[0]} 筹码结束 ${g.hand} 手对局。${g.stacks[0] > 500 ? '本场领先。' : g.stacks[0] === 500 ? '本场平分秋色。' : '本场落后。'}`
                    : opening
                      ? '每人 500 枚虚拟筹码，十手后比剩余筹码。'
                      : `本手净变动 ${signed(g.stacks[0] - g.startStacks[0])}。筹码延续；下一手底注至多 5。输赢只描述结果，复盘关注当时的选择。`}
                </p>
                {g.phase === 'ready' && (
                  <div className="st-select-bird">
                    <h3>夜莺的打法</h3>
                    <div>
                      {birds.map((key, i) => (
                        <button
                          type="button"
                          key={key}
                          aria-pressed={key === personality}
                          onClick={() => {
                            audio.current?.play('tap');
                            setPersonality(key);
                          }}
                        >
                          <i style={mural(i)} />
                          {PERSONALITIES[key].label}
                        </button>
                      ))}
                    </div>
                    <p aria-live="polite">{PERSONALITIES[personality].blurb}</p>
                  </div>
                )}
                <button
                  className="st-primary"
                  disabled={paused || hostPaused}
                  onClick={(e) => {
                    if (over) showModal(e.currentTarget, 'confirm');
                    else {
                      setReview(false);
                      root.current?.focus({ preventScroll: true });
                      setG((s) => startHand(s));
                    }
                  }}
                >
                  {over
                    ? '再开一场'
                    : opening
                      ? '入席 · 开始发牌'
                      : '下一手 · 底注 ' + Math.min(5, ...g.stacks)}{' '}
                  <span>→</span>
                </button>
                {g.phase === 'complete' && (
                  <button
                    className="st-secondary"
                    onClick={() => setReview(!review)}
                  >
                    {review ? '收起' : '查看'}赛后复盘建议 <span>↗</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="st-action-panel">
                <div className="st-callout">
                  <span>{myTurn ? '轮到你行动' : '等待牌桌'}</span>
                  <strong>
                    {!myTurn ? (
                      paused ? (
                        '已暂停'
                      ) : g.phase === 'betting' ? (
                        '夜莺正在考虑'
                      ) : g.phase === 'runout' ? (
                        '发完余牌'
                      ) : (
                        '准备下一轮'
                      )
                    ) : l.call > 0 ? (
                      <>
                        跟注再付 <b>{chips(l.call)}</b>
                      </>
                    ) : (
                      '可免费过牌'
                    )}
                  </strong>
                  <p>
                    {!myTurn
                      ? '上方是夜莺的明牌，第一张仍隐藏。'
                      : l.call > 0
                        ? `跟注后剩余 ${chips(g.stacks[0] - l.call)} · 跟注后底池 ${chips(g.pot + l.call)}`
                        : '过牌不新增投入，剩余筹码保持不变。'}
                  </p>
                </div>
                <div className="st-main-actions">
                  <button
                    className="st-secondary"
                    disabled={
                      !myTurn || confirm || rules || settings || !!pendingBet
                    }
                    onClick={() => play({ type: 'fold' })}
                  >
                    弃牌 <kbd>F</kbd>
                  </button>
                  <button
                    className="st-primary"
                    disabled={
                      !myTurn || confirm || rules || settings || !!pendingBet
                    }
                    onClick={() =>
                      play(l.call ? { type: 'call' } : { type: 'check' })
                    }
                  >
                    {l.call ? `跟注 ${l.call}` : '过牌'} <kbd>C</kbd>
                  </button>
                </div>
                <p className="st-recent">{g.logs.at(-1) || '正在发牌'}</p>
                <div className="st-bet-control">
                  <label htmlFor={betId}>
                    {l.current ? '加注到 · 本轮总额' : '下注到 · 本轮总额'}
                    <strong>{chips(amount)}</strong>
                  </label>
                  <input
                    id={betId}
                    aria-label="本轮下注总额"
                    type="range"
                    min={Math.min(l.min, l.max)}
                    max={Math.max(l.max, Math.min(l.min, l.max))}
                    step="1"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    disabled={
                      !myTurn ||
                      l.max <= l.current ||
                      confirm ||
                      rules ||
                      settings ||
                      !!pendingBet
                    }
                  />
                  <div className="st-bet-presets">
                    {[
                      ['最小', l.min],
                      ['半池', l.current + Math.round((g.pot + l.call) / 2)],
                      ['满池', l.current + g.pot + l.call],
                      ['封顶', l.max],
                    ].map(([label, n]) => (
                      <button
                        key={label}
                        disabled={
                          !myTurn ||
                          l.max <= l.current ||
                          confirm ||
                          rules ||
                          settings ||
                          !!pendingBet
                        }
                        onClick={() =>
                          setAmount(Math.min(l.max, Math.max(l.min, Number(n))))
                        }
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <dl className="st-bet-preview" aria-label="本次下注预览">
                    <div>
                      <dt>本次新增投入</dt>
                      <dd>{chips(raisePaid)}</dd>
                    </div>
                    <div>
                      <dt>下注后剩余</dt>
                      <dd>{chips(g.stacks[0] - raisePaid)}</dd>
                    </div>
                  </dl>
                  <button
                    className="st-raise"
                    disabled={
                      !myTurn ||
                      l.max <= l.current ||
                      confirm ||
                      rules ||
                      settings ||
                      !!pendingBet
                    }
                    onClick={requestRaise}
                  >
                    {amount === l.max ? '有效全下' : '确认下注'}至{' '}
                    {chips(amount)}
                    <span>
                      再投入 {chips(raisePaid)} · 下注后剩余{' '}
                      {chips(g.stacks[0] - raisePaid)}
                    </span>
                  </button>
                  <p className="st-fineprint">
                    {l.max <= l.current
                      ? '有效筹码已到封顶，不能继续加注。'
                      : l.min > l.max
                        ? `只能有效全下至 ${chips(l.max)}，不够一次完整加注。`
                        : `合法总额 ${chips(l.min)}–${chips(l.max)}；最低加注幅度 ${chips(g.minRaise)}。`}
                    <br />
                    {l.max > l.current &&
                      `若对手跟注，底池将为 ${chips(matchedPot)}。`}{' '}
                    超出对手可跟金额的筹码保留，无边池。
                  </p>
                </div>
                {!myTurn && (
                  <button className="st-speed" onClick={() => setFast(!fast)}>
                    {fast ? '恢复从容节奏' : '跳过等待动画'} →
                  </button>
                )}
              </div>
            )}
            {g.street === 3 && g.phase === 'betting' && (
              <RiverGuide own={g.cards[0]} exposed={g.cards[1].slice(1)} />
            )}
            {g.phase === 'complete' && (
              <div className="st-snapshot">
                <p>{g.revealed ? '双方摊牌' : '未摊牌 · 夜莺的暗牌仍隐藏'}</p>
                <strong>你 · {visibleName(g.cards[0])}</strong>
                <span>
                  夜莺 ·{' '}
                  {g.revealed
                    ? visibleName(g.cards[1])
                    : visibleName(g.cards[1].slice(1), true) + '（明牌）'}
                </span>
              </div>
            )}
            <details className="st-log">
              <summary>
                本手牌局记录 <span>{g.logs.length}</span>
              </summary>
              <ol>
                {g.logs.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ol>
            </details>
          </aside>
        </div>
        {review && g.phase === 'complete' && (
          <section
            className="st-review"
            ref={reviewPanel}
            tabIndex={-1}
            aria-label="赛后复盘建议"
          >
            <div className="st-section-label">
              拆开这一手 <span>第 {g.hand} 手</span>
            </div>
            <p className="st-review-disclaimer">
              建议来自当时可见牌与下注的近似模型，不读未来牌。估计价值用于比较行动，不是
              GTO 解、精确评分或获胜保证。
            </p>
            <div className="st-review-grid">
              {playerReviews.map((r, i) => (
                <ReviewCard key={i} item={r} />
              ))}
            </div>
            {!playerReviews.length && (
              <p>本手在你行动前结束，没有待复盘的玩家选择。</p>
            )}
            {aiReviews.length > 0 && (
              <details className="st-ai-review">
                <summary>
                  查看夜莺的决策依据 <span>{aiReviews.length} 个选择</span>
                </summary>
                <p>
                  此处展示 AI
                  当时依据自己的牌与对手明牌作出的判断，仅在本手结束后展开。
                </p>
                <div className="st-review-grid">
                  {aiReviews.map((r, i) => (
                    <ReviewCard key={i} item={r} revealAI={g.revealed} />
                  ))}
                </div>
              </details>
            )}
          </section>
        )}
        <footer className="st-footer">
          <span>绯夜 · 夜莺牌室</span>
          <p>标准 52 张牌 · 一暗四明 · 十手一场</p>
          <span>虚拟积分 · 无购买、兑现或充值</span>
        </footer>
      </div>
      {modalOpen && (
        <div className="st-modal-shade">
          <dialog
            ref={modal}
            className={'st-modal' + (reading ? ' st-classroom' : '')}
            onCancel={(e) => {
              e.preventDefault();
              dismiss();
            }}
            aria-modal="true"
            aria-labelledby={modalId}
          >
            <button
              className="st-close"
              aria-label="关闭弹窗"
              onClick={dismiss}
            >
              ×
            </button>
            <h2 id={modalId}>
              {reading
                ? '读牌练习'
                : pendingBet
                  ? '确认有效全下？'
                  : confirm
                    ? '重新开一场？'
                    : rules
                      ? '五张牌，四轮决定'
                      : '桌边设置'}
            </h2>
            {reading ? (
              <ReadingDesk persist={persist} />
            ) : pendingBet ? (
              <>
                <p>
                  本轮下注至 {pendingBet.to}，本次投入{' '}
                  {pendingBet.to - g.paid[0]}，剩余{' '}
                  {g.stacks[0] - (pendingBet.to - g.paid[0])}{' '}
                  枚虚拟筹码。若对手跟注，将直接发完余牌。确认后不能撤回。
                </p>
                <div className="st-main-actions">
                  <button
                    className="st-secondary"
                    onClick={() => setPendingBet(null)}
                  >
                    返回调整
                  </button>
                  <button
                    className="st-primary"
                    onClick={() => {
                      if (current.current.revision === pendingBet.revision)
                        play({ type: 'raise', to: pendingBet.to }, true);
                      setPendingBet(null);
                    }}
                  >
                    确认有效全下
                  </button>
                </div>
              </>
            ) : confirm ? (
              <>
                <p>
                  当前对局将结束，双方回到 500
                  枚虚拟筹码。这不会涉及任何真实交易。
                </p>
                <div className="st-main-actions">
                  <button
                    className="st-secondary"
                    onClick={() => setConfirm(false)}
                  >
                    继续本场
                  </button>
                  <button
                    className="st-primary"
                    onClick={() => {
                      notified.current = false;
                      setG(initial());
                      setConfirm(false);
                      setReview(false);
                      setPaused(false);
                    }}
                  >
                    确认新对局
                  </button>
                </div>
              </>
            ) : rules ? (
              <>
                <p>
                  这是一款简化的双人五张梭哈：每人 500 筹码，底注
                  5，共十手；任一方归零则提前结束。
                </p>
                <ol>
                  <li>
                    标准 52
                    张牌。先发一暗一明，下注后依次发三张明牌，每次发牌后下注，共四轮。
                  </li>
                  <li>
                    每轮明牌组合较大者先行动；明牌不计顺子和同花。同点数时由轮换庄位先行，不以花色决胜。没有强制
                    bring-in。
                  </li>
                  <li>
                    可过牌、下注、跟注、加注或弃牌。最小首次下注
                    10；加注幅度至少为本轮上次完整加注。有效全下可不足最小幅度。
                  </li>
                  <li>
                    下注封顶为双方本轮可投入总额的较小值。多余筹码保留；一方有效全下并获跟注后，自动发完余牌，无边池。
                  </li>
                  <li>
                    摊牌从高到低：同花顺、四条、葫芦、同花、顺子、三条、两对、一对、高牌。逐张比踢脚牌；A2345
                    是最小顺子。相同牌力平分，奇数筹码给本手庄位。
                  </li>
                </ol>
                <p>
                  AI
                  仅使用自己的牌、你的明牌和公共下注。复盘结合近似对手范围与候选行动估值，不是严格
                  GTO 求解器。
                </p>
                <p className="st-fineprint">
                  可选键盘：C 过牌/跟注，F
                  弃牌；仅游戏内焦点有效。自动保留当前牌局，刷新后先暂停，点击继续即可按原牌序续玩；浏览器存储不可用时会提示。
                </p>
                <a
                  href="https://www.pagat.com/poker/variants/5stud.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  规则参考：Pagat Five Card Stud ↗
                </a>
              </>
            ) : (
              <>
                <label className="st-setting">
                  对手难度
                  <select
                    value={difficulty}
                    disabled={!['ready', 'complete'].includes(g.phase)}
                    onChange={(e) =>
                      setDifficulty(e.target.value as 'easy' | 'normal')
                    }
                  >
                    <option value="easy">轻松 · 较少抽样</option>
                    <option value="normal">标准 · 更稳定的范围判断</option>
                  </select>
                </label>
                <label className="st-setting">
                  对手性格
                  <select
                    value={personality}
                    disabled={!['ready', 'complete'].includes(g.phase)}
                    onChange={(e) => {
                      if (isPersonality(e.target.value))
                        setPersonality(e.target.value);
                    }}
                  >
                    {(Object.keys(PERSONALITIES) as Personality[]).map((k) => (
                      <option key={k} value={k}>
                        {PERSONALITIES[k].label} · {PERSONALITIES[k].blurb}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="st-fineprint">
                  难度与性格只可在两手之间切换，不影响洗牌；各种性格都只看公开信息。
                </p>
                <label className="st-setting">
                  快速节奏
                  <input
                    type="checkbox"
                    checked={fast}
                    onChange={(e) => setFast(e.target.checked)}
                  />
                </label>
                <label className="st-setting">
                  原创背景音乐
                  <input
                    aria-label="原创背景音乐"
                    type="checkbox"
                    checked={music}
                    disabled={audioBusy || paused || hidden}
                    onChange={(e) =>
                      void toggleAudio('music', e.target.checked)
                    }
                  />
                </label>
                <label className="st-setting">
                  音乐音量
                  <input
                    aria-label="音乐音量"
                    type="range"
                    min="0"
                    max="1"
                    step=".01"
                    value={musicVolume}
                    onChange={(e) => setMusicVolume(Number(e.target.value))}
                  />
                </label>
                <label className="st-setting">
                  牌桌音效
                  <input
                    aria-label="牌桌音效"
                    type="checkbox"
                    checked={sfx}
                    disabled={audioBusy || paused || hidden}
                    onChange={(e) => void toggleAudio('sfx', e.target.checked)}
                  />
                </label>
                <label className="st-setting">
                  音效音量
                  <input
                    aria-label="音效音量"
                    type="range"
                    min="0"
                    max="1"
                    step=".01"
                    value={sfxVolume}
                    onChange={(e) => setSfxVolume(Number(e.target.value))}
                  />
                </label>
                {audioError && (
                  <output className="st-audio-warning">
                    当前浏览器未能启动声音；游戏仍可正常进行。
                  </output>
                )}
                <p className="st-fineprint">
                  原创 A 小调夜曲 · 72 BPM ·
                  柔和电钢琴与低音，无需联网加载音频。
                </p>
                <p className="st-fineprint">
                  声音默认关闭。暂停、查看面板或页面隐藏时暂停，返回后恢复；音量单独保存在本机。
                </p>
              </>
            )}
          </dialog>
        </div>
      )}
      {paused && !modalOpen && (
        <div className="st-pause-pill">
          <span>
            Ⅱ{' '}
            {loaded.resumed && g.revision === loaded.game.revision
              ? '已恢复牌局 · 待继续'
              : '已暂停'}
          </span>
          <button
            onClick={() => {
              root.current?.focus({ preventScroll: true });
              setPaused(false);
            }}
          >
            继续对局 →
          </button>
        </div>
      )}
    </main>
  );
}
export default StudGame;
