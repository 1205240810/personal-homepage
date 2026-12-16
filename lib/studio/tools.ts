export const toolGroups = [
  {
    name: '图像',
    items: [
      {
        id: 'image',
        name: '图片处理',
        info: '裁剪、压缩、转格式，提取画面配色。',
      },
    ],
  },
  {
    name: '开发',
    items: [
      {
        id: 'json',
        name: 'JSON 格式化',
        info: '校验、排版和压缩，保留原始数字和键的顺序。',
      },
      {
        id: 'regex',
        name: '正则测试',
        info: '用浏览器的 JavaScript 正则表达式匹配文本。',
      },
      {
        id: 'timestamp',
        name: '时间戳',
        info: '在 Unix 秒、毫秒和本地日期之间转换。',
      },
    ],
  },
  {
    name: '网络',
    items: [
      {
        id: 'subnet',
        name: '子网计算',
        info: '根据 IPv4 地址与前缀长度查看地址范围。',
      },
      {
        id: 'topology',
        name: '拓扑画板',
        info: '摆放设备，连接节点，导出矢量图。',
      },
    ],
  },
  {
    name: '数学',
    items: [
      {
        id: 'graph',
        name: '函数绘图',
        info: '输入关于 x 的表达式，比较两条曲线。',
      },
      {
        id: 'matrix',
        name: '矩阵运算',
        info: '计算矩阵和、差、乘积、转置、行列式与逆矩阵。',
      },
      {
        id: 'radix',
        name: '进制转换',
        info: '任意 2 至 36 进制之间的整数换算。',
      },
    ],
  },
  {
    name: '文本',
    items: [
      {
        id: 'markdown',
        name: 'Markdown 预览',
        info: '边写边看排版。外部图片和内嵌 HTML 只显示为文字。',
      },
      {
        id: 'diff',
        name: '文本对比',
        info: '逐行比较两版内容，定位插入和删除。',
      },
    ],
  },
] as const;
export type ToolId = (typeof toolGroups)[number]['items'][number]['id'];
export const tools = toolGroups.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.name })),
);
export const getTool = (id?: string | null) =>
  tools.find((item) => item.id === id) ?? tools[0];

export function formatJson(input: string, indent: number) {
  JSON.parse(input);
  let string = false,
    escape = false,
    level = 0,
    output = '',
    previous = '';
  const newline = () => (indent ? '\n' + ' '.repeat(level * indent) : '');
  for (const char of input) {
    if (string) {
      output += char;
      if (!escape && char === '"') string = false;
      escape = !escape && char === '\\';
      continue;
    }
    if (/\s/.test(char)) continue;
    if (char === '}' || char === ']') {
      level--;
      if (previous !== '{' && previous !== '[') output += newline();
      output += char;
    } else {
      if (previous === '{' || previous === '[' || previous === ',')
        output += newline();
      if (char === '"') string = true;
      if (char === '[' || char === '{') {
        level++;
        if (level > 160) throw new Error('嵌套层数超过 160 层。');
      }
      output += char === ':' && indent ? ': ' : char;
    }
    previous = char;
    if (output.length > 4000000) throw new Error('输出太长，请缩小输入范围。');
  }
  return output;
}
export function localDate(date: Date) {
  const two = (n: number) => String(n).padStart(2, '0');
  return (
    [
      String(date.getFullYear()).padStart(4, '0'),
      two(date.getMonth() + 1),
      two(date.getDate()),
    ].join('-') +
    'T' +
    [two(date.getHours()), two(date.getMinutes()), two(date.getSeconds())].join(
      ':',
    ) +
    '.' +
    String(date.getMilliseconds()).padStart(3, '0')
  );
}
export function parseTimestamp(raw: string, unit: 's' | 'ms') {
  const pattern = unit === 's' ? /^-?\d+(?:\.\d{1,3})?$/ : /^-?\d+$/;
  if (!pattern.test(raw.trim())) return null;
  const date = new Date(
      unit === 's' ? Math.round(Number(raw) * 1000) : Number(raw),
    ),
    y = date.getFullYear();
  return Number.isFinite(date.getTime()) && y > 0 && y < 10000 ? date : null;
}
export function baseConvert(input: string, from: number, to: number) {
  if (
    !Number.isInteger(from) ||
    from < 2 ||
    from > 36 ||
    !Number.isInteger(to) ||
    to < 2 ||
    to > 36
  )
    throw new Error('进制需在 2 至 36 之间。');
  let raw = input.trim().toLowerCase();
  const sign = raw.startsWith('-') ? -1 : 1;
  raw = raw.replace(/^[+-]/, '');
  if (!raw || raw.length > 4096) throw new Error('请输入 1 至 4096 位的整数。');
  let n = BigInt(0);
  for (const c of raw) {
    const digit = '0123456789abcdefghijklmnopqrstuvwxyz'.indexOf(c);
    if (digit < 0 || digit >= from)
      throw new Error('「' + c + '」不是 ' + from + ' 进制的有效数字。');
    n = n * BigInt(from) + BigInt(digit);
  }
  return (BigInt(sign) * n).toString(to).toUpperCase();
}
export function subnet(ip: string, prefix: number) {
  const parts = ip.trim().split('.');
  if (
    parts.length !== 4 ||
    parts.some((s) => !/^(0|[1-9]\d{0,2})$/.test(s) || +s > 255)
  )
    throw new Error('请填写四段十进制 IPv4 地址，每段 0 到 255，无前导零。');
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32)
    throw new Error('前缀长度应为 0 到 32。');
  const value = parts.reduce((s, v) => s * 256 + Number(v), 0);
  const total = 2 ** (32 - prefix),
    network = Math.floor(value / total) * total,
    end = network + total - 1;
  const dotted = (n: number) =>
    [24, 16, 8, 0].map((k) => (n >>> k) & 255).join('.');
  const skip = prefix < 31 ? 1 : 0;
  return {
    network: dotted(network),
    mask: dotted(2 ** 32 - total),
    wildcard: dotted(total - 1),
    broadcast: prefix < 31 ? dotted(end) : null,
    first: dotted(network + skip),
    last: dotted(end - skip),
    total,
    usable: total - 2 * skip,
    binary: parts.map((n) => (+n).toString(2).padStart(8, '0')).join(''),
  };
}

type Edit = {
  type: 'same' | 'add' | 'remove';
  line: string;
  left?: number;
  right?: number;
};
export function diffLines(old: string, next: string) {
  const a = old === '' ? [] : old.split(/\r?\n/),
    b = next === '' ? [] : next.split(/\r?\n/);
  if (a.length > 2000 || b.length > 2000)
    throw new Error('每侧最多对比 2000 行。');
  const table = Array.from(
    { length: a.length + 1 },
    () => new Uint16Array(b.length + 1),
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] =
        a[i] === b[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  let i = 0,
    j = 0;
  const lines: Edit[] = [];
  while (i < a.length || j < b.length) {
    if (a[i] === b[j])
      lines.push({ type: 'same', line: a[i], left: ++i, right: ++j });
    else if (
      j >= b.length ||
      (i < a.length && table[i + 1][j] >= table[i][j + 1])
    )
      lines.push({ type: 'remove', line: a[i], left: ++i });
    else lines.push({ type: 'add', line: b[j], right: ++j });
  }
  return lines;
}
