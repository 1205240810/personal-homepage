'use client';
import { useGameDialog } from './use-game-dialog';
import { useRef, useState, type ReactNode } from 'react';
import { BookOpenCheck, Check, RotateCcw, X, Pointer } from 'lucide-react';
import type { GameId } from '@/lib/games/catalog';
import { LESSONS, ONLINE_OPENERS } from '@/lib/games/lessons';
import { useCue } from './sound';
import './lesson.css';

import { Diagram } from './lesson-figures';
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
  const pop = useGameDialog();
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
        onClose={() => {
          open.current?.focus({ preventScroll: true });
          onActive?.(false);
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
        <Diagram id={id} solved={solved} />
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
