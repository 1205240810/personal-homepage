import { SiteHeader } from '@/components/site/site-header';
import { contentSource, isPrivatePreview } from '@/lib/content/source';
import { CHAPTERS } from '@/lib/world/registry';
import { IcpFilingLink } from '@/components/icp-filing-link';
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
    <main className="reading-page editorial-page">
      <SiteHeader current="archive" />
      <header className="ed-title">
        <p>ARCHIVE</p>
        <h1>文章与笔记</h1>
      </header>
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
        }}
      />
      <footer className="reading-footer">
        <IcpFilingLink />
      </footer>
    </main>
  );
}
