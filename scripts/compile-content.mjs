import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { articleImages } from './article-images.mjs';
import { restoreArticleMath } from './article-math.mjs';
export async function compileContent({
  preview = false,
  write = true,
  rootDir = process.cwd(),
} = {}) {
  const root = rootDir;
  const imported = JSON.parse(
    await fs.readFile(path.join(root, 'content/articles/cnblogs.json'), 'utf8'),
  );
  const drafts = [];
  for (const dir of ['content/posts', 'content/drafts']) {
    for (const file of await fs.readdir(path.join(root, dir)).catch(() => [])) {
      if (!file.endsWith('.md')) continue;
      const { data, content } = matter(
        await fs.readFile(path.join(root, dir, file), 'utf8'),
      );
      drafts.push({
        ...data,
        date: String(
          data.date instanceof Date
            ? data.date.toISOString().slice(0, 10)
            : data.date,
        ),
        html: await marked(content),
        format: 'markdown',
      });
    }
  }
  const all = [...imported, ...drafts];
  const seen = new Set(),
    slugs = new Set();
  for (const p of all) {
    if (
      !p.id ||
      !p.slug ||
      !p.title ||
      !p.date ||
      !p.chapter ||
      !p.status ||
      !p.summary ||
      !Array.isArray(p.tags)
    )
      throw new Error(`文章缺少必要字段: ${p.id || p.title}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || Number.isNaN(Date.parse(p.date)))
      throw new Error(`无效文章日期: ${p.id}`);
    if (
      !p.tags.every((t) => typeof t === 'string') ||
      typeof p.summary !== 'string' ||
      typeof p.html !== 'string'
    )
      throw new Error(`无效文章字段: ${p.id}`);
    if (seen.has(p.id) || slugs.has(p.slug))
      throw new Error(`重复内容 ID 或地址: ${p.id}`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug))
      throw new Error(`不合法的文章地址: ${p.slug}`);
    if (!['undergraduate', 'graduate', 'life'].includes(p.chapter))
      throw new Error(`未知章节: ${p.chapter}`);
    if (!['published', 'draft'].includes(p.status))
      throw new Error(`未知发布状态: ${p.status}`);
    seen.add(p.id);
    slugs.add(p.slug);
  }
  const links = new Map(
    all
      .filter((p) => p.status === 'published' || preview)
      .filter((p) => p.sourceURL)
      .map((p) => [p.sourceURL, `/posts/${p.slug}`]),
  );
  const posts = all
    .filter((p) => p.status === 'published' || preview)
    .map((p) => {
      const headings = [];
      let headingIndex = 0;
      const headingIds = new Set();
      const articleHref = (href) => {
        if (!href || href.startsWith('#') || !p.sourceURL) return href;
        try {
          const target = new URL(href, p.sourceURL),
            hash = target.hash;
          target.hash = '';
          const local =
            links.get(target.href) ||
            links.get(target.href.replace(/^http:/, 'https:'));
          // A link to the article's source should lead out of the archive.
          if (local === '/posts/' + p.slug && !hash) return target.href;
          return local ? local + hash : target.href + hash;
        } catch {
          return href;
        }
      };
      const expressions = [];
      const sanitized = sanitizeHtml(p.html, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat([
          'img',
          'h1',
          'h2',
          'h3',
          'h4',
          'h5',
          'h6',
          'del',
          'sup',
          'sub',
        ]),
        allowedAttributes: {
          '*': ['id', 'class'],
          a: ['href', 'target', 'rel'],
          img: ['src', 'alt', 'width', 'height', 'loading'],
          td: ['colspan', 'rowspan'],
          th: ['colspan', 'rowspan'],
        },
        allowedSchemes: ['http', 'https', 'mailto'],
        transformTags: {
          span: (tagName, attribs) => {
            if (attribs.class === 'MathJax' && attribs['data-mathml'])
              expressions.push(attribs['data-mathml']);
            return { tagName, attribs };
          },
          img: (tagName, attrs) => {
            const image = articleImages.get(attrs.src);
            if (!image) return { tagName, attribs: attrs };
            const alt =
              !attrs.alt || /^(image|[^/]+\.gif)$/i.test(attrs.alt)
                ? image.alt
                : attrs.alt;
            return { tagName, attribs: { ...attrs, ...image, alt } };
          },
          a: (tag, attrs) => ({
            tagName: 'a',
            attribs: {
              ...attrs,
              ...(attrs.href === undefined
                ? {}
                : { href: articleHref(attrs.href) }),
              rel: 'noopener noreferrer',
            },
          }),
        },
      }).replace(
        /<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/g,
        (_, level, attrs, title) => {
          const match = attrs.match(/\bid="([^"]*)"/);
          let id = match?.[1] || `section-${headingIndex++}`;
          while (headingIds.has(id)) id = `section-${headingIndex++}`;
          headingIds.add(id);
          headings.push({
            id,
            title: title.replace(/<[^>]+>/g, ''),
            level: Number(level),
          });
          return `<h${level}${match ? attrs.replace(/\bid="[^"]*"/, `id="${id}"`) : `${attrs} id="${id}"`}>${title}</h${level}>`;
        },
      );
      const html = restoreArticleMath(p.slug, sanitized, expressions);
      // The auto-generated excerpt stopped in the middle of a repeated variable.
      const summary =
        p.slug === 'cnblogs-13745096' &&
        p.summary.includes('nn piles of candies')
          ? 'BThero is a powerful magician. He has got n piles of candies, the i-th pile initially contains aᵢ candies.'
          : p.summary;
      return {
        ...p,
        summary,
        html,
        headings,
        readingMinutes: Math.max(
          1,
          Math.ceil(html.replace(/<[^>]+>/g, '').length / 600),
        ),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  const output = { preview, posts };
  if (write) {
    await fs.mkdir(path.join(root, 'lib/content'), { recursive: true });
    await fs.writeFile(
      path.join(root, 'lib/content/generated.json'),
      JSON.stringify(output),
    );
  }
  return output;
}
if (process.argv[1]?.endsWith('compile-content.mjs')) {
  const result = await compileContent({
    preview: process.env.CONTENT_PREVIEW === '1',
  });
  console.log(
    `内容检查通过：${result.posts.length} 篇，${result.preview ? '私有草稿预览' : '仅正式文章'}`,
  );
}
