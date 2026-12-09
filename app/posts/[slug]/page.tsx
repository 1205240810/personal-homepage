import '@/components/world/editorial.css';
import { SiteHeader } from '@/components/site/site-header';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { contentSource } from '@/lib/content/source';
import { ArticleView } from '@/components/world/archive-reader';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const d = await contentSource.get((await params).slug);
  return {
    title:
      d?.kind === 'article' ? `${d.article.title} · 徒手拆机甲` : '档案未找到',
  };
}
export default async function Post({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const d = await contentSource.get((await params).slug);
  if (!d || d.kind !== 'article') notFound();
  const posts = await contentSource.list();
  const current = posts.findIndex((p) => p.id === d.article.id);
  return (
    <main className="reading-page editorial-page" id="article-top">
      <SiteHeader current="archive" />
      <ArticleView article={d.article} />
      <nav className="ed-adjacent" aria-label="继续阅读">
        {[posts[current - 1], posts[current + 1]].map(
          (post, i) =>
            post && (
              <a key={post.id} href={`/posts/${post.slug}`}>
                <span>{i === 0 ? '上一篇' : '下一篇'}</span>
                {post.title}
              </a>
            ),
        )}
      </nav>
    </main>
  );
}
