import type { InteractionNode, Point, WorldProjection } from './types';
import {
  GROUND_DEPTH,
  HEIGHT_SCALE,
  STAIR_STRIDE,
  WALK_STRIDE,
  RUN_STRIDE,
  frameFor,
  type ExplorerDirection,
} from './jointed-player.ts';

/** Spend the whole frame's distance on the validated polyline. Steering inertia
 * must never cut a corner, overshoot a short segment or feed a blocked route. */
export function followRoute(
  start: Point,
  route: Point[],
  budget: number,
  depth = 1,
) {
  let position = start;
  let travelled = 0;
  while (route.length && budget > 0) {
    const { x, y } = route[0];
    const dx = x - position.x,
      dy = y - position.y;
    const gap = Math.hypot(dx, dy / depth);
    if (gap > budget) {
      position = {
        x: position.x + dx * (budget / gap),
        y: position.y + dy * (budget / gap),
      };
      travelled += budget;
      break;
    }
    position = { x, y };
    travelled += gap;
    budget -= gap;
    route.shift();
  }
  return { position, travelled };
}

const wrap = (v: number) => ((v % 8) + 8) % 8;
const deltaDirection = (a: number, b: number) => wrap(b - a + 4) - 4;

/** Convert projected motion into heading in the ground plane. Retain the
 * previous sector for another 5 degrees near its boundary to avoid chatter. */
export function facingFor(
  dx: number,
  dy: number,
  last: ExplorerDirection,
  depth = GROUND_DEPTH,
): ExplorerDirection {
  if (!dx && !dy) return last;
  const heading = (Math.atan2(dx, dy / depth) * 4) / Math.PI;
  if (Math.abs(deltaDirection(last, heading)) < 0.61) return last;
  return wrap(Math.round(heading)) as ExplorerDirection;
}

/** Ramp up and settle with intermediate poses, preserving the stride as
 * routes are redirected. Speed and distance are in model units per second
 * and model units, after undoing projection and scene scale. */
export class Gait {
  private heading = 4;
  private target: ExplorerDirection = 4;
  private phase = 0.25;
  private amount = 0;
  private running = false;
  direction: ExplorerDirection = 4;
  frame = 0;
  face(dx: number, dy: number) {
    this.direction = facingFor(dx, dy, this.direction);
    this.heading = this.target = this.direction;
  }
  rest() {
    this.heading = this.target = this.direction;
    this.phase = 0.25;
    this.frame = 0;
    this.amount = 0;
    this.running = false;
  }
  advance(
    dx: number,
    dy: number,
    distance: number,
    depth: number,
    dt: number,
    onStairs: boolean,
    reduced: boolean,
  ) {
    const moving = distance > 1e-6;
    if (moving) this.target = facingFor(dx, dy, this.target, depth);
    const turn = deltaDirection(this.heading, this.target),
      limit = reduced ? 4 : dt * 27;
    this.heading = wrap(this.heading + Math.max(-limit, Math.min(limit, turn)));
    this.direction = wrap(Math.round(this.heading)) as ExplorerDirection;
    const speed = dt > 0 ? distance / dt : 0;
    this.running = !onStairs && speed > (this.running ? 168 : 192);
    const target = moving ? 1 : 0;
    this.amount = reduced
      ? target
      : this.amount +
        (target - this.amount) * (1 - Math.exp(-dt * (moving ? 27 : 21)));
    const climbing = onStairs && depth > GROUND_DEPTH + 0.14;
    const stride = this.running
      ? RUN_STRIDE
      : climbing
        ? STAIR_STRIDE
        : WALK_STRIDE;
    this.phase = (this.phase + distance / stride) % 1;
    this.frame = frameFor(this.phase, this.running, this.amount, climbing);
    if (!moving && !this.frame) this.phase = 0.25;
  }
}

/** Climbing adds vertical displacement to the projected run. Undo some
 * of that extra height before deciding heading, speed and stride length. */
export function stairDepth(stair?: { rise: number; run: number }) {
  if (!stair || stair.run <= 0) return GROUND_DEPTH;
  const slope = Math.abs(stair.rise / stair.run);
  // The architectural axes run at 45 degrees in the ground plane.
  return GROUND_DEPTH + Math.SQRT2 * slope * HEIGHT_SCALE;
}

