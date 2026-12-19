/* oxlint-disable nextjs/no-html-link-for-pages -- Open the lab in a dedicated document. */
'use client';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  FlaskConical,
  Search,
  X,
} from 'lucide-react';
import { experiments } from '@/lib/studio/experiments';
import type { ArticleSummary } from '@/lib/content/source';

const interactive = new Set<string>(
  experiments.map((item) => item.article).filter(Boolean),
);
const empty = { q: '', year: '', chapter: '', tag: '', lab: '' };
type Filters = typeof empty;
const normalize = (text: string) => text.normalize('NFKC').toLowerCase();

export function ArchiveIndex({
  posts,
  chapters,
  initial,
}: {
  posts: ArticleSummary[];
  chapters: readonly { id: string; title: string; subtitle: string }[];
  initial: Filters;
}) {
  const years = [
    ...new Set(posts.map((p) => p.date.slice(0, 4)).filter(Boolean)),
  ]
    .sort()
    .reverse();
  const tags = [...new Set(posts.flatMap((p) => p.tags))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  );
  const [filters, setFilters] = useState<Filters>(() => ({
    q: initial.q,
    lab: initial.lab,
    year: years.includes(initial.year) ? initial.year : '',
    tag: tags.includes(initial.tag) ? initial.tag : '',
    chapter: posts.some((post) => post.chapter === initial.chapter)
      ? initial.chapter
      : '',
  }));
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const terms = normalize(filters.q).split(/\s+/).filter(Boolean);
  const visible = posts.filter((p) => {
    if (filters.lab && !interactive.has(p.slug)) return false;
    if (filters.chapter && p.chapter !== filters.chapter) return false;
    if (filters.year && !p.date.startsWith(filters.year)) return false;
    if (filters.tag && !p.tags.includes(filters.tag)) return false;
    const haystack = normalize(
      [p.title, p.summary, p.date, ...p.tags, ...(p.categories ?? [])].join(
        ' ',
      ),
    );
    return terms.every((term) => haystack.includes(term));
  });
  function readForm(element: HTMLFormElement) {
    const fields = new FormData(element);
    const value = (name: keyof Filters) => {
      const entry = fields.get(name);
      return typeof entry === 'string' ? entry : '';
    };
    const next = {
      q: value('q'),
      year: value('year'),
      chapter: value('chapter'),
      tag: value('tag'),
      lab: value('lab'),
    };
    setFilters(next);
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(next)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href && url.hash.startsWith('#year-'))
      url.hash = '';
    if (url.href !== location.href)
      history.replaceState(history.state, '', url);
  }
  // A fast typist can start searching before React attaches its handlers.
  // Keep native form values and adopt any early edits once hydrated.
  useEffect(() => {
    if (form.current) readForm(form.current);
  }, []);
  const active = Object.values(filters).some(Boolean);
  const groups = new Map<string, ArticleSummary[]>();
  for (const post of visible) {
    const year = post.date.slice(0, 4);
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)!.push(post);
  }
  return (
    <div className="ed-archive">
      <form
        ref={form}
        className="ed-filter"
        id="archive-search"
        aria-label="查找文章"
        action="/archive"
        method="get"
        onChange={(e) => readForm(e.currentTarget)}
        onSubmit={(e) => {
          e.preventDefault();
          readForm(e.currentTarget);
        }}
      >
        <header className="ed-title">
          <h1>文章与笔记</h1>
          <a href="/lab" className="quiet-link">
            算法实验室 <ArrowUpRight size={14} />
          </a>
        </header>
        <div className="ed-search">
          <button type="submit" aria-label="搜索文章">
            <Search size={18} aria-hidden="true" />
          </button>
          <input
            type="search"
            ref={input}
            aria-label="搜索标题、摘要或标签"
            placeholder="搜索标题、摘要或标签"
            name="q"
            defaultValue={filters.q}
          />
        </div>
        <div className="ed-selects">
          <label>
            <span className="sr-only">年份</span>
            <select name="year" defaultValue={filters.year}>
              <option value="">全部年份</option>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label>
            <span className="sr-only">标签</span>
            <select name="tag" defaultValue={filters.tag}>
              <option value="">全部标签</option>
              {tags.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label>
            <span className="sr-only">章节</span>
            <select name="chapter" defaultValue={filters.chapter}>
              <option value="">全部章节</option>
              {chapters.map((c) => (
                <option
                  value={c.id}
                  key={c.id}
                  disabled={!posts.some((post) => post.chapter === c.id)}
                >
                  {c.title} · {c.subtitle}
                </option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label className="ed-lab-only">
            <input
              type="checkbox"
              name="lab"
              value="1"
              defaultChecked={!!filters.lab}
            />
            <FlaskConical size={16} aria-hidden="true" />
            只看交互文章
          </label>
        </div>
        <div className="ed-tally">
          {active && (
            <button
              type="button"
              onClick={() => {
                if (!form.current || !input.current) return;
                input.current.value = '';
                const lab =
                  form.current.querySelector<HTMLInputElement>(
                    'input[name="lab"]',
                  );
                if (lab) lab.checked = false;
                for (const select of form.current.querySelectorAll('select'))
                  select.value = '';
                readForm(form.current);
                input.current?.focus();
              }}
            >
              <X size={15} />
              清除筛选
            </button>
          )}

          <output>
            {active
              ? `找到 ${visible.length} 篇，共 ${posts.length} 篇`
              : `共 ${posts.length} 篇`}
          </output>
        </div>
      </form>
      <section aria-label="文章列表" className="ed-results">
        {visible.length === 0 && (
          <p className="ed-empty">
            这里还没有符合条件的文章。换个关键词，或清除筛选试试。
          </p>
        )}
        {Array.from(groups, ([year, entries]) => (
          <section
            key={year}
            className="ed-year"
            id={'year-' + year}
            aria-label={year + ' 年'}
          >
            <div className="ed-year-head">
              <h2>
                {year}
                <small>{entries.length} 篇</small>
              </h2>
              <nav aria-label={year + ' 年文章导航'}>
                {Array.from(groups.keys())
                  .filter((other) => other !== year)
                  .map((other) => (
                    <a
                      key={other}
                      href={'#year-' + other}
                      aria-label={'跳至 ' + other + ' 年'}
                    >
                      {other}
                    </a>
                  ))}
                <a href="#archive-search" aria-label="回到筛选">
                  <ArrowUp size={16} aria-hidden="true" />
                </a>
              </nav>
            </div>
            <div>
              {entries.map((post) => (
                <a
                  className="ed-entry"
                  key={post.id}
                  href={`/posts/${post.slug}`}
                >
                  <time dateTime={post.date}>
                    <span className="sr-only">{year}.</span>
                    {post.date.slice(5).replace('-', '.')}
                  </time>
                  <div className="ed-excerpt">
                    <h3>
                      {post.title}
                      {interactive.has(post.slug) && (
                        <span className="ed-has-lab">
                          <FlaskConical aria-hidden="true" size={15} />
                          可交互
                        </span>
                      )}
                    </h3>
                    <p>{post.summary}</p>
                  </div>
                  <span className="ed-meta">
                    {post.status === 'draft' && <b>草稿</b>}
                    {post.tags.length > 0 && (
                      <span>{post.tags.join(' / ')}</span>
                    )}
                    {post.readingMinutes} 分钟
                  </span>
                  <ArrowUpRight size={19} aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        ))}
      </section>
    </div>
  );
}
