import { StudioShell } from '@/components/studio/studio-shell';
import { Toolbox } from '@/components/studio/tools/toolbox';
import { getTool } from '@/lib/studio/tools';
export const metadata = {
  title: '工具箱 · 徒手拆机甲',
  description: '直接在浏览器中处理图片、文本、开发、网络和数学问题。',
};
export default async function Tools({
  searchParams,
}: {
  searchParams: Promise<{ tool?: string }>;
}) {
  return (
    <StudioShell room="tools" title="工具箱">
      <Toolbox initial={getTool((await searchParams).tool).id} />
    </StudioShell>
  );
}
