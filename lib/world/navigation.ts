import { bounds, canWalk, distance } from './geometry.ts';
import type { Point, SceneDefinition } from './types';
const EMPTY: number[][][] = [];
const OFFSETS = [
  [0, 0],
  [9, 0],
  [-9, 0],
  [0, 9],
  [0, -9],
];
export function corridor(points: number[][], width: number) {
  const regions: number[][][] = [];
  const r = width / 2;
  for (const [x, y] of points)
    regions.push(
      Array.from({ length: 12 }, (_, i) => [
        x + Math.cos((i * Math.PI) / 6) * r,
        y + Math.sin((i * Math.PI) / 6) * r,
      ]),
    );
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      len = Math.hypot(bx - ax, by - ay),
      nx = (-(by - ay) / len) * r,
      ny = ((bx - ax) / len) * r;
    regions.push([
      [ax + nx, ay + ny],
      [bx + nx, by + ny],
      [bx - nx, by - ny],
      [ax - nx, ay - ny],
    ]);
  }
  return regions;
}
export function traversable(
  point: Point,
  areas: number[][][],
  obstacles: number[][][] = EMPTY,
  radius = 9,
) {
  if (
    point.x < radius ||
    point.y < radius ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y)
  )
    return false;
  const { x, y } = point;
  return (
    canWalk(point, areas, obstacles) &&
    canWalk({ x: x + radius, y }, areas, obstacles) &&
    canWalk({ x: x - radius, y }, areas, obstacles) &&
    canWalk({ x, y: y + radius }, areas, obstacles) &&
    canWalk({ x, y: y - radius }, areas, obstacles)
  );
}
/** Check every interval cut by a polygon edge; long paths cannot skip a narrow gap. */
export function clearSegment(
  a: Point,
  b: Point,
  areas: number[][][],
  obstacles: number[][][] = EMPTY,
) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  // A short step on the ring only touches a few of its many polygons. Cull
  // once for all five traces, including the complete footprint at both ends.
  const left = Math.min(a.x, b.x) - 9,
    right = Math.max(a.x, b.x) + 9,
    top = Math.min(a.y, b.y) - 9,
    bottom = Math.max(a.y, b.y) + 9;
  const overlaps = (polygon: number[][]) => {
    const box = bounds(polygon);
    return (
      box[2] >= left && box[0] <= right && box[3] >= top && box[1] <= bottom
    );
  };
  if (areas.length > 6) areas = areas.filter(overlaps);
  if (obstacles.length > 6) obstacles = obstacles.filter(overlaps);
  if (!traversable(a, areas, obstacles) || !traversable(b, areas, obstacles))
    return false;
  if (Math.hypot(dx, dy) < 1e-8) return true;
  const polygons = obstacles.length ? areas.concat(obstacles) : areas;
  for (const [ox, oy] of OFFSETS) {
    const x = a.x + ox,
      y = a.y + oy,
      cuts = [0, 1];
    const minX = Math.min(x, x + dx),
      maxX = Math.max(x, x + dx),
      minY = Math.min(y, y + dy),
      maxY = Math.max(y, y + dy);
    for (const polygon of polygons) {
      // Edges of a polygon whose bounds miss the segment cannot cut it.
      const [left, top, right, bottom] = bounds(polygon);
      if (right < minX || left > maxX || bottom < minY || top > maxY) continue;
      for (let i = 0; i < polygon.length; i++) {
        const [px, py] = polygon[i],
          [qx, qy] = polygon[(i + 1) % polygon.length],
          ex = qx - px,
          ey = qy - py;
        const cross = dx * ey - dy * ex;
        if (Math.abs(cross) < 1e-9) continue;
        const t = ((px - x) * ey - (py - y) * ex) / cross,
          u = ((px - x) * dy - (py - y) * dx) / cross;
        if (t > 0 && t < 1 && u >= -1e-9 && u <= 1 + 1e-9) cuts.push(t);
      }
    }
    cuts.sort((u, v) => u - v);
    for (const t of cuts)
      if (!canWalk({ x: x + dx * t, y: y + dy * t }, areas, obstacles))
        return false;
    for (let i = 1; i < cuts.length; i++) {
      if (cuts[i] - cuts[i - 1] < 1e-9) continue;
      const t = (cuts[i] + cuts[i - 1]) / 2;
      if (!canWalk({ x: x + dx * t, y: y + dy * t }, areas, obstacles))
        return false;
    }
  }
  return true;
}
// Scene polygons are immutable (as in geometry.bounds). Cache only static
// cell/edge clearance; start and goal are always checked at their exact position.
const grids = new WeakMap<
  number[][][],
  {
    obstacles: number[][][];
    cells: Map<number, boolean>;
    edges: Map<number, boolean>;
  }
