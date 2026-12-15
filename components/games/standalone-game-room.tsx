'use client';
import { SiteHeader } from '@/components/site/site-header';

/* oxlint-disable nextjs/no-html-link-for-pages -- Full navigation releases each game's audio, listeners and AI calculations. */
import { useEffect, useState, type ComponentType } from 'react';
import { GameRules } from './game-rules';
import { Lesson } from './atlas/lesson';
import { IcpFilingLink } from '@/components/icp-filing-link';
import { getGame, type GameId } from '@/lib/games/catalog';
import './standalone-game-room.css';
import './tables.css';

type ImportedGameId = Extract<GameId, 'sudoku' | 'yahtzee' | 'stud'>;
type EmbeddedGameProps = {
  onExit?: () => void;
  persist?: boolean;
  globalKeyboard?: boolean;
  className?: string;
  hostPaused?: boolean;
};
const loaders: Record<
  ImportedGameId,
  () => Promise<ComponentType<EmbeddedGameProps>>
> = {
  sudoku: () =>
    import('./sudoku/generated/SudokuGame').then((module) => module.SudokuGame),
  yahtzee: () =>
    import('./yahtzee/generated/YahtzeeGame').then(
      (module) => module.YahtzeeGame,
    ),
  stud: () =>
    import('./stud/generated/StudGame').then((module) => module.StudGame),
};
const editions = {
  sudoku: 'NINE ROOMS',
  yahtzee: 'THE BLUE HOUR',
  stud: 'VELVET FIVE',
};

export function StandaloneGameRoom({
  gameId,
  fromExplore = false,
}: {
  gameId: ImportedGameId;
  fromExplore?: boolean;
}) {
  const [loaded, setLoaded] = useState<{
    id: ImportedGameId;
    Game: ComponentType<EmbeddedGameProps>;
  } | null>(null);
  const [failed, setFailed] = useState<ImportedGameId | null>(null);
  const [lesson, reading] = useState(false);
  const [rules, showRules] = useState(false);
  const game = getGame(gameId);
  const Game = loaded?.id === gameId ? loaded.Game : null;
  const returnPath = fromExplore ? '/games?from=explore' : '/games';

  useEffect(() => {
    let alive = true;
    // The game initializer reads its own local save only after hydration.
    // Importing one component never starts another game's audio or Worker.
    void loaders[gameId]().then(
      (component) => {
        if (alive) setLoaded({ id: gameId, Game: component });
      },
      () => {
        if (alive) setFailed(gameId);
      },
    );
    return () => {
      alive = false;
    };
  }, [gameId]);

  return (
    <>
      <SiteHeader
        current="games"
        fromExplore={fromExplore}
        label={`${game.title}导航`}
      />
      <div className={`standalone-room standalone-room-${gameId}`}>
        <div className="game-rules-bar">
          <a href={returnPath} className="trio-back">
            ← 游戏室
          </a>
          <Lesson id={gameId} onActive={reading} />
          <GameRules gameId={gameId} onModal={showRules} />
        </div>
        {Game ? (
          <Game
            persist
            hostPaused={lesson || rules}
            globalKeyboard={false}
            className="arcade-integrated-game"
            onExit={() => window.location.assign(returnPath)}
          />
        ) : (
          <main
            className="standalone-room-loading"
            aria-live="polite"
            aria-busy={failed !== gameId}
          >
            <span>{editions[gameId]}</span>
            <h1>{game.title}</h1>
            <p>
              {failed === gameId
                ? '游戏暂时没有加载完成，请重试。'
                : '正在准备游戏…'}
            </p>
            {failed === gameId && (
              <button onClick={() => window.location.reload()}>重新加载</button>
            )}
            <noscript>请开启 JavaScript 游玩，或返回游戏室查看介绍。</noscript>
          </main>
        )}
        <footer className="standalone-room-footer">
          <span>进度保存在当前浏览器，随时回来继续。</span>
          <IcpFilingLink />
        </footer>
      </div>
    </>
  );
}
