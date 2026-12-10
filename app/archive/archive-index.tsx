'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import type { ArticleSummary } from '@/lib/content/source';

const empty = { q: '', year: '', chapter: '', tag: '' };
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
    year: years.includes(initial.year) ? initial.year : '',
    tag: tags.includes(initial.tag) ? initial.tag : '',
    chapter: chapters.some((c) => c.id === initial.chapter)
      ? initial.chapter
      : '',
  }));
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const terms = normalize(filters.q).split(/\s+/).filter(Boolean);
  const visible = posts.filter((p) => {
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
    };
    setFilters(next);
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(next)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href)
      history.replaceState(history.state, '', url);
  }
  // A fast typist can start searching before React attaches its handlers.
  // Keep native form values and adopt any early edits once hydrated.
  useEffect(() => {
    if (form.current) readForm(form.current);
  }, []);
  const active = Object.values(filters).some(Boolean);
  return (
    <div className="ed-archive">
      <form
        ref={form}
        className="ed-filter"
        aria-label="查找文章"
        action="/archive"
        method="get"
        onChange={(e) => readForm(e.currentTarget)}
        onSubmit={(e) => {
          e.preventDefault();
          readForm(e.currentTarget);
        }}
      >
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
        <label>
          年份
          <select name="year" defaultValue={filters.year}>
            <option value="">全部年份</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label>
          标签
          <select name="tag" defaultValue={filters.tag}>
            <option value="">全部标签</option>
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          章节
          <select name="chapter" defaultValue={filters.chapter}>
            <option value="">全部章节</option>
            {chapters.map((c) => (
              <option value={c.id} key={c.id}>
                {c.title} · {c.subtitle}
              </option>
            ))}
          </select>
        </label>
        {active && (
          <button
            type="button"
            onClick={() => {
              if (!form.current || !input.current) return;
              input.current.value = '';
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
      </form>
      <section aria-label="文章列表" className="ed-results">
        <output>
          {active
            ? `找到 ${visible.length} 篇，共 ${posts.length} 篇`
            : `共 ${posts.length} 篇`}
        </output>
        {visible.length === 0 && (
          <p className="ed-empty">
            这里还没有符合条件的文章。换个关键词，或清除筛选试试。
          </p>
        )}
        {visible.map((post) => (
          <a className="ed-entry" key={post.id} href={`/posts/${post.slug}`}>
            <span className="ed-meta">
              <time>{post.date}</time>
              {post.status === 'draft' ? ' · 草稿' : ''} · {post.readingMinutes}{' '}
              分钟{post.tags.length > 0 && ' · ' + post.tags.join(' / ')}
            </span>
            <h2>{post.title}</h2>
            <p>{post.summary}</p>
            <ArrowUpRight size={19} aria-hidden="true" />
          </a>
        ))}
      </section>
    </div>
  );
}
