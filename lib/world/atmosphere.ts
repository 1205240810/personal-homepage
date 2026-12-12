import type Phaser from 'phaser';
import { DISCOVERIES } from './discoveries';
import type { Point, SceneDefinition, WorldSnapshot } from './types';

type Ink = Phaser.GameObjects.Graphics;
const TAU = 2 * Math.PI;
const white = 0xfff9de;
const amber = 0xffbc46;

function glint(g: Ink, x: number, y: number, size: number, alpha = 1) {
  if (alpha < 0.04) return;
  g.fillStyle(white, alpha);
  g.fillTriangle(x - size * 0.78, y, x, y - size * 0.26, x + size * 0.78, y);
  g.fillTriangle(x - size * 0.78, y, x, y + size * 0.26, x + size * 0.78, y);
  g.fillTriangle(x - size * 0.21, y, x + size * 0.21, y, x, y - size);
  g.fillTriangle(x - size * 0.21, y, x + size * 0.21, y, x, y + size);
}

// A staggered flock alternates between short downstrokes and a long glide.
// Their flight path stays outside the silhouette of the main structure.
function birds(g: Ink, t: number) {
  for (let i = 0; i < 5; i++) {
    const u = (t / 22 + 0.23 - i * 0.023 + 1) % 1;
    const x = -30 + u * 643,
      y = 157 - 68 * u + Math.sin(u * 6.1) * 29 + (i % 3) * 14;
    const fade = Math.min(1, u * 10, (1 - u) * 8);
    const phase = (t * 0.47 + i * 0.26) % 1;
    const tilt = phase < 0.4 ? Math.sin(phase * TAU * 5) : 0;
    const w = 10 + (i % 3) * 2;
    g.fillStyle(white, 0.93 * fade);
    for (const s of [-1, 1]) {
      const tip = y - 6 + tilt * 8;
      const joint = y - 3 + tilt * 2;
      g.fillTriangle(
        x,
        y + 2,
        x + s * w * 0.42,
        joint,
        x + s * w * 0.61,
        joint + 2.35,
      );
      g.fillTriangle(
        x + s * w * 0.42,
        joint,
        x + s * w,
        tip,
        x + s * w * 0.61,
        joint + 2.35,
      );
    }
  }
}

function starlight(g: Ink, t: number) {
  for (let i = 0; i < 17; i++) {
    const x = ((i * 251) % 470) + (i % 2 === 0 ? 1050 : 40);
    const y = 21 + ((i * 127) % 140);
    const a = Math.max(0, Math.sin(t * (1.1 + (i % 4) * 0.13) + i * 1.34));
    glint(g, x, y, 1.6 + 3.8 * a, a * a * 0.87);
  }
}

const unit = (v: number) => Math.max(0, Math.min(1, v));
const converge = 2.55;
const duration = 4.85;

// The three rays take different paths and travel times, yet meet on one beat.
// A wide, low-opacity stroke blooms under a fine core and a train of sparks.
function echo(g: Ink, from: Point, lens: Point, index: number, t: number) {
  const start = 0.15 + index * 0.22;
  if (t < start || t >= converge + 0.44) return;
  const v = unit((t - start) / (converge - start));
  const front = v * (0.54 + 0.46 * v);
  const end = unit((converge + 0.44 - t) / 0.44);
  const fade = end * unit(v * 6);
  const tail = unit(front - 0.64 * end);
  const dx = from.x - lens.x,
    dy = from.y - lens.y;
  const centre = Math.abs(dx) < 100;
  const curve = (u: number) => {
    const r = 1 - u;
    return {
      x:
        lens.x +
        dx * r * (1 + u) +
        (centre ? 25 * Math.sin(u * TAU) : dx * 0.47 * u * r),
      y: lens.y + dy * r * r * (centre ? 1 + u : 1 - 0.58 * u),
    };
  };
  const points = Array.from({ length: 30 }, (_, i) =>
    curve(tail + ((front - tail) * i) / 29),
  );
  for (const [thickness, color, alpha] of [
    [21, amber, 0.1],
    [9, 0xff9524, 0.23],
    [4, amber, 0.85],
    [1.7, white, 1],
  ]) {
    g.lineStyle(thickness, color, fade * alpha).beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (let j = 1; j < points.length; j++) g.lineTo(points[j].x, points[j].y);
    g.strokePath();
  }
  for (let i = 0; i < 14; i++) {
    const offset = i / 14;
    const { x, y } = curve(front - (front - tail) * offset);
    const a = (1 - offset) * fade;
    if (i === 0) {
      g.fillStyle(0xffc249, a * 0.4).fillCircle(x, y, 12);
      glint(g, x, y, 18, a);
    } else {
      const scatter = Math.sin(i * 2.2 + t * 5) * (4 + 12 * offset);
      glint(g, x + scatter, y + Math.sin(i * 3.6) * 10, 2 + 5 * a, a);
    }
  }
}

