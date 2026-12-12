/**
 * Offline orthographic model of the station's hiker. Run with Node and sharp.
 * Joint positions are centimetres, local X goes right, Y forward and Z up.
 * Cloth follows sculpted rings. Small items use ellipsoids. Rasterize the
 * nearest surface per pixel, then light it with a separate sun depth map.
 * The browser only loads the packed WebP frames.
 */
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  FRAME_WIDTH,
  FRAME_HEIGHT,
  FOOT_Y,
  POSES,
  COLUMNS,
  GROUND_DEPTH,
  ATLAS_COUNT,
  atlasKey,
  footstep,
  poseFor,
} from '../lib/world/jointed-player.ts';

const { sin, cos, sqrt, PI, max, min, abs } = Math,
  tau = 2 * PI;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (v, n) => v.map((x) => x * n);
const mix = (a, b, t) => add(a, mul(sub(b, a), t));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v) => mul(v, 1 / Math.hypot(...v));
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  identity = [X, Y, Z];
const turn = (v, a) => [
  v[0] * cos(a) + v[1] * sin(a),
  v[1] * cos(a) - v[0] * sin(a),
  v[2],
];
const pitch = (v, a) => [
  v[0],
  v[1] * cos(a) + v[2] * sin(a),
  v[2] * cos(a) - v[1] * sin(a),
];
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const gold = 'ffb920',
  sun = 'ffcf36',
  fold = 'e88b19',
  lining = 'a34921',
  pants = '32405a',
  ink = '172036',
  bootColor = '572e2c',
  canvas = '265368',
  trim = 'eeba63',
  ivory = 'fff4b5';
