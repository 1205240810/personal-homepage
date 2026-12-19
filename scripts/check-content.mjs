import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { compileContent } from './compile-content.mjs';
import { articleImages } from './article-images.mjs';
await test('正式构建排除全部草稿，私有预览完整保留', async () => {
  const published = await compileContent({ write: false }),
    preview = await compileContent({ preview: true, write: false });
  assert.equal(published.preview, false);
  assert(published.posts.every((p) => p.status === 'published'));
  const draftIds = preview.posts
    .filter((p) => p.status === 'draft')
    .map((p) => p.id);
  assert.equal(preview.posts.length, published.posts.length + draftIds.length);
  for (const id of draftIds) assert(!JSON.stringify(published).includes(id));
  const originals = JSON.parse(
    await fs.readFile('content/articles/cnblogs.json', 'utf8'),
  );
  for (const old of originals) {
    const current = published.posts.find((p) => p.id === old.id);
    assert(current);
    assert.equal(current.date, old.date);
    const ids = [...current.html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, old.slug);
    if (old.slug === 'cnblogs-13703037' || old.slug === 'cnblogs-13745096') {
      const staircase = old.slug === 'cnblogs-13703037';
      assert.equal(current.html.match(/<math>/g)?.length, staircase ? 59 : 25);
      assert.equal(current.html.match(/<msub>/g)?.length, staircase ? 10 : 8);
      assert.equal(current.html.match(/<msup>/g)?.length, staircase ? 4 : 2);
      assert.doesNotMatch(
        current.html,
        /MJX_Assistive|MathJax-Element|data-mathml/,
      );
      assert.doesNotMatch(current.summary, /nn piles/);
      if (staircase) {
        assert.ok(current.html.includes('<msup><mn>10</mn><mn>18</mn></msup>'));
        assert.match(
          current.html,
          /<math><mi>n<\/mi><\/math><\/span>\s+stairs/,
        );
      } else {
        assert.ok(current.html.includes('<msub><mi>a</mi><mn>1</mn></msub>'));
        assert.match(current.html, /<math><mi>i<\/mi><\/math><\/span>-th pile/);
        assert.match(
          current.html,
          /<msup><mn>10<\/mn><mn>4<\/mn><\/msup><\/math>\./,
        );
      }
    }
    if (old.slug === 'cnblogs-14136622') {
      assert.doesNotMatch(current.html, /katex-mathml/);
      assert.ok(current.html.includes('<p>\\[Ans=\\sum_'));
      assert.ok(
        current.html.includes(
          '<p><img src="/content-assets/cnblogs/888a506af82b0bb7.png"',
        ),
      );
    }
    for (const match of current.html.matchAll(/<img [^>]+>/g)) {
      const [tag] = match;
      const src = tag.match(/\bsrc="([^"]+)"/)?.[1];
      if (!articleImages.has(src)) continue;
      const { width, height, alt } = articleImages.get(src);
      assert.ok(
        tag.includes('width="' + width + '"') &&
          tag.includes('height="' + height + '"'),
        src,
      );
      assert.ok(tag.includes('alt="' + alt + '"'), src);
    }
    for (const match of current.html.matchAll(
      /<a href="([^"]+)"[^>]*>查看博客园原文/g,
    ))
      assert.equal(match[1], current.sourceURL);
    assert.equal(current.sourceURL, old.sourceURL);
    assert.deepEqual(current.tags, old.tags);
    for (const tag of ['pre', 'table', 'img'])
      assert.equal(
        (current.html.match(new RegExp(`<${tag}\\b`, 'g')) || []).length,
        (old.html.match(new RegExp(`<${tag}\\b`, 'g')) || []).length,
      );
  }
});
await test('新 Markdown 自动进入栏目，重复 ID 被拒绝，正文剔除脚本', async () => {
  const rootDir = await fs.mkdtemp(
    path.join(os.tmpdir(), 'mecha-content-check-'),
  );
  try {
    await fs.mkdir(path.join(rootDir, 'content/articles'), { recursive: true });
    await fs.mkdir(path.join(rootDir, 'content/posts'), { recursive: true });
    await fs.mkdir(path.join(rootDir, 'content/drafts'), { recursive: true });
    await fs.writeFile(
      path.join(rootDir, 'content/articles/cnblogs.json'),
      '[]',
    );
    const fixture =
      '---\nid: fixture-article\nslug: fixture-article\ntitle: 测试文章\ndate: 2026-09-07\nchapter: life\nstatus: published\ntags: [测试]\nsummary: 测试内容自动收录。\n---\n## 新的章节\n正文。<script>alert(1)</script>\n';
    await fs.writeFile(path.join(rootDir, 'content/posts/new.md'), fixture);
    await fs.writeFile(
      path.join(rootDir, 'content/drafts/private.md'),
      fixture
        .replaceAll('fixture-article', 'fixture-draft')
        .replace('status: published', 'status: draft'),
    );
    const result = await compileContent({ rootDir, write: false });
    const preview = await compileContent({
      rootDir,
      preview: true,
      write: false,
    });
    assert.equal(result.posts.length, 1);
    assert(!JSON.stringify(result).includes('fixture-draft'));
    assert(preview.posts.some((post) => post.id === 'fixture-draft'));
    assert.equal(result.posts[0].chapter, 'life');
    assert(!result.posts[0].html.includes('<script'));
    assert.equal(result.posts[0].headings.length, 1);
    await fs.writeFile(
      path.join(rootDir, 'content/posts/duplicate.md'),
      fixture,
    );
    await assert.rejects(compileContent({ rootDir, write: false }), /重复/);
  } finally {
    await fs.rm(rootDir, { recursive: true, force: true });
  }
});
