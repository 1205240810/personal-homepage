import { N, W, type Maze } from '@/lib/games/maze';

const tau = Math.PI * 2;
type Point = [number, number];

/** Render only on motion, generation or resize. Drawing in maze coordinates
 * keeps wall relief, the flag and courier aligned on all three sizes. */
export function paintMaze(
  canvas: HTMLCanvasElement,
  maze: Maze,
  night: boolean,
  state: {
    trail: number[];
    answer: number[];
    route: number[];
    progress: number;
  } | null,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const side = Math.round(
    Math.min(canvas.clientWidth, canvas.clientHeight) *
      Math.min(window.devicePixelRatio || 1, 2),
  );
  if (side <= 0) return;
  if (canvas.width !== side || canvas.height !== side) {
    canvas.width = side;
    canvas.height = side;
  }
  const { width: w, height: h, cells } = maze;
  const cell = side / (Math.max(w, h) + 0.72);
  const center = (i: number): Point => [(i % w) + 0.5, Math.floor(i / w) + 0.5];
  ctx.setTransform(
    cell,
    0,
    0,
    cell,
    (side - w * cell) / 2,
    (side - h * cell) / 2,
  );
  const ground = ctx.createLinearGradient(0, 0, w, h);
  ground.addColorStop(0, night ? '#2b4963' : '#fee6c1');
  ground.addColorStop(0.6, night ? '#1a304b' : '#e8b680');
  ground.addColorStop(1, night ? '#12223b' : '#f5d299');
  ctx.fillStyle = ground;
  ctx.fillRect(-1, -1, w + 2, h + 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const poly = (pts: Point[], color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  const dot = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  };
  const walls = new Path2D();
  walls.rect(0, 0, w, h);
  for (let i = 0; i < cells.length; i++) {
    const x = i % w,
      y = Math.floor(i / w);
    if (y && !(cells[i] & N)) {
      walls.moveTo(x, y);
      walls.lineTo(x + 1, y);
    }
    if (x && !(cells[i] & W)) {
      walls.moveTo(x, y);
      walls.lineTo(x, y + 1);
    }
    if (i % 7 < 3) {
      ctx.fillStyle = night ? '#96caea0a' : '#ffefce31';
      ctx.fillRect(x + 0.025, y + 0.025, 0.95, 0.95);
    }
    if (i % 9 === 3 || i % 13 === 2) {
      ctx.fillStyle = night ? '#80c7ec29' : '#81472030';
      ctx.fillRect(x + 0.31, y + 0.52, 0.083, 0.044);
      ctx.fillRect(x + 0.45, y + 0.42, 0.043, 0.035);
    }
  }
  const wall = (offX: number, offY: number, width: number, color: string) => {
    ctx.save();
    ctx.translate(offX, offY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(walls);
    ctx.restore();
  };
  wall(0.055, 0.145, 0.26, night ? '#060d1d6b' : '#87462144');
  wall(0.02, 0.086, 0.2, night ? '#101b2e' : '#603824');
  wall(0, 0.005, 0.214, night ? '#30456c' : '#94603d');
  wall(0, -0.057, 0.177, night ? '#75a1b8' : '#ffedc4');
  wall(0, -0.097, 0.052, night ? '#b1dfed' : '#fff8de');
  if (!state) return;
  const { trail, answer, route, progress } = state;
  const goal = cells.length - 1;
  const path = (ids: number[], color: string, width: number) => {
    if (ids.length < 2) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ids.forEach((i, k) =>
      k ? ctx.lineTo(...center(i)) : ctx.moveTo(...center(i)),
    );
    ctx.stroke();
  };
  path(trail, night ? '#ffbd6396' : '#c6523685', 0.135);
  if (answer.length) {
    ctx.setLineDash([0.2, 0.18]);
    path(answer, night ? '#62ffec' : '#00765b', 0.17);
    ctx.setLineDash([]);
  }
  ctx.save();
  ctx.translate(...center(goal));
  dot(0, 0, 0.342, night ? '#74fce93b' : '#dfffdb61');
  ctx.fillStyle = night ? '#ffefbc' : '#292033';
  ctx.fillRect(-0.145, -0.343, 0.066, 0.628);
  poly(
    [
      [-0.088, -0.338],
      [0.316, -0.18],
      [-0.088, 0.02],
    ],
    night ? '#46ffbb' : '#00664e',
  );
  ctx.fillStyle = night ? '#74f9e8' : '#087a58';
  ctx.fillRect(-0.235, 0.267, 0.29, 0.07);
  ctx.restore();
  // The dash follows the exact path taken, including inside corners.
  const t = progress * (route.length - 1),
    from = Math.floor(t),
    to = Math.min(from + 1, route.length - 1),
    f = t - from;
  const [ax, ay] = center(route[from]),
    [bx, by] = center(route[to]);
  if (route.length > 1 && progress < 1) {
    ctx.globalAlpha = 0.72;
    path(route.slice(0, to + 1), night ? '#ffe07e' : '#a53f14', 0.115);
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.translate(ax + (bx - ax) * f, ay + (by - ay) * f);
  ctx.fillStyle = night ? '#10142290' : '#88472079';
  ctx.beginPath();
  ctx.ellipse(0, 0.25, 0.29, 0.102, 0, 0, tau);
  ctx.fill();
  const step = progress === 1 ? 0 : Math.sin(t * Math.PI * 2);
  ctx.translate(0, -0.044 * Math.abs(step));
  if (bx < ax) ctx.scale(-1, 1);
  if (cell < 22) {
    dot(0, 0, 0.338, night ? '#ffe082' : '#b03314');
    dot(0, 0, 0.238, '#ff583c');
    dot(0.05, -0.06, 0.128, '#fff9d9');
  } else {
    ctx.fillStyle = '#302634';
    ctx.fillRect(-0.144, 0.176, 0.099, 0.106 + 0.044 * step);
    ctx.fillRect(0.038, 0.176, 0.092, 0.106 - 0.044 * step);
    poly(
      [
        [-0.14, 0.04],
        [-0.39, -0.02 + 0.06 * step],
        [-0.33, 0.078],
        [-0.4, 0.19],
        [-0.072, 0.12],
      ],
      '#b72622',
    );
    poly(
      [
        [-0.125, 0.01],
        [0.094, 0.01],
        [0.199, 0.222],
        [-0.23, 0.222],
      ],
      '#be351d',
    );
    dot(0, -0.045, 0.276, '#932723');
    dot(0, -0.083, 0.268, '#ff6434');
    ctx.fillStyle = '#322436';
    ctx.beginPath();
    ctx.ellipse(0.04, -0.057, 0.177, 0.13, 0, 0, tau);
    ctx.fill();
    dot(0.003, -0.06, 0.038, '#ffe68e');
    dot(0.115, -0.06, 0.038, '#ffe68e');
    poly(
      [
        [-0.193, 0.072],
        [0.161, 0.063],
        [0.132, 0.124],
        [-0.158, 0.139],
      ],
      '#ffbd4a',
    );
  }
  ctx.restore();
}
