/* oxlint-disable nextjs/no-html-link-for-pages -- Full navigation releases games and avoids Vinext prefetch errors. */
import { RoomBack } from './room-back';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode, CSSProperties } from 'react';
import type { GameDefinition } from '@/lib/games/catalog';
import { IcpFilingLink } from '@/components/icp-filing-link';
import { SiteFooter } from '@/components/site/site-footer';
import { SiteHeader } from '@/components/site/site-header';
import { ArcadeDirectory } from './arcade-directory';
import { GameRules } from './game-rules';
import { RecentGameMark } from './recent-games';
import { GameStage } from './shortcuts';
import { LESSONS, ONLINE_OPENERS } from '@/lib/games/lessons';
import { GameAudio, SoundControl } from './atlas/sound';
import { Lesson } from './atlas/lesson';
import './games.css';
import './atlas/desk.css';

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
        <SiteFooter back={{ href: '/', label: '首页' }}>
          <a href="/explore">
            去机甲里走走 <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </SiteFooter>
      </main>
    </>
  );
}

export function GamePageFrame({
  game,
  children,
  fromExplore = false,
  online = false,
  daily = false,
}: {
  game: GameDefinition;
  children: ReactNode;
  fromExplore?: boolean;
  online?: boolean;
  daily?: boolean;
}) {
  const suffix = fromExplore ? '?from=explore' : '';
  const mode = online ? 'online' : daily ? 'daily' : 'solo';
  const objective = online ? ONLINE_OPENERS[game.id] : LESSONS[game.id].start;
  const score =
    game.id === 'stud' || game.id === 'yahtzee' || game.id === 'sudoku'
      ? null
      : game.id;
  const content = (
    <>
      <header className="game-page-head">
        <div className="game-page-location">
          <RoomBack fromExplore={fromExplore} mode={mode} />
          <span>
            {online ? game.online?.format : daily ? '今日挑战' : game.category}
          </span>
          {game.online && (
            <a
              className="game-go-online"
              href={(online ? game.href : game.online.href) + suffix}
            >
              {online ? '单机练习' : '和朋友联机'}{' '}
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
        <div className="desk-heading">
          <div className="desk-thumbnail" aria-hidden="true" />
          <div>
            <h1>{online ? game.online?.title : game.title}</h1>
            <p>{objective}</p>
          </div>
        </div>
        {score && <SoundControl />}
        <Lesson id={game.id} online={online} />
        <GameRules gameId={game.id} online={online} />
      </header>
      <GameStage>{children}</GameStage>
    </>
  );
  return (
    <>
      <RecentGameMark gameId={game.id} online={online} />
      <SiteHeader current="games" fromExplore={fromExplore} label="游戏导航" />
      <main
        className="games-shell game-page"
        data-game={game.id}
        style={
          {
            '--desk-cover': `url(/art/arcade/atlas/${game.id}.webp)`,
            '--desk-tile': `url(/art/arcade/atlas/${game.id}-sm.webp)`,
          } as CSSProperties
        }
        data-mode={mode}
      >
        {score ? <GameAudio id={score}>{content}</GameAudio> : content}
        <GamesFooter />
      </main>
    </>
  );
}
