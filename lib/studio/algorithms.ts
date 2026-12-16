// Each trace can be played forwards or scrubbed without mutating the puzzle.
export const gear = [
  { name: '地形雷达', mass: 6, score: 30 },
  { name: '全景相机', mass: 5, score: 24 },
  { name: '测风仪', mass: 5, score: 23 },
  { name: '岩石采样器', mass: 3, score: 12 },
  { name: '温度计', mass: 2, score: 7 },
  { name: '录音笔', mass: 1, score: 3 },
];
export const packTotal = (ids: number[]) =>
  ids.reduce(
    (out, id) => ({
      mass: out.mass + gear[id].mass,
      score: out.score + gear[id].score,
    }),
    { score: 0, mass: 0 },
  );
export function greedyPack(limit: number) {
  const ids: number[] = [];
  for (const { id, rate } of gear
    .map(({ mass, score }, id) => ({ id, rate: score / mass }))
    .sort((a, b) => b.rate - a.rate)) {
    if (rate > 0 && gear[id].mass <= limit) {
      ids.push(id);
      limit -= gear[id].mass;
    }
  }
  return ids;
}
export function packTable(limit: number, start = 0) {
  const rows = [
    Array.from({ length: limit + 1 }, () => ({
      ids: [] as number[],
      score: 0,
    })),
  ];
  for (let i = start; i < gear.length; i++) {
    const last = rows[rows.length - 1],
      item = gear[i];
    rows.push(
      last.map((skip, mass) => {
        const rest = last[mass - item.mass];
        if (!rest || skip.score >= rest.score + item.score) return skip;
        return { ids: [...rest.ids, i], score: rest.score + item.score };
      }),
    );
  }
  return rows;
}
export const solvePack = (limit: number, start = 0) =>
  packTable(limit, start).at(-1)![limit];
export function gridSearch(
  grid: number[],
  width: number,
  start: number,
  end: number,
  astar: boolean,
) {
  const dist = grid.map(() => Infinity),
    from = grid.map(() => -1),
    closed = new Set<number>(),
    queue = new Set([start]),
    steps: number[] = [];
  const priority = (p: number) =>
    dist[p] +
    (astar
      ? Math.abs((p % width) - (end % width)) +
        Math.abs(Math.floor(p / width) - Math.floor(end / width))
      : 0);
  dist[start] = 0;
  while (queue.size) {
    let p = -1;
    for (const q of queue)
      if (
        p < 0 ||
        priority(q) < priority(p) ||
        (priority(q) === priority(p) && dist[q] > dist[p])
      )
        p = q;
    queue.delete(p);
    closed.add(p);
    steps.push(p);
    if (p === end) break;
    for (const q of [
      p - width,
      p + width,
      ...(p % width > 0 ? [p - 1] : []),
      ...(p % width < width - 1 ? [p + 1] : []),
    ]) {
      if (!grid[q] || closed.has(q) || dist[q] <= dist[p] + grid[q]) continue;
      dist[q] = dist[p] + grid[q];
      from[q] = p;
      queue.add(q);
    }
  }
  const path: number[] = [];
  if (Number.isFinite(dist[end]))
    for (let p = end; p >= 0; p = from[p]) path.push(p);
  return { path: path.reverse(), steps, cost: dist[end] };
}

export type Bridge = [number, number, number];
export const islands = [
  [73, 117],
  [252, 70],
  [450, 112],
  [192, 210],
  [380, 249],
  [94, 330],
  [302, 364],
  [520, 344],
];
export const bridges: Bridge[] = [
  [0, 1, 6],
  [0, 3, 4],
  [0, 5, 9],
  [1, 2, 8],
  [1, 3, 5],
  [1, 4, 6],
  [2, 4, 3],
  [2, 7, 7],
  [3, 4, 7],
  [3, 5, 2],
  [3, 6, 9],
  [4, 6, 4],
  [4, 7, 5],
  [5, 6, 6],
  [6, 7, 8],
];
export function connectBridges(ids: number[]) {
  const groups = islands.map((_, id) => id),
    accepted: number[] = [],
    rejected: number[] = [];
  let cost = 0,
    used = 0;
  for (const id of ids) {
    const [a, b, weight] = bridges[id],
      left = groups[a],
      right = groups[b];
    cost += weight;
    if (left === right) {
      rejected.push(id);
      continue;
    }
    for (let j = 0; j < groups.length; j++)
      if (groups[j] === right) groups[j] = left;
    accepted.push(id);
    used += weight;
  }
  return {
    groups,
    accepted,
    rejected,
    cost,
    used,
    count: new Set(groups).size,
  };
}
export const kruskalOrder = bridges
  .map((_, id) => id)
  .sort((a, b) => bridges[a][2] - bridges[b][2]);
export const tree = connectBridges(kruskalOrder);
export const xorSum = (heaps: number[]) => heaps.reduce((v, n) => v ^ n, 0);
export function nimMove(heaps: number[]) {
  const xor = xorSum(heaps);
  const target = heaps.findIndex((n) => (n ^ xor) < n);
  return target === -1
    ? { heap: heaps.findIndex((n) => n > 0), take: 1 }
    : { heap: target, take: heaps[target] - (heaps[target] ^ xor) };
}

export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export type Point = { x: number; y: number };
export function createStops(seed: number) {
  const rand = seeded(seed),
    list: Point[] = [];
  for (let i = 0; i < 600 && list.length < 16; i++) {
    const p = {
      x: Math.round(36 + rand() * 528),
      y: Math.round(36 + rand() * 318),
    };
    if (list.every((v) => Math.hypot(p.x - v.x, p.y - v.y) > 62)) list.push(p);
  }
  return list;
}
export function lengthOf(stops: Point[], order: number[]) {
  return order.reduce((sum, id, i) => {
    const a = stops[id],
      b = stops[order[(i + 1) % order.length]];
    return sum + Math.hypot(a.x - b.x, a.y - b.y);
  }, 0);
}
// A 2-opt proposal fixes the depot. Higher initial temperatures accept
// longer routes more often. Log both current and best-so-far distances.
export function anneal(
  stops: Point[],
  heat: number,
  seed: number,
  rounds = 1200,
) {
  const rand = seeded(seed);
  let order = stops.map((_, i) => i),
    length = lengthOf(stops, order),
    best = order,
    minimum = length,
    detours = 0;
  const records = [
    { order, length, best, minimum, temperature: heat, detours },
  ];
  for (let i = 1; i <= rounds; i++) {
    const temperature = heat * Math.pow(0.002, i / rounds);
    const left = 1 + Math.floor(rand() * (order.length - 2)),
      right = left + 1 + Math.floor(rand() * (order.length - left - 1));
    const next = [
      ...order.slice(0, left),
      ...order.slice(left, right + 1).reverse(),
      ...order.slice(right + 1),
    ];
    const value = lengthOf(stops, next),
      delta = value - length,
      roll = rand();
    if (delta <= 0 || roll < Math.exp(-delta / temperature)) {
      if (delta > 1e-7) detours++;
      order = next;
      length = value;
      if (length < minimum) {
        best = order;
        minimum = length;
      }
    }
    records.push({ order, length, best, minimum, temperature, detours });
  }
  return records;
}
