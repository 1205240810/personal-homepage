import Workbench from '@/components/home/workbench';
import { contentSource } from '@/lib/content/source';

export const metadata = { title: '工作台 · 徒手拆机甲' };

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project } = await searchParams;
  return <Workbench posts={await contentSource.list()} project={project} />;
}
