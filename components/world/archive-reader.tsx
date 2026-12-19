/* oxlint-disable nextjs/no-html-link-for-pages -- Use full-document navigation to avoid Vinext prefetch failures. */
/* oxlint-disable nextjs/no-img-element -- Pre-sized local WebP variants are served directly on both deployment targets. */
'use client';
import { useEffect, useRef } from 'react';
import { readingCopy } from '@/lib/content/reader';
import { ReadingContents } from './reading-contents';
import { bindCodeCopy } from './reading-code';
import './reading-figures.css';
import 'katex/dist/katex.min.css';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { IcpFilingLink } from '@/components/icp-filing-link';
import type { Article } from '@/lib/content/source';
import { ArticleExperiment } from '@/components/studio/article-experiment';
import profile from '@/content/data/profile.json';
import awards from '@/content/data/awards.json';

export function ArticleBody({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let canceled = false;
    const unbind = bindCodeCopy(root);
    const sizeBlocks = (blocks: Iterable<Element>) => {
      for (const block of blocks) {
        if (block.scrollWidth > block.clientWidth + 1)
          block.setAttribute('tabindex', '0');
        else block.removeAttribute('tabindex');
      }
    };
    const overflow = new ResizeObserver((entries) =>
      sizeBlocks(entries.map(({ target }) => target)),
    );
    const refresh = () =>
      sizeBlocks(root.querySelectorAll('pre,table,.katex-display'));
    for (const block of root.querySelectorAll('pre, table'))
      overflow.observe(block);
    // Web fonts may change the ink width without changing the block's box.
    document.fonts?.addEventListener('loadingdone', refresh);
    if (/\$|\\[[(]/.test(html)) {
      void import('katex/contrib/auto-render')
        .then(({ default: renderMath }) => {
          if (canceled) return;
          renderMath(root, {
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '\\[', right: '\\]', display: true },
              { left: '\\(', right: '\\)', display: false },
              { left: '$', right: '$', display: false },
            ],
            // One imported set uses spaced LaTeX braces after \left and \right.
            preProcess: (formula: string) =>
              formula.replace(/(\\(?:left|right)\\)\s+([{}])/g, '$1$2'),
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
          for (const block of root.querySelectorAll('.katex-display'))
            overflow.observe(block);
          refresh();
        })
        .catch(() => {
          /* On a lost connection the original math stays readable. */
        });
    }
    return () => {
      canceled = true;
      unbind();
      overflow.disconnect();
      document.fonts?.removeEventListener('loadingdone', refresh);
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
  const { body, headings, titleId, contentsId } = readingCopy(article);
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
      <h1 id={titleId}>{article.title}</h1>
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
          <ReadingContents
            headings={headings}
            embedded={embedded}
            id={contentsId}
          />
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
  const SectionTitle = standalone ? 'h2' : 'h3';
  const StageTitle = standalone ? 'h3' : 'h4';
  const CompetitionTitle = standalone ? 'h4' : 'h5';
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
            <figure className="ed-album">
              <div>
                {[
                  { id: 68, alt: '海面与远山' },
                  { id: 31, alt: '沿山崖延伸的栈道' },
                  { id: 8, alt: '夜里亮起的纸伞' },
                ].map(({ id, alt }) => (
                  <a
                    href={
                      '/workbench?project=intelligent-album-demo#photo-' + id
                    }
                    key={id}
                    aria-label={alt + '，查看照片分析'}
                  >
                    <img
                      src={'/art/album/preview/' + id + '-480.webp'}
                      srcSet={
                        id === 68
                          ? '/art/album/preview/68-480.webp 480w, /art/album/preview/68-1280.webp 1280w'
                          : undefined
                      }
                      sizes={
                        id === 68
                          ? '(max-width: 760px) 59vw, min(26vw,370px)'
                          : undefined
                      }
                      width="480"
                      height="360"
                      alt={alt}
                    />
                  </a>
                ))}
              </div>
              <figcaption>
                <span>镜头里的日常</span>
                <a href="/workbench?project=intelligent-album-demo#lab">
                  打开智能相册 <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </figcaption>
            </figure>
          )}
        </div>
      )}
      {['profile', 'education', 'graduate-log'].includes(section) && (
        <section>
          <SectionTitle className="profile-section-heading">
            学习经历
          </SectionTitle>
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
          <SectionTitle className="profile-section-heading">
            一起训练的日子
          </SectionTitle>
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
          <SectionTitle className="profile-section-heading">
            赛场上的记录
          </SectionTitle>
          <p className="profile-intro">
            这些是求学期间留下的几项成绩。比奖项多一点的细节，写在当时的笔记和比赛总结里。
          </p>
          {(['undergraduate', 'graduate'] as const).map((stage) => (
            <div className="award-group" key={stage}>
              <StageTitle className="award-group-title">
                {stage === 'undergraduate' ? '本科' : '研究生'}
              </StageTitle>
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
                      <CompetitionTitle>{a.competition}</CompetitionTitle>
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
      {!standalone && section === 'profile' && (
        <footer className="reading-footer">
          <IcpFilingLink />
        </footer>
      )}
    </div>
  );
}