const clamp = (t) => max(0, min(1, t));
function model(direction, phase, run, amount, grade) {
  const shapes = [];
  const yaw = (direction * PI) / 4;
  let transform = (p) => p;
  function ball(p, r, color, basis = identity) {
    const center = transform(p);
    shapes.push({
      center: turn(center, yaw),
      axes: basis.map((v, i) =>
        turn(sub(transform(add(p, mul(v, r[i]))), center), yaw),
      ),
      color: rgb(color),
    });
  }
  function limb(a, b, r, s, color, pad = 0.45) {
    const axis = unit(sub(b, a)),
      side = unit(cross(axis, abs(axis[0]) > 0.96 ? Y : X)),
      other = cross(axis, side);
    ball(
      mix(a, b, 0.5),
      [r, s, Math.hypot(...sub(b, a)) / 2 + min(r, s) * pad],
      color,
      [side, other, axis],
    );
  }
  function cord(points, r, color) {
    for (let i = 1; i < points.length; i++)
      limb(points[i - 1], points[i], r, r, color, 1.15);
  }
  // Cross-sections from hem to neck, or brim to peak. Blend normals
  // around each ring while retaining a small sculpted facet at each seam.
  function cloth(rings, n, warp = (p) => p) {
    const points = rings.map(([cx, cy, z, rx, ry], j) =>
      Array.from({ length: n }, (_, i) => {
        const a = (tau * i) / n;
        return turn(
          transform(warp([cx + rx * sin(a), cy + ry * cos(a), z], a, j)),
          yaw,
        );
      }),
    );
    const normals = points.map((row, j) =>
      row.map((p, i) => {
        const across = sub(row[(i + 1) % n], row[(i + n - 1) % n]);
        const vertical = sub(
          points[min(j + 1, points.length - 1)][i],
          points[max(j - 1, 0)][i],
        );
        return unit(cross(vertical, across));
      }),
    );
    for (let j = 0; j < points.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        for (const indices of [
          [
            [j, i],
            [j, next],
            [j + 1, i],
          ],
          [
            [j + 1, i],
            [j, next],
            [j + 1, next],
          ],
        ]) {
          shapes.push({
            vertices: indices.map(([r, c]) => points[r][c]),
            normals: indices.map(([r, c]) => normals[r][c]),
            color: rgb(rings[j][5]),
          });
        }
      }
  }
  const t = phase * tau;
  const hipHeight =
    64 + amount * (run ? -3 - 4 * cos(2 * t - 1.5) : -1.8 * cos(2 * t - 0.3));
  const sway = amount * 1.5 * sin(t + 0.2);
  const pelvis = [sway, 0, hipHeight];
  const swing = cos(t - 0.05) * amount;
  const torsoYaw = 0.14 * swing,
    lean = 0.025 + amount * (run ? 0.19 : 0.065 + 0.23 * grade);
  ball(pelvis, [16, 11, 11], pants);
  for (const side of [-1, 1]) {
    const { x, y, ground, lift, tilt } = footstep(
      phase,
      run,
      amount,
      side,
      grade,
    );
    const hip = add(pelvis, [side * 8.4, -side * 2 * swing, 0]);
    const foot = [x, y, ground + lift + 7];
    const bone = sub(foot, hip),
      d = Math.hypot(...bone),
      axis = unit(bone);
    const bend = unit(sub(Y, mul(axis, dot(axis, Y))));
    const knee = add(
      mix(hip, foot, 0.5),
      mul(bend, sqrt(max(0, 30.5 ** 2 - (d / 2) ** 2))),
    );
    knee[0] += side * 1.1;
    limb(hip, knee, 8.2, 8.1, pants, 0.98);
    ball(knee, [6.7, 6.7, 6.6], pants);
    limb(knee, foot, 6.4, 6.5, ink, 0.9);
    limb(mix(knee, foot, 0.52), foot, 6.9, 6.7, bootColor, 0.63);
    const boot = (p) => add(foot, pitch(p, tilt));
    const basis = identity.map((v) => pitch(v, tilt));
    ball(boot([0, 3, -3]), [6.4, 11.4, 4.4], bootColor, basis);
    ball(boot([0, -1, 1]), [6.6, 7, 7.4], bootColor, basis);
    const cuff = mix(knee, foot, 0.6);
    limb(mix(knee, foot, 0.54), cuff, 7.3, 7.3, trim, 0.1);
  }
  transform = (p) => add(pelvis, turn(pitch(p, lean), torsoYaw));
  for (const s of [-1, 1]) {
    const a = -s * swing * (run ? 0.88 : 0.57);
    const shoulder = [s * 17, 0, 30];
    const elbow = add(shoulder, [
      s * 6,
      sin(a - 0.18) * 20,
      -cos(a - 0.18) * 20,
    ]);
    const wrist = add(elbow, [
      -s,
      sin(a + (run ? 1.2 : 0.38)) * 18,
      -cos(a + (run ? 1.2 : 0.38)) * 18,
    ]);
    limb(shoulder, elbow, 7.5, 7.5, fold, 0.9);
    limb(elbow, wrist, 6.1, 6.1, ink, 0.87);
    ball(wrist, [5, 5.3, 6], bootColor);
  }
  const wind = amount * (run ? 1 : 0.53);
  const drape = ([x, y, z], a) => {
    const hem = clamp((30 - z) / 43);
    const ripple = sin(5 * a + 0.45) * hem;
    const back = (1 - cos(a)) / 2;
    return [
      x + 1.4 * ripple + wind * hem * 3 * sin(t),
      y - hem * wind * (12 + 3 * cos(t * 2)) * back + 1.1 * ripple,
      z - hem * 5 * back + hem * (ripple + wind * (9 * back + 2 * sin(t + a))),
    ];
  };
  cloth(
    [
      [0, 0, -7, 0.1, 0.1, lining],
      [0, -1, -8, 29, 22, fold],
      [0, -1, -6, 29, 22, ivory],
      [0, -1, -4, 28.5, 21.5, gold],
      [0, 0, 8, 25, 19, gold],
      [0, 0, 22, 22, 17, gold],
      [0, 0, 31, 19.6, 16, sun],
      [0, 0, 38, 14, 14, sun],
      [0, 0, 39, 0.1, 0.1, sun],
    ],
    32,
    drape,
  );
  // A cross-body strap and a small leather-edged travel satchel.
  cord(
    [
      [-15, -12, 30],
      [-15, -6, 34],
      [-12, 7, 36],
      [-10, 14, 31],
      [0, 17.3, 23],
      [12, 16.5, 13],
      [19, 13, 10],
      [24, 4, 7],
      [24, -4, 7],
      [17, -14, 9],
      [11, -19, 11],
    ],
    2.2,
    ink,
  );
  ball([1, 19, 24], [2.5, 1.3, 2.5], ivory);
  ball([0, -18, 16], [14.6, 7.8, 15.8], ink);
  ball([0, -20, 16], [14, 7.3, 14.6], canvas);
  ball([0, -21, 23], [14.2, 7.2, 8.1], canvas);
  cord(
    [
      [0, -27, 24],
      [0, -27, 12],
    ],
    1.7,
    trim,
  );
  ball([0, -28, 17], [2.5, 1, 2.3], ivory);
  limb([-12, -21, 29], [12, -21, 29], 3.5, 3.5, trim, 0.7);
  for (const s of [-1, 1]) ball([s * 8, -21, 29], [1.1, 3.8, 3.8], ink);
  const neck = transform([0, 0, 38]);
  transform = (p) =>
    add(neck, turn(pitch(p, -0.065 + lean * 0.25), torsoYaw * 0.28));
  ball([0, 0, 0], [21, 18, 6], lining);
  ball([0, 0, 3], [21.8, 18.5, 6], fold);
  // A soft swept peak and a dark recessed face read at thumbnail size.
  cloth(
    [
      [0, 0, 1, 0.1, 0.1, fold],
      [0, 0, 1, 15.5, 14, fold],
      [0, 0, 6, 20, 19, gold],
      [0, 0, 17, 23.3, 22, gold],
      [0, -1, 27, 22, 21, sun],
      [0, -4, 36, 18, 17, sun],
      [0, -9, 44, 12, 12, sun],
      [0, -15, 50, 7, 7, sun],
      [0, -23, 54, 0.2, 0.2, sun],
    ],
    32,
  );
  ball([0, 15, 17.3], [18.1, 9.5, 16.1], fold);
  ball([0, 15.7, 17.4], [16.8, 9.4, 14.9], ink);
  for (const s of [-1, 1]) ball([s * 6, 24.4, 18], [1.7, 0.95, 3.1], 'ffffff');
  return shapes;
}

