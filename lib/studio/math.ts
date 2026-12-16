type Scalar = (x: number) => number;
const functions: Record<string, Scalar> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  abs: Math.abs,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  ceil: Math.ceil,
  floor: Math.floor,
  round: Math.round,
};
// A deliberately small expression grammar. No JS source or dynamic evaluation.
export function expression(source: string): Scalar {
  if (source.length > 220) throw new Error('表达式请控制在 220 字以内。');
  const tokens =
    source
      .toLowerCase()
      .replace(/π/g, 'pi')
      .replace(/\*\*/g, '^')
      .match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/g) ?? [];
  let cursor = 0;
  const peek = () => tokens[cursor];
  const pop = () => tokens[cursor++];
  function bracket() {
    if (pop() !== '(') throw new Error('函数名后需要左括号。');
    const inner = sum();
    if (pop() !== ')') throw new Error('缺少右括号。');
    return inner;
  }
  function atom(): Scalar {
    if (peek() === '(') return bracket();
    const term = pop();
    if (term === 'x') return (x) => x;
    if (term === 'pi' || term === 'e')
      return () => (term === 'pi' ? Math.PI : Math.E);
    if (Object.hasOwn(functions, term)) {
      const arg = bracket();
      return (x) => functions[term](arg(x));
    }
    if (Number.isFinite(Number(term))) return () => Number(term);
    throw new Error(term ? '无法识别「' + term + '」。' : '表达式不完整。');
  }
  function unary(): Scalar {
    if (peek() === '-' || peek() === '+') {
      const sign = pop() === '-' ? -1 : 1,
        inner = unary();
      return (x) => sign * inner(x);
    }
    const value = atom();
    if (peek() !== '^') return value;
    pop();
    const exponent = unary();
    return (x) => value(x) ** exponent(x);
  }
  function product(): Scalar {
    let result = unary();
    while (
      peek() === '*' ||
      peek() === '/' ||
      peek() === '(' ||
      /^[a-z]+$/.test(peek() ?? '')
    ) {
      const op = peek() === '*' || peek() === '/' ? pop() : '*',
        left = result,
        right = unary();
      result = (x) => (op === '*' ? left(x) * right(x) : left(x) / right(x));
    }
    return result;
  }
  function sum(): Scalar {
    let result = product();
    while (peek() === '+' || peek() === '-') {
      const op = pop(),
        left = result,
        right = product();
      result = (x) => (op === '+' ? left(x) + right(x) : left(x) - right(x));
    }
    return result;
  }
  const evaluate = sum();
  if (peek()) throw new Error('多余的符号「' + peek() + '」。');
  return evaluate;
}
export type Matrix = number[][];
export function parseMatrix(text: string) {
  const rows = text
    .trim()
    .split(/\n|;|；/)
    .map((row) =>
      row
        .trim()
        .split(/[\s,，]+/)
        .map((x) => {
          if (!x || !Number.isFinite(+x))
            throw new Error('请用空格分开数字，每行长度要相同。');
          return Number(x);
        }),
    );
  if (rows[0].length > 10 || rows.length > 10)
    throw new Error('最大支持 10 × 10 矩阵。');
  if (rows.some((row) => row.length !== rows[0].length))
    throw new Error('矩阵的每行长度要相同。');
  return rows;
}
export const prettyNumber = (n: number) =>
  Number.isFinite(n) ? String(Number(n.toPrecision(11))) : '—';
export const operations = [
  'A × B',
  'A + B',
  'A − B',
  'A 转置',
  'A 的行列式',
  'A 的逆',
] as const;
export type Operation = (typeof operations)[number];
export function calculateMatrix(a: Matrix, b: Matrix, op: Operation): Matrix {
  const m = a.length,
    n = a[0].length;
  switch (op) {
    case 'A × B':
      if (n !== b.length) throw new Error('A 的列数必须等于 B 的行数。');
      return a.map((row) =>
        b[0].map((_, j) => row.reduce((sum, v, k) => sum + v * b[k][j], 0)),
      );
    case 'A + B':
    case 'A − B':
      if (m !== b.length || n !== b[0].length)
        throw new Error('两个矩阵的行数、列数都要相同。');
      return a.map((row, i) =>
        row.map((v, j) => (op === 'A + B' ? v + b[i][j] : v - b[i][j])),
      );
    case 'A 转置':
      return a[0].map((_, j) => a.map((row) => row[j]));
  }
  if (n !== m) throw new Error('请输入方阵。');
  const work = a.map((row, i) => [
    ...row,
    ...row.map((_, j) => (i === j ? 1 : 0)),
  ]);
  let determinant = 1;
  for (let k = 0; k < n; k++) {
    let pivot = k;
    for (let i = k + 1; i < n; i++)
      if (Math.abs(work[i][k]) > Math.abs(work[pivot][k])) pivot = i;
    if (work[pivot][k] === 0) {
      if (op === 'A 的行列式') return [[0]];
      throw new Error('矩阵不可逆。');
    }
    if (k !== pivot) {
      [work[k], work[pivot]] = [work[pivot], work[k]];
      determinant *= -1;
    }
    const divisor = work[k][k];
    determinant *= divisor;
    work[k] = work[k].map((v) => v / divisor);
    for (let i = 0; i < n; i++)
      if (i !== k) {
        const factor = work[i][k];
        work[i] = work[i].map((v, j) => v - factor * work[k][j]);
      }
  }
  return op === 'A 的行列式'
    ? [[determinant]]
    : work.map((row) => row.slice(n));
}
