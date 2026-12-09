/* oxlint-disable nextjs/no-html-link-for-pages -- A missing URL can be outside the client router. Start a fresh archive document. */
import { SiteHeader } from '@/components/site/site-header';
export default function NotFound() {
  return (
    <main className="reading-page missing-page">
      <SiteHeader />
      <p className="eyebrow">404 / 未找到</p>
      <h1>没有找到这一页</h1>
      <p>地址可能已变更。可以按标题、主题或年份查找文章。</p>
      <a className="quiet-link" href="/archive">
        打开文章目录 →
      </a>
    </main>
  );
}