// An orthographic ellipsoid projects to a conic. Its front depth and
// unnormalised normal can both be recovered from the same quadratic.
const camera = [
  X,
  [0, GROUND_DEPTH, -sqrt(1 - GROUND_DEPTH ** 2)],
  [0, sqrt(1 - GROUND_DEPTH ** 2), GROUND_DEPTH],
];
const light = unit([-0.65, -0.36, 0.89]);
const lightX = unit(cross(Z, light)),
  sunView = [lightX, cross(light, lightX), light];
const project = (v, view) => view.map((b) => dot(v, b));
function raster(shapes, view, w, h, cx, cy, scale, normals) {
  const z = new Float32Array(w * h).fill(-1000);
  const channels = normals ? new Float32Array(w * h * 3) : undefined;
  const material = normals ? new Int16Array(w * h) : undefined;
  for (const [id, shape] of shapes.entries()) {
    if (shape.vertices) {
      const [a, b, c] = shape.vertices
        .map((p) => project(p, view))
        .map(([x, y, z]) => [x * scale + cx, y * scale + cy, z]);
      const ab = sub(b, a),
        ac = sub(c, a),
        det = ab[0] * ac[1] - ab[1] * ac[0];
      if (abs(det) < 1e-8) continue;
      const face = unit(cross(ac, ab));
      const ns = shape.normals.map((n) => mix(project(n, view), face, 0.21));
      const x0 = max(0, Math.floor(min(a[0], b[0], c[0]))),
        x1 = min(w - 1, Math.ceil(max(a[0], b[0], c[0])));
      const y0 = max(0, Math.floor(min(a[1], b[1], c[1]))),
        y1 = min(h - 1, Math.ceil(max(a[1], b[1], c[1])));
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const dx = i + 0.5 - a[0],
            dy = j + 0.5 - a[1];
          const u = (dx * ac[1] - dy * ac[0]) / det,
            v = (ab[0] * dy - ab[1] * dx) / det;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const depth = a[2] + u * ab[2] + v * ac[2],
            idx = j * w + i;
          if (depth <= z[idx]) continue;
          z[idx] = depth;
          if (normals) {
            for (let k = 0; k < 3; k++)
              channels[idx * 3 + k] =
                (1 - u - v) * ns[0][k] + u * ns[1][k] + v * ns[2][k];
            material[idx] = id;
          }
        }
      continue;
    }
    const [mx, my, mz] = project(shape.center, view);
    const axes = shape.axes.map((v) => project(v, view));
    const [u, v, t] = identity.map((b) => axes.map((a) => dot(a, b)));
    const a = dot(u, u),
      b = dot(u, v),
      c = dot(v, v),
      d = dot(u, t),
      e = dot(v, t),
      f = dot(t, t);
    const det = a * c - b * b;
    const xx = c / det,
      xy = -b / det,
      yy = a / det;
    const hx = d * xx + e * xy,
      hy = d * xy + e * yy,
      hz = sqrt(max(0, f - hx * d - hy * e));
    const x0 = max(0, Math.floor(cx + (mx - sqrt(a)) * scale)),
      x1 = min(w - 1, Math.ceil(cx + (mx + sqrt(a)) * scale));
    const y0 = max(0, Math.floor(cy + (my - sqrt(c)) * scale)),
      y1 = min(h - 1, Math.ceil(cy + (my + sqrt(c)) * scale));
    for (let j = y0; j <= y1; j++) {
      const y = (j + 0.5 - cy) / scale - my;
      for (let i = x0; i <= x1; i++) {
        const x = (i + 0.5 - cx) / scale - mx;
        const q = 1 - xx * x * x - 2 * xy * x * y - yy * y * y;
        if (q <= 0) continue;
        const s = sqrt(q),
          depth = mz + hx * x + hy * y + hz * s,
          idx = j * w + i;
        if (depth <= z[idx]) continue;
        z[idx] = depth;
        if (normals) {
          const nx = hz * (xx * x + xy * y) - hx * s,
            ny = hz * (yy * y + xy * x) - hy * s;
          const inv = 1 / sqrt(nx * nx + ny * ny + s * s);
          channels[3 * idx] = nx * inv;
          channels[3 * idx + 1] = ny * inv;
          channels[3 * idx + 2] = s * inv;
          material[idx] = id;
        }
      }
    }
  }
  return { z, channels, material };
}

