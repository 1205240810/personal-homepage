import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { searchItems, type SearchItem } from '../lib/site-search.ts';
import { readingCopy } from '../lib/content/reader.ts';
import type { Article } from '../lib/content/source.ts';
import {
  anneal,
  bridges,
  connectBridges,
  createStops,
  gear,
  greedyPack,
  gridSearch,
  islands,
  lengthOf,
  nimMove,
  packTotal,
  seeded,
  solvePack,
  tree,
  xorSum,
} from '../lib/studio/algorithms.ts';
import { experiments, findExperiment } from '../lib/studio/experiments.ts';
import {
  baseConvert,
  diffLines,
  formatJson,
  parseTimestamp,
  subnet,
  tools,
  getTool,
} from '../lib/studio/tools.ts';
import {
  calculateMatrix,
  expression,
  parseMatrix,
} from '../lib/studio/math.ts';
import { cropBox, swatches } from '../lib/studio/image.ts';
import {
  chapterAt,
  startingQuality,
  filmById,
  films,
  screenings,
  isVideo,
  timecode,
} from '../lib/studio/films.ts';
import { rollBuild, standard, validBuild } from '../lib/studio/forge.ts';
import { gomokuReview, mazeReview } from '../lib/games/review.ts';
import { newGame, play, isForbidden, resign } from '../lib/games/gomoku.ts';
import { generateMaze, solve } from '../lib/games/maze.ts';

void test('全站搜索区分单机与联机，支持组合关键词和全角字母', () => {
  const items: SearchItem[] = [
    { kind: '联机', title: '围棋对战', href: '/games/go/online' },
    { kind: '游戏', title: '围棋', href: '/games/go' },
    { kind: '作品', title: 'OSPF 网络实验', href: '/workbench' },
    {
      kind: '影像',
      title: '世末歌者 · 回应版',
      href: '/videos',
      keywords: '黑胶 红伞',
    },
    {
      kind: '文章',
      title: '博弈论',
      href: '/posts/game-theory',
      keywords: 'SG 函数',
    },
  ];
  assert.equal(searchItems(items, '围棋')[0].kind, '游戏');
  assert.deepEqual(searchItems(items, '围棋 联机'), [items[0]]);
  assert.deepEqual(searchItems(items, 'ｏｓｐｆ'), [items[2]]);
  assert.deepEqual(searchItems(items, '世末歌者回应版'), [items[3]]);
  assert.deepEqual(searchItems(items, '黑胶'), [items[3]]);
  assert.deepEqual(searchItems(items, 'SG 函数'), [items[4]]);
  assert.deepEqual(searchItems(items, '围棋 文章'), []);
  assert.deepEqual(searchItems(items, ' '), items);
});

void test('阅读副本保留旧文锚点和代码，补绘仅用于已核对的旧文', () => {
  const { posts } = JSON.parse(
    readFileSync('lib/content/generated.json', 'utf8'),
  ) as { posts: Article[] };
  const copy = (slug: string) => {
    const source = posts.find((p) => p.slug === slug);
    assert.ok(source, slug);
    const body = source.html;
    const result = readingCopy(source);
    assert.equal(source.html, body);
    assert.deepEqual(
      result.body.match(/<pre\b[\s\S]*?<\/pre>/g),
      body.match(/<pre\b[\s\S]*?<\/pre>/g),
    );
    for (const h of result.headings) {
      assert.ok(h.title.trim());
      assert.ok(result.body.includes('id="' + h.id + '"'));
    }
    return result;
  };
  const sample = (slug: string) => {
    const source = posts.find((p) => p.slug === slug);
    assert.ok(source);
    const { body, titleId } = readingCopy(source);
    const text = (value: string) =>
      value
        .replace(/<[^>]+>/g, '')
        .replaceAll('Copy', '')
        .replace(/\s+/g, '');
    const plain = body.replace(/<div class="code-bar">[\s\S]*?<\/div>/g, '');
    assert.equal(
      text((titleId ? source.title : '') + plain),
      text(source.html),
    );
    return body;
  };
  assert.match(sample('cnblogs-13702448'), /255<\/pre><p>翻译来源于/);
  assert.match(sample('cnblogs-13702387'), /<\/pre><p>之后我们使用指针/);
  assert.match(sample('cnblogs-13703164'), /<pre>4<\/pre><p>题意/);
  assert.doesNotMatch(sample('cnblogs-13703037'), /input-output-copier/);
  assert.equal(
    sample('knapsack-dp').match(/class="reading-problem"/g)?.length,
    7,
  );
  const game = copy('game-theory');
  assert.ok(game.titleId);
  assert.equal(game.contentsId, '目录');
  assert.doesNotMatch(game.body, /<h1\b/);
  assert.match(copy('cnblogs-14861205').body, /<span id="_"><\/span>/);
  const matrix = copy('cnblogs-14630466');
  assert.doesNotMatch(
    matrix.body,
    /t_70\)|missing-source-image|!\[在这里插入图片描述/,
  );
  assert.equal(matrix.body.match(/class="reading-figure"/g)?.length, 7);
  assert.match(matrix.body, /data-copy-code/);
  assert.equal(
    copy('cnblogs-14665308').body.match(/class="reading-figure"/g)?.length,
    4,
  );
  const table = copy('cnblogs-14877238').body;
  assert.match(table, /class="counting-example"/);
  assert.deepEqual(
    [...table.matchAll(/<td><strong>(\d+)<span/g)].map((m) => +m[1]),
    [17, 21, 27, 35],
  );
});

