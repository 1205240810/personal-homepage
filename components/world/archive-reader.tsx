/* oxlint-disable nextjs/no-html-link-for-pages -- Use full-document navigation to avoid Vinext prefetch failures. */
/* oxlint-disable nextjs/no-img-element -- Pre-sized local WebP variants are served directly on both deployment targets. */
'use client';
import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { IcpFilingLink } from '@/components/icp-filing-link';
import type { Article } from '@/lib/content/source';
import { ArticleExperiment } from '@/components/studio/article-experiment';
import profile from '@/content/data/profile.json';
import awards from '@/content/data/awards.json';

export function ArticleBody({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let canceled = false;
    void import('katex/contrib/auto-render').then(({ default: renderMath }) => {
      if (!canceled && ref.current)
        renderMath(ref.current, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '\\(', right: '\\)', display: false },
            { left: '$', right: '$', display: false },
          ],
          throwOnError: false,
          ignoredTags: [
            'script',
            'noscript',
            'style',
            'textarea',
            'pre',
            'code',
          ],
          trust: false,
        });
    });
    return () => {
      canceled = true;
    };
  }, [html]);
  return (
    <div
      ref={ref}
      className="prose-archive"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
export function ArticleView({
  article,
  embedded = false,
}: {
  article: Article;
  embedded?: boolean;
}) {
  const toc = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (
      toc.current &&
      !embedded &&
      window.matchMedia('(min-width: 961px)').matches
    )
      toc.current.open = true;
  }, [article.id, embedded]);
  // Some imported posts include their own title as the first heading. Keep
  // its original fragment identifier on the visible title for incoming links.
  const first = article.headings[0];
  const opening =
    first && first.title === article.title
      ? `<h${first.level} id="${first.id}">${first.title}</h${first.level}>`
      : '';
  const repeatedTitle =
    !!opening && article.html.trimStart().startsWith(opening);
  const body = repeatedTitle
    ? article.html.trimStart().slice(opening.length).trimStart()
    : article.html.trimStart();
  const headings = repeatedTitle ? article.headings.slice(1) : article.headings;
  const minLevel = Math.min(...headings.map((h) => h.level));
  const hasSummary =
    article.summary && !body.startsWith('<p>' + article.summary);
  return (
    <article className="reading-article">
      <div className="reading-meta">
        {!embedded && (
          <a className="ed-back" href="/archive">
            <ArrowLeft size={16} aria-hidden="true" />
            全部文章
          </a>
        )}
        <span>
          {article.chapter === 'undergraduate'
            ? '本科旧文'
            : article.chapter === 'graduate'
              ? '研究生札记'
              : '生活杂谈'}
        </span>
        <span>
          <time dateTime={article.date}>
            {article.date.replaceAll('-', '.')}
          </time>{' '}
          · {article.readingMinutes} 分钟
        </span>
      </div>
      <h1 id={repeatedTitle ? first.id : undefined}>{article.title}</h1>
      {hasSummary && <p className="reading-summary">{article.summary}</p>}
      {article.status === 'draft' && (
        <p className="draft-notice">编辑草稿 · 等待本人核对，尚未公开发布。</p>
      )}
      <div className="reading-tags">
        {article.tags.map((t) =>
          embedded ? (
            <span key={t}>{t}</span>
          ) : (
            <a key={t} href={`/archive?tag=${encodeURIComponent(t)}`}>
              #{t}
            </a>
          ),
        )}
      </div>
      {!embedded && (
        <ArticleExperiment key={article.slug} slug={article.slug} />
      )}
      <div
        className={headings.length > 2 && !embedded ? 'ed-with-toc' : undefined}
      >
        {headings.length > 2 && (
          <details className="reading-toc" ref={toc}>
            <summary>文章目录 · {headings.length} 节</summary>
            <nav aria-label="文章目录">
              {headings.map((h) => (
                <a
                  key={h.id}
                  href={`#${encodeURIComponent(h.id)}`}
                  style={{ paddingLeft: (h.level - minLevel) * 12 }}
                >
                  {h.title}
                </a>
              ))}
            </nav>
          </details>
        )}
        <ArticleBody html={body} />
      </div>
      <footer className="article-source">
        {article.sourceURL && (
          <a href={article.sourceURL} target="_blank" rel="noreferrer">
            阅读博客园原文 <ArrowUpRight size={13} />
          </a>
        )}
        {embedded && (
          <a href={`/posts/${article.slug}`}>
            独立阅读页面 <ArrowUpRight size={13} />
          </a>
        )}
        {embedded ? (
          <span>徒手拆机甲 · 留下一份记录</span>
        ) : (
          <>
            <a href="/archive">全部文章</a>
            <a href="#article-top">回到开头 ↑</a>
          </>
        )}
        <IcpFilingLink />
      </footer>
    </article>
  );
}
export function ProfileView({
  section = 'profile',
  standalone = false,
  onArticle,
}: {
  section?: string;
  standalone?: boolean;
  onArticle?: (id: string) => void;
}) {
  return (
    <div className="profile-view">
      {section === 'profile' && (
        <div className={standalone ? 'ed-bio' : undefined}>
          <div>
            {standalone ? (
              <header className="ed-title">
                <h1>{profile.displayName}</h1>
              </header>
            ) : (
              <>
                <span className="eyebrow">关于我</span>
                <h2>
                  {profile.displayName}
                  <span>算法、工程与日常</span>
                </h2>
              </>
            )}
            <p className="profile-intro">
              我在西北工业大学读软件工程硕士。这里放着我的文章、作品和一些日常记录。
            </p>
            <p className="profile-intro">
              本科时，我把这里当成算法笔记本。后来有了比赛复盘、工程实践和一些生活随笔。以前的文章也都留着。
            </p>
            {standalone && (
              <a
                className="quiet-link"
                style={{ marginRight: 24 }}
                href="/journey"
              >
                人生航迹 <ArrowUpRight size={14} />
              </a>
            )}
            <a
              className="quiet-link"
              href={profile.blogURL}
              target="_blank"
              rel="noreferrer"
            >
              博客园旧址 <ArrowUpRight size={14} />
            </a>
          </div>
          {standalone && (
            <a
              href="/workbench?project=intelligent-album-demo#lab"
              className="ed-bio-photo"
            >
              <img
                src="/art/album/preview/68-1280.webp"
                srcSet="/art/album/preview/68-480.webp 480w, /art/album/preview/68-1280.webp 1280w"
                sizes="(max-width: 760px) 90vw, (max-width: 1352px) 40vw, 540px"
                width="1280"
                height="960"
                alt="海面与远山"
              />
              <span>
                相册里的春天 <ArrowUpRight size={15} aria-hidden="true" />
              </span>
            </a>
          )}
        </div>
      )}
      {['profile', 'education', 'graduate-log'].includes(section) && (
        <section>
          <h3 className="profile-section-heading">学习经历</h3>
          <div className="profile-education">
            {profile.education
              .filter(
                (e) =>
                  section !== 'graduate-log' || e.id === 'education-graduate',
              )
              .map((e) => (
                <div className="timeline-item" key={e.id}>
                  <time>
                    {e.start} · {e.end || '至今'}
                  </time>
                  <h3>{e.school}</h3>
                  <p>
                    {e.degree}
                    {e.major ? ` · ${e.major}` : ''}
                  </p>
                </div>
              ))}
          </div>
          {section === 'graduate-log' && (
            <p className="profile-intro">
              研究生阶段，继续学习软件工程，也接触数学建模。学习笔记和工程实践会慢慢整理到这里。
            </p>
          )}
        </section>
      )}
      {['profile', 'experience'].includes(section) && (
        <section>
          <h3 className="profile-section-heading">一起训练的日子</h3>
          <p className="profile-intro">
            本科时，有不少时间是在集训队度过的。除了自己做题、参加比赛，也参与集训组织和算法教学，给校赛出题，整理校内
            OJ 的题面与数据。
          </p>
          {profile.experience.map((e) => (
            <div className="profile-role" key={e.id}>
              <time>
                {e.start} 至 {e.end}
              </time>
              <p>
                {e.organization}
                <span>{e.role}</span>
              </p>
            </div>
          ))}
          <div className="historical-rating">
            <div>
              <span>{profile.historicalAchievements[0].platform}</span>
              <strong>{profile.historicalAchievements[0].rating}</strong>
            </div>
            <p>
              {profile.historicalAchievements[0].title}
              <small>简历记录的历史成绩</small>
            </p>
          </div>
        </section>
      )}
      {['profile', 'honors'].includes(section) && (
        <section>
          <h3 className="profile-section-heading">赛场上的记录</h3>
          <p className="profile-intro">
            这些是求学期间留下的几项成绩。比奖项多一点的细节，写在当时的笔记和比赛总结里。
          </p>
          {(['undergraduate', 'graduate'] as const).map((stage) => (
            <div className="award-group" key={stage}>
              <h4 className="award-group-title">
                {stage === 'undergraduate' ? '本科' : '研究生'}
              </h4>
              {awards
                .filter((a) => a.chapter === stage)
                .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
                .map((a) => (
                  <div className="award-item" key={a.id}>
                    {a.date ? (
                      <time dateTime={a.date}>{a.date}</time>
                    ) : (
                      <span className="award-stage">研一</span>
                    )}
                    <div>
                      <h5>{a.competition}</h5>
                      {a.relatedContentIds.length > 0 &&
                        (onArticle ? (
                          <button
                            className="quiet-link"
                            onClick={() => onArticle(a.relatedContentIds[0])}
                          >
                            翻开当时的比赛总结 <ArrowUpRight size={13} />
                          </button>
                        ) : (
                          <a
                            className="quiet-link"
                            href="/posts/icpc-2022-hefei"
                          >
                            翻开当时的比赛总结 <ArrowUpRight size={13} />
                          </a>
                        ))}
                    </div>
                    <strong>{a.result}</strong>
                  </div>
                ))}
            </div>
          ))}
        </section>
      )}
      {section === 'profile' && (
        <footer className="reading-footer">
          <IcpFilingLink />
        </footer>
      )}
    </div>
  );
}