>();
const NEIGHBOURS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
/** Small bounded grid search. Both planning and movement use the same floor/obstacle test. */
export function findRoute(
  start: Point,
  goal: Point,
  areas: number[][][],
  obstacles: number[][][] = EMPTY,
): Point[] | null {
  if (
    !traversable(start, areas, obstacles) ||
    !traversable(goal, areas, obstacles)
  )
    return null;
  if (clearSegment(start, goal, areas, obstacles)) return [goal];
  const size = 16,
    cols = Math.ceil(Math.max(...areas.flat().map((p) => p[0])) / size) + 1,
    rows = Math.ceil(Math.max(...areas.flat().map((p) => p[1])) / size) + 1;
  const point = (id: number) => ({
    x: (id % cols) * size,
    y: Math.floor(id / cols) * size,
  });
  let grid = grids.get(areas);
  if (!grid || grid.obstacles !== obstacles) {
    grid = { obstacles, cells: new Map(), edges: new Map() };
    grids.set(areas, grid);
  }
  const { cells: allowed, edges } = grid;
  const valid = (id: number) => {
    if (id < 0 || id >= cols * rows) return false;
    if (!allowed.has(id))
      allowed.set(id, traversable(point(id), areas, obstacles));
    return allowed.get(id)!;
  };
  const nearCells = (p: Point) => {
    const cx = Math.round(p.x / size),
      cy = Math.round(p.y / size),
      candidates: number[] = [];
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx,
          y = cy + dy;
        if (x >= 0 && x < cols && y >= 0 && y < rows) {
          const id = y * cols + x;
          if (valid(id) && clearSegment(p, point(id), areas, obstacles))
            candidates.push(id);
        }
      }
    return candidates;
  };
  const starts = nearCells(start),
    ends = new Set(nearCells(goal));
  if (!starts.length || !ends.size) return null;
  const open = new Set(starts),
    previous = new Map<number, number>(),
    cost = new Map<number, number>(),
    f = new Map<number, number>();
  for (const id of starts) {
    const g = distance(start, point(id));
    cost.set(id, g);
    f.set(id, g + distance(point(id), goal));
  }
  while (open.size) {
    let current = -1,
      best = Infinity;
    for (const id of open) {
      const score = f.get(id) ?? Infinity;
      if (score < best) {
        current = id;
        best = score;
      }
    }
    if (ends.has(current)) {
      const ids = [current];
      while (previous.has(ids[0])) ids.unshift(previous.get(ids[0])!);
      const raw = [start, ...ids.map(point), goal],
        smooth: Point[] = [];
      let at = 0;
      while (at < raw.length - 1) {
        let next = raw.length - 1;
        while (
          next > at + 1 &&
          !clearSegment(raw[at], raw[next], areas, obstacles)
        )
          next--;
        smooth.push(raw[next]);
        at = next;
      }
      return smooth;
    }
    open.delete(current);
    const x = current % cols,
      y = Math.floor(current / cols);
    for (const [dx, dy] of NEIGHBOURS) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      const id = ny * cols + nx;
      if (!valid(id)) continue;
      const next = (cost.get(current) ?? Infinity) + Math.hypot(dx, dy) * size;
      if (next < (cost.get(id) ?? Infinity)) {
        const edge =
          Math.min(current, id) * cols * rows + Math.max(current, id);
        if (!edges.has(edge))
          edges.set(
            edge,
            clearSegment(point(current), point(id), areas, obstacles),
          );
        if (!edges.get(edge)) continue;
        previous.set(id, current);
        cost.set(id, next);
        f.set(id, next + distance(point(id), goal));
        open.add(id);
      }
    }
  }
  return null;
}
/** Project a blocked manual step onto nearby edges. Quantising the direction
 * to an angle fan causes alternating straight/sideways frames along sloped walls. */