export function cameraProjection(
  x: number,
  y: number,
  scale: number,
  moving: boolean,
  targetId: string | null,
): WorldProjection {
  return { left: -x * scale, top: -y * scale, scale, moving, targetId };
}

/** Keep the upper terraces in view when the viewport crops the scene.
 * Follow the player only at the margins, leaving room above the hood. */
export function sceneViewTop(
  feet: number,
  height: number,
  worldHeight: number,
) {
  const crop = Math.max(0, worldHeight - height);
  const upper = Math.min(worldHeight * 0.14, height * 0.4);
  const lower = Math.min(worldHeight * 0.09, height * 0.28);
  const top = Math.max(
    feet + lower - height,
    Math.min(crop * 0.24, feet - upper),
  );
  return Math.max(0, Math.min(crop, top));
}

export function unproject(view: WorldProjection, x: number, y: number): Point {
  return { x: (x - view.left) / view.scale, y: (y - view.top) / view.scale };
}

/** Compare distances in screen space. Close or overlapping props must not
 * depend on scene insertion order. Keep door thresholds and exits tappable. */
export function hitNode(
  nodes: InteractionNode[],
  point: Point,
  scale: number,
  touch: boolean,
) {
  let best: InteractionNode | undefined;
  let score = Infinity;
  for (const n of nodes) {
    const center = n.effectPoint ?? {
      x: n.x,
      y: n.y - (n.category === 'exit' ? 4 : 27),
    };
    const min = (touch ? 23 : 13) / scale;
    const door = n.action.type === 'enter-scene' || n.id === 'private-door';
    const rx = Math.max(min, door ? 36 : n.effectPoint ? 26 : 36);
    const ry = Math.max(
      min,
      door && n.category !== 'exit' ? 43 : n.effectPoint ? 23 : 46,
    );
    // The diamond sits above the threshold. Extend the hit area down the
    // face of the door, keeping a shallow margin below the sill so nearby
    // floor taps can still be used to walk without entering.
    let x = center.x,
      y = center.y;
    if (door && n.y > center.y) {
      const t = Math.max(
        0,
        Math.min(1, (point.y - center.y) / (n.y - center.y)),
      );
      x += t * (n.x - center.x) * 0.35;
      y += t * (n.y - center.y);
    }
    const h = door && point.y > y ? Math.max(min, 18) : ry;
    const d = ((point.x - x) / rx) ** 2 + ((point.y - y) / h) ** 2;
    if (d <= 1 && d < score) {
      best = n;
      score = d;
    }
  }
  return best;
}

export type Press = {
  id: number;
  x: number;
  y: number;
  time: number;
  touch: boolean;
};
export function stillTap(
  press: Press,
  event: Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY' | 'timeStamp'>,
) {
  return (
    press.id === event.pointerId &&
    event.timeStamp - press.time <= 650 &&
    Math.hypot(event.clientX - press.x, event.clientY - press.y) <=
      (press.touch ? 10 : 5)
  );
}

/** A diagonal key follows a building axis, but the door and the next flight
 * can be offset by half a landing. Steer gently into a nearby stair mouth
 * when the intended axis is unambiguous. The same collision checks still
 * apply. Touch steering and click routes keep their own precise headings. */
export function landingDirection(
  point: Point,
  dx: number,
  dy: number,
  stairs: { outline: number[][] }[] | undefined,
) {
  if (!dx || !dy || !stairs) return { x: dx, y: dy };
  for (const { outline } of stairs) {
    // The first edge is the foot of a flight, the opposite edge its top.
    const [a, b, c, d] = outline;
    const start = dy < 0 ? a : c,
      end = dy < 0 ? b : d;
    if (Math.sign(c[0] + d[0] - a[0] - b[0]) !== -dx * dy) continue;
    const x = (start[0] + end[0]) / 2 - point.x;
    const y = ((start[1] + end[1]) / 2 - point.y) / GROUND_DEPTH;
    const ahead = (x * dx + y * dy) / 2;
    const offset = (x * dy - y * dx) / 2;
    const width = Math.abs(end[0] - start[0]);
    if (ahead < 0 || ahead > width * 2 || Math.abs(offset) > width) continue;
    const miss = Math.max(0, Math.abs(offset) - width * 0.18);
    const steer = Math.sign(offset) * Math.min(0.78, miss / Math.max(8, ahead));
    return { x: dx + steer * dy, y: dy - steer * dx };
  }
  return { x: dx, y: dy };
}