void test('paths for the five interactive essays, public video metadata, and all toolbox entries', () => {
  const articles = JSON.parse(
    readFileSync('content/articles/cnblogs.json', 'utf8'),
  ) as { slug: string }[];
  assert.equal(experiments.length, 5);
  for (const item of experiments) {
    assert.equal(findExperiment(item.id), item);
    if (item.article)
      assert.ok(articles.some((row) => row.slug === item.article));
  }
  assert.equal(findExperiment('constructor').id, 'pack');
  assert.equal(tools.length, 11);
  for (const item of tools) assert.equal(getTool(item.id), item);
  assert.equal(getTool('__proto__').id, 'image');
  assert.equal(films.length, new Set(films.map((f) => f.id)).size);
  assert.equal(filmById('missing'), films[0]);
  assert.equal(filmById(), films.at(-1));
  assert.deepEqual(screenings, [...films].reverse());
  assert.deepEqual(
    films.slice(0, 3).map((film) => film.id),
    ['bare-hands', 'last-singer', 'world-execute'],
  );
  for (const film of films) {
    assert.match(film.id, /^[a-z0-9-]+$/);
    assert.doesNotMatch(film.id, /^local-/);
    assert.equal(filmById(film.id), film);
    assert.ok(film.title && film.category && film.duration > 0 && film.fps > 0);
    for (const url of [film.src, film.lowSrc, film.economySrc]) {
      if (url)
        assert.match(url, /^\/media\/films\/[a-z0-9-]+-[a-f0-9]{10}\.mp4$/);
    }
    const streams = [film.src, film.lowSrc, film.economySrc].filter(Boolean);
    assert.equal(new Set(streams).size, streams.length);
    assert.equal(film.waveform.length, 192);
    assert.ok(
      film.waveform.every((v) => Number.isInteger(v) && v >= 0 && v <= 100),
    );
    assert.equal(film.chapters[0].at, 0);
    let previous = -1;
    for (const chapter of film.chapters) {
      assert.ok(
        chapter.title && chapter.at > previous && chapter.at < film.duration,
      );
      assert.equal(chapterAt(film, chapter.at), chapter);
      if (previous >= 0)
        assert.equal(chapterAt(film, chapter.at - 0.01).at, previous);
      previous = chapter.at;
    }
    for (const asset of [
      film.art,
      film.poster,
      film.thumbnail,
      film.ticketCode,
      ...film.chapters.map((c) => c.image),
    ]) {
      if (!asset) continue;
      assert.match(asset, /^\/art\/studio\/films\/[a-z0-9-]+\.(webp|svg|jpg)$/);
      assert.ok(readFileSync('public' + asset).length > 0);
    }
    for (const asset of [
      film.previewArt,
      ...film.chapters.map((c) => c.still),
    ]) {
      if (!asset) continue;
      assert.match(asset, /^\/art\/folio\/[a-z0-9-]+\.webp$/);
      assert.ok(readFileSync('public' + asset).length > 0);
    }
    if (film.captions) {
      assert.equal(film.captions, '/captions/' + film.id + '.zh.vtt');
      const track = readFileSync('content' + film.captions, 'utf8');
      assert.match(track, /^WEBVTT\n\n/);
      const timestamp = (text: string) => {
        const [h, m, s] = text.split(':').map(Number);
        return h * 3600 + m * 60 + s;
      };
      let lastStart = -1;
      const cues = track.trim().split(/\n\n+/).slice(1);
      assert.ok(cues.length);
      for (const cue of cues) {
        const [range, ...lines] = cue.split('\n');
        const [start, end] = range.split(' --> ').map(timestamp);
        assert.ok(
          start >= 0 &&
            start >= lastStart &&
            start < end &&
            end <= film.duration,
        );
        assert.ok(lines.join('').trim());
        lastStart = start;
      }
    }
  }
  assert.equal(timecode(0), '');
  assert.equal(timecode(59.98), '00:59');
  assert.equal(timecode(3601), '1:00:01');
  assert.equal(isVideo({ name: '夏日.MOV', type: '' }), true);
  assert.equal(isVideo({ name: 'my-video.txt', type: 'text/plain' }), false);
});
void test('initial playback quality adapts to the connection and the versions actually available', () => {
  const film = films.find((f) => f.economySrc && f.lowSrc);
  assert.ok(film);
  assert.equal(startingQuality(film, false, { saveData: true }), 'ECO');
  assert.equal(startingQuality(film, false, { downlink: 1.25 }), 'ECO');
  assert.equal(
    startingQuality(film, false, { effectiveType: 'slow-2g' }),
    'ECO',
  );
  assert.equal(startingQuality(film, true, { downlink: 20 }), 'SD');
  assert.equal(startingQuality(film, false, { downlink: 5 }), 'SD');
  assert.equal(startingQuality(film, false, { downlink: 10 }), 'HD');
  assert.equal(
    startingQuality({ ...film, economySrc: undefined }, true, {
      downlink: 0.8,
    }),
    'SD',
  );
  assert.equal(
    startingQuality(
      { ...film, economySrc: undefined, lowSrc: undefined },
      true,
      { downlink: 0.8 },
    ),
    'HD',
  );
});
void test('knapsack table matches all 64 subsets at every supported capacity', () => {
  for (let cap = 6; cap <= 14; cap++) {
    const best = solvePack(cap);
    let reference = 0;
    for (let bits = 0; bits < 2 ** gear.length; bits++) {
      const choice = gear.flatMap((_, i) => (bits & (1 << i) ? [i] : []));
      const { mass, score } = packTotal(choice);
      if (mass <= cap) reference = Math.max(reference, score);
    }
    assert.equal(best.score, reference);
    assert.ok(packTotal(best.ids).mass <= cap);
    assert.equal(new Set(best.ids).size, best.ids.length);
  }
  assert.equal(packTotal(greedyPack(10)).score, 45);
  assert.equal(solvePack(10).score, 47);
  assert.equal(solvePack(11).score, 54);
});
void test('A* and Dijkstra agree, stay in bounds and account for terrain even on unreachable grids', () => {
  const rand = seeded(8);
  for (let i = 0; i < 180; i++) {
    const w = 8,
      grid = Array.from({ length: w * 7 }, () =>
        rand() < 0.3 ? 0 : rand() < 0.3 ? 4 : 1,
      );
    const a = Math.floor(rand() * grid.length),
      b = Math.floor(rand() * grid.length);
    grid[a] = grid[b] = 1;
    const path = gridSearch(grid, w, a, b, true),
      other = gridSearch(grid, w, a, b, false);
    assert.equal(path.cost, other.cost);
    if (path.path.length) {
      assert.equal(path.path[0], a);
      assert.equal(path.path.at(-1), b);
      let sum = 0;
      for (const [j, p] of path.path.slice(1).entries()) {
        const q = path.path[j];
        assert.ok(grid[p] > 0);
        sum += grid[p];
        assert.equal(
          Math.abs((q % w) - (p % w)) +
            Math.abs(Math.floor(q / w) - Math.floor(p / w)),
          1,
        );
      }
      assert.equal(path.cost, sum);
    } else assert.equal(path.cost, Infinity);
  }
});
void test('bridge budget is globally minimal, cycles still cost money', () => {
  let min = Infinity;
  for (let mask = 1; mask < 1 << bridges.length; mask++) {
    const ids = bridges.flatMap((_, j) => (mask & (1 << j) ? [j] : []));
    if (ids.length !== islands.length - 1) continue;
    const result = connectBridges(ids);
    if (result.count === 1) min = Math.min(min, result.cost);
  }
  assert.equal(tree.used, min);
  assert.equal(tree.count, 1);
  const all = connectBridges(bridges.map((_, i) => i));
  assert.ok(all.cost > min);
  assert.equal(all.rejected.length, bridges.length - islands.length + 1);
});
void test('Nim returns a legal move with zero xor whenever winning play is possible', () => {
  for (let x = 0; x < 9; x++)
    for (let y = 0; y < 9; y++)
      for (let z = 0; z < 9; z++) {
        const stacks = [x, y, z],
          { heap, take } = nimMove(stacks);
        if (x + y + z === 0) {
          assert.equal(heap, -1);
          continue;
        }
        assert.ok(take > 0 && take <= stacks[heap]);
        const before = xorSum(stacks);
        stacks[heap] -= take;
        assert.equal(xorSum(stacks) === 0, before !== 0);
      }
});
void test('annealing holds the depot fixed, best length never increases, zero heat rejects longer tours', () => {
  for (const seed of [8, 41, 128, 223]) {
    const stops = createStops(seed);
    assert.equal(stops.length, 16);
    for (const temperature of [0, 120, 300]) {
      const run = anneal(stops, temperature, seed, 400);
      for (let i = 1; i < run.length; i++) {
        const row = run[i];
        assert.equal(row.order[0], 0);
        assert.equal(new Set(row.order).size, stops.length);
        assert.equal(row.minimum, lengthOf(stops, row.best));
        assert.ok(row.minimum <= run[i - 1].minimum);
        if (!temperature) assert.equal(row.detours, 0);
      }
    }
  }
});
void test('JSON layout preserves long decimals, escapes, duplicate keys and object order', () => {
  const input = String.raw`{"id":123456789012345678901,"z":"abc\\\"q,[]","p":{},"q":[true,null],"z":2.00e-1}`;
  const pretty = formatJson(input, 2);
  assert.equal(formatJson(pretty, 0), input);
  assert.deepEqual(JSON.parse(pretty), JSON.parse(input));
  assert.throws(() => formatJson('{"open":', 2));
  assert.throws(() => formatJson('['.repeat(161) + '0' + ']'.repeat(161), 2));
});
void test('CIDR edges and integer/date conversions', () => {
  assert.equal(subnet('255.255.255.255', 0).total, 4294967296);
  assert.equal(subnet('192.168.0.65', 26).network, '192.168.0.64');
  assert.equal(subnet('192.168.0.65', 26).broadcast, '192.168.0.127');
  assert.equal(subnet('192.168.0.65', 26).usable, 62);
  assert.equal(subnet('10.0.0.8', 31).usable, 2);
  assert.equal(subnet('10.0.0.8', 31).broadcast, null);
  assert.equal(subnet('10.0.0.8', 32).first, '10.0.0.8');
  assert.equal(subnet('10.0.0.8', 32).usable, 1);
  for (const addr of ['200.256.1.8', ' 123 ', '192.168.00.0', '1.2.3.4.5'])
    assert.throws(() => subnet(addr, 20));
  assert.equal(baseConvert('FFFFFFFFFFFFFFFF', 16, 10), '18446744073709551615');
  assert.equal(baseConvert('-ff', 16, 2), '-11111111');
  assert.throws(() => baseConvert('123', 2, 10));
  assert.equal(
    parseTimestamp('0', 's')?.toISOString(),
    '1970-01-01T00:00:00.000Z',
  );
  assert.equal(parseTimestamp('-1', 's')?.getTime(), -1000);
  assert.equal(parseTimestamp('1.9', 'ms'), null);
  assert.equal(parseTimestamp('1.001', 's')?.getTime(), 1001);
  assert.equal(parseTimestamp('-0.001', 's')?.getTime(), -1);
  assert.equal(parseTimestamp('1.0001', 's'), null);
  for (const ms of [0, -1234567890123, 1797531330123, 1001, -1234]) {
    assert.equal(parseTimestamp(String(ms / 1000), 's')?.getTime(), ms);
  }
});
void test('math precedence, functions, invalid input and partial pivoting', () => {
  assert.equal(expression('-2^2')(0), -4);
  assert.equal(expression('2^3^2')(1), 512);
  assert.equal(expression('2x+3(x+1)-sqrt(4)')(4), 21);
  assert.equal(expression('sin(π/2)')(0), 1);
  for (const value of [
    'x()',
    'x ^',
    'window.location',
    'constructor(x)',
    'sqrt(-1',
    'x+1;',
  ])
    assert.throws(() => expression(value));
  const a = parseMatrix('0, 2; 1, 4');
  assert.deepEqual(calculateMatrix(a, [], 'A 的行列式'), [[-2]]);
  const inverse = calculateMatrix(a, [], 'A 的逆');
  assert.deepEqual(calculateMatrix(a, inverse, 'A × B'), [
    [1, 0],
    [0, 1],
  ]);
  assert.throws(() =>
    calculateMatrix(
      [
        [1, 2],
        [2, 4],
      ],
      [],
      'A 的逆',
    ),
  );
  assert.throws(() => calculateMatrix([[1, 2]], [[1]], 'A × B'));
  assert.throws(() => parseMatrix('1 2;3'));
});
void test('line edits round-trip and preserve final newlines', () => {
  for (const [x, y] of [
    ['one\ntwo', 'two\nthree'],
    ['a\n', 'a'],
    ['', 'b'],
    ['x', ''],
    ['b\nb', 'b\nc\nb'],
  ]) {
    const delta = diffLines(x, y);
    assert.equal(
      delta
        .filter((s) => s.type !== 'add')
        .map((s) => s.line)
        .join('\n'),
      x,
    );
    assert.equal(
      delta
        .filter((s) => s.type !== 'remove')
        .map((s) => s.line)
        .join('\n'),
      y,
    );
  }
  assert.throws(() => diffLines('\n'.repeat(2001), ''));
});
void test('thumbnail colors ignore transparent pixels, crop remains inside odd dimensions', () => {
  assert.deepEqual(
    swatches(new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 0])),
    ['#FF0000'],
  );
  for (const ratio of [0, 1, 4 / 3, 9 / 16])
    for (const zoom of [1, 1.31, 4])
      for (const xy of [0, 52, 100]) {
        const box = cropBox(101, 203, ratio, zoom, xy, xy);
        assert.ok(
          box.x >= 0 &&
            box.y >= 0 &&
            box.x + box.width <= 101 &&
            box.y + box.height <= 203,
        );
      }
});
void test('valid build specifications survive storage and invalid module references are refused', () => {
  for (let i = 0; i < 100; i++) assert.ok(validBuild(rollBuild()));
  assert.ok(validBuild(standard));
  for (const bad of [
    null,
    [],
    { ...standard, head: -1 },
    { ...standard, palette: 100 },
    { ...standard, serial: 'X&' },
    { ...standard, arms: 0.1 },
  ])
    assert.ok(!validBuild(bad));
});
void test('review uses actual maze movement including backtracking, and legal pre-move scores', () => {
  const { maze } = generateMaze('backtracker', 'small', 20261013),
    route = solve(maze, 0, 99);
  const result = mazeReview(maze, [0, route[1], ...route]);
  assert.equal(result.firstDetour, 2);
  assert.equal(result.revisits, 2);
  assert.deepEqual(result.shortest, route);
  let game = newGame(true);
  const history = [110, 95, 111, 96, 112, 97, 113, 98, 114];
  for (const move of history) game = play(game, move);
  const initial = JSON.stringify(game);
  const at = gomokuReview(game, 8)!;
  assert.equal(at.actual, 98);
  assert.equal(at.after.moves.length, 8);
  assert.ok(at.score! < at.top[0].score);
  assert.ok([109, 114].includes(at.top[0].cell));
  const final = gomokuReview(game, 9)!;
  assert.equal(final.after.winner, 1);
  assert.equal(JSON.stringify(game), initial);
  const start = play(newGame(true), 112);
  assert.equal(gomokuReview(start, 1), null);
  const surrendered = resign(start, 2);
  assert.equal(gomokuReview(surrendered, 1)?.actual, 112);
  for (const c of gomokuReview(surrendered, 1)!.top)
    assert.ok(!isForbidden(newGame(true), c.cell));
});