const density = 2,
  w = FRAME_WIDTH * density,
  h = FRAME_HEIGHT * density;
const sunSize = 480,
  sunScale = 1.65;
const sunOrigin = project([0, 0, 80], sunView);
const sx = sunSize / 2 - sunOrigin[0] * sunScale,
  sy = sunSize / 2 - sunOrigin[1] * sunScale;
const sunDir = project(light, camera),
  skyDir = project(unit([0.45, 0.5, 0.83]), camera);
const rings = [2, 5, 11].flatMap((r, k) =>
  Array.from({ length: 8 }, (_, i) => {
    const x = Math.round(density * r * cos((i * PI) / 4 + k * 0.23)),
      y = Math.round(density * r * sin((i * PI) / 4 + k * 0.23));
    return [x, y, sqrt(x * x + y * y) / density];
  }),
);
function render(direction, pose) {
  const { phase, run, amount, grade } = poseFor(pose, direction);
  const shapes = model(direction, phase, run, amount, grade);
  const { z, channels, material } = raster(
    shapes,
    camera,
    w,
    h,
    w / 2,
    FOOT_Y * density,
    density,
    true,
  );
  const shadow = raster(
    shapes,
    sunView,
    sunSize,
    sunSize,
    sx,
    sy,
    sunScale,
    false,
  ).z;
  const pixels = Buffer.alloc(w * h * 4);
  for (let i = 0; i < z.length; i++) {
    if (z[i] === -1000) continue;
    const px = i % w,
      py = Math.floor(i / w);
    if (px === 0 || py === 0 || px === w - 1 || py === h - 1)
      throw Error('Frame cropped ' + [direction, pose, px, py]);
    const x = (px + 0.5 - w / 2) / density,
      y = (py + 0.5) / density - FOOT_Y;
    const world = [
      x,
      camera[1][1] * y + camera[2][1] * z[i],
      camera[1][2] * y + camera[2][2] * z[i],
    ];
    const normal = channels.subarray(i * 3, i * 3 + 3);
    const [u, v, t] = project(world, sunView);
    const ix = Math.floor(sx + u * sunScale),
      iy = Math.floor(sy + v * sunScale);
    let lightCount = 0;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        if (shadow[(iy + dy) * sunSize + ix + dx] < t + 2.2) lightCount++;
      }
    let occlusion = 0;
    for (const [dx, dy, dist] of rings) {
      if (px + dx < 0 || px + dx >= w || py + dy < 0 || py + dy >= h) continue;
      const dz = z[i + dx + w * dy] - z[i];
      if (abs(dz) > 45) continue;
      const len = sqrt(dist * dist + dz * dz);
      const facing =
        ((normal[0] * dx) / density +
          (normal[1] * dy) / density +
          normal[2] * dz) /
        len;
      occlusion += max(0, facing - 0.08) * max(0, 1 - len / 48);
    }
    const ao = max(0.41, 1 - occlusion / 15);
    const direct = (max(0, dot(normal, sunDir)) ** 0.62 * lightCount) / 25;
    const fill = max(0, dot(normal, skyDir));
    const rim = (1 - normal[2]) ** 3;
    const albedo = shapes[material[i]].color;

    const highlight = direct * rim * 50;
    for (let k = 0; k < 3; k++) {
      const ambient = [0.55, 0.58, 0.66][k] + fill * 0.22;
      const warm = [0.71, 0.64, 0.44][k] * direct;
      const value =
        albedo[k] * (ambient + warm) +
        [2, 5, 8][k] * fill +
        highlight +
        rim * 12;
      if (!Number.isFinite(value * ao))
        throw Error('Invalid lighting at ' + [direction, pose, px, py]);
      pixels[i * 4 + k] =
        albedo[2] === 255
          ? [255, 249, 193][k]
          : Math.round(min(255, value * ao));
    }
    pixels[i * 4 + 3] = 255;
  }
  return sharp(pixels, { raw: { width: w, height: h, channels: 4 } })
    .resize(FRAME_WIDTH, FRAME_HEIGHT)
    .png()
    .toBuffer();
}
const directory = 'public/art/explorer';
mkdirSync(directory, { recursive: true });
if (process.argv.includes('--sample')) {
  mkdirSync('output/playwright/pilot', { recursive: true });
  const rows = [0, 1, 7, 29, 35, 69, 74];
  const frames = [];
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < 8; i++)
      frames.push({
        input: await render(i, rows[j]),
        left: i * FRAME_WIDTH,
        top: j * FRAME_HEIGHT,
      });
  await sharp({
    create: {
      width: 8 * FRAME_WIDTH,
      height: rows.length * FRAME_HEIGHT,
      channels: 4,
      background: '#8a9686',
    },
  })
    .composite(frames)
    .png()
    .toFile('output/playwright/pilot/sample.png');
} else {
  for (let sheet = 0; sheet < ATLAS_COUNT; sheet++) {
    const frames = [];
    for (let i = 0; i < POSES * 2; i++)
      frames.push({
        input: await render(sheet * 2 + Math.floor(i / POSES), i % POSES),
        left: (i % COLUMNS) * FRAME_WIDTH,
        top: Math.floor(i / COLUMNS) * FRAME_HEIGHT,
      });
    const file = join(directory, atlasKey(sheet) + '.webp');
    const bytes = await sharp({
      create: {
        width: COLUMNS * FRAME_WIDTH,
        height: Math.ceil((POSES * 2) / COLUMNS) * FRAME_HEIGHT,
        channels: 4,
        background: '#00000000',
      },
    })
      .composite(frames)
      .webp({ quality: 85, alphaQuality: 90, effort: 5 })
      .toBuffer();
    writeFileSync(file, bytes);
    console.log(file, bytes.length);
  }
}
