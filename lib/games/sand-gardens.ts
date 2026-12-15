import { mulberry32 } from './kit.ts';
import {
  createSand,
  setParticle,
  paint,
  EMPTY,
  WALL,
  PLANT,
  WATER,
  OIL,
  SAND,
  FIRE,
  type Element,
  type Sand,
} from './sand.ts';

export const SAND_W = 240,
  SAND_H = 160;

export const GARDENS = [
  {
    id: 'bay',
    title: '云间梯田',
    brush: SAND,
    task: '在拱桥上撒一捧沙。观察沙堆斜面，再试着让沙从两端落入水里。',
  },
  {
    id: 'hour',
    title: '山谷沙漏',
    brush: EMPTY,
    task: '瓶颈中央只留了一个小孔。用橡皮把它加宽，看沙丘怎么变。',
  },
  {
    id: 'spring',
    title: '泉水花园',
    brush: WATER,
    task: '向石台上的树根浇水。绿色从哪里开始蔓延？',
  },
  {
    id: 'cascade',
    title: '七层瀑布',
    brush: WATER,
    task: '在最上层添水，看水如何穿过每层石台，最后汇入两端的池中。',
  },
  {
    id: 'layers',
    title: '三色浮沉',
    brush: OIL,
    task: '三种材料摆反了。点继续，看看哪种能一直浮在最上面。',
  },
  {
    id: 'embers',
    title: '余烬之森',
    brush: WATER,
    task: '火从左边的树冠蔓延。暂停铺一条水带，看看能否保住右边的树。',
  },
] as const;
export type GardenId = (typeof GARDENS)[number]['id'];

export function copySand(s: Sand): Sand {
  return {
    ...s,
    cells: s.cells.slice(),
    life: s.life.slice(),
    moved: s.moved.slice(),
  };
}

/** Every visible structure in the foreground is ordinary editable matter.
 * Set dense pixels explicitly so a narrow ledge never has a random leak. */
