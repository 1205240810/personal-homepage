import type { InteractionNode, Point, WorldProjection } from './types';
import type { ExplorerDirection } from './jointed-player';

/** Spend the whole frame's distance on the validated polyline. Steering inertia
 * must never cut a corner, overshoot a short segment or feed a blocked route. */
export function followRoute(start: Point, route: Point[], budget: number) {
  let position = start;
  let travelled = 0;
  while (route.length && budget > 0) {
    const { x, y } = route[0];
    const dx = x - position.x,
      dy = y - position.y;
    const gap = Math.hypot(dx, dy);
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

/** Preserve the current axis near a diagonal, where tiny steering corrections
 * would otherwise alternate profile and front/back sprites every frame. */
export function facingFor(
  dx: number,
  dy: number,
  last: ExplorerDirection,
): ExplorerDirection {
  if (!dx && !dy) return last;
  const profile = last === 1 || last === 2;
  if (Math.abs(dx) > Math.abs(dy) * (profile ? 0.78 : 1.18))
    return dx > 0 ? 2 : 1;
  return dy > 0 ? 0 : 3;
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

/** Frame the robot's head outdoors and the work surfaces in each cabin.
 * Within this framing the camera stays put. Outside it the feet pull the
 * frame just far enough to leave space for the body and interaction prompt. */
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
    const rx = Math.max(min, n.effectPoint ? 26 : 36);
    const ry = Math.max(
      min,
      n.effectPoint ? 23 : n.category === 'exit' ? 22 : 46,
    );
    const d =
      ((point.x - center.x) / rx) ** 2 + ((point.y - center.y) / ry) ** 2;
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
