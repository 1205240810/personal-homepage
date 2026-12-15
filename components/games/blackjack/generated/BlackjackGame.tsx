// Synced from standalone/blackjack/src by scripts/sync-blackjack.mjs. Edit the standalone source.
/* oxlint-disable react/react-compiler, react-hooks/exhaustive-deps, jsx-a11y/prefer-tag-over-role, jsx-a11y/no-noninteractive-tabindex -- Preserve the standalone game implementation verified by its own state-machine, focus and Worker tests. */
'use client';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { gameReducer, initialGame, type Mode } from './game';
import { createDeck, handValue, isNatural } from './engine';
import { strategicDealer } from './solver';
import { PlayingCard } from './PlayingCard';
import { CoachReview, type DecisionSnapshot } from './CoachReview';
import { readSaved, save, EMPTY_STATS, emptySaved } from './storage';
import { chime, type Accent } from './chimes';
import { DrawLens } from './StarCourse';
import './theme.css';
export type RoundResult = {
  round: number;
  mode: Mode;
  outcome: 'win' | 'loss' | 'tie';
  reason: string;
  playerTotal: number;
  opponentTotal: number;
};
export type BlackjackGameProps = {
  onRoundEnd?: (result: RoundResult) => void;
  onExit?: () => void;
  persist?: boolean;
  className?: string;
  globalKeyboard?: boolean;
  hostPaused?: boolean;
  onBusyChange?: (busy: boolean) => void;
};
const modeNames = { classic: '经典 21 点', strategic: '策略庄家' };
const messages = {
  win: ['漂亮，拿下一局。', 'YOU WIN'],
  loss: ['这一局，让给对手。', 'DEALER WINS'],
  tie: ['势均力敌。', 'A DRAW'],
};
export function BlackjackGame({
  onRoundEnd,
  onExit,
  persist = true,
  className = '',
  globalKeyboard = false,
  hostPaused = false,
  onBusyChange,
}: BlackjackGameProps) {
  const [saved, setSaved] = useState(() =>
    persist ? readSaved() : emptySaved(),
  );
  const [game, dispatch] = useReducer(
    gameReducer,
    saved.settings.mode,
    initialGame,
  );
  const [paused, setPaused] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const blocked = paused || hostPaused || rulesOpen;
  const [confirmReset, setConfirmReset] = useState(false);
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [inputReady, setInputReady] = useState(false);
  const [decisions, setDecisions] = useState<DecisionSnapshot[]>([]);
  const [dealerNote, setDealerNote] = useState('');
  const completedRound = useRef(0);
  const actionLock = useRef(false);
  const callback = useRef(onRoundEnd);
  callback.current = onRoundEnd;
  const dialogTrigger = useRef<HTMLElement | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const soundRef = useRef(saved.settings.sound);
  soundRef.current = saved.settings.sound;
  const rootRef = useRef<HTMLElement>(null);
  const active = !['ready', 'settled'].includes(game.phase),
    settled = game.phase === 'settled';
  const playerValue = handValue(game.player),
    dealerValue = handValue(game.opponent);
  const stats = saved.stats[game.mode],
    totalPlayed = stats.wins + stats.losses + stats.ties;
  useEffect(() => {
    onBusyChange?.(active);
  }, [active, onBusyChange]);
  const tone = useCallback((effect: Accent) => {
    if (soundRef.current && audio.current) chime(audio.current, effect);
  }, []);
  const activateAudio = useCallback(() => {
    if (!soundRef.current) return;
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume().catch(() => {});
    } catch {}
  }, []);
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {});
      audio.current = null;
    },
    [],
  );
  useEffect(() => {
    if (persist) setStorageBlocked(!save(saved));
  }, [saved, persist]);
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) void audio.current?.suspend().catch(() => {});
      if (document.hidden && active) {
        setRulesOpen(false);
        dialogTrigger.current = document.activeElement as HTMLElement | null;
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, [active]);
  useEffect(() => {
    if (blocked || game.phase !== 'dealing') return;
    const timer = setTimeout(() => {
      tone('deal');
      dispatch({ type: 'DEAL_STEP' });
    }, 250);
    return () => clearTimeout(timer);
  }, [game, blocked, tone]);
  useEffect(() => {
    setInputReady(false);
    if (blocked || game.phase !== 'player') return;
    const timer = setTimeout(() => {
      actionLock.current = false;
      setInputReady(true);
    }, 360);
    return () => clearTimeout(timer);
  }, [game, blocked]);
  useEffect(() => {
    if (blocked || game.phase !== 'dealer') return;
    let alive = true;
    const timer = setTimeout(() => {
      let action: 'hit' | 'stand';
      if (game.mode === 'classic')
        action = handValue(game.opponent).total < 17 ? 'hit' : 'stand';
      else {
        // Counts are reconstructed solely from revealed hands. No actual future deck/order/seed reaches the solver.
        const visible = new Set(
          [...game.player, ...game.opponent].map((card) => card.id),
        );
        const counts = Array<number>(10).fill(0);
        for (const card of createDeck())
          if (!visible.has(card.id)) {
            const rank =
              card.rank === 'A'
                ? 0
                : ['10', 'J', 'Q', 'K'].includes(card.rank)
                  ? 9
                  : Number(card.rank) - 1;
            counts[rank]++;
          }
        const decision = strategicDealer(
          {
            ownCards: game.opponent.map((c) => ({ ...c })),
            playerCards: game.player.map((c) => ({ ...c })),
            remainingCounts: counts,
          },
          { maxNodes: Infinity, maxMs: Infinity },
        );
        action = decision.action;
        setDealerNote(
          decision.method === 'exact-finite'
            ? '庄家按有限牌堆精确比较行动'
            : '庄家本步使用独立抽牌近似',
        );
      }
      if (alive) {
        tone('turn');
        dispatch({ type: 'DEALER_ACT', action });
      }
    }, 650);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [game, blocked, tone]);
  useEffect(() => {
    if (!settled || !game.outcome || completedRound.current === game.round)
      return;
    completedRound.current = game.round;
    actionLock.current = false;
    const mode = game.mode;
    const key =
      game.outcome === 'win'
        ? 'wins'
        : game.outcome === 'loss'
          ? 'losses'
          : 'ties';
    setSaved((previous) => ({
      ...previous,
      stats: {
        ...previous.stats,
        [mode]: {
          ...previous.stats[mode],
          [key]: previous.stats[mode][key] + 1,
        },
      },
    }));
    tone(
      game.outcome === 'win'
        ? 'rise'
        : game.outcome === 'tie'
          ? 'level'
          : 'fall',
    );
    callback.current?.({
      round: game.round,
      mode,
      outcome: game.outcome,
      reason: game.reason,
      playerTotal: playerValue.total,
      opponentTotal: dealerValue.total,
    });
  }, [settled, game, playerValue.total, dealerValue.total, tone]);
  useEffect(() => {
    if (!confirmReset && !paused && !rulesOpen) return;
    const previous = dialogTrigger.current;
    rootRef.current
      ?.querySelector<HTMLButtonElement>('.bj-dialog button')
      ?.focus();
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (confirmReset || rulesOpen)) {
        event.preventDefault();
        setConfirmReset(false);
        setRulesOpen(false);
      }
      if (event.key !== 'Tab') return;
      const buttons =
        rootRef.current?.querySelectorAll<HTMLButtonElement>(
          '.bj-dialog button',
        );
      if (!buttons?.length) return;
      if (event.shiftKey && document.activeElement === buttons[0]) {
        event.preventDefault();
        buttons[buttons.length - 1].focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === buttons[buttons.length - 1]
      ) {
        event.preventDefault();
        buttons[0].focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      if (previous?.isConnected && !previous.matches(':disabled'))
        previous.focus();
      else rootRef.current?.focus({ preventScroll: true });
    };
  }, [confirmReset, paused, rulesOpen]);
  const start = useCallback(() => {
    if (active || blocked || actionLock.current) return;
    actionLock.current = true;
    rootRef.current?.focus({ preventScroll: true });
    const table = rootRef.current?.querySelector(
      '.sbj-play-area,.bj-main-column',
    );
    if (table && window.innerWidth < 760)
      table.scrollIntoView?.({ block: 'start' });
    activateAudio();
    setDecisions([]);
    setDealerNote('');
    dispatch({ type: 'START' });
  }, [activateAudio, active, blocked]);
  const choose = useCallback(
    (action: 'hit' | 'stand') => {
      if (
        game.phase !== 'player' ||
        blocked ||
        !inputReady ||
        actionLock.current
      )
        return;
      actionLock.current = true;
      rootRef.current?.focus({ preventScroll: true });
      setInputReady(false);
      activateAudio();
      tone(action === 'hit' ? 'deal' : 'lock');
      setDecisions((previous) => [
        ...previous,
        {
          action,
          snapshot: {
            playerCards: game.player.map((card) => ({ ...card })),
            dealerUpcard: { ...game.opponent[0] },
            mode: game.mode,
            negativePeek: true,
          },
        },
      ]);
      dispatch({ type: action === 'hit' ? 'HIT' : 'STAND' });
    },
    [game, blocked, inputReady, activateAudio, tone],
  );
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        rulesOpen ||
        confirmReset ||
        blocked
      )
        return;
      const target = event.target as HTMLElement;
      if (target.matches('input,textarea,select,[contenteditable="true"]'))
        return;
      if (
        !rootRef.current?.contains(target) &&
        !(globalKeyboard && target === document.body)
      )
        return;
      const key = event.key.toLowerCase();
      if (game.phase === 'player' && ['h', 's'].includes(key)) {
        event.preventDefault();
        choose(key === 'h' ? 'hit' : 'stand');
      }
      if (['ready', 'settled'].includes(game.phase) && key === 'n') {
        event.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [
    game.phase,
    choose,
    start,
    globalKeyboard,
    rulesOpen,
    confirmReset,
    blocked,
  ]);
  const changeMode = (mode: Mode) => {
    if (active) return;
    actionLock.current = false;
    setDecisions([]);
    setDealerNote('');
    setSaved((previous) => ({
      ...previous,
      settings: { ...previous.settings, mode },
    }));
    dispatch({ type: 'SET_MODE', mode });
  };
  const status =
    game.phase === 'ready'
      ? '留一点悬念，打一手好牌。'
      : settled && game.outcome
        ? messages[game.outcome][0]
        : game.phase === 'dealing'
          ? '正在发牌…'
          : game.phase === 'dealer'
            ? '你的选择已完成，轮到庄家。'
            : '要一张，还是见好就收？';
  useEffect(() => {
    rootRef.current
      ?.querySelectorAll<HTMLElement>('.bj-hand')
      .forEach((hand) => {
        hand.scrollLeft = hand.scrollWidth;
      });
  }, [game.player.length, game.opponent.length]);
  const stage =
    game.phase === 'ready'
      ? 0
      : game.phase === 'dealing'
        ? 1
        : game.phase === 'player'
          ? 2
          : game.phase === 'dealer'
            ? 3
            : 4;
  return (
    <main
      data-phase={game.phase}
      ref={rootRef}
      tabIndex={-1}
      className={`bj-app ${className}`}
      aria-label="暗牌 21 双模式牌桌"
    >
      <header className="bj-header">
        <div className="bj-brand">
          <div aria-hidden="true" className="bj-logo bj-print">
            ♠
          </div>
          <div>
            <span className="bj-eyebrow">NIGHT OBSERVATORY</span>
            <h1>
              暗牌 <em>21</em>
            </h1>
          </div>
        </div>
        <div className="bj-header-actions">
          {onExit && (
            <button className="bj-quiet" onClick={onExit}>
              返回游戏室
            </button>
          )}
          <button
            className="bj-icon-button"
            aria-label={saved.settings.sound ? '关闭音效' : '开启音效'}
            aria-pressed={saved.settings.sound}
            onClick={() => {
              soundRef.current = !saved.settings.sound;
              setSaved((p) => ({
                ...p,
                settings: { ...p.settings, sound: !p.settings.sound },
              }));
              activateAudio();
            }}
          >
            ♪<span>{saved.settings.sound ? '音效开' : '音效关'}</span>
          </button>
          <button
            className="bj-quiet"
            onClick={(event) => {
              dialogTrigger.current = event.currentTarget;
              setRulesOpen((v) => !v);
            }}
            aria-expanded={rulesOpen}
            aria-haspopup="dialog"
          >
            玩法说明 ↗
          </button>
        </div>
      </header>
      <nav className="bj-mode-switch" aria-label="对局模式">
        <button
          disabled={active}
          aria-pressed={game.mode === 'classic'}
          onClick={() => changeMode('classic')}
        >
          <b>经典 21 点</b>
          <span>固定规则庄家 · 17 点停牌</span>
        </button>
        <button
          disabled={active}
          aria-pressed={game.mode === 'strategic'}
          onClick={() => changeMode('strategic')}
        >
          <b>策略庄家</b>
          <span>庄家根据你的终值自主决策</span>
        </button>
        <p>
          {active
            ? '本局结束后可切换模式'
            : game.mode === 'classic'
              ? '先熟悉标准节奏，再把每一步打得更好。'
              : '庄家后手，且知道你的最终点数；难度与优势是不对称的。'}
        </p>
      </nav>
      <ol className="bj-progress" aria-label="对局进度">
        {['准备', '发牌', '你来决定', '庄家行动', '本局结果'].map(
          (label, index) => (
            <li
              key={label}
              aria-current={stage === index ? 'step' : undefined}
              className={stage > index ? 'bj-step-done' : ''}
            >
              <span>
                {stage > index ? '✓' : String(index + 1).padStart(2, '0')}
              </span>
              <b>{label}</b>
            </li>
          ),
        )}
      </ol>
      <div className="bj-layout">
        <div className="bj-main-column">
          <div className="bj-table-caption">
            <span>
              <i /> 单人 · {modeNames[game.mode]}
            </span>
            <span>
              {game.round
                ? `ROUND ${String(game.round).padStart(2, '0')}`
                : 'YOUR NEXT GOOD HAND'}
            </span>
          </div>
          <section
            className={`bj-table ${settled ? `bj-table-${game.outcome}` : ''}`}
            aria-label="对局牌桌"
          >
            {game.phase === 'ready' ? (
              <div className="sbj-sky">
                <div>
                  <span>休闲对局 · 一副牌</span>
                  <strong>
                    {game.mode === 'classic' ? '经典庄家' : '策略庄家'}
                  </strong>
                  <p>
                    {game.mode === 'classic'
                      ? '庄家拿到 17 点就会停牌。'
                      : '庄家会参考你的最终点数再做选择。'}
                    <br />
                    选好对手，点开始对局。
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="bj-table-line" />
                <div className="bj-deck" aria-hidden="true">
                  <span>♠</span>
                </div>
                <div className="bj-seat bj-opponent">
                  <div className="bj-seat-heading">
                    <div className="bj-avatar">♟</div>
                    <div>
                      <h2>
                        {game.mode === 'classic' ? '经典庄家' : '策略庄家'}{' '}
                        <span>DEALER</span>
                      </h2>
                      <p>
                        {game.phase === 'dealing'
                          ? '正在发牌'
                          : game.hidden
                            ? '一张明牌 · 一张暗牌'
                            : settled
                              ? '最终手牌'
                              : game.mode === 'classic'
                                ? '遵守 S17 规则'
                                : '正在比较要牌与停牌的得分'}
                      </p>
                    </div>
                    <div
                      className="bj-total"
                      aria-label={
                        game.hidden
                          ? '庄家总点数隐藏'
                          : `庄家 ${dealerValue.total} 点`
                      }
                    >
                      {!game.opponent.length
                        ? '—'
                        : game.hidden
                          ? '？'
                          : dealerValue.total}
                      <small>{game.hidden ? 'HIDDEN' : 'POINTS'}</small>
                    </div>
                  </div>
                  <div
                    className="bj-hand"
                    role="group"
                    tabIndex={0}
                    aria-label="庄家手牌，可左右滚动查看"
                  >
                    {game.opponent.length ? (
                      game.opponent.map((card, index) => (
                        <PlayingCard
                          key={`${game.round}-${card.id}`}
                          card={card}
                          index={index}
                          hidden={game.hidden && index > 0}
                        />
                      ))
                    ) : (
                      <>
                        <PlayingCard />
                        <PlayingCard />
                      </>
                    )}
                  </div>
                  <p className="bj-hand-note">
                    {game.hidden
                      ? '你完成行动后，庄家再翻开暗牌'
                      : dealerNote || 'A 可计为 1 或 11 · 人头牌计为 10'}
                  </p>
                </div>
                <div className="bj-center-mark" aria-hidden="true">
                  <span />
                  <b>21</b>
                  <span />
                </div>
                <div className="bj-table-state" aria-hidden="true">
                  {game.phase === 'player' ? (
                    <>
                      <i />
                      轮到你了
                    </>
                  ) : game.phase === 'dealer' ? (
                    <>
                      <i />
                      庄家翻牌 · 请稍候
                    </>
                  ) : game.phase === 'dealing' ? (
                    <>
                      <i />
                      正在发出第{' '}
                      {Math.min(
                        4,
                        game.player.length + game.opponent.length + 1,
                      )}{' '}
                      张牌
                    </>
                  ) : settled ? (
                    `${playerValue.total} : ${dealerValue.total} · ${game.outcome === 'win' ? '你赢了' : game.outcome === 'tie' ? '平局' : '庄家胜'}`
                  ) : (
                    '越接近 21 越好 · 超过就爆牌'
                  )}
                </div>
                <div className="bj-seat bj-player">
                  <div className="bj-seat-heading">
                    <div className="bj-avatar bj-you-avatar">你</div>
                    <div>
                      <h2>
                        你的手牌 <span>YOU</span>
                      </h2>
                      <p>
                        {!game.player.length
                          ? '第一张好牌，从这里开始'
                          : playerValue.total > 21
                            ? '爆牌'
                            : isNatural(game.player)
                              ? '天然 21 点'
                              : playerValue.soft
                                ? '软点数 · A 可计为 1 或 11'
                                : game.phase === 'player'
                                  ? '要牌可继续加点；停牌保留当前点数'
                                  : '当前手牌点数'}
                      </p>
                    </div>
                    <div
                      className={`bj-total ${playerValue.total > 21 ? 'bj-over' : ''}`}
                    >
                      {game.player.length ? playerValue.total : '—'}
                      <small>POINTS</small>
                    </div>
                  </div>
                  <div
                    className="bj-hand"
                    role="group"
                    tabIndex={0}
                    aria-label="你的手牌，可左右滚动查看"
                  >
                    {game.player.length ? (
                      game.player.map((card, index) => (
                        <PlayingCard
                          key={`${game.round}-${card.id}`}
                          card={card}
                          index={index}
                        />
                      ))
                    ) : (
                      <>
                        <PlayingCard />
                        <PlayingCard />
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
          {game.phase === 'player' && <DrawLens cards={game.player} />}
          <section
            className={`bj-controls ${settled ? `bj-result-${game.outcome}` : ''}`}
            aria-label="对局操作"
          >
            <div className="bj-status" role="status" aria-live="polite">
              <span className="bj-eyebrow">
                {settled && game.outcome
                  ? messages[game.outcome][1]
                  : 'MAKE YOUR MOVE'}
              </span>
              <h2 key={`${game.round}-${game.phase}`}>{status}</h2>
              <p>
                {settled
                  ? game.reason
                  : game.phase === 'ready'
                    ? '点「开始对局」领牌，再选择要牌或停牌。'
                    : game.phase === 'dealing'
                      ? '四张牌依次入场，发完后就能行动。'
                      : game.phase === 'player'
                        ? '要牌：再拿一张 · 停牌：保留点数，交给庄家'
                        : game.mode === 'classic'
                          ? '庄家必须在所有 17 点停牌，包括软 17。'
                          : '庄家会利用你的最终点数作决策，不会改动牌序。'}
              </p>
            </div>
            <div
              className="bj-buttons"
              aria-label={
                game.phase === 'player'
                  ? '选择要牌或停牌'
                  : active
                    ? '发牌与庄家行动时暂不可操作'
                    : '准备开始下一局'
              }
            >
              {!active ? (
                <button className="bj-primary" onClick={start}>
                  {settled ? '再来一局' : '开始对局'}
                  <span>↗</span>
                  <kbd>N</kbd>
                </button>
              ) : (
                <>
                  <button
                    className="bj-primary"
                    disabled={blocked || game.phase !== 'player' || !inputReady}
                    onClick={() => choose('hit')}
                  >
                    <span className="bj-button-copy">
                      要牌<small>再拿一张</small>
                    </span>
                    <span>＋</span>
                    <kbd>H</kbd>
                  </button>
                  <button
                    className="bj-secondary"
                    disabled={blocked || game.phase !== 'player' || !inputReady}
                    onClick={() => choose('stand')}
                  >
                    <span className="bj-button-copy">
                      停牌<small>保留点数</small>
                    </span>
                    <span>―</span>
                    <kbd>S</kbd>
                  </button>
                </>
              )}
            </div>
          </section>
          {settled && saved.settings.coach && game.outcome && (
            <CoachReview
              key={game.round}
              snapshots={decisions}
              outcome={game.outcome}
            />
          )}
          <p className="bj-bottom-note">
            ♠ 每局重新洗牌 · 无倒计时 · 无真实金钱
          </p>
        </div>
        <aside className="bj-sidebar">
          <section className="bj-panel">
            <div className="bj-panel-title">
              <h2>{modeNames[game.mode]}记录</h2>
              <span>LOCAL</span>
            </div>
            <div className="bj-score">
              <strong>
                {stats.wins - stats.losses > 0 ? '+' : ''}
                {stats.wins - stats.losses}
              </strong>
              <div>
                对局积分<small>赢 +1 · 和 0 · 输 −1</small>
              </div>
            </div>
            <div className="bj-stats">
              <div>
                <b>{stats.wins}</b>
                <span>胜局</span>
              </div>
              <div>
                <b>{stats.losses}</b>
                <span>负局</span>
              </div>
              <div>
                <b>{stats.ties}</b>
                <span>平局</span>
              </div>
            </div>
            <div className="bj-record-footer">
              <span>共 {totalPlayed} 局</span>
              <button
                disabled={active || totalPlayed === 0}
                onClick={(event) => {
                  dialogTrigger.current = event.currentTarget;
                  setConfirmReset(true);
                }}
              >
                重置记录
              </button>
            </div>
            <p className="bj-fine-print">两种模式分别统计。</p>
            {storageBlocked && (
              <p className="bj-storage-warning">
                浏览器未允许保存，记录仅在本次页面停留期间保留。
              </p>
            )}
          </section>
          <section className="bj-panel bj-ai-panel">
            <div className="bj-panel-title">
              <h2>赛后教练</h2>
              <button
                className="bj-toggle"
                role="switch"
                aria-label="赛后教练"
                aria-checked={saved.settings.coach}
                onClick={() =>
                  setSaved((p) => ({
                    ...p,
                    settings: { ...p.settings, coach: !p.settings.coach },
                  }))
                }
              >
                {saved.settings.coach ? '已开启' : '已关闭'}
              </button>
            </div>
            <div className="bj-ai-graphic" aria-hidden="true">
              <span>♠</span>
              <i />
              <b>?</b>
            </div>
            <h3>先专心玩，再认真复盘。</h3>
            <p>
              开启后，结束一局再回看每次选择。比较当时的要牌、停牌预期得分与爆牌概率，不提前剧透。
            </p>
            <div className="bj-ai-note">
              {saved.settings.coach
                ? '本局结束后，可手动开始复盘'
                : '默认关闭 · 随时可开关'}
            </div>
            <p className="bj-fine-print">
              只使用当时可见信息。每一步注明精确计算或近似模型，不把输赢直接等同于决策好坏。
            </p>
          </section>
          <section className="bj-mini-rule">
            <span>01 / 一个小提示</span>
            <p>
              好决策，
              <br />
              也可能遇上<em>坏运气</em>。
            </p>
            <small>复盘选择，不苛责每一次结果。</small>
          </section>
        </aside>
      </div>
      {rulesOpen && (
        <div className="bj-dialog-backdrop">
          <section
            className="bj-rules bj-dialog bj-rules-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bj-rules-title"
            aria-label="完整玩法说明"
          >
            <div className="bj-panel-title">
              <h2 id="bj-rules-title">两种模式，同一张牌桌</h2>
              <button
                className="bj-quiet"
                autoFocus
                onClick={() => setRulesOpen(false)}
              >
                关闭 ×
              </button>
            </div>
            <ol>
              <li>
                每局重新洗匀一副 52 张牌。2–10 按牌面计分，J/Q/K 为 10；A 自动取
                1 或 11 的最佳值。无分牌、加倍、保险或下注。
              </li>
              <li>
                你先要牌或停牌，庄家初始仅一张明牌。初始天然 21
                会立即检查结算：双方都有则平局，单方拥有则胜。后续 21 不算天然。
              </li>
              <li>
                你爆牌立即输；停牌或到 21
                后，庄家翻牌并行动。庄家爆牌你胜，否则点数高者胜，同点平局。
              </li>
              <li>
                经典模式：庄家不到 17 必须要牌，所有 17 或更高必须停牌，包括 A+6
                的软 17。
              </li>
              <li>
                策略庄家：在你行动结束后，看着你的最终点数，最大化自己胜 +1、平
                0、负 −1
                的预期得分。它有后手信息优势，不能当成公平同时行动对决；它不会看未来牌序或改牌。
              </li>
              <li>
                教练默认关闭，只在赛后按历史快照复盘。精确结果对应有限牌堆；超出计算预算时明显标记独立抽牌模型近似，策略模式还包含对庄家最优策略的近似。不会用后来翻开的牌倒推「早该知道」。
              </li>
              <li>
                H 要牌、S 停牌、N
                新局。切到后台会暂停，返回点击继续；刷新或退出会结束未完成局，不计入记录。战绩按模式保存在当前浏览器。
              </li>
            </ol>
          </section>
        </div>
      )}
      {paused && (
        <div className="bj-dialog-backdrop">
          <section
            className="bj-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bj-pause-title"
          >
            <h2 id="bj-pause-title">牌桌暂停中</h2>
            <p>没有倒计时，准备好再继续。</p>
            <button
              className="bj-primary"
              autoFocus
              onClick={() => {
                activateAudio();
                setPaused(false);
              }}
            >
              继续对局
            </button>
          </section>
        </div>
      )}
      {confirmReset && (
        <div className="bj-dialog-backdrop">
          <section
            className="bj-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bj-reset-title"
          >
            <h2 id="bj-reset-title">清空{modeNames[game.mode]}记录？</h2>
            <p>只清空当前模式的胜负平与积分，无法撤销。</p>
            <div>
              <button
                className="bj-secondary"
                autoFocus
                onClick={() => setConfirmReset(false)}
              >
                保留记录
              </button>
              <button
                className="bj-primary"
                onClick={() => {
                  setSaved((p) => ({
                    ...p,
                    stats: { ...p.stats, [game.mode]: { ...EMPTY_STATS } },
                  }));
                  setConfirmReset(false);
                }}
              >
                清空记录
              </button>
            </div>
          </section>
        </div>
      )}
      <footer className="bj-footer">
        <span>TWENTY ONE / 暗牌 21</span>
        <span>PLAY. REFLECT. REPEAT.</span>
      </footer>
    </main>
  );
}
