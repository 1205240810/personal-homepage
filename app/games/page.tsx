import { GameRoom } from '@/components/games/game-room';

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
    <GameRoom
      fromExplore={from === 'explore'}
      mode={mode}
      group={group}
      query={typeof q === 'string' ? q : ''}
    />
  );
}
