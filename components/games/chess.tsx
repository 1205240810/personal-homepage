'use client';
import {
  type PointerEvent,
  type CSSProperties,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  BookOpen,
  Flag,
  Lightbulb,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import type { Square } from 'chess.js';
import {
  CHESS_LEVELS,
  chooseMove,
  mateKeys,
  type AiResult,
  type ChessLevel,
} from '@/lib/games/chess-ai';
import {
  ALL_PUZZLES,
  CHESS_RECORDS_KEY,
  PIECE_NAMES,
  START_FEN,
  emptyChessRecords,
  gameEnd,
  recordGame,
  recordPuzzle,
  replay,
  replayFens,
  validateChessRecords,
  type Color,
} from '@/lib/games/chess';
import { useBoardViewport, useLocalRecords } from './kit';
import { usePersistedSetting } from './prefs';
// Vite provides a default URL export for the worker query.
// oxlint-disable-next-line import/default
import chessWorkerUrl from './chess-worker.ts?worker&url';
import './kit.css';
import './chess.css';
import { useCue } from './atlas/sound';
import { ChessSet, Figure, FOOTWORK } from './atlas/chess-set';

const EMPTY = emptyChessRecords();
const FILES = 'abcdefgh';
const COLOR_NAME: Record<Color, string> = { w: '白', b: '黑' };

/** One search owns one worker so leaving a position also stops its CPU work. */
const isChessLevel = (v: unknown): v is ChessLevel =>
  typeof v === 'number' && v in CHESS_LEVELS;

function askChessAi(fen: string, level: ChessLevel, history: string[] = []) {
  let worker: Worker | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let finish: (result: AiResult | null) => void = () => {};
  const promise = new Promise<AiResult | null>((resolve) => {
    finish = (result) => {
      clearTimeout(timer);
      worker?.terminate();
      resolve(result);
    };
    if (typeof Worker === 'undefined') {
      // Keep this compatibility path short enough to leave the controls responsive.
      timer = setTimeout(() => {
        try {
          finish(
            chooseMove(
              fen,
              Math.min(level, 2) as ChessLevel,
              Math.random,
              Date.now,
              history,
            ),
          );
        } catch {
          finish(null);
        }
      }, 0);
      return;
    }
    try {
      worker = new Worker(chessWorkerUrl, { type: 'module' });
      worker.onmessage = (e: MessageEvent<{ result?: AiResult | null }>) =>
        finish(e.data.result ?? null);
      worker.onerror = (event) => {
        event.preventDefault();
        finish(null);
      };
      worker.onmessageerror = () => finish(null);
      timer = setTimeout(() => finish(null), CHESS_LEVELS[level].timeMs + 5000);
      worker.postMessage({ id: 1, fen, level, history });
    } catch {
      finish(null);
    }
  });
  return { promise, cancel: () => finish(null) };
}

type Mode = { kind: 'game' } | { kind: 'puzzle'; index: number };

export function ChessGame() {
  // The single board, captured pieces, replay and promotion menu share this set.
  const uid = 'arcade-chess-';
  const cue = useCue();
  const [review, setReview] = useState<number | null>(null);
  const drag = useRef<{
    id: number;
    from: Square;
    x: number;
    y: number;
    active: boolean;
  } | null>(null);
  const ignoreClick = useRef(false);
  const notation = useRef<HTMLOListElement>(null);
  const promotionRef = useRef<HTMLFieldSetElement>(null);
  const [records, saveRecords] = useLocalRecords(
    CHESS_RECORDS_KEY,
    validateChessRecords,
    EMPTY,
  );
  const [generation, setGeneration] = useState(0);
  const [aiError, setAiError] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: 'game' });
  const [startFen, setStartFen] = useState(START_FEN);
  const [moves, setMoves] = useState<string[]>([]);
  const [player, setPlayer] = useState<Color>('w');
  const [level, setLevel] = useState<ChessLevel>(2);
  usePersistedSetting('chess-level', level, setLevel, isChessLevel);
  const [flipped, setFlipped] = useState(false);
  const [selected, setSelected] = useState<Square | null>(null);
  const [focus, setFocus] = useState<Square>('e2');
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [message, setMessage] = useState('');
  const [announce, setAnnounce] = useState('');
  const [resigned, setResigned] = useState(false);
  const [solved, setSolved] = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  /** Explanation of the last refuted wrong move (cleared by undo). */
  const [refuted, setRefuted] = useState('');
  const token = useRef(0);
  const counted = useRef(false);
  const refutationRequest = useRef<ReturnType<typeof askChessAi> | null>(null);
  useEffect(
    () => () => {
      token.current++;
      refutationRequest.current?.cancel();
    },
    [],
  );
  const boardRef = useRef<HTMLFieldSetElement>(null);
  useBoardViewport(boardRef);

  const game = replay(startFen, moves);
  const end = gameEnd(game);
  const puzzle = mode.kind === 'puzzle' ? ALL_PUZZLES[mode.index] : null;
  const turn = game.turn() as Color;
  const aiTurn =
    !end.over &&
    !resigned &&
    turn !== player &&
    (!puzzle || puzzle.kind === 'play');
  const thinking = aiTurn && !aiError;
  const history = game.history({ verbose: true });
  const last = history.at(-1);
  const puzzleSolved =
    !!puzzle &&
    (puzzle.kind === 'play' ? end.over && end.winner === player : solved);

  const fen = game.fen();
  const aiLevel: ChessLevel = puzzle ? 7 : level;
  const fenHistory = replayFens(startFen, moves);
  const fenHistoryRef = useRef(fenHistory);
  useEffect(() => {
    fenHistoryRef.current = fenHistory;
  });
  useEffect(() => {
    if (!aiTurn) return;
    const my = ++token.current;
    let cancelled = false;
    const request = askChessAi(fen, aiLevel, fenHistoryRef.current);
    void request.promise.then((r) => {
      if (cancelled || token.current !== my) return;
      if (!r) {
        setAiError(true);
        return;
      }
      setMoves((m) => [...m, r.san]);
      setAnnounce(`对手走 ${r.san}`);
    });
    return () => {
      cancelled = true;
      request.cancel();
    };
  }, [aiTurn, fen, aiLevel, generation]);

  // Record finished games once.
  useEffect(() => {
    if (counted.current) return;
    if (puzzle) {
      if (puzzleSolved) {
        counted.current = true;
        saveRecords(recordPuzzle(records, puzzle.id));
      }
      return;
    }
    if (!end.over && !resigned) return;
    if (moves.length < 2) return;
    counted.current = true;
    const result = resigned
      ? 'lost'
      : !end.over || end.winner === null
        ? 'drawn'
        : end.winner === player
          ? 'won'
          : 'lost';
    saveRecords(recordGame(records, level, result));
  });

  function reset(next: Mode, fen: string, as: Color) {
    token.current++;
    refutationRequest.current?.cancel();
    refutationRequest.current = null;
    counted.current = false;
    setReview(null);
    setFocus(as === 'b' ? 'e7' : 'e2');
    cue('reset');
    setGeneration((n) => n + 1);
    setAiError(false);
    setMode(next);
    setStartFen(fen);
    setMoves([]);
    setPlayer(as);
    setFlipped(as === 'b');
    setSelected(null);
    setPromo(null);
    setResigned(false);
    setSolved(false);
    setShowExplain(false);
    setRefuted('');
    setMessage('');
  }
  function newGame(as: Color) {
    reset({ kind: 'game' }, START_FEN, as);
    setAnnounce(
      `新对局，你执${COLOR_NAME[as]}，难度 ${CHESS_LEVELS[level].name}`,
    );
  }
  function openPuzzle(i: number) {
    const p = ALL_PUZZLES[i];
    const side = p.fen.split(' ')[1] as Color;
    reset({ kind: 'puzzle', index: i }, p.fen, side);
    setMessage(
      p.kind === 'mate'
        ? `${COLOR_NAME[side]}先，${p.n} 步杀。${p.note}`
        : p.kind === 'win'
          ? `${COLOR_NAME[side]}先，找出赢得子力的一手。${p.note}`
          : p.note,
    );
    setAnnounce(`残局：${p.name}`);
  }

  function tryMove(from: Square, to: Square, promotion?: string) {
    if (end.over || resigned || turn !== player || thinking || refuted)
      return false;
    const c = replay(startFen, moves);
    let mv;
    try {
      mv = c.move({ from, to, promotion });
    } catch {
      return false;
    }
    if (puzzle && puzzle.kind !== 'play') {
      if (solved) return false;
      const ply = moves.length;
      const ok =
        c.isCheckmate() ||
        (puzzle.kind === 'win'
          ? ply === 0 && puzzle.keys.includes(mv.san)
          : (ply === 0
              ? puzzle.keys
              : mateKeys(fen, puzzle.n - ply / 2)
            ).includes(mv.san));
      setSelected(null);
      if (!ok) {
        // Play the refutation on the board so the reason is visible.
        const w = ply === 0 ? puzzle.wrong.find((x) => x.san === mv.san) : null;
        if (w) {
          setMoves(w.reply ? [...moves, mv.san, w.reply] : [...moves, mv.san]);
          setRefuted(`${mv.san}？${w.why}`);
          setMessage(`${mv.san} 不是正解。悔棋后再想想，或者看解析。`);
          setAnnounce(w.reply ? `${mv.san} 不对，对方 ${w.reply}` : w.why);
          return true;
        }
        const my = ++token.current;
        const after = [...moves, mv.san];
        setMoves(after);
        setRefuted(`${mv.san} 没有达成本题目标。请悔棋或重来。`);
        if (c.isGameOver()) {
          setMessage(`${mv.san} 不是正解。悔棋后再想想，或者看解析。`);
          return true;
        }
        setMessage(`${mv.san} 不是正解，对手在想怎么反击…`);
        const request = askChessAi(c.fen(), 7);
        refutationRequest.current = request;
        void request.promise.then((r) => {
          if (token.current !== my) return;
          refutationRequest.current = null;
          if (!r) {
            setMessage('暂时无法展示反击。可以悔棋重试，或查看解析。');
            return;
          }
          setMoves([...after, r.san]);
          setRefuted(
            `${mv.san} 没有达成本题目标；对手示范应着 ${r.san}。悔棋后再试试，解析中有参考主线。`,
          );
          setMessage(`${mv.san} 不是正解。悔棋后再想想，或者看解析。`);
          setAnnounce(`${mv.san} 不对，对方 ${r.san}`);
        });
        return true;
      }
      const next = [...moves, mv.san];
      const done = c.isCheckmate() || (puzzle.kind === 'win' && ply === 0);
      if (done) {
        // Show the defender's best reply for tactic puzzles.
        if (puzzle.kind === 'win' && c.moves().includes(puzzle.line[1]))
          next.push(puzzle.line[1]);
        setSolved(true);
        setShowExplain(true);
        setMessage(
          c.isCheckmate() ? '将死！' : `正解！主线：${puzzle.line.join(' ')}`,
        );
      } else {
        // Defender's reply: the main line if it still applies, else the first legal move.
        const reply = puzzle.line[ply + 1];
        const legal = c.moves();
        const r = legal.includes(reply) ? reply : legal[0];
        next.push(r);
        setMessage(`好棋！对方应 ${r}，继续。`);
      }
      setMoves(next);
      return true;
    }
    setMoves([...moves, mv.san]);
    setSelected(null);
    setMessage('');
    setAnnounce(`你走 ${mv.san}`);
    return true;
  }

  function clickSquare(sq: Square) {
    if (!canMove) return;
    setFocus(sq);
    const piece = game.get(sq);
    if (selected) {
      if (selected === sq) {
        setSelected(null);
        return;
      }
      const options = game
        .moves({ square: selected, verbose: true })
        .filter((m) => m.to === sq);
      if (options.length) {
        if (options.some((m) => m.promotion))
          setPromo({ from: selected, to: sq });
        else tryMove(selected, sq);
        return;
      }
    }
    if (piece && piece.color === player && turn === player && !end.over) {
      setSelected(sq);
      cue('select');
      const n = game.moves({ square: sq }).length;
      setAnnounce(`选中 ${sq} ${PIECE_NAMES[piece.type]}，${n} 种走法`);
    } else setSelected(null);
  }

  function undo() {
    setReview(null);
    cue('undo');
    token.current++;
    refutationRequest.current?.cancel();
    refutationRequest.current = null;
    setSolved(false);
    setAiError(false);
    setPromo(null);
    setSelected(null);
    setResigned(false);
    let n = moves.length;
    if (n === 0) return;
    // Take back to the player's turn.
    n -= 1;
    if (replay(startFen, moves.slice(0, n)).turn() !== player && n > 0) n -= 1;
    setMoves(moves.slice(0, n));
    setRefuted('');
    setMessage('');
  }

  function hint() {
    if (!puzzle || puzzle.kind === 'play' || refuted || solved) return;
    const keys =
      puzzle.kind === 'win'
        ? puzzle.keys
        : mateKeys(fen, puzzle.n - moves.length / 2);
    const want = keys.includes(puzzle.line[moves.length])
      ? puzzle.line[moves.length]
      : keys[0];
    if (!want) return;
    const m = game.moves({ verbose: true }).find((x) => x.san === want);
    if (m) {
      setReview(null);
      setSelected(m.from);
      setFocus(m.from);
      cue('hint');
      setMessage(`提示：动一动 ${m.from} 上的${PIECE_NAMES[m.piece]}。`);
    }
  }

  const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = flipped ? FILES.split('').reverse() : FILES.split('');
  const targets = new Set(
    selected
      ? game.moves({ square: selected, verbose: true }).map((m) => m.to)
      : [],
  );
  const reviewing = review !== null && review < moves.length;
  const atPly = reviewing ? review : moves.length;
  const viewed = reviewing ? replay(startFen, moves.slice(0, atPly)) : game;
  const activeMove = history[atPly - 1];
  const selectedPiece = selected && !reviewing ? game.get(selected) : undefined;
  const canMove =
    !reviewing &&
    !promo &&
    !end.over &&
    !resigned &&
    !refuted &&
    !solved &&
    turn === player;
  const previousLength = useRef(moves.length);
  useEffect(() => {
    if (moves.length > previousLength.current) {
      if (puzzleSolved || (end.over && end.winner === player)) cue('win');
      else if (end.over && end.winner !== null) cue('lose');
      else if (refuted) cue('block');
      else if (last?.isPromotion()) cue('connect');
      else if (last?.isCapture() || last?.isEnPassant()) cue('capture');
      else if (last?.isKingsideCastle() || last?.isQueensideCastle())
        cue('flip');
      else cue('place', moves.length);
    }
    previousLength.current = moves.length;
  }, [cue, moves.length, puzzleSolved, player, end, last, refuted]);
  useEffect(() => {
    const rail = notation.current;
    if (!rail) return;
    const row = rail.querySelector<HTMLElement>('[aria-current="step"]');
    if (row) {
      const top = row.offsetTop,
        bottom = top + row.offsetHeight;
      if (top < rail.scrollTop) rail.scrollTop = top;
      else if (bottom > rail.scrollTop + rail.clientHeight)
        rail.scrollTop = bottom - rail.clientHeight;
    } else rail.scrollTop = 0;
  }, [atPly]);
  function inspect(ply: number) {
    setSelected(null);
    setPromo(null);
    setReview(ply >= moves.length ? null : Math.max(0, ply));
    cue('tick', ply);
  }
  const remaining = ALL_PUZZLES.map((p, i) => ({ p, i })).filter(
    ({ p }) => !records.puzzles.includes(p.id),
  );
  const nextStudy =
    remaining.find(({ i }) => mode.kind !== 'puzzle' || i > mode.index) ??
    remaining.find(({ p }) => p.id !== puzzle?.id);
  const captures = (by: Color) =>
    history.slice(0, atPly).filter((m) => m.color === by && m.captured);
  function tray(by: Color) {
    const pieces = captures(by);
    return (
      <div className="chess-prisoners" aria-label={COLOR_NAME[by] + '方吃子'}>
        <i data-side={by} />
        <b>
          {by === player ? '你' : '对手'} · {COLOR_NAME[by]}
        </b>
        <div>
          {pieces.map((m, i) => (
            <span key={i} title={'吃掉' + PIECE_NAMES[m.captured!]}>
              <Figure
                uid={uid}
                type={m.captured!}
                color={by === 'w' ? 'b' : 'w'}
              />
            </span>
          ))}
        </div>
        <small>{pieces.length ? '已吃 ' + pieces.length + ' 子' : ''}</small>
      </div>
    );
  }
  const bottom = flipped ? 'b' : 'w';
  const tip = reviewing
    ? '回看时棋盘锁定，点「回到对局」继续。'
    : refuted
      ? end.over
        ? '棋局结束。悔棋后可以再试一次。'
        : '可以回看应着，再悔棋尝试其他走法。'
      : puzzleSolved
        ? showExplain
          ? '本题已完成。点棋谱可以逐手回看。'
          : '本题已完成。可打开解析查看参考主线。'
        : end.over || resigned
          ? '点棋谱中的任意一步，回看这盘棋。'
          : promo
            ? '请选择升变棋子。'
            : selected && selectedPiece
              ? selected +
                ' · ' +
                PIECE_NAMES[selectedPiece.type] +
                '，' +
                targets.size +
                ' 个可到达的格子。' +
                FOOTWORK[selectedPiece.type]
              : thinking
                ? '等待对方应着。'
                : activeMove
                  ? COLOR_NAME[activeMove.color] +
                    PIECE_NAMES[activeMove.piece] +
                    '从 ' +
                    activeMove.from +
                    ' 到 ' +
                    activeMove.to +
                    '。' +
                    (activeMove.captured
                      ? '吃掉了' + PIECE_NAMES[activeMove.captured] + '。'
                      : '')
                  : '选自己的棋子看走法。实心点可走，圆环处可吃子。';
  function displace(sq: Square): CSSProperties | undefined {
    if (!activeMove || activeMove.to !== sq || reviewing) return;
    return {
      '--file-offset':
        (flipped ? -1 : 1) *
          (FILES.indexOf(activeMove.from[0]) - FILES.indexOf(sq[0])) *
          100 +
        '%',
      '--rank-offset':
        (flipped ? 1 : -1) *
          (Number(activeMove.from[1]) - Number(sq[1])) *
          100 +
        '%',
    } as CSSProperties;
  }
  function startDrag(e: PointerEvent<HTMLButtonElement>, sq: Square) {
    ignoreClick.current = false;
    if (
      !canMove ||
      !e.isPrimary ||
      e.button !== 0 ||
      game.get(sq)?.color !== player
    )
      return;

    drag.current = {
      id: e.pointerId,
      from: sq,
      x: e.clientX,
      y: e.clientY,
      active: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function dragOver(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !canMove) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (!d.active) {
      if (dx * dx + dy * dy < 36) return;
      d.active = true;
      setSelected(d.from);
      cue('lift');
    }
    e.currentTarget.style.setProperty('--drag-x', dx + 'px');
    e.currentTarget.style.setProperty('--drag-y', dy + 'px');
    e.currentTarget.dataset.moving = 'true';
  }
  function stopDrag(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.moving;
    e.currentTarget.style.removeProperty('--drag-x');
    e.currentTarget.style.removeProperty('--drag-y');
    if (!d.active) return;
    ignoreClick.current = true;
    if (e.type !== 'pointerup' || !canMove) return;
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest('button[data-sq]');
    const dest = target?.getAttribute('data-sq') as Square | null;
    if (
      !target ||
      !boardRef.current?.contains(target) ||
      !dest ||
      dest === d.from
    )
      return;
    const choices = game
      .moves({ square: d.from, verbose: true })
      .filter((m) => m.to === dest);
    if (!choices.length) {
      cue('block');
      return;
    }
    setFocus(dest);
    if (choices.some((m) => m.promotion)) setPromo({ from: d.from, to: dest });
    else tryMove(d.from, dest);
  }
  function clearPromotion() {
    setPromo(null);
    boardRef.current
      ?.querySelector<HTMLButtonElement>('[data-sq="' + focus + '"]')
      ?.focus({ preventScroll: true });
  }
  function onPromotionKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'Escape') {
      e.preventDefault();
      clearPromotion();
    }
  }
  useEffect(() => {
    if (promo)
      promotionRef.current
        ?.querySelector('button')
        ?.focus({ preventScroll: true });
  }, [promo]);
  const replayControls = (
    <div className="chess-shuttle">
      <button
        type="button"
        aria-label="回看起始局面"
        disabled={!atPly || !!promo}
        onClick={() => inspect(0)}
      >
        <ChevronsLeft size={17} />
      </button>
      <button
        type="button"
        aria-label="回看前一步"
        disabled={!atPly || !!promo}
        onClick={() => inspect(atPly - 1)}
      >
        <ChevronLeft size={17} />
      </button>
      <span className="kit-mono">
        {atPly} / {moves.length}
      </span>
      <button
        type="button"
        aria-label="回看后一步"
        disabled={!reviewing}
        onClick={() => inspect(atPly + 1)}
      >
        <ChevronRight size={17} />
      </button>
      <button
        type="button"
        aria-label="回到棋谱末手"
        disabled={!reviewing}
        onClick={() => inspect(moves.length)}
      >
        <ChevronsRight size={17} />
      </button>
    </div>
  );
  const mark = (san: string | undefined, n: number) =>
    !san ? (
      ''
    ) : san === '…' ? (
      san
    ) : (
      <button
        type="button"
        aria-label={'回看第 ' + n + ' 手 ' + san}
        aria-current={atPly === n ? 'step' : undefined}
        disabled={!!promo}
        onClick={() => inspect(n)}
      >
        {san}
      </button>
    );

  const checkSq = viewed.inCheck()
    ? viewed
        .board()
        .flat()
        .find((p) => p && p.type === 'k' && p.color === viewed.turn())?.square
    : null;
  function onBoardKey(e: KeyboardEvent<HTMLButtonElement>) {
    const d: Record<string, [number, number]> = {
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      setSelected(null);
      setPromo(null);
      return;
    }
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    const s = flipped ? -1 : 1;
    const f = Math.min(7, Math.max(0, FILES.indexOf(focus[0]) + v[0] * s));
    const r = Math.min(8, Math.max(1, Number(focus[1]) + v[1] * s));
    const next = `${FILES[f]}${r}` as Square;
    setFocus(next);
    boardRef.current
      ?.querySelector<HTMLButtonElement>(`[data-sq="${next}"]`)
      ?.focus();
  }

  let status = '';
  if (reviewing) status = '回看第 ' + atPly + ' 手';
  else if (refuted) status = '请悔棋后重试';
  else if (puzzleSolved) status = '本题已完成';
  else if (resigned) status = '你认输了。';
  else if (end.over)
    status =
      end.winner === null
        ? `和棋：${end.reason}`
        : `${COLOR_NAME[end.winner]}方胜（${end.reason}）${end.winner === player ? '，恭喜！' : ''}`;
  else if (aiTurn && aiError) status = '对手暂时无法应着，请重试。';
  else if (thinking) status = '对手思考中…';
  else status = `${COLOR_NAME[turn]}方走${end.check ? '，被将军！' : ''}`;

  const pairs: [number, string, string | undefined][] = [];
  const blackFirst = replay(startFen, []).turn() === 'b';
  const sans = blackFirst ? ['…', ...moves] : moves;
  for (let i = 0; i < sans.length; i += 2)
    pairs.push([i / 2 + 1, sans[i], sans[i + 1]]);
  const stats = records.games[level];

  return (
    <div className="kit chess">
      <ChessSet uid={uid} />
      <div className="chess-wing">
        <div className="chess-art" aria-hidden="true" />
        <header className="kit-head">
          <div>
            <p className="kit-kicker">
              CHESS ·{' '}
              {puzzle
                ? `残局 · ${puzzle.name}`
                : `${CHESS_LEVELS[level].name} · 执${COLOR_NAME[player]}`}
            </p>
            <h2 className="kit-sr">国际象棋</h2>
          </div>
          <select
            aria-label="残局模式"
            value={mode.kind === 'puzzle' ? mode.index : ''}
            onChange={(e) =>
              e.target.value === ''
                ? newGame(player)
                : openPuzzle(Number(e.target.value))
            }
          >
            <option value="">对局模式 · 选择残局</option>
            {ALL_PUZZLES.map((p, i) => (
              <option key={p.id} value={i}>
                {p.kind === 'play'
                  ? '练习'
                  : p.kind === 'win'
                    ? '战术'
                    : p.n + ' 步杀'}{' '}
                · {p.name}
                {records.puzzles.includes(p.id) ? ' ✓' : ''}
              </option>
            ))}
          </select>
        </header>
        {!puzzle && (
          <div className="kit-row chess-setup">
            <select
              aria-label="难度"
              value={level}
              onChange={(e) => {
                setAiError(false);
                setLevel(Number(e.target.value) as ChessLevel);
              }}
            >
              {(Object.keys(CHESS_LEVELS) as unknown as ChessLevel[]).map(
                (l) => (
                  <option key={l} value={l}>
                    {CHESS_LEVELS[l].name}：{CHESS_LEVELS[l].note}
                  </option>
                ),
              )}
            </select>
            <button
              type="button"
              className="kit-primary"
              onClick={() => newGame('w')}
            >
              执白开局
            </button>
            <button type="button" onClick={() => newGame('b')}>
              执黑开局
            </button>
          </div>
        )}

        <div className="chess-completion">
          <label>
            残局进度{' '}
            <b>
              {records.puzzles.length} / {ALL_PUZZLES.length}
            </b>
            <progress max={ALL_PUZZLES.length} value={records.puzzles.length} />
          </label>
          {nextStudy && (
            <button type="button" onClick={() => openPuzzle(nextStudy.i)}>
              {puzzle ? '下一道未解题' : '练一道残局'}
              <ChevronRight size={16} />
            </button>
          )}
        </div>
        {!puzzle && stats && (
          <p className="kit-help">
            本难度 {stats.won} 胜 {stats.drawn} 和 / {stats.played} 局
          </p>
        )}
        {puzzle && (message || !moves.length) && (
          <p
            className={
              puzzleSolved ? 'kit-ok chess-intro' : 'kit-brief chess-intro'
            }
          >
            {message || puzzle.note}
          </p>
        )}
      </div>
      <div className="chess-stage">
        <div className="kit-row chess-actions">
          <span className="kit-stats" data-side={viewed.turn()}>
            <output
              className={
                end.over && end.winner === player ? 'kit-ok' : undefined
              }
            >
              {status}
            </output>
          </span>
          {aiTurn && aiError && (
            <button
              type="button"
              onClick={() => {
                setAiError(false);
                setGeneration((n) => n + 1);
              }}
            >
              重试 AI
            </button>
          )}
          <button
            type="button"
            onClick={undo}
            disabled={!moves.length || reviewing || !!promo}
            data-shortcut="z"
            title="悔棋 (Z)"
          >
            <Undo2 size={15} aria-hidden="true" /> 悔棋
          </button>
          <button
            type="button"
            onClick={() => {
              setFlipped(!flipped);
              cue('flip');
            }}
          >
            <ArrowUpDown size={15} aria-hidden="true" /> 翻转
          </button>
          {puzzle && puzzle.kind !== 'play' && !solved && (
            <button
              type="button"
              onClick={hint}
              disabled={reviewing || !!refuted || !!promo}
              data-shortcut="h"
            >
              <Lightbulb size={15} aria-hidden="true" /> 提示
            </button>
          )}
          {puzzle && (
            <button
              type="button"
              aria-expanded={showExplain}
              onClick={() => setShowExplain(!showExplain)}
            >
              <BookOpen size={15} aria-hidden="true" /> 解析
            </button>
          )}
          {puzzle ? (
            <button
              type="button"
              onClick={() =>
                openPuzzle(mode.kind === 'puzzle' ? mode.index : 0)
              }
            >
              <RotateCcw size={15} aria-hidden="true" /> 重来
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setResigned(true);
                cue('lose');
                token.current++;
              }}
              disabled={
                reviewing || !!promo || end.over || resigned || moves.length < 2
              }
            >
              <Flag size={15} aria-hidden="true" /> 认输
            </button>
          )}
        </div>

        {reviewing && (
          <button
            type="button"
            className="chess-back"
            onClick={() => inspect(moves.length)}
          >
            回到对局
          </button>
        )}
        {tray(bottom === 'w' ? 'b' : 'w')}
        <div className="chess-surface">
          <fieldset
            className="chess-board"
            ref={boardRef}
            aria-label={`棋盘，${flipped ? '黑方在下' : '白方在下'}。方向键移动焦点，回车选子和落子。`}
          >
            {ranks.map((r) => (
              <div key={r} className="chess-rank">
                {files.map((f) => {
                  const sq = `${f}${r}` as Square;
                  const p = viewed.get(sq);
                  const dark = (FILES.indexOf(f) + r) % 2 === 1;
                  const cls = [
                    'chess-sq',
                    dark ? 'is-dark' : 'is-light',
                    selected === sq && 'is-selected',
                    targets.has(sq) && (p ? 'is-capture' : 'is-target'),
                    activeMove &&
                      (activeMove.from === sq || activeMove.to === sq) &&
                      'is-last',
                    checkSq === sq && 'is-check',
                    activeMove?.to === sq && !reviewing && 'is-landing',
                    activeMove?.from === sq && 'is-takeoff',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <button
                      key={sq}
                      type="button"
                      data-sq={sq}
                      className={cls}
                      tabIndex={focus === sq ? 0 : -1}
                      aria-label={`${sq}${p ? ` ${COLOR_NAME[p.color]}${PIECE_NAMES[p.type]}` : ''}${targets.has(sq) ? '，可走' : ''}`}
                      aria-pressed={selected === sq}
                      onClick={(e) => {
                        if (ignoreClick.current && e.detail) {
                          ignoreClick.current = false;
                          return;
                        }
                        clickSquare(sq);
                      }}
                      aria-disabled={!canMove}
                      data-own={canMove && p?.color === player}
                      style={displace(sq)}
                      onPointerDown={(e) => startDrag(e, sq)}
                      onPointerMove={dragOver}
                      onPointerUp={stopDrag}
                      onPointerCancel={stopDrag}
                      onLostPointerCapture={stopDrag}
                      onKeyDown={onBoardKey}
                    >
                      {p && (
                        <span className="chess-model" key={p.color + p.type}>
                          <Figure uid={uid} type={p.type} color={p.color} />
                        </span>
                      )}
                      {f === files[0] && (
                        <i
                          className="chess-coord is-rank"
                          aria-hidden="true"
                          data-axis={r}
                        />
                      )}
                      {r === ranks[7] && (
                        <i
                          className="chess-coord is-file"
                          aria-hidden="true"
                          data-axis={f}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </fieldset>

          {promo && (
            <fieldset className="chess-promo" ref={promotionRef}>
              <legend>升变为</legend>
              {(['q', 'r', 'b', 'n'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onKeyDown={onPromotionKey}
                  onClick={() => {
                    tryMove(promo.from, promo.to, t);
                    clearPromotion();
                  }}
                >
                  <Figure uid={uid} type={t} color={player} />
                  {PIECE_NAMES[t]}
                </button>
              ))}
              <button
                type="button"
                onClick={clearPromotion}
                onKeyDown={onPromotionKey}
              >
                取消
              </button>
            </fieldset>
          )}
        </div>
        {tray(bottom)}
        <div className="chess-tip" data-selected={!!selectedPiece && !promo}>
          {selectedPiece && !promo && (
            <Figure
              uid={uid}
              type={selectedPiece.type}
              color={selectedPiece.color}
            />
          )}
          <span>{tip}</span>
        </div>
      </div>
      <aside className="chess-side" aria-label="对局与复盘">
        {refuted && (
          <output className="chess-refute" aria-live="polite">
            <strong>为什么不行：</strong>
            {refuted}
          </output>
        )}
        {puzzle && showExplain && (
          <div className="chess-explain">
            <p>
              <strong>解析：</strong>
              {puzzle.explain}
            </p>
            {puzzle.line.length > 0 && (
              <p>
                主线：{puzzle.line.join(' ')}
                {puzzle.keys.length > 1 &&
                  `（同样正确的首着：${puzzle.keys.filter((k) => k !== puzzle.line[0]).join('、')}）`}
              </p>
            )}
          </div>
        )}

        <div className="chess-book">
          <strong>棋谱</strong>
          <small>点任一步回看</small>
        </div>
        {replayControls}
        <ol ref={notation} className="chess-moves kit-mono" aria-label="棋谱">
          {pairs.map(([n, a, b]) => (
            <li key={n}>
              <span>{n}.</span> {mark(a, n * 2 - 1 - Number(blackFirst))}{' '}
              {mark(b, n * 2 - Number(blackFirst))}
            </li>
          ))}
        </ol>
      </aside>
      <p className="kit-help chess-help">
        点选或拖动己方棋子，圆环表示可吃子。王车易位时把王横移两格。方向键移动焦点，回车选子，Z
        悔棋，残局里按 H 提示。回看不会改动对局。
      </p>
      <p className="kit-sr" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
