import Phaser from 'phaser';

type Pair = [number, number];
const mix = (a: Pair, b: Pair, t: number): Pair => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

/** Mitred edges keep the deck, board ends and rails joined at each bend. */
function edge(path: number[][], side: number): Pair[] {
  const normals = path.slice(1).map(([x, y], i) => {
    const dx = x - path[i][0],
      dy = y - path[i][1],
      length = Math.hypot(dx, dy);
    return [-dy / length, dx / length];
  });
  return path.map(([x, y], i) => {
    const a = normals[Math.max(0, i - 1)],
      b = normals[Math.min(normals.length - 1, i)];
    const k = (side * 22) / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k];
  });
}

export function drawGantry(scene: Phaser.Scene, path: number[][]) {
  const sides = [edge(path, 1), edge(path, -1)],
    corners = sides.flat();
  const xs = corners.map((p) => p[0]),
    ys = corners.map((p) => p[1]);
  const x = Math.floor(Math.min(...xs)) - 25,
    y = Math.floor(Math.min(...ys)) - 42;
  const w = Math.ceil(Math.max(...xs)) - x + 25,
    h = Math.ceil(Math.max(...ys)) - y + 32;
  // Separate the near rail so the explorer passes behind it. Extra margins
  // include the suspended beams, post lights and the shadow at both ends.
  function layer(name: string, depth: number) {
    const texture = scene.textures.createCanvas(name, w * 2, h * 2)!;
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    const ctx = texture.context;
    ctx.scale(2, 2);
    ctx.translate(-x, -y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    scene.add
      .image(x, y, name)
      .setOrigin(0)
      .setDisplaySize(w, h)
      .setDepth(depth);
    scene.events.once('shutdown', () => scene.textures.remove(name));
    return texture;
  }
  const deck = layer('gantry-deck', 2),
    rail = layer('gantry-rail', 500);
  const c = deck.context;
  const line = (
    ctx: CanvasRenderingContext2D,
    a: Pair,
    b: Pair,
    color: string,
    width: number,
  ) => {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  const lift = ([x, y]: Pair, d: number): Pair => [x, y - d];
  const outline = [...sides[0], ...sides[1].slice().reverse()];
  c.save();
  c.shadowColor = '#120e0790';
  c.shadowBlur = 15;
  c.shadowOffsetY = 14;
  c.beginPath();
  outline.forEach(([px, py], i) =>
    i ? c.lineTo(px, py + 3) : c.moveTo(px, py + 3),
  );
  c.closePath();
  c.fillStyle = '#35251a';
  c.fill();
  c.restore();
  const boards = [
    '#a97549',
    '#b78555',
    '#bf9062',
    '#a87750',
    '#bd8756',
    '#c69764',
  ];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = sides.map((s) => s[i - 1]),
      [d, e] = sides.map((s) => s[i]);
    const length = Math.hypot(
      path[i][0] - path[i - 1][0],
      path[i][1] - path[i - 1][1],
    );
    const count = Math.max(1, Math.round(length / 8));
    for (let j = 0; j < count; j++) {
      const p = mix(a, d, j / count),
        q = mix(b, e, j / count),
        r = mix(a, d, (j + 1) / count),
        s = mix(b, e, (j + 1) / count);
      c.beginPath();
      c.moveTo(...p);
      c.lineTo(...q);
      c.lineTo(...s);
      c.lineTo(...r);
      c.closePath();
      c.fillStyle = boards[(i + j * 5) % boards.length];
      c.fill();
      c.strokeStyle = '#7251389c';
      c.lineWidth = 0.42;
      c.stroke();
      line(c, mix(p, r, 0.16), mix(q, s, 0.16), '#ffe3a66e', 0.8);
      for (let k = 1; k < 6; k++) {
        const t = (k + 0.2) / 7,
          u = ((j * 17 + k * 37) % 50) / 100;
        const l = mix(p, r, t),
          m = mix(q, s, t);
        line(c, mix(l, m, u), mix(l, m, u + 0.33), '#58321840', 0.35);
      }
      for (const f of [0.09, 0.91]) {
        const [px, py] = mix(mix(p, r, 0.5), mix(q, s, 0.5), f);
        c.fillStyle = '#523522';
        c.fillRect(px - 0.5, py - 0.5, 1, 1);
      }
    }
    // A broken wash of sunlight and rail shadows follows the same afternoon
    // light as the surrounding timber. Keep it clipped to this section.
    c.save();
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.lineTo(...e);
    c.lineTo(...d);
    c.closePath();
    c.clip();
    const sunlight = c.createLinearGradient(
      ...mix(a, b, 0.5),
      ...mix(d, e, 0.5),
    );
    for (const [t, tone] of [
      [0, '#3b291f56'],
      [0.27, '#251e185c'],
      [0.59, '#ffc46b26'],
      [0.75, '#fff2ae31'],
      [1, '#3b291f56'],
    ] as const)
      sunlight.addColorStop(t, tone);
    c.fillStyle = sunlight;
    c.fillRect(x, y, w, h);
    const shade = c.createLinearGradient(...mix(a, d, 0.5), ...mix(b, e, 0.5));
    shade.addColorStop(0, '#35231991');
    shade.addColorStop(0.24, '#4c372000');
    shade.addColorStop(0.77, '#fff0a310');
    shade.addColorStop(1, '#3e27186e');
    c.fillStyle = shade;
    c.fillRect(x, y, w, h);
    const cast = ([px, py]: Pair): Pair => [px + 11, py + 9];
    for (const z of [0.45, 1]) {
      line(c, mix(a, cast(a), z), mix(d, cast(d), z), '#2c1c1755', 1.3);
      line(c, mix(b, cast(b), z), mix(e, cast(e), z), '#2c1c1755', 1.3);
    }
    const countPosts = Math.max(1, Math.round(length / 34));
    for (let j = 0; j <= countPosts; j++) {
      const p = mix(a, d, j / countPosts),
        q = mix(b, e, j / countPosts);
      line(c, p, cast(p), '#291a1755', 2.7);
      line(c, q, cast(q), '#291a1755', 2.7);
    }
    c.restore();
    for (let side = 0; side < 2; side++) {
      const ctx = side ? rail.context : c,
        start = sides[side][i - 1],
        end = sides[side][i];
      line(c, start, end, '#483222', 2.6);
      line(c, lift(start, 1), lift(end, 1), '#dda764', 0.8);
      for (const z of [6, 13]) {
        line(ctx, lift(start, z), lift(end, z), '#261e15', 1.8);
        line(ctx, lift(start, z + 0.6), lift(end, z + 0.6), '#d4aa62', 0.55);
      }
      const posts = Math.max(1, Math.round(length / 34));
      for (let j = 0; j <= posts; j++) {
        if (i > 1 && !j) continue;
        const p = mix(start, end, j / posts);
        line(ctx, p, lift(p, 15), '#221b13', 2.8);
        line(
          ctx,
          [p[0] - 0.6, p[1] - 1],
          [p[0] - 0.6, p[1] - 15],
          '#c59456',
          0.7,
        );
        if (j !== posts || i === path.length - 1) continue;
        const [px, py] = lift(p, 17),
          glow = ctx.createRadialGradient(px, py, 0, px, py, 16);
        glow.addColorStop(0, '#fff4ad');
        glow.addColorStop(0.17, '#ffac31bc');
        glow.addColorStop(1, '#ff800000');
        ctx.fillStyle = glow;
        ctx.fillRect(px - 16, py - 16, 32, 32);
        ctx.fillStyle = '#fff5bd';
        ctx.fillRect(px - 1.2, py - 2.3, 2.4, 4.6);
      }
    }
  }
  deck.refresh();
  rail.refresh();
}