export function growGarden(id: GardenId): Sand {
  const s = createSand(SAND_W, SAND_H);
  const rng = mulberry32(7);
  const dot = (x: number, y: number, e: Element = WALL) =>
    setParticle(s, Math.round(x), Math.round(y), e, rng);
  const disc = (x: number, y: number, r: number, e: Element) =>
    paint(s, Math.round(x), Math.round(y), r, e, rng, true);
  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    e: Element = WALL,
  ) => {
    for (let v = 0; v < h; v++)
      for (let u = 0; u < w; u++) dot(x + u, y + v, e);
  };
  const line = (
    x: number,
    y: number,
    toX: number,
    toY: number,
    rad = 1,
    e: Element = WALL,
  ) => {
    const len = Math.max(Math.abs(toX - x), Math.abs(toY - y), 1);
    for (let i = 0; i <= len; i++)
      disc(x + ((toX - x) * i) / len, y + ((toY - y) * i) / len, rad, e);
  };
  const tree = (x: number, y: number, h: number, r = Math.round(h * 0.29)) => {
    line(x, y, x, y - h * 0.72, 1, PLANT);
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3,
        radius = Math.round(r * (0.37 + 0.28 * rng()));
      disc(
        x + r * 0.57 * Math.cos(t),
        y - h * 0.78 + r * 0.45 * Math.sin(t),
        radius,
        PLANT,
      );
    }
    disc(x, y - h * 0.82, Math.max(1, r - 2), PLANT);
  };
  const ledge = (x: number, y: number, w: number) => {
    rect(x, y, w, 3);
    for (let i = 2; i < w - 1; i++) {
      const d = Math.round(
        Math.min(
          i * 0.69,
          (w - i) * 0.25,
          6 + rng() * 4 + 3 * Math.cos(i * 0.38),
        ),
      );
      rect(x + i, y + 3, 1, d);
    }
  };
  if (id === 'bay') {
    rect(0, 126, 240, 34, WATER);
    for (let x = 0; x < 240; x++) {
      const left = x <= 72,
        right = x >= 168;
      if (left || right) {
        const d = left ? x : 239 - x;
        const y =
          (left ? 69 : 92) +
          Math.floor(d / 17) * 7 +
          Math.round(2 * Math.sin(x * 0.19));
        rect(x, y, 1, 160 - y);
        if (d < 50 && rng() < 0.8) rect(x, y - 2, 1, 2, PLANT);
      } else {
        const y = 149 - Math.floor(4 * Math.sin(0.12 * x));
        rect(x, y, 1, 160 - y, SAND);
      }
    }
    // A stone arch with a clear waterway. The deck follows the curve.
    for (let x = 62; x <= 178; x++) {
      const depth = Math.abs(x - 120) / 58;
      const y = 82 + Math.round(18 * depth * depth);
      rect(x, y, 1, 5 + Math.round(23 * depth ** 6));
      if (x % 12 === 0) rect(x, y - 5, 2, 5);
    }
    for (const [x, y, h] of [
      [16, 72, 23],
      [38, 81, 39],
      [54, 91, 19],
      [218, 96, 33],
      [203, 105, 18],
      [231, 94, 17],
    ])
      tree(x, y, h);
    ledge(145, 47, 64);
    tree(190, 46, 19);
    tree(198, 46, 12);
    rect(149, 36, 2, 11);
    rect(178, 36, 2, 11);
    rect(151, 42, 27, 5, WATER);
    rect(151, 39, 27, 3, OIL);
    for (let x = 81; x < 110; x++)
      rect(
        x,
        9 + Math.floor(Math.abs(95 - x) * 0.74),
        1,
        16 - Math.floor(Math.abs(95 - x) * 0.74),
        SAND,
      );
  } else if (id === 'hour') {
    const half = (y: number) => Math.round(Math.abs(y - 78) * 0.96) + 2;
    for (let y = 16; y < 146; y++) {
      const dx = half(y);
      rect(118 - dx, y, 3, 1);
      rect(120 + dx, y, 3, 1);
      if (y >= 24 && y < 78) rect(121 - dx, y, dx * 2 - 1, 1, SAND);
    }
    rect(48, 12, 145, 4);
    rect(48, 145, 145, 4);
    for (const x of [50, 188]) rect(x, 16, 3, 129);
    for (const x of [8, 28, 211, 227]) {
      ledge(x - 6, 138, 17);
      tree(x, 137, 20 + Math.round(10 * rng()));
    }
  } else if (id === 'spring') {
    rect(0, 143, 240, 17, WATER);
    for (let i = 0; i < 4; i++) {
      const x = 10 + i * 57;
      const y = 54 + (i % 2) * 46;
      ledge(x, y, 46);
      rect(x, y - 11, 2, 11);
      rect(x + 44, y - 11, 2, 11);
      rect(x + 2, y - 6, 42, 6, WATER);
      tree(x + 21, y - 1, 29);
      tree(x + 31, y - 1, 16);
    }
    for (const x of [15, 208]) tree(x, 147, 18);
  } else if (id === 'cascade') {
    rect(0, 149, 240, 11, WATER);
    for (let n = 0; n < 7; n++) {
      const x = 16 + n * 13,
        y = 22 + n * 17;
      const w = 240 - 2 * x;
      rect(x, y, w, 3);
      for (const k of [x, x + w - 4]) rect(k, y + 3, 4, 3);
      if (n !== 6) {
        for (const k of [x - 7, x + w + 6]) {
          rect(k - 1, y - 4, 2, 10);
          line(k, y + 6, 120, y + 14, 1);
        }
      }
    }
    rect(85, 5, 70, 12, WATER);
    // Punched outlets increase with depth. Water drains through the centre.
    for (let n = 0; n < 6; n++)
      for (const side of [-1, 1]) {
        const x = 120 + side * (n % 2 === 0 ? 25 : 10);
        rect(x - 3, 22 + n * 17, 6, 19, EMPTY);
      }
  } else if (id === 'layers') {
    rect(56, 19, 4, 118);
    rect(180, 19, 4, 118);
    rect(56, 137, 128, 4);
    rect(60, 97, 120, 40, OIL);
    rect(60, 57, 120, 40, WATER);
    for (let x = 60; x < 180; x++)
      rect(x, 25 + Math.round(2 * Math.sin(x * 0.16)), 1, 24, SAND);
    ledge(42, 141, 156);
    for (const x of [21, 213]) {
      ledge(x - 14, 122, 32);
      tree(x, 122, 40);
    }
  } else {
    rect(0, 134, 240, 26, WATER);
    ledge(9, 111, 222);
    rect(11, 107, 218, 4, PLANT);
    for (let x = 15; x < 232; x += 17)
      tree(x, 107, 42 + Math.round(25 * rng()), 12);
    for (let x = 4; x < 24; x += 6) disc(x, 59, 6, FIRE);
  }
  return s;
}
