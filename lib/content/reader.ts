import type { Article } from './source';
import { readingFigures } from './reading-figures.ts';

// Old blog exports may include the page title or a hand-written contents
// list. Keep their fragment identifiers without changing the source file.
export function readingCopy(article: Article) {
  let body = article.html.trimStart();
  let headings = article.headings;
  const first = headings[0];
  let titleId: string | undefined;
  let contentsId: string | undefined;
  if (first?.title === article.title) {
    const opening = `<h${first.level} id="${first.id}">${first.title}</h${first.level}>`;
    if (body.startsWith(opening)) {
      titleId = first.id;
      body = body.slice(opening.length).trimStart();
      headings = headings.slice(1);
    }
  }
  if (article.slug === 'game-theory' && headings.length > 3) {
    const outline =
      /^<h2 id="目录">目录<\/h2>\s*(?:<p>[^<]*<\/p>\s*){4}(?=<h2 )/.exec(body);
    if (outline) {
      contentsId = headings[0].id;
      body = body.slice(outline[0].length);
      headings = headings.slice(1);
    }
  }

  // Source headings sometimes jump from h2 to h5. Derive the hierarchy
  // from the preceding sections, below the single page title.
  headings = headings.filter((h) => h.title.trim());
  const levels: number[] = [];
  const outline = headings.map((heading) => {
    while (levels.length && levels[levels.length - 1] >= heading.level)
      levels.pop();
    levels.push(heading.level);
    return { ...heading, level: Math.min(6, 1 + levels.length) };
  });
  const byId = new Map(outline.map(({ id, level }) => [id, level]));
  body = body.replace(
    /<h([1-6]) id="([^"]+)">([\s\S]*?)<\/h\1>/g,
    (markup: string, _level: string, id: string, html: string) => {
      if (!html.trim()) return '<span id="' + id + '"></span>';
      const level = byId.get(id);
      return level ? `<h${level} id="${id}">${html}</h${level}>` : markup;
    },
  );
  body = readingFigures(article.slug, body);
  body = readingBlocks(article, body);
  return { body, headings: outline, titleId, contentsId };
}

// Five explanations were exported *inside* the preceding example. Only
// separate the reviewed boundaries. Keep tables, ASCII art, and code intact.
const sampleEnd = new Map([
  ['cnblogs-13703164', '4'],
  ['cnblogs-13703037', '1\n0\n2'],
  ['cnblogs-13702448', '1\n3\n255'],
  ['cnblogs-13702387', '5 4 8 11 13 4 7 2 1\nnot complete'],
]);

function readingBlocks(article: Article, html: string) {
  const end = sampleEnd.get(article.slug);
  if (article.slug === 'cnblogs-13703037')
    html = html.replace(
      /<div id="(id\d+)" class="input-output-copier">Copy<\/div>/g,
      '<span id="$1"></span>',
    );
  return html.replace(
    /<pre\b[^>]*>([\s\S]*?)<\/pre>/g,
    (block: string, inner: string) => {
      if (end && inner.startsWith(end + '<br />')) {
        const prose = inner
          .slice(end.length)
          .replace(/^(?:<br \/>)+/, '')
          .replace('<br /></a>', '</a><br />')
          .replace(/([。；！？]|<\/a>)<br \/>/g, '$1</p><p>')
          .replaceAll('<br />', '');
        return '<pre>' + end + '</pre><p>' + prose + '</p>';
      }
      if (article.slug === 'cnblogs-13702448' && inner === '<br /><br />')
        return '';
      if (
        article.slug === 'cnblogs-13702387' &&
        inner.startsWith('<span>sscanf(')
      )
        return block
          .replace('<br />之后我们使用指针', '</span></pre><p>之后我们使用指针')
          .replace(/<\/span><\/pre>$/, '</p>');
      if (
        article.slug === 'knapsack-dp' &&
        /^<code>(?:有 N |金明今天)/.test(inner)
      )
        return '<div class="reading-problem">' + block + '</div>';

      const tagged = /^<code class="language-(cpp|c\+\+|c)">/i.exec(inner);
      const source =
        article.format === 'html' && !tagged
          ? inner.replace(/<[^>]+>/g, '')
          : '';
      if (!tagged && !/#include\s*&lt;|\bint \w/.test(source)) return block;
      const name = tagged
        ? tagged[1].toLowerCase() === 'c'
          ? 'C'
          : 'C++'
        : '代码片段';
      return (
        '<div class="reading-code"><div class="code-bar"><span>' +
        name +
        '</span><button type="button" aria-live="polite" data-copy-code="">复制代码</button></div>' +
        block +
        '</div>'
      );
    },
  );
}
