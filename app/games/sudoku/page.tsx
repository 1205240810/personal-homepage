import { preload } from 'react-dom';
import { RecentGameMark } from '@/components/games/recent-games';
import { StandaloneGameRoom } from '@/components/games/standalone-game-room';

export const metadata = {
  title: '九间数独 · 游戏室 · 徒手拆机甲',
  description:
    '240 道唯一解数独，支持题库选题、笔记和解释每一步推理的教练。进度保存在本机。',
};
export default async function SudokuPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;
  preload('/art/arcade/atlas/web/seasons-0.webp', {
    as: 'image',
    fetchPriority: 'high',
  });
  return (
    <>
      <RecentGameMark gameId="sudoku" />
      <StandaloneGameRoom gameId="sudoku" fromExplore={from === 'explore'} />
    </>
  );
}
