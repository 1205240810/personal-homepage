'use client';
import { useRef, useState, type ReactNode } from 'react';
import { BookOpenCheck, Check, RotateCcw, X, Pointer } from 'lucide-react';
import type { GameId } from '@/lib/games/catalog';
import { LESSONS, ONLINE_OPENERS } from '@/lib/games/lessons';
import { useCue } from './sound';
import './lesson.css';

type Diagram = [string, ...string[]];
/** Miniature practice cards. The corresponding positions are also described
 * in the question, so the diagram is never the only source of a clue. */
const diagrams: Record<GameId, Diagram> = {
  'holdem-lab': ['♥A ♥K | ♥9 ♣8 ♥6 ♠3 ♥2'],
  blackjack: ['♠A ♥6 | ♣9'],
  sudoku: ['1 2 3 4 5 ? 7 8 9'],
  yahtzee: ['⚁ ⚂ ⚃ ⚄ ⚄'],
  stud: ['♣A ♥A ♠9 ♦9 ♥3'],
  'signal-pulse': ['· ✦ ·', '✦ ✦ ✦', '· ✦ ·'],
  'circuit-repair': ['? ─ ○', '│ · ·', '○ · ·'],
  'mech-sweeper': ['· · ?', '· 2 ?', '· · ·'],
  'fault-finder': ['· 0 0 ·', '1 ? ? ?'],
  life: ['· · · · ·', '· ● ● ● ·', '· · · · ·'],
  langton: ['· · ·', '· ↑ ·', '· · ·'],
  sand: ['墙 · · · 墙', '墙 · · · 墙', '墙 墙 墙 墙 墙'],
  laser: ['· · ○', '· · ·', '▶ ─ ?'],
  flow: ['① ┐ ②', '· ① │', '② ─ ┘'],
  hashi: ['① ━ ③ ? ②'],
  maze: ['┌ ─ ─ ─ ┬ ─ ┐', '↑ · · · │ · ┆'],
  rulewords: ['机甲 是 你', '墙 是 挡', '旗 是 赢'],
  timeloop: ['人 → a · A → 出'],
  chess: ['· · · · ·', '· · · · ·', '· · ♞ · ·', '· · · · ·', '· · · · ·'],
  go: ['· ● ·', '● ○ ?', '· ● ·'],
  gomoku: ['· ● ● ? ● ● ·'],
  hanami: ['扇 | 茶 | 簪'],
  quoridor: ['· · ·', '· ◆ ·', '· ● ·'],
  junqi: ['站 营 站 营 站', '站 站 站 站 站', '站 本 站 本 站'],
  expedition: ['2 → 5 → ?'],
  bazaar: ['金 | ?'],
  glaze: ['◆ ◆ ◆ ◆', '□ □ □ ·'],
  brocade: ['朱 朱 朱 | 锦'],
};
function Diagram({ id }: { id: GameId }) {
  const rows = diagrams[id];
  return (
    <div className="atlas-diagram" data-example={id} aria-hidden="true">
      {rows.map((r, j) => (
        <div key={j}>
          {r.split(' ').map((v, i) => (
            <b
              key={i}
              data-mark={
                v === '?'
                  ? 'target'
                  : v === '·' || v === '|'
                    ? 'empty'
                    : /^[♥♦✦◆]/.test(v)
                      ? 'warm'
                      : v === '●'
                        ? 'dark'
                        : v === '○'
                          ? 'light'
                          : undefined
              }
            >
              {v}
            </b>
          ))}
        </div>
      ))}
    </div>
  );
}
export function Lesson({
  id,
  online = false,
  label,
  onActive,
}: {
  id: GameId;
  online?: boolean;
  label?: ReactNode;
  onActive?: (open: boolean) => void;
}) {
  const learn = LESSONS[id];
  const [answer, setAnswer] = useState<number | null>(null);
  const solved = answer === learn.correct;
  const pop = useRef<HTMLDialogElement>(null);
  const open = useRef<HTMLButtonElement>(null);
  const cue = useCue();
  return (
    <>
      <button
        className="atlas-utility atlas-learn"
        type="button"
        ref={open}
        aria-haspopup="dialog"
        aria-label="上手练习"
        title="上手练习"
        onClick={() => {
          setAnswer(null);
          pop.current?.showModal();
          onActive?.(true);
        }}
      >
        <BookOpenCheck size={17} aria-hidden="true" />
        <span>{label ?? '上手练习'}</span>
      </button>
      <dialog
        className="atlas-pop atlas-lesson"
        ref={pop}
        aria-label="上手练习"
        onKeyDown={(e) => e.stopPropagation()}
        onClose={() => {
          open.current?.focus({ preventScroll: true });
          onActive?.(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const r = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              pop.current?.close();
          }
        }}
      >
        <div className="atlas-pop-head">
          <strong>
            <Pointer size={17} aria-hidden="true" />
            上手练习
          </strong>
          <button
            type="button"
            aria-label="收起练习"
            onClick={() => pop.current?.close()}
          >
            <X size={19} />
          </button>
        </div>
        {online && (
          <p className="atlas-online-tip">
            {ONLINE_OPENERS[id]} 练习期间联机对局照常继续。
          </p>
        )}
        <Diagram id={id} />
        <p className="atlas-question">{learn.example}</p>
        <div className="atlas-options">
          {learn.choices.map((c, i) => (
            <button
              type="button"
              key={c}
              data-reply={answer === i ? (solved ? 'yes' : 'no') : undefined}
              aria-pressed={answer === i}
              onClick={() => {
                setAnswer(i);
                cue(i === learn.correct ? 'connect' : 'block');
              }}
            >
              {answer === i && (solved ? <Check size={15} /> : <X size={15} />)}
              {c}
            </button>
          ))}
        </div>
        <div className="atlas-verdict" aria-live="polite">
          {answer === null ? (
            <span>选一个答案试试，练习不计分。</span>
          ) : (
            <>
              <strong>{solved ? '答对了。' : '再试一次。'}</strong>
              {learn.why}
            </>
          )}
        </div>
        <div className="atlas-lesson-end">
          <p>{learn.next}</p>
          <div>
            {answer !== null && (
              <button type="button" onClick={() => setAnswer(null)}>
                <RotateCcw size={14} />
                重做
              </button>
            )}
            <button type="button" onClick={() => pop.current?.close()}>
              回到游戏
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