function flourish(g: Ink, lens: Point, t: number) {
  const { x, y } = lens;
  const phase = unit((t - converge) / (duration - converge));
  const wave = 1 - (1 - phase) ** 3;
  for (let i = 0; i < 3; i++) {
    const u = unit((phase - i * 0.1) / 0.8);
    const radius = 18 + (119 + i * 28) * (1 - (1 - u) ** 2);
    const intensity = unit(15 * u) * (1 - u);
    g.lineStyle(7, amber, 0.18 * intensity).strokeCircle(x, y, radius);
    g.lineStyle(1.9, amber, intensity).strokeCircle(x, y, radius);
    g.lineStyle(1.3, white, intensity).strokeCircle(x, y, radius + 2);
  }
  for (let i = 0; i < 30; i++) {
    const a = (i * TAU) / 30 + 0.24 * wave;
    const r = 22 + (92 + (i % 4) * 17) * wave;
    const c = Math.cos(a),
      s = Math.sin(a);
    const alpha = unit(phase * 13) * (1 - phase);
    g.lineStyle(1.4, amber, alpha).lineBetween(
      x + r * c,
      y + r * s,
      x + (r + 12) * c,
      y + (r + 12) * s,
    );
    if (i % 2 === 0) glint(g, x + r * c, y + r * s, 4 + 6 * alpha, alpha);
  }
  glint(g, x, y, 58, (1 - phase) ** 3);
}

// The glass in the rendered plate is lit. Six overlapping blades mask it
// while asleep, leaving a small amber standby light inside the gold bezel.
function shutter(
  g: Ink,
  x: number,
  y: number,
  t: number,
  open: number,
  state: WorldSnapshot,
) {
  const phase = open * open * (3 - 2 * open);
  const radius = 15;
  const pupil = 1.7 + (radius - 1.7) * phase;
  const twist = phase * 0.76;
  for (let i = 0; i < 6; i++) {
    const start = twist + (i * TAU) / 6;
    const stop = start + TAU / 6;
    const offset = (1 - phase) * 0.66;
    g.fillStyle(i % 2 ? 0x1a283a : 0x2a4050, 1);
    g.beginPath();
    g.arc(x, y, radius, start, stop);
    g.lineTo(
      x + pupil * Math.cos(stop + offset),
      y + pupil * Math.sin(stop + offset),
    );
    g.arc(x, y, pupil, stop + offset, start + offset, true);
    g.closePath();
    g.fillPath();
  }
  const pulse = (1 - phase) * (0.72 + 0.25 * Math.cos(t * 2.5));
  g.fillStyle(amber, pulse).fillCircle(x, y, 2.6);
  for (const [i, item] of DISCOVERIES.entries()) {
    const theta = ((i - 1.75) * TAU) / 3;
    const found = state.discoveries.includes(item.id);
    g.lineStyle(
      found ? 2.5 : 1.5,
      found ? amber : 0x97b6c7,
      (found ? 1 : 0.4) * (1 - phase),
    );
    g.beginPath();
    g.arc(x, y, 25, theta - 0.72, theta + 0.72);
    g.strokePath();
  }
}

function wake(g: Ink, x: number, y: number, t: number) {
  // Fine illuminated arcs turn around the optical assembly. Concentric
  // tick marks echo the gold astrolabe built into the stone housing.
  g.lineStyle(1.8, white, 0.96);
  for (let i = 0; i < 3; i++) {
    const theta = t * 0.68 + (i * TAU) / 3;
    g.beginPath();
    g.arc(x, y, 26, theta, theta + 1.32);
    g.strokePath();
    glint(g, x + 26 * Math.cos(theta), y + 26 * Math.sin(theta), 5);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12 - t * 0.18;
    g.lineStyle(1.5, amber, 0.89);
    g.lineBetween(
      x + 31 * Math.cos(a),
      y + 31 * Math.sin(a),
      x + 35 * Math.cos(a),
      y + 35 * Math.sin(a),
    );
  }
  glint(g, x, y, 14 + 4 * Math.cos(t * 2));
}

/** Model-space anchors are exported with the floor geometry. The ambience
 * uses one graphics layer and a few additive lights below the moving avatar. */
