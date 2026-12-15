'use client';
import { useState, type KeyboardEvent } from 'react';

function affected(size: number, at: number, index: number) {
  return (
    Math.abs((at % size) - (index % size)) +
      Math.abs(Math.floor(at / size) - Math.floor(index / size)) <=
    1
  );
}
/** A practice switch for touch screens can show the change before a tap
 * counts. Use an explicit confirmation so it never doubles an input. */
export function PulsePad({
  size,
  lit,
  hint,
  disabled,
  daily = false,
  press,
}: {
  size: number;
  lit: (i: number) => boolean;
  hint: number | null;
  disabled: boolean;
  daily?: boolean;
  press: (i: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [practice, setPractice] = useState(false);
  const lights = Array.from({ length: size * size }, (_, i) => lit(i));
  const boardKey = lights.map(Number).join('') + '-' + hint;
  const [pick, setPick] = useState<{ key: string; cell: number } | null>(null);
  const cell = pick?.key === boardKey ? pick.cell : null;
  if (pick && pick.key !== boardKey) setPick(null);
  const setCell = (index: number | null) =>
    setPick(index === null ? null : { key: boardKey, cell: index });
  const over = disabled ? null : practice ? cell : hover;
  const cursor = over !== null ? over : hint;
  const count = lights.filter(Boolean).length;
  const projection =
    cursor === null
      ? count
      : lights.filter((on, i) => (affected(size, cursor, i) ? !on : on)).length;
  function choose(i: number) {
    if (practice) {
      setCell(i);
      return;
    }
    press(i);
  }
  function navigate(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const targets: Record<string, number> = {
      ArrowLeft: i % size === 0 ? i : i - 1,
      ArrowRight: i % size === size - 1 ? i : i + 1,
      ArrowUp: i < size ? i : i - size,
      ArrowDown: i + size < size * size ? i + size : i,
    };
    if (e.key in targets) {
      e.preventDefault();
      (
        e.currentTarget.parentElement?.children[targets[e.key]] as
          | HTMLButtonElement
          | undefined
      )?.focus();
    }
    if (e.key === 'Escape') {
      setCell(null);
      setPractice(false);
    }
  }
  return (
    <>
      <div className="pulse-preview">
        <span>
          亮灯 <strong>{count}</strong>
          {cursor !== null && (
            <>
              {' '}
              → <strong>{projection}</strong>
            </>
          )}
          {practice && cursor === null && ' · 选一格看变化'}
        </span>
        <div>
          <button
            type="button"
            aria-pressed={practice}
            onClick={() => {
              setCell(null);
              setPractice(!practice);
            }}
            disabled={disabled}
          >
            试按
          </button>
          {practice && (
            <button
              type="button"
              disabled={cell === null || disabled}
              onClick={() => {
                if (cell !== null) {
                  press(cell);
                  setCell(null);
                }
              }}
            >
              确认翻转
            </button>
          )}
        </div>
      </div>
      <fieldset
        className="pulse-board"
        data-size={size}
        aria-label={`${daily ? '今日 ' : ''}${size} × ${size} 灯阵`}
        aria-describedby={daily ? 'pulse-daily-rule' : 'pulse-rule'}
        onPointerLeave={() => setHover(null)}
      >
        {lights.map((on, i) => {
          const flip = cursor !== null && affected(size, cursor, i);
          return (
            <button
              key={i}
              type="button"
              className={`pulse-cell ${on ? 'is-on' : ''} ${hint === i ? 'is-hint' : ''} ${flip ? 'is-affected' : ''} ${over === i ? 'is-previewing' : ''}`}
              aria-label={`第 ${Math.floor(i / size) + 1} 行第 ${(i % size) + 1} 列，${on ? '亮' : '灭'}${hint === i ? '，建议按这里' : ''}${practice && flip ? (on ? '，试按后熄灭' : '，试按后点亮') : ''}`}
              aria-pressed={on}
              disabled={disabled}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setHover(i);
              }}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) setHover(i);
              }}
              onBlur={() => setHover(null)}
              onKeyDown={(e) => navigate(e, i)}
              onClick={() => choose(i)}
            >
              <span aria-hidden="true" />
            </button>
          );
        })}
      </fieldset>
    </>
  );
}
