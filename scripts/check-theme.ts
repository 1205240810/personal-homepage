import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  normalizeTheme,
  THEME_BOOT_SCRIPT,
  THEME_STORAGE_KEY,
} from '../lib/theme.ts';

const boot = (stored: string | null, throws = false) => {
  const attrs: Record<string, string> = {};
  const root = {
    style: { colorScheme: '' },
    getAttribute: (k: string) => attrs[k],
    setAttribute: (k: string, v: string) => (attrs[k] = v),
  };
  vm.runInNewContext(THEME_BOOT_SCRIPT, {
    document: { documentElement: root, addEventListener() {} },
    window: { addEventListener() {} },
    localStorage: {
      getItem: (k: string) => {
        if (throws) throw new Error('blocked');
        return k === THEME_STORAGE_KEY ? stored : null;
      },
    },
  });
  return { theme: attrs['data-theme'], scheme: root.style.colorScheme };
};

void test('首屏脚本：读取保存的主题，未知值和存储被禁用时回退默认', () => {
  assert.deepEqual(boot('tech'), { theme: 'tech', scheme: 'dark' });
  assert.deepEqual(boot(null), { theme: 'default', scheme: '' });
  assert.deepEqual(boot('neon<script>'), { theme: 'default', scheme: '' });
  assert.deepEqual(boot('tech', true), { theme: 'default', scheme: '' });
  assert.equal(normalizeTheme('tech'), 'tech');
  assert.equal(normalizeTheme(42), 'default');
});

void test('根布局在 <head> 内同步注入首屏脚本，并只对 <html> 抑制水合差异', () => {
  const layout = readFileSync('app/layout.tsx', 'utf8');
  assert.match(layout, /<html lang="zh-CN" suppressHydrationWarning>/);
  assert.match(
    layout,
    /<head>\s*<script dangerouslySetInnerHTML=\{\{ __html: THEME_BOOT_SCRIPT \}\}/,
  );
  assert.ok(
    layout.indexOf('theme-tech.generated.css') <
      layout.indexOf("'./theme-tech.css'"),
    '手写主题规则要排在生成规则之后',
  );
});

void test('所有站点导航都提供主题切换', () => {
  for (const file of [
    'components/home/arrival.tsx',
    'components/home/workbench.tsx',
    'components/games/game-room.tsx',
    'components/games/standalone-game-room.tsx',
    'components/games/blackjack/blackjack-room.tsx',
    'components/world/world-shell.tsx',
    'app/archive/page.tsx',
    'app/about/page.tsx',
    'app/projects/page.tsx',
    'app/vault/page.tsx',
    'app/posts/[slug]/page.tsx',
  ])
    assert.ok(
      /<(ThemeSwitcher|SiteHeader)\b/.test(readFileSync(file, 'utf8')),
      file,
    );
  assert.ok(
    readFileSync('components/site/site-header.tsx', 'utf8').includes(
      '<ThemeSwitcher',
    ),
  );
});

void test('工作台、阅读页、游戏室与移植游戏共用同一个站点页眉', () => {
  for (const file of [
    'components/home/workbench.tsx',
    'components/games/game-room.tsx',
    'components/games/standalone-game-room.tsx',
    'components/games/blackjack/blackjack-room.tsx',
    'app/archive/page.tsx',
    'app/about/page.tsx',
    'app/projects/page.tsx',
    'app/posts/[slug]/page.tsx',
  ])
    assert.match(readFileSync(file, 'utf8'), /<SiteHeader\b/, file);
});

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

void test('黑色主题的文字色在所有底色上满足 WCAG AA（≥ 4.5:1）', () => {
  const css = readFileSync('app/theme-tech.css', 'utf8');
  const token = (name: string) => {
    const m = new RegExp(`--tech-${name}:\\s*(#[0-9a-f]{6})`).exec(css);
    assert.ok(m, name);
    return m[1];
  };
  for (const text of ['ink', 'muted', 'faint', 'accent', 'accent-2', 'warn'])
    for (const bg of ['bg', 'surface', 'surface-2', 'soft'])
      assert.ok(
        contrast(token(text), token(bg)) >= 4.5,
        `${text} on ${bg}: ${contrast(token(text), token(bg)).toFixed(2)}`,
      );
});

void test('白色主题的文字和链接在各层底色上均保持足够对比度', () => {
  const css = readFileSync('app/tokens.css', 'utf8');
  const token = (name: string) => {
    const match = new RegExp('--' + name + ':\\s*(#[0-9a-f]{6});').exec(css);
    assert.ok(match, name);
    return match[1];
  };
  for (const fg of ['ink', 'ink-soft', 'ink-faint', 'accent'])
    for (const bg of ['paper', 'surface', 'surface-sunk'])
      assert.ok(contrast(token(fg), token(bg)) >= 4.5, fg + ' on ' + bg);
});

void test('切换主题不触发自动播放动画', () => {
  assert.doesNotMatch(
    readFileSync('app/theme-tech.css', 'utf8'),
    /animation(?:-name)?:/,
  );
  assert.doesNotMatch(
    readFileSync('app/theme-tech.generated.css', 'utf8'),
    /animation:/,
  );
});

void test('主题按钮在客户端脚本加载前可用，忽略其他按钮和已取消的点击', () => {
  let theme = '',
    stored = '',
    changes = 0;
  let click: (event: {
    defaultPrevented: boolean;
    target: { closest: () => boolean };
  }) => void = () => assert.fail('missing click handler');
  const root = {
    style: { colorScheme: '' },
    setAttribute: (_key: string, value: string) => {
      theme = value;
    },
    getAttribute: () => theme,
  };
  vm.runInNewContext(THEME_BOOT_SCRIPT, {
    document: {
      documentElement: root,
      addEventListener: (type: string, fn: typeof click) => {
        if (type === 'click') click = fn;
      },
    },
    localStorage: {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    },
    window: {
      addEventListener() {},
      dispatchEvent: () => {
        changes++;
      },
    },
    Event,
  });
  const target = { closest: () => true };
  click({ defaultPrevented: false, target: { closest: () => false } });
  assert.equal(theme, 'default');
  click({ defaultPrevented: false, target });
  click({ defaultPrevented: true, target });
  assert.deepEqual(
    [theme, stored, root.style.colorScheme, changes],
    ['tech', 'tech', 'dark', 1],
  );
  click({ defaultPrevented: false, target });
  assert.deepEqual([theme, stored, changes], ['default', 'default', 2]);
});