export function createAtmosphere(
  scene: Phaser.Scene,
  def: SceneDefinition,
  playAwakening: boolean,
) {
  const ink = scene.add.graphics().setDepth(1);
  const effects = def.effects ?? [];
  const doors = def.nodes.flatMap((n) =>
    n.action.type === 'enter-scene' && n.effectPoint ? [n.effectPoint] : [],
  );
  let intro = def.id === 'hub' && playAwakening;
  const lights = effects
    .filter((f) => f.kind === 'eye')
    .map(({ x, y, width }) =>
      scene.add
        .image(x, y, 'archive-light')
        .setDisplaySize(width * 6, width * 6)
        .setDepth(1)
        .setTint(0xffce68)
        .setBlendMode('ADD'),
    );
  const treasures = def.nodes.flatMap((n) =>
    n.action.type === 'discover' && n.effectPoint
      ? [{ ...n.effectPoint, discovery: n.action.discovery }]
      : [],
  );
  let last = -Infinity;
  let elapsed = 0;
  return (time: number, reduced: boolean, state: WorldSnapshot) => {
    if (time - last < 1000 / 30) return;
    elapsed += Math.min(80, time - last) / 1000;
    last = time;
    const t = reduced ? 0 : elapsed;
    if (reduced || t >= duration) intro = false;
    const awake =
      def.id === 'hub' &&
      DISCOVERIES.every((d) => state.discoveries.includes(d.id));
    const aperture = !awake
      ? 0
      : intro
        ? unit((t - converge + 0.34) / 0.34)
        : 1;
    const brightness =
      def.id === 'hub'
        ? aperture
        : def.id === 'graduate' && Boolean(state.games.circuit)
          ? 0.82
          : 0.46;
    for (const light of lights)
      light.setAlpha(
        brightness * (reduced ? 1 : 0.84 + 0.16 * Math.sin(1.88 * t)),
      );
    ink.clear();
    for (const { x, y, discovery } of treasures) {
      if (state.discoveries.includes(discovery)) continue;
      const a = reduced ? 0.96 : 0.63 + 0.37 * Math.cos(t * 3.1);
      ink.fillStyle(0xd84918, 0.65 * a).fillCircle(x + 7, y - 8, 6.8);
      glint(ink, x + 7, y - 8, 7 + 4 * a, a);
    }
    if (!reduced) {
      if (def.id === 'hub') birds(ink, t);
      if (def.id === 'life' || def.id === 'undergraduate' || def.id === 'vault')
        starlight(ink, t);
    }
    for (const { kind, x, y, width, direction } of effects) {
      if (kind === 'eye' && def.id === 'hub') {
        if (aperture < 1) shutter(ink, x, y, t, aperture, state);
        if (intro) {
          const lens = { x, y };
          doors.forEach((door, i) => echo(ink, door, lens, i, t));
          if (t >= converge) flourish(ink, lens, t);
        }
        if (awake && (!intro || t >= converge)) wake(ink, x, y, t);
      }
      if (reduced) continue;
      if (kind === 'fall') {
        for (let i = 0; i < 10; i++) {
          const u = (((i * 7) % 11) / 11 - 0.45) * width;
          const phase = (t * (0.63 + 0.05 * (i % 4)) + i * 0.775) % 1;
          const top =
            y + u * direction * 0.537 + phase * phase * (def.height - y);
          ink.lineStyle(1.5, 0xfffbe5, Math.sin(phase * Math.PI) * 0.52);
          ink.lineBetween(x + u, top, x + u, top + 4 + phase * 13);
        }
      } else if (kind === 'steam') {
        for (let i = 0; i < 5; i++) {
          const a = (t * 0.33 + i * 0.2 + x * 0.03) % 1;
          const drift = 55 * a * a + Math.sin(a * 7 + t + x) * 5;
          ink.fillStyle(white, Math.sin(a * Math.PI) * 0.36);
          ink.fillCircle(x + drift, y - a * 103, width * (0.37 + 1.43 * a));
        }
      } else if (kind === 'orrery') {
        for (let i = 0; i < 3; i++) {
          const a = t * 0.42 + (i * TAU) / 3;
          const cx = x + width * Math.cos(a),
            cy = y + width * 0.41 * Math.sin(a) + width * 0.09 * Math.cos(a);
          ink.fillStyle(amber, 0.95).fillCircle(cx, cy, 5);
          glint(ink, cx, cy, 7.6);
        }
      } else if (kind === 'moon') {
        for (let i = 0; i < 7; i++) {
          const a = t * 0.066 + (i * TAU) / 7,
            r = width * (0.65 + 0.12 * (i % 3));
          glint(
            ink,
            x + r * Math.cos(a),
            y + r * 0.83 * Math.sin(a),
            5 + 2 * Math.cos(t * 1.8 + i),
            0.65 + 0.34 * Math.sin(i * 4 + t),
          );
        }
      }
    }
  };
}
