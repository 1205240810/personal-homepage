import { StudioShell } from '@/components/studio/studio-shell';
import { Forge } from '@/components/studio/forge/forge';
export const metadata = {
  title: '机甲制造局 · 徒手拆机甲',
  description: '拼装自己的勘测机甲，旋转查看细节，导出专属设计图。',
};
export default function ForgePage() {
  return (
    <StudioShell room="forge" title="机甲制造局">
      <Forge />
    </StudioShell>
  );
}
