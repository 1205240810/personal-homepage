/* oxlint-disable nextjs/no-img-element -- Pre-sized local WebP variants are served directly on both deployment targets. */
/* oxlint-disable nextjs/no-html-link-for-pages -- Keep interactive demos and games in isolated documents. */
import { SiteHeader } from '@/components/site/site-header';
import { ProjectWorkbench } from './project-library';
import { ArrowDown, ArrowUpRight, Compass, Gamepad2 } from 'lucide-react';
import { IcpFilingLink } from '@/components/icp-filing-link';
import type { ArticleSummary } from '@/lib/content/source';
import { GAMES } from '@/lib/games/catalog';
import { WORKBENCH_PROJECTS } from '@/lib/workbench-projects';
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
    <main id="workbench">
      <SiteHeader current="workbench" />
      <div className="bench-cover">
        <div className="bench-lead">
          <p className="bench-label">
            工作台 <span>/</span> WORKBENCH
          </p>
          <h1>
            把想法拆开，
            <br />
            让它运转<span>。</span>
          </h1>
          <nav aria-label="工作台目录">
            <a href="#lab">
              试用作品 <sup>{WORKBENCH_PROJECTS.length}</sup>
              <ArrowDown size={16} />
            </a>
            <a href="#writing">
              读笔记 <sup>{published.length}</sup>
              <ArrowDown size={16} />
            </a>
            <a href="/games">
              玩游戏 <sup>{GAMES.length}</sup>
              <ArrowUpRight size={16} />
            </a>
          </nav>
        </div>
        <a
          className="bench-photo"
          href="/workbench?project=intelligent-album-demo#lab"
        >
          <img
            src="/art/album/preview/8-1280.webp"
            srcSet="/art/album/preview/8-480.webp 480w, /art/album/preview/8-1280.webp 1280w"
            sizes="(max-width: 760px) 90vw, (max-width: 1352px) 48vw, 640px"
            width="1350"
            height="1800"
            alt="夜色里，一盏盏亮起的油纸伞"
            fetchPriority="high"
          />
          <span>
            智能相册里的冬夜 <ArrowUpRight size={17} />
          </span>
        </a>
      </div>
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
            <a className="b-article" href={`/posts/${post.slug}`} key={post.id}>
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
              <small>在舱室间漫游，翻阅沿途的记录。</small>
            </span>
            <ArrowUpRight size={20} />
          </a>
        </aside>
      </div>
      <footer className="b-footer">
        <a href="/about">关于徒手拆机甲 ↗</a>
        <IcpFilingLink />
      </footer>
    </main>
  );
}
