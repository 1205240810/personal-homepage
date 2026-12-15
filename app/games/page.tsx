import { GameRoom } from '@/components/games/game-room';

// Register before the router's window listeners. Otherwise a delayed fetch
// for a previous filter can cancel the next game navigation on WebKit.
// Only the mounted directory may claim a history entry it created.
const filterTraversal = `window.addEventListener('popstate', function (e) {
  if (e.state?.arcadeFilters === location.href &&
      !window.dispatchEvent(new Event('arcade:traverse', {cancelable: true}))) {
    e.stopImmediatePropagation();
  }
});`;

export const metadata = {
  title: '游戏室 · 徒手拆机甲',
  description:
    '搜索棋类、牌桌、策略桌游、解谜与模拟游戏，独自练习、挑战每日题，或邀请朋友联机对弈。',
};

export default async function GamesPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    mode?: string;
    group?: string;
    q?: string;
  }>;
}) {
  const { from, mode, group, q } = await searchParams;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: filterTraversal }} />
      <GameRoom
        fromExplore={from === 'explore'}
        mode={mode}
        group={group}
        query={typeof q === 'string' ? q : ''}
      />
    </>
  );
}
