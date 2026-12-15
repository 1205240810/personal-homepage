import { memo } from 'react';
import {
  simulateStudy,
  antBounds,
  type AntStudy,
  type World,
} from '@/lib/games/langton';
import type { View } from '../canvas-view';

export const ANT_INKS = [
  '#263c43',
  '#f5be57',
  '#da523d',
  '#599e96',
  '#7c5c9e',
  '#227499',
  '#d1825b',
  '#b04c70',
  '#537653',
  '#829690',
  '#775f41',
  '#2f667a',
  '#8d464a',
  '#7b835b',
  '#be6c99',
];
export const ANT_NIGHT = [
  '#89d7d3',
  '#ffb350',
  '#ff7158',
  '#89acfc',
  '#d895ff',
  '#51b79e',
  '#d28873',
  '#ed7ca8',
  '#bec86c',
  '#97a3b2',
  '#dbaf95',
  '#6aa4bc',
  '#e29b9a',
  '#b5bc83',
  '#ffcfe9',
];

/** Sample the live grid into a compact stamp. Paths stay short on small displays. */
function imprint(world: World) {
  const { size, x, y } = antBounds(world);
  const paths = new Map<number, string>();
  const square = 32;
  for (let row = 0; row < square; row++) {
    for (let col = 0; col < square; col++) {
      const cx = Math.floor(x - size / 2 + ((col + 0.5) * size) / square);
      const cy = Math.floor(y - size / 2 + ((row + 0.5) * size) / square);
      const v = world.cells[cy * world.width + cx];
      if (!v) continue;
      paths.set(v, (paths.get(v) ?? '') + 'M' + col + ' ' + row + 'h1v1h-1z');
    }
  }
  return [...paths];
}
export const AntStamp = memo(function AntStamp({ study }: { study: AntStudy }) {
  return (
    <svg
      className="ant-stamp"
      aria-hidden="true"
      viewBox="-2 -2 36 36"
      shapeRendering="crispEdges"
    >
      {imprint(simulateStudy(study)).map(([i, d]) => (
        <path key={i} d={d} fill={ANT_INKS[i - 1]} />
      ))}
    </svg>
  );
});

export function drawAnt(
  ctx: CanvasRenderingContext2D,
  v: View,
  w: World,
  tech: boolean,
) {
  const paper = tech ? '#102a36' : '#faf1db';
  const carmine = tech ? '#ff9974' : '#bd3822';
  const dark = tech ? '#351816' : '#631e15';
  // Micro scale has an open compass. The close-up leaves the coloured square visible at the edge.
  for (const a of w.ants) {
    const r = Math.max(6, Math.min(17, v.cell * 0.57));
    ctx.save();
    ctx.translate(v.x + (a.x + 0.5) * v.cell, v.y + (a.y + 0.5) * v.cell);
    ctx.rotate((a.dir * Math.PI) / 2);
    ctx.strokeStyle = paper;
    ctx.lineWidth = 4;
    if (v.cell < 12) {
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 3, (4 * Math.PI) / 3);
      ctx.lineTo(0, -r - 6);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = carmine;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const side of [-1, 1]) {
        for (const i of [-1, 0, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, i * r * 0.26);
          ctx.lineTo(side * r * 0.61, i * r * 0.55);
          ctx.lineTo(side * r * 0.83, i * r * 0.76 + r * 0.12);
          ctx.lineWidth = 4.1;
          ctx.strokeStyle = paper;
          ctx.stroke();
          ctx.lineWidth = 2;
          ctx.strokeStyle = dark;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(side * r * 0.19, -r * 0.59);
        ctx.lineTo(side * r * 0.43, -r * 1.01);
        ctx.lineTo(side * r * 0.67, -r * 1.1);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = paper;
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = carmine;
        ctx.stroke();
      }
      for (const [cy, rx, ry] of [
        [0.48, 0.38, 0.43],
        [-0.06, 0.29, 0.32],
        [-0.56, 0.37, 0.33],
      ]) {
        ctx.beginPath();
        ctx.ellipse(0, r * cy, r * rx, r * ry, 0, 0, 2 * Math.PI);
        ctx.fillStyle = carmine;
        ctx.fill();
        ctx.strokeStyle = paper;
        ctx.lineWidth = 1.35;
        ctx.stroke();
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.ellipse(
          -0.108 * r,
          (cy - 0.11) * r,
          0.098 * r,
          0.074 * r,
          -0.4,
          0,
          2 * Math.PI,
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
export function antGrid(
  ctx: CanvasRenderingContext2D,
  v: View,
  w: World,
  tech: boolean,
  width: number,
  height: number,
) {
  const stride = v.cell > 7 ? 1 : v.cell > 1 ? 8 : 16;
  ctx.fillStyle = tech ? 'rgba(145,218,226,.085)' : 'rgba(109,69,37,.082)';
  for (let i = 0; i <= w.width; i += stride) {
    const dx = v.x + i * v.cell,
      dy = v.y + i * v.cell;
    if (dx >= 0 && dx <= width)
      ctx.fillRect(
        dx,
        Math.max(v.y, 0),
        i % 8 === 0 ? 1 : 0.68,
        Math.min(height, v.y + w.height * v.cell) - Math.max(v.y, 0),
      );
    if (dy >= 0 && dy <= height)
      ctx.fillRect(
        Math.max(v.x, 0),
        dy,
        Math.min(width, v.x + w.width * v.cell) - Math.max(v.x, 0),
        i % 8 === 0 ? 1 : 0.68,
      );
  }
}
