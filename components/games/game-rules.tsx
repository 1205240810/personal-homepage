'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { CircleHelp, X } from 'lucide-react';
import type { GameId } from '@/lib/games/catalog';
import { GAME_RULES, type RulesSection } from '@/lib/games/rules';
import { isGameKey } from './game-key';
import { useGameDialog } from './atlas/use-game-dialog';
import './atlas/sound.css';
import './game-rules.css';

const SECTIONS: [keyof Omit<RulesSection, 'goal' | 'keys'>, string][] = [
  ['play', '操作'],
  ['rules', '规则要点'],
  ['scoring', '胜负与计分'],
  ['tips', '小技巧'],
];

/** One native dialog on every screen so the board keeps its size and place. */
export function GameRules({
  gameId,
  online = false,
  className,
  onModal,
}: {
  gameId: GameId;
  online?: boolean;
  className?: string;
  onModal?: (active: boolean) => void;
}) {
  const entry = GAME_RULES[gameId];
  const data = (online && entry.online) || entry;
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const panel = useGameDialog({ active: open, toggleKey: '?' });
  const trigger = useRef<HTMLButtonElement>(null);
  const show = useCallback(() => {
    // Native close restores focus immediately and queues its close event.
    // A second press during that gap can reuse the still-mounted dialog.
    if (panel.current && !panel.current.open) panel.current.showModal();
    else setOpen(true);
  }, [panel]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key !== '?' ||
        !isGameKey(e) ||
        document.querySelector('dialog[open], [aria-modal="true"]') ||
        (e.target instanceof Element &&
          e.target.closest(
            'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"]',
          ))
      )
        return;
      e.preventDefault();
      show();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [show]);

  useEffect(() => {
    const dialog = panel.current;
    if (!open || !dialog) return;
    if (!dialog.open) dialog.showModal();
    onModal?.(true);
    return () => {
      if (dialog.open) dialog.close();
      onModal?.(false);
    };
  }, [open, onModal, panel]);

  return (
    <div className={`game-rules${open ? ' is-open' : ''} ${className ?? ''}`}>
      <button
        ref={trigger}
        type="button"
        className="game-rules-trigger"
        aria-label="规则与玩法"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? panelId : undefined}
        onClick={show}
        title="规则与玩法（?）"
      >
        <CircleHelp size={18} aria-hidden="true" />
        <span className="game-rules-label">规则与玩法</span>
      </button>
      {open && (
        <dialog
          id={panelId}
          ref={panel}
          className="atlas-pop game-rules-panel"
          aria-label={`${online ? '联机' : ''}规则与玩法`}
          onClose={(e) => {
            if (e.currentTarget.open) return;
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        >
          <header className="atlas-pop-head">
            <h2>规则与玩法{online && entry.online ? ' · 联机' : ''}</h2>
            <button
              type="button"
              className="game-rules-close"
              aria-label="收起规则"
              onClick={() => panel.current?.close()}
            >
              <X size={19} aria-hidden="true" />
            </button>
          </header>
          {online && (
            <p className="game-rules-online">
              {gameId === 'holdem-lab' || gameId === 'blackjack'
                ? '查看规则时，对局计时照常继续。'
                : '查看规则时，联机对局照常继续。'}
            </p>
          )}
          <p className="game-rules-goal">
            <b>目标</b>
            {data.goal}
          </p>
          <div className="game-rules-grid">
            {SECTIONS.map(([key, label]) => (
              <section key={key}>
                <h3>{label}</h3>
                <ul>
                  {data[key].map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </section>
            ))}
            {data.keys && data.keys.length > 0 && (
              <section>
                <h3>快捷键</h3>
                <dl className="game-rules-keys">
                  {data.keys.map(([k, v]) => (
                    <div key={k}>
                      <dt>
                        <kbd>{k}</kbd>
                      </dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                  <div>
                    <dt>
                      <kbd>?</kbd>
                    </dt>
                    <dd>打开 / 收起本说明</dd>
                  </div>
                </dl>
              </section>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}
