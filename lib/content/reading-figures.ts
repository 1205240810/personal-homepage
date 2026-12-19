// Only the display copy of these three imported posts has missing assets.
// Use fixed, labelled examples so no untrusted source image URL is reinserted.
function equation(label: string, tex: string) {
  return (
    '<span class="reading-figure"><span class="reading-legend">补绘 · ' +
    label +
    '</span>\\[' +
    tex +
    '\\]</span>'
  );
}

const tex = String.raw;
const matrixFigures = new Map([
  [
    '20210407064317526',
    equation(
      '矩阵乘法',
      tex`\begin{gathered} A_{m\times k}B_{k\times n}=C_{m\times n}\\ c_{ij}=\sum_{r=1}^{k}a_{ir}b_{rj}\end{gathered}`,
    ),
  ],
  [
    '20210408063359984',
    equation(
      '斐波那契数列的递推',
      tex`\binom{F_n}{F_{n-1}}=\underbrace{\begin{pmatrix}1&1\\1&0\end{pmatrix}}_{B}\binom{F_{n-1}}{F_{n-2}}`,
    ),
  ],
  [
    '20210408070043460',
    equation(
      '逐次更新的四个例子',
      tex`\begin{aligned}1&\mapsto 1\\ n&\mapsto n+1\\ n^2&\mapsto n^2+2n+1\\ n^3&\mapsto n^3+3n^2+3n+1\end{aligned}`,
    ),
  ],
  [
    '20210408070644120',
    equation(
      '示例 · 带常数项',
      tex`\binom{a_{n+1}}{1}=\begin{pmatrix}p&q\\0&1\end{pmatrix}\binom{a_n}{1}`,
    ),
  ],
  [
    '2021040807065546',
    equation(
      '示例 · 累加平方数',
      tex`\begin{pmatrix}a_{n+1}\\(n+1)^2\\n+1\\1\end{pmatrix}=\begin{pmatrix}1&1&2&1\\0&1&2&1\\0&0&1&1\\0&0&0&1\end{pmatrix}\begin{pmatrix}a_n\\n^2\\n\\1\end{pmatrix}`,
    ),
  ],
  [
    '20210408070706205',
    equation(
      '示例 · 等比数列的前缀和',
      tex`\begin{gathered}a_{n+1}=p a_n,\quad S_n=\sum_{k=1}^n a_k\\ \binom{a_{n+1}}{S_{n+1}}=\begin{pmatrix}p&0\\p&1\end{pmatrix}\binom{a_n}{S_n}\end{gathered}`,
    ),
  ],
]);

function countingTable() {
  const players = [1, 2, 3, 4, 3, 2];
  const head = players
    .map((player) => '<th scope="col">' + player + ' 号</th>')
    .join('');
  const rows = Array.from({ length: 6 }, (_, i) => {
    const cells = players.map((player, j) => {
      const n = i * players.length + j + 1;
      if (n % 7 && !String(n).includes('7')) return '<td>' + n + '</td>';
      const label =
        n +
        '<span aria-hidden="true"> ×</span><span class="sr-only"> 拍手</span>';
      return (
        '<td>' +
        (player === 3 ? '<strong>' + label + '</strong>' : label) +
        '</td>'
      );
    });
    return '<tr>' + cells.join('') + '</tr>';
  });
  return (
    '<table class="counting-example"><caption class="reading-legend">按题意补绘 · 从左到右逐行读，× 表示拍手</caption><thead><tr>' +
    head +
    '</tr></thead><tbody>' +
    rows.join('') +
    '</tbody></table>'
  );
}

const missing =
  /<figure class="missing-source-image"><figcaption>[^<]*<a [^>]+>[^<]*<\/a><\/figcaption><\/figure>/g;
const malformed =
  /!\[在这里插入图片描述\]\(\s*<a href="https:\/\/img-blog\.csdnimg\.cn\/(\d+)\.png\?x-oss-process=image\/watermark"[^>]*>[^<]+<\/a>\s*,type_[^)<\n]*?(?:<\/?mark>)?,size_16,color_FFFFFF,t_70\)(?:<br \/>)?/g;

export function readingFigures(slug: string, body: string): string {
  let replacements: string[];
  switch (slug) {
    case 'cnblogs-14877238':
      replacements = [countingTable()];
      break;
    case 'cnblogs-14665308':
      replacements = [
        equation('有限数列', tex`G(x)=a_0+a_1x+\cdots+a_nx^n`),
        equation('普通生成函数', tex`G(x)=\sum_{k=0}^{\infty}a_k x^k`),
        equation(
          '整数划分 · 取次数为 n 的项的系数',
          tex`P_n(x)=\prod_{k=1}^n\frac{1}{1-x^k}`,
        ),
        equation(
          '平方数面值的硬币',
          tex`G(x)=\prod_{k=1}^{17}\frac{1}{1-x^{k^2}}`,
        ),
      ];
      break;
    case 'cnblogs-14630466':
      body = body.replace(
        malformed,
        (raw: string, id: string) => matrixFigures.get(id) ?? raw,
      );
      replacements = [
        equation(
          '从初始状态求第 n 项',
          tex`\binom{F_n}{F_{n-1}}=B^{n-1}\binom{1}{0},\quad n\geq 1`,
        ),
      ];
      break;
    default:
      return body;
  }
  // Leave the source notices intact if a later import changes their count.
  if (body.match(missing)?.length !== replacements.length) return body;
  let next = 0;
  return body.replace(missing, () => replacements[next++]);
}
