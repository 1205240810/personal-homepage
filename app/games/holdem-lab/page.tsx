import { SiteHeader } from '@/components/site/site-header';
import { preloadTable } from '@/components/games/table-art';
import { RecentGameMark } from '@/components/games/recent-games';
import { HoldemLab } from '@/components/games/holdem-lab';

export const metadata = { title: '德州扑克练习桌 · 徒手拆机甲' };
export default async function HoldemPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const params = await searchParams;
  preloadTable('liner');
  return (
    <>
      <SiteHeader
        current="games"
        fromExplore={params.from === 'explore'}
        label="德州扑克导航"
      />
      <RecentGameMark gameId="holdem-lab" />
      <HoldemLab fromExplore={params.from === 'explore'} />
    </>
  );
}
