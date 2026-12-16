/* oxlint-disable nextjs/no-html-link-for-pages -- Exit a demonstration through a fresh document. */
import { ArrowLeft } from 'lucide-react';
import { StudioShell } from '@/components/studio/studio-shell';
import { Backstage } from '@/components/studio/behind/backstage';
export const metadata = {
  title: '游戏幕后 · 徒手拆机甲',
  description:
    '用一段迷宫、一局五子棋和一张数独，看看游戏怎样计算路线、评估棋形和推导数字。',
};
export default async function Behind({
  searchParams,
}: {
  searchParams: Promise<{ game?: string }>;
}) {
  return (
    <StudioShell
      room="behind"
      title="游戏幕后"
      tools={
        <a className="st-link" href="/games">
          <ArrowLeft size={15} />
          返回游戏室
        </a>
      }
    >
      <Backstage game={(await searchParams).game} />
    </StudioShell>
  );
}
