/* oxlint-disable nextjs/no-html-link-for-pages -- Keep interactive demos and games in isolated documents. */
import { SiteHeader } from '@/components/site/site-header';
import { ProjectWorkbench } from './project-library';
import { ArrowUpRight, Compass, Gamepad2 } from 'lucide-react';
import { SiteFooter } from '@/components/site/site-footer';
import type { ArticleSummary } from '@/lib/content/source';
import './workbench.css';
import './project-workbench.css';
import './project-library.css';

export default function Workbench({
  posts,
  project,
}: {
  posts: ArticleSummary[];
  project?: string;
}) {
  const published = posts.filter((p) => p.status !== 'draft');
  return (
    <>
      <SiteHeader current="workbench" />
      <main id="workbench">
        <ProjectWorkbench initialProject={project} />
        <div className="bench-bottom">
          <section id="writing" aria-labelledby="b-writing-title">
            <header className="b-section-head">
              <h2 id="b-writing-title">文章与笔记</h2>
              <a className="b-text-link" href="/archive">
                全部文章 <ArrowUpRight size={16} />
              </a>
            </header>
            {published.slice(0, 4).map((post) => (
              <a
                className="b-article"
                href={`/posts/${post.slug}`}
                key={post.id}
              >
                <time>{post.date.slice(0, 10)}</time>
                <span>{post.title}</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            ))}
          </section>
          <aside aria-label="休息与探索">
            <a href="/games">
              <Gamepad2 />
              <span>
                <strong>游戏室</strong>
                <small>独自解谜，或邀朋友开一桌。</small>
              </span>
              <ArrowUpRight size={20} />
            </a>
            <a href="/explore">
              <Compass />
              <span>
                <strong>走进机甲</strong>
                <small>去云上庭院，找回三段回声。</small>
              </span>
              <ArrowUpRight size={20} />
            </a>
          </aside>
        </div>
        <SiteFooter back={{ href: '/', label: '首页' }}>
          <a href="/about">
            关于徒手拆机甲 <ArrowUpRight size={15} />
          </a>
        </SiteFooter>
      </main>
    </>
  );
}
