import { GamePageFrame } from '@/components/games/game-room';
import { LifeSandbox } from '@/components/games/life-sandbox';
import { getGame } from '@/lib/games/catalog';

export const metadata = {
  title: '生命游戏沙盒 · 游戏室 · 徒手拆机甲',
  description:
    '康威生命游戏有 20 种图案、12 道构造挑战和每日引线。盖上图案，逐代观察它们的演化。',
};

export default async function LifePage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; mode?: string }>;
}) {
  const { from, mode } = await searchParams;
  return (
    <GamePageFrame
      game={getGame('life')}
      fromExplore={from === 'explore'}
      daily={mode === 'daily'}
    >
      <div className="life-stage">
        <LifeSandbox initialDaily={mode === 'daily'} />
      </div>
    </GamePageFrame>
  );
}
