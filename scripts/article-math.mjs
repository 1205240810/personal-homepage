import sanitizeHtml from 'sanitize-html';

// The export concatenated visual glyphs, assistive text, and the rest of
// each sentence. Rebuild just the 84 reviewed inline expressions from the
// archived MathML. Never publish its original attributes or unknown tags.
const counts = new Map([
  ['cnblogs-13703037', 59],
  ['cnblogs-13745096', 25],
]);

const math =
  /<span class="MathJax_Preview"><span id="MathJax-Element-\d+-Frame" class="MathJax">([^\n]*?)<span class="MJX_Assistive_MathML">([^<]*)/g;
const text = (source) => source.replace(/<[^>]*>/g, '');

function inlineMath(slug, html, sources) {
  const count = counts.get(slug);
  if (!count || sources.length !== count) return html;
  let i = 0;
  let valid = true;
  const result = html
    .split('\n')
    .map((line) => {
      if (!line.includes('MathJax-Element-')) return line;
      if (
        line.includes('<pre') ||
        line.split('<span').length !== line.split('</span>').length
      )
        return line;
      return (
        line
          .replace(math, (original, visual, tail) => {
            const source = sources[i++];
            if (!source) return original;
            const markup = sanitizeHtml(source, {
              allowedTags: ['math', 'mi', 'mo', 'mn', 'msub', 'msup'],
              allowedAttributes: {},
            });
            const expression = text(markup);
            const prefix = text(visual);
            if (
              !/^<math>.*<\/math>$/.test(markup) ||
              !expression ||
              !expression.startsWith(prefix)
            ) {
              valid = false;
              return original;
            }
            // A complete formula may be repeated, split across spans, or present
            // only once. The very last power of ten also has a plain-text "10e4".
            const duplicate =
              slug === 'cnblogs-13745096' &&
              i === 25 &&
              expression === '104' &&
              tail.startsWith('10e4.')
                ? '10e4'
                : tail.startsWith(expression)
                  ? expression
                  : expression.slice(prefix.length);
            if (!tail.startsWith(duplicate)) valid = false;
            return markup + tail.slice(duplicate.length);
          })
          .replace(/<\/?span\b[^>]*>/g, '')
          .replace('such that<math>', 'such that <math>')
          // Keep parentheses and punctuation with their inline expression.
          .replace(
            /\(?<math>.*?<\/math>[.,;)]*/g,
            '<span class="inline-equation">$&</span>',
          )
      );
    })
    .join('\n');
  return valid && i === count ? result : html;
}

export function restoreArticleMath(slug, html, sources) {
  if (!html.includes('MathJax-') && !html.includes('__mceDel')) return html;
  // Only the first TinyMCE edit marker can be a fragment target.
  let marker = false;
  html = html.replace(/<em id="__mceDel">/g, (tag) => {
    if (marker) return '<em>';
    marker = true;
    return tag;
  });
  if (slug !== 'cnblogs-14136622') return inlineMath(slug, html, sources);
  // KaTeX clips its accessible text layer. These two exports have no
  // matching visual layer. Keep the real image and the original formula.
  return html.replace(
    /<span class="katex-display"><span class="katex"><span class="katex-mathml">([^\n]*)<\/span><\/span><\/span><\/p>/g,
    (line, content) => {
      const image = content.match(
        /<img src="\/content-assets\/cnblogs\/888a506af82b0bb7\.png"[^>]+>/,
      );
      if (image) return image[0] + '</p>';
      const formula = content.match(
        /^(Ans=[^<]+)<\/span><span class="katex-html"><br \/>$/,
      );
      return formula ? '\\[' + formula[1] + '\\]</p>' : line;
    },
  );
}
