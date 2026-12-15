// Synced from standalone/blackjack/src by scripts/sync-blackjack.mjs. Edit the standalone source.
'use client';
import { useState } from 'react';
import { BlackjackGame, type BlackjackGameProps } from './BlackjackGame';
import { StandardBlackjackGame } from './StandardBlackjackGame';
import { HiLoTrainer } from './HiLoTrainer';
import { StarCourse } from './StarCourse';
import './lobby.css';
import './observatory.css';

const modes = [
  { id: 'standard', name: '标准规则', hint: '虚拟筹码 · 赛后教练' },
  { id: 'casual', name: '休闲对局', hint: '经典积分 · 策略庄家' },
  { id: 'hilo', name: '记牌练习', hint: 'Hi-Lo 流水数' },
  { id: 'lessons', name: '星图练习', hint: '24 道点数与决策题' },
] as const;

export function BlackjackLobby(props: BlackjackGameProps) {
  const [mode, setMode] = useState<(typeof modes)[number]['id']>('standard');
  const [busy, setBusy] = useState(false);
  return (
    <div className="bj-lobby" inert={props.hostPaused} data-mode={mode}>
      <nav className="bj-lobby-nav" aria-label="选择 21 点玩法">
        <div className="bj-lobby-tabs">
          {modes.map((m, i) => (
            <button
              type="button"
              key={m.id}
              aria-pressed={mode === m.id}
              disabled={busy}
              onClick={() => setMode(m.id)}
            >
              <i
                className="bj-print"
                aria-hidden="true"
                style={{ backgroundPosition: (i * 100) / 3 + '% 0%' }}
              />
              <span>
                {m.name}
                <small>{m.hint}</small>
              </span>
            </button>
          ))}
        </div>
        {busy && <p>本局结束后可切换玩法</p>}
      </nav>
      {mode === 'standard' ? (
        <StandardBlackjackGame
          onExit={props.onExit}
          persist={props.persist}
          hostPaused={props.hostPaused}
          className={props.className}
          onBusyChange={setBusy}
        />
      ) : mode === 'hilo' ? (
        <HiLoTrainer persist={props.persist} hostPaused={props.hostPaused} />
      ) : mode === 'lessons' ? (
        <StarCourse persist={props.persist} hostPaused={props.hostPaused} />
      ) : (
        <BlackjackGame {...props} onBusyChange={setBusy} />
      )}
    </div>
  );
}
