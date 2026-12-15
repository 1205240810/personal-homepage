import {
  FLOOR,
  wallCol,
  placeScore,
  lineAccepts,
  floorPenalty,
  type Color,
  type Board,
} from './glaze.ts';

export type Batch = { color: Color; count: number; first?: boolean };

// The racks fill in order from top to bottom. Pending placements from higher
// shelves count towards later ones. The bag and the other board are irrelevant.
export function layOut(b: Board, batch: Batch, row: number) {
  const { color, count, first } = batch;
  if (row !== -1 && (row < 0 || row >= 5 || !lineAccepts(b, row, color)))
    return null;
  const wall = b.wall.map((line) => line.slice());
  const spare = row === -1 ? 0 : row + 1 - b.lines[row].n;
  const put = Math.min(count, spare);
  const broken = count - put;
  const nFloor = b.floor.length + Number(!!first) + broken;
  const penalty = floorPenalty(nFloor);
  const extra = penalty - floorPenalty(b.floor.length);
  const gains: { row: number; col: number; points: number }[] = [];
  const lines = b.lines.map((line, r) => {
    const n = line.n + (row === r ? put : 0);
    const c = r === row ? color : line.color;
    if (n === r + 1 && c !== null) {
      const col = wallCol(r, c);
      wall[r][col] = true;
      gains.push({ row: r, col, points: placeScore(wall, r, col) });
      return { color: null, n: 0 };
    }
    return { color: c, n };
  });
  const sum = gains.reduce((t, item) => t + item.points, 0);
  const score = Math.max(0, b.score + sum + penalty);
  return {
    put,
    broken,
    missing: spare - put,
    penalty,
    extra,
    capped: nFloor >= FLOOR.length,
    gains,
    delta: score - b.score,
    board: { lines, wall, score, floor: [] } satisfies Board,
  };
}

type Study = Batch & {
  name: string;
  score: number;
  wall: number[];
  lines: number[];
  target: number;
};
// Extracted from legal last turns, all with empty floors and no endgame
// bonuses. Five-bit wall masks run left to right. Rack code = 10 * colour
// index + tile count. A zero rack is empty. Only the target is stored.
export const KILN: Study[] = [
  {
    name: '初窑',
    count: 1,
    color: 1,
    lines: [0, 41, 0, 12, 24],
    wall: [0, 0, 0, 0, 0],
    score: 0,
    target: 1,
  },
  {
    name: '成双',
    count: 2,
    color: 2,
    lines: [0, 0, 42, 32, 13],
    wall: [0, 0, 0, 0, 0],
    score: 0,
    target: 1,
  },
  {
    name: '三叠',
    count: 3,
    color: 1,
    lines: [1, 11, 0, 0, 24],
    wall: [0, 0, 0, 0, 0],
    score: 0,
    target: 2,
  },
  {
    name: '连枝',
    count: 1,
    color: 3,
    lines: [0, 1, 0, 33, 24],
    wall: [25, 0, 2, 24, 4],
    score: 1,
    target: 2,
  },
  {
    name: '接龙',
    count: 1,
    color: 0,
    lines: [0, 0, 1, 1, 23],
    wall: [14, 26, 16, 1, 17],
    score: 12,
    target: 4,
  },
  {
    name: '双扣',
    count: 1,
    color: 0,
    lines: [11, 1, 32, 23, 4],
    wall: [4, 0, 0, 4, 0],
    score: 1,
    target: 4,
  },
  {
    name: '满架',
    count: 2,
    color: 2,
    lines: [0, 2, 2, 32, 23],
    wall: [1, 8, 8, 0, 0],
    score: 3,
    target: 2,
  },
  {
    name: '梅花',
    count: 2,
    color: 1,
    lines: [0, 0, 22, 13, 43],
    wall: [12, 25, 0, 5, 16],
    score: 0,
    target: 5,
  },
  {
    name: '取舍',
    count: 2,
    color: 2,
    lines: [0, 41, 2, 33, 0],
    wall: [2, 4, 0, 1, 4],
    score: 3,
    target: 3,
  },
  {
    name: '错彩',
    count: 3,
    color: 2,
    lines: [0, 32, 0, 0, 15],
    wall: [21, 13, 10, 16, 18],
    score: 6,
    target: 14,
  },
  {
    name: '窑变',
    count: 4,
    color: 3,
    lines: [0, 0, 42, 4, 0],
    wall: [5, 10, 16, 2, 8],
    score: 2,
    target: 4,
  },
  {
    name: '织锦',
    count: 1,
    color: 3,
    lines: [41, 31, 43, 33, 13],
    wall: [12, 6, 4, 1, 0],
    score: 0,
    target: 12,
  },
];
export function kilnBoard(study: Study): Board {
  return {
    score: study.score,
    floor: [],
    wall: study.wall.map((mask) =>
      Array.from({ length: 5 }, (_, c) => !!(mask & (1 << c))),
    ),
    lines: study.lines.map((code) => ({
      n: code % 10,
      color: code ? (Math.floor(code / 10) as Color) : null,
    })),
  };
}

export function readKiln(value: unknown): string[] | null {
  return Array.isArray(value)
    ? [...new Set(value.filter((x) => KILN.some((item) => x === item.name)))]
    : null;
}
