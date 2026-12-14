/* oxlint-disable nextjs/no-html-link-for-pages -- Full navigation releases games and avoids Vinext prefetch errors. */
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { GameDefinition } from '@/lib/games/catalog';
import { IcpFilingLink } from '@/components/icp-filing-link';
import { SiteHeader } from '@/components/site/site-header';
import { ArcadeDirectory } from './arcade-directory';
import { GameRules } from './game-rules';
import { RecentGameMark } from './recent-games';
import { GameStage } from './shortcuts';
import './games.css';

function GamesFooter() {
  return (
    <footer className="games-footer">
      <a href="/explore">
        去机甲里走走 <ArrowUpRight size={15} aria-hidden="true" />
      </a>
      <IcpFilingLink />
    </footer>
  );
}

export function GameRoom({
  fromExplore = false,
  mode,
  group,
  query,
}: {
  fromExplore?: boolean;
  mode?: string;
  group?: string;
  query?: string;
}) {
  return (
    <>
      <SiteHeader
        current="games"
        fromExplore={fromExplore}
        label="游戏室导航"
      />
      <main className="games-shell game-room">
        <ArcadeDirectory
          fromExplore={fromExplore}
          initialMode={mode}
          initialGroup={group}
          initialQuery={query}
        />
        <GamesFooter />
      </main>
    </>
  );
}

export function GamePageFrame({
  game,
  children,
  fromExplore = false,
  online = false,
}: {
  game: GameDefinition;
  children: ReactNode;
  fromExplore?: boolean;
  online?: boolean;
}) {
  const suffix = fromExplore ? '?from=explore' : '';
  return (
    <>
      <RecentGameMark gameId={game.id} online={online} />
      <SiteHeader current="games" fromExplore={fromExplore} label="游戏导航" />
      <main className="games-shell game-page">
        <header className="game-page-head">
          <div className="game-page-location">
            <a className="games-breadcrumb" href={'/games' + suffix}>
              <ArrowLeft size={15} aria-hidden="true" />
              返回游戏室
            </a>
            <span>{online ? game.online?.format : game.category}</span>
            {!online && game.id === 'go' && game.online && (
              <a className="game-go-online" href={game.online.href + suffix}>
                和朋友联机 <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
          </div>
          <h1>{game.title}</h1>
          <GameRules gameId={game.id} online={online} />
        </header>
        <GameStage>{children}</GameStage>
        <aside className="game-page-note" aria-label="游戏简介">
          <p>{game.description}</p>
          <p>
            <strong>操作</strong> {game.controls}
          </p>
        </aside>
        <GamesFooter />
      </main>
    </>
  );
}
