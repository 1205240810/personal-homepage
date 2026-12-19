import { SiteHeader } from '@/components/site/site-header';
import { contentSource, isPrivatePreview } from '@/lib/content/source';
import { CHAPTERS } from '@/lib/world/registry';
import { SiteFooter } from '@/components/site/site-footer';
import { ArchiveIndex } from './archive-index';
import '@/components/world/editorial.css';

export const metadata = { title: '文章与笔记 · 徒手拆机甲' };

export default async function Archive({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const posts = await contentSource.list();
  const params = await searchParams;
  const read = (key: string) =>
    typeof params[key] === 'string' ? params[key] : '';
  return (
    <>
      <SiteHeader current="archive" />
      <main className="reading-page editorial-page">
        {isPrivatePreview && (
          <p className="draft-notice">私有预览包含待核对草稿。</p>
        )}
        <ArchiveIndex
          posts={posts}
          chapters={CHAPTERS}
          initial={{
            q: read('q'),
            year: read('year'),
            chapter: read('chapter'),
            tag: read('tag'),
            lab: read('lab') === '1' ? '1' : '',
          }}
        />
        <SiteFooter back={{ href: '/', label: '首页' }} />
      </main>
    </>
  );
}
