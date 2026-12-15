'use client';
import { SiteHeader } from '@/components/site/site-header';

/* oxlint-disable nextjs/no-html-link-for-pages -- Full-document navigation releases game audio, timers and Worker ownership. */
import { useEffect, useState, type ComponentType } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GameRules } from '../game-rules';
import { Lesson } from '../atlas/lesson';
import { GameAudio, SoundControl } from '../atlas/sound';
import { IcpFilingLink } from '@/components/icp-filing-link';
import type { BlackjackGameProps } from './generated/BlackjackGame';
import './blackjack-room.css';
import '../tables.css';

export function BlackjackRoom({
  fromExplore = false,
}: {
  fromExplore?: boolean;
}) {
  const [Game, setGame] = useState<ComponentType<BlackjackGameProps> | null>(
    null,
  );
  const [lesson, readLesson] = useState(false);
  const [rules, readRules] = useState(false);
  const [mixer, mixing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const returnPath = fromExplore ? '/games?from=explore' : '/games';

  useEffect(() => {
    let alive = true;
    // localStorage is read by the game initializer. Mount it after hydration so
    // saved modes/statistics never disagree with a server-rendered first frame.
    void import('./generated/BlackjackLobby').then(
      (module) => {
        if (alive) setGame(() => module.BlackjackLobby);
      },
      () => {
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [attempt]);

  return (
    <>
      <SiteHeader
        current="games"
        fromExplore={fromExplore}
        label="暗牌 21 导航"
      />
      <GameAudio id="blackjack" musicOnly>
        <div className="blackjack-room-shell">
          <div className="game-rules-bar">
            <SoundControl onActive={mixing} />
            <Lesson id="blackjack" onActive={readLesson} />
            <GameRules gameId="blackjack" onModal={readRules} />
            <a
              className="blackjack-room-online"
              href={`/games/blackjack/online${fromExplore ? '?from=explore' : ''}`}
            >
              和朋友单挑 <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
          {Game ? (
            <Game
              hostPaused={lesson || rules || mixer}
              persist
              onExit={() => window.location.assign(returnPath)}
              className="blackjack-integrated-table"
            />
          ) : (
            <main className="blackjack-room-loading" aria-live="polite">
              <span>NIGHT OBSERVATORY</span>
              <h1>暗牌 21</h1>
              <p>
                {failed ? '牌桌暂时没有加载完成，请重试。' : '正在准备牌桌…'}
              </p>
              {failed && (
                <button
                  onClick={() => {
                    setFailed(false);
                    setAttempt((value) => value + 1);
                  }}
                >
                  重新加载
                </button>
              )}
              <noscript>
                请开启 JavaScript 进入牌桌。你仍可以返回游戏室阅读介绍。
              </noscript>
            </main>
          )}
          <footer className="blackjack-room-footer">
            <span>随时开一局，也随时回来。</span>
            <IcpFilingLink />
          </footer>
        </div>
      </GameAudio>
    </>
  );
}
