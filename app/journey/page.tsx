import { StudioShell } from '@/components/studio/studio-shell';
import { Journey } from '@/components/studio/journey/journey';

export const metadata = {
  title: '人生航迹 · 徒手拆机甲',
  description: '从深圳的第一篇算法笔记，到合肥赛场和软件工程。',
};
export default async function JourneyPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  return (
    <StudioShell room="journey" title="人生航迹">
      <Journey initial={(await searchParams).year} />
    </StudioShell>
  );
}