export function slideMove(
  from: Point,
  step: Point,
  areas: number[][][],
  obstacles: number[][][] = EMPTY,
): Point {
  if (!step.x && !step.y) return from;
  const straight = { x: from.x + step.x, y: from.y + step.y };
  if (clearSegment(from, straight, areas, obstacles)) return straight;
  const reach = 9 + Math.hypot(step.x, step.y);
  let best = from,
    progress = 0;
  for (const polygons of [areas, obstacles])
    for (const poly of polygons) {
      const [left, top, right, bottom] = bounds(poly);
      if (
        from.x + reach < left ||
        from.x - reach > right ||
        from.y + reach < top ||
        from.y - reach > bottom
      )
        continue;
      for (let i = 0; i < poly.length; i++) {
        const [x, y] = poly[i],
          [bx, by] = poly[(i + 1) % poly.length];
        const dx = bx - x,
          dy = by - y,
          len2 = dx * dx + dy * dy;
        if (!len2) continue;
        const t = Math.max(
          0,
          Math.min(1, ((from.x - x) * dx + (from.y - y) * dy) / len2),
        );
        if (Math.hypot(x + t * dx - from.x, y + t * dy - from.y) > reach)
          continue;
        const along = (step.x * dx + step.y * dy) / len2;
        const gain = along * along * len2;
        if (gain <= progress || gain < 1e-8) continue;
        const next = { x: from.x + along * dx, y: from.y + along * dy };
        if (clearSegment(from, next, areas, obstacles)) {
          best = next;
          progress = gain;
        }
      }
    }
  return best;
}

/** A finger can miss the centre of a thin path by a few CSS pixels. Snap only
 * nearby floor taps; never substitute another door or a distant walkway. */
export function nearestFloor(
  point: Point,
  tolerance: number,
  areas: number[][][],
  obstacles: number[][][] = EMPTY,
) {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  if (traversable(point, areas, obstacles)) return point;
  const rings = Math.ceil(Math.min(40, tolerance) / 2);
  for (let ring = 1; ring <= rings; ring++) {
    const r = (tolerance * ring) / rings;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      const candidate = {
        x: point.x + r * Math.cos(a),
        y: point.y + r * Math.sin(a),
      };
      if (traversable(candidate, areas, obstacles)) return candidate;
    }
  }
  return null;
}

/** A shortest route often skims the edge of a stair, then turns abruptly at
 * a landing. Prefer the centre line on complete flights, and trim corners
 * only when the entire footprint of the replacement path is still legal. */
export function stageRoute(
  start: Point,
  goal: Point,
  scene: Pick<SceneDefinition, 'walkable' | 'obstacles' | 'stairs'>,
) {
  const { walkable, obstacles, stairs } = scene;
  const path = findRoute(start, goal, walkable, obstacles);
  if (!path) return null;
  const clear = (a: Point, b: Point) => clearSegment(a, b, walkable, obstacles);
  const mix = (a: Point, b: Point, t: number) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
  const midpoint = (a: number[], b: number[]) => ({
    x: (a[0] + b[0]) / 2,
    y: (a[1] + b[1]) / 2,
  });
  const points = [start, ...path];
  for (const { outline } of stairs ?? []) {
    const [a, b, c, d] = outline;
    const low = midpoint(a, b),
      high = midpoint(c, d);
    const x = high.x - low.x,
      y = high.y - low.y;
    const project = (p: Point) =>
      ((p.x - low.x) * x + (p.y - low.y) * y) / (x * x + y * y);
    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1],
        to = points[i];
      const first = project(from),
        last = project(to);
      if (Math.min(first, last) > 0.16 || Math.max(first, last) < 0.84)
        continue;
      const middle = mix(from, to, (0.5 - first) / (last - first));
      if (
        distance(middle, mix(low, high, 0.5)) >
        distance(low, { x: a[0], y: a[1] })
      )
        continue;
      const near = first < last ? low : high,
        far = first < last ? high : low;
      if (distance(from, near) < 4 || distance(to, far) < 4) continue;
      const detour =
        distance(from, near) + distance(near, far) + distance(far, to);
      if (detour > distance(from, to) * 1.12) continue;
      if (clear(from, near) && clear(near, far) && clear(far, to)) {
        points.splice(i, 0, near, far);
        break;
      }
    }
  }
  const smooth: Point[] = [];
  let previous = start;
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i],
      next = points[i + 1];
    const before = distance(previous, corner),
      after = distance(corner, next);
    const trim = Math.min(21, before * 0.32, after * 0.32);
    if (trim >= 4) {
      const entry = mix(corner, previous, trim / before),
        exit = mix(corner, next, trim / after);
      const bend = mix(mix(entry, exit, 0.5), corner, 0.5);
      if (
        clear(previous, entry) &&
        clear(entry, bend) &&
        clear(bend, exit) &&
        clear(exit, next)
      ) {
        smooth.push(entry, bend, exit);
        previous = exit;
        continue;
      }
    }
    smooth.push(corner);
    previous = corner;
  }
  smooth.push(goal);
  return smooth;
}
