'use client';

import { CircleAlert, PartyPopper } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useCue } from './atlas/sound';
import './result.css';

export type ResultAction = {
  label: string;
  onClick: () => void;
  /** Shown as a keycap, e.g. "N". The game owns the actual key handler. */
  shortcut?: string;
  primary?: boolean;
};

/** Keep keyboard play inside the game when a result action removes its button. */
export function focusResultBoard(board: HTMLElement | null | undefined) {
  if (document.activeElement?.closest('.game-result'))
    board?.focus({ preventScroll: true });
}

/**
 * One result card for every game: win or loss, with the same
 * title / detail / actions layout. Inline (never a modal) so the finished
 * board stays visible for review.
 */
export function GameResult({
  tone,
  title,
  children,
  actions = [],
}: {
  tone: 'win' | 'lose';
  title: ReactNode;
  children?: ReactNode;
  actions?: ResultAction[];
}) {
  const cue = useCue();
  useEffect(() => {
    cue(tone);
  }, [cue, tone]);
  const Icon = tone === 'win' ? PartyPopper : CircleAlert;
  return (
    <output
      className={`game-result is-${tone} ${tone === 'win' ? 'kit-ok' : 'kit-bad'}`}
      aria-live="polite"
    >
      <Icon className="game-result-icon" size={20} aria-hidden="true" />
      <span className="game-result-text">
        <strong>{title}</strong>
        {children && <span>{children}</span>}
      </span>
      {actions.length > 0 && (
        <span className="game-result-actions">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              className={a.primary ? 'kit-primary' : undefined}
              aria-label={a.shortcut ? `${a.label} (${a.shortcut})` : a.label}
              onClick={a.onClick}
            >
              {a.label}
              {a.shortcut && <kbd aria-hidden="true">{a.shortcut}</kbd>}
            </button>
          ))}
        </span>
      )}
    </output>
  );
}
