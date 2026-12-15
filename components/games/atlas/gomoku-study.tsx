'use client';
import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  X,
} from 'lucide-react';
import { BLACK, coord, isForbidden, other, play } from '@/lib/games/gomoku';
import {
  PATTERNS,
  PATTERN_TITLES,
  PATTERN_TASK,
  studyAnswers,
  readBadges,
  diagram,
  finishes,
} from '@/lib/games/gomoku-patterns';
import { useLocalRecords } from '../kit';
import { useCue } from './sound';
import { GomokuBoard } from '../gomoku-board';
const key = 'tscjj:gomoku:stars:v1',
  empty: string[] = [];
function useBadges() {
  return useLocalRecords(key, readBadges, empty);
}
export function StudyStart({ open }: { open: (i: number) => void }) {
  const [done] = useBadges();
  const idx = PATTERNS.findIndex((p) => !done.includes(p.id));
  return (
    <button
      type="button"
      className="gm-begin"
      onClick={() => open(Math.max(0, idx))}
    >
      <span>
        <strong>星图练习</strong>
        <small>连五、拦截和双重威胁</small>
      </span>
      <b>
        {done.length} / {PATTERNS.length}
      </b>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  );
}
export function GomokuStudy({
  index,
  open,
  exit,
}: {
  index: number;
  open: (i: number) => void;
  exit: () => void;
}) {
  const p = PATTERNS[index];
  const [done, save] = useBadges();
  const [selection, choose] = useState<number | null>(null);
  const [help, reveal] = useState(false);
  const [noSave, warn] = useState(false);
  const cue = useCue();
  const state = useMemo(() => diagram(p), [p]);
  const answers = useMemo(() => studyAnswers(state, p.goal), [state, p.goal]);
  const forbidden = useMemo(
    () =>
      new Set(
        state.renju && state.toPlay === BLACK
          ? state.cells.flatMap((c, i) =>
              !c && isForbidden(state, i) ? [i] : [],
            )
          : [],
      ),
    [state],
  );
  const solved = selection !== null && answers.includes(selection);
  const move = (i: number) => {
    if (solved) return;
    choose(i);
    if (answers.includes(i)) {
      cue('win');
      if (!done.includes(p.id)) warn(save([...done, p.id]) === 'unavailable');
    } else cue('block');
  };
  const placed =
    selection !== null && !forbidden.has(selection)
      ? play(state, selection)
      : null;
  const board = solved && placed ? placed : state;
  const dots = p.goal === 'fork' && solved ? finishes(board, state.toPlay) : [];
  const incoming = placed && finishes(placed, other(state.toPlay));
  const reset = () => {
    choose(null);
    reveal(false);
    cue('reset');
  };
  const side = state.toPlay === BLACK ? '黑' : '白';
  const note = solved
    ? p.explain +
      (dots.length
        ? ' 下一手可在 ' + dots.map((i) => coord(i)).join('、') + ' 连五。'
        : '')
    : selection === null
      ? PATTERN_TASK[p.goal]
      : forbidden.has(selection)
        ? coord(selection) + ' 是黑棋禁手，选别处试试。'
        : incoming?.length
          ? '试下 ' +
            coord(selection) +
            ' 后，对手能在 ' +
            coord(incoming[0]) +
            ' 连成五子。再试一次。'
          : p.goal === 'win'
            ? coord(selection) + ' 还没连成五子。检查横、竖和两条斜线。'
            : '下在 ' +
              coord(selection) +
              ' 后，下一手可连五的位置只有 ' +
              (placed ? finishes(placed, state.toPlay).length : 0) +
              ' 个。再试一次。';
  const next = PATTERNS.findIndex((q, i) => i > index && !done.includes(q.id));
  const missing = PATTERNS.findIndex(
    (q, i) => i !== index && !done.includes(q.id),
  );
  const following =
    next >= 0 ? next : missing >= 0 ? missing : (index + 1) % PATTERNS.length;
  return (
    <div className="kit gomoku gomoku-solo">
      <div className="gm-panel">
        <div className="gm-print" aria-hidden="true" />
        <div className="gm-study-nav">
          <select
            aria-label="星图练习"
            value={index}
            onChange={(e) => open(Number(e.target.value))}
          >
            {PATTERNS.map((s, i) => (
              <option key={s.id} value={i}>
                {i + 1} · {PATTERN_TITLES[s.goal]} · {s.name}
                {done.includes(s.id) ? ' ✓' : ''}
              </option>
            ))}
          </select>
          <button type="button" onClick={exit}>
            <X size={16} />
            回到对局
          </button>
        </div>
        <div className="gm-study-steps">
          <strong>星图练习</strong>
          <small>
            已完成 {done.length} / {PATTERNS.length}
          </small>
          <div>
            {PATTERNS.map((q, i) => (
              <button
                type="button"
                key={q.id}
                aria-current={index === i ? 'step' : undefined}
                aria-label={
                  '第 ' +
                  (i + 1) +
                  ' 题 ' +
                  q.name +
                  (done.includes(q.id) ? ' 已完成' : '')
                }
                onClick={() => {
                  reset();
                  open(i);
                }}
                data-done={done.includes(q.id)}
              >
                {done.includes(q.id) ? <Check size={16} /> : i + 1}
              </button>
            ))}
          </div>
        </div>
        <p className="kit-brief" data-solved={solved} aria-live="polite">
          {note}
        </p>
        <div className="kit-row gm-study-action">
          <button type="button" onClick={reset}>
            <RotateCcw size={15} />
            重来
          </button>
          {!solved && (
            <button
              type="button"
              aria-pressed={help}
              onClick={() => {
                choose(null);
                reveal(!help);
                cue('hint');
              }}
            >
              <Lightbulb size={16} />
              提示
            </button>
          )}
          <button
            type="button"
            className={solved ? 'kit-primary' : ''}
            onClick={() => open(following)}
          >
            {solved ? '下一题' : '跳过'}
            <ArrowRight size={16} />
          </button>
        </div>
        {noSave && <small>本次练习暂时无法保存。</small>}
      </div>
      <div className="gm-stage">
        <div className="kit-stats gm-play">
          <b data-stone={state.toPlay}>
            {solved ? '答对了' : '执' + side + '先行'}
          </b>
          <span>
            {PATTERN_TITLES[p.goal]}
            {p.renju ? ' · 禁手规则' : ''}
          </span>
        </div>
        <GomokuBoard
          cells={board.cells}
          disabled={solved}
          last={solved ? (selection ?? undefined) : undefined}
          line={board.line}
          forbidden={solved ? undefined : forbidden}
          onPlay={move}
          onForbidden={move}
          miss={solved ? null : selection}
          wins={dots}
          hint={help && !solved ? answers[0] : null}
        />
        <p className="kit-help">
          {dots.length
            ? '金色圆环标出了下一手的赢点。'
            : solved
              ? '解题记录与对局战绩分开保存。'
              : help
                ? '蓝点是一个可行落点。'
                : '直接在棋盘上作答，试错不会计入对局。'}
        </p>
      </div>
    </div>
  );
}
