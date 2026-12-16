import { StudioShell } from '@/components/studio/studio-shell';
import { Lab } from '@/components/studio/lab/lab';
import { findExperiment } from '@/lib/studio/experiments';
export const metadata = {
  title: '算法实验室 · 徒手拆机甲',
  description: '动手理解背包、最短路、最小生成树、博弈论与模拟退火。',
};
export default async function LabPage({
  searchParams,
}: {
  searchParams: Promise<{ experiment?: string }>;
}) {
  const experiment = findExperiment((await searchParams).experiment);
  return (
    <StudioShell room="lab" title="算法实验室">
      <Lab active={experiment.id} />
    </StudioShell>
  );
}
