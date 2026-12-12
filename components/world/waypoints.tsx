import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CircuitBoard,
  DoorOpen,
  FolderGit2,
  Gamepad2,
  UserRound,
  Notebook,
} from 'lucide-react';
import type {
  InteractionNode,
  SceneDefinition,
  WorldProjection,
} from '@/lib/world/types';

export function waypointName(n: InteractionNode) {
  switch (n.id) {
    case 'all-articles':
      return '全部文章';
    case 'arcade-terminal':
      return '游戏室';
    case 'circuit-console':
      return '电路解谜';
    default:
      return n.label;
  }
}
export function WaypointIcon({ node: n }: { node: InteractionNode }) {
  const Icon =
    n.action.type === 'enter-scene'
      ? DoorOpen
      : n.id === 'arcade-terminal'
        ? Gamepad2
        : n.category === 'blog'
          ? BookOpen
          : n.category === 'profile'
            ? UserRound
            : n.category === 'projects'
              ? FolderGit2
              : n.category === 'play'
                ? CircuitBoard
                : Notebook;
  return <Icon size={17} aria-hidden />;
}
export const visibleStops = (scene: SceneDefinition) =>
  scene.nodes.filter((n) => !n.hidden && n.category !== 'exit');

export type MarkerHandle = { project: (view: WorldProjection) => void };

type Box = { x: number; y: number; halfW: number; halfH: number };
const overlaps = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < a.halfW + b.halfW &&
  Math.abs(a.y - b.y) < a.halfH + b.halfH;
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));

// Anchor each diamond at the object. Float its name into the closest
// free space. The walk menu lists every destination, including distant
// buildings beyond the edges of a portrait camera.
export function Waypoints({
  ref,
  scene,
  near,
  target,
  walk,
  hidden,
}: {
  ref: Ref<MarkerHandle>;
  scene: SceneDefinition;
  near: string | undefined;
  target: string | null;
  walk: (id: string) => void;
  hidden: boolean;
}) {
  const layer = useRef<HTMLElement>(null);
  const last = useRef<WorldProjection | null>(null);
  const draw = useRef<(v: WorldProjection) => void>(() => {});
  useImperativeHandle(
    ref,
    () => ({
      project(v) {
        last.current = v;
        draw.current(v);
      },
    }),
    [],
  );
  useLayoutEffect(() => {
    const el = layer.current!;
    const markers = Array.from(el.querySelectorAll('button')).map((button) => ({
      button,
      tag: button.querySelector<HTMLElement>('.waypoint-tag')!,
      x: Number(button.dataset.x),
      y: Number(button.dataset.y),
      width: 0,
    }));
    let w = 0,
      h = 0,
      top = 0,
      bottom = 0;
    const paint = (v: WorldProjection) => {
      if (!w || !h) return;
      const points = markers.map((m) => {
        const x = v.left + m.x * v.scale,
          y = v.top + m.y * v.scale;
        return {
          ...m,
          across: m.x / scene.width,
          x,
          y,
          edge: x < 22 ? 'left' : x > w - 22 ? 'right' : '',
        };
      });
      const playerH = v.playerHeight ?? Math.min(106, h * 0.12);
      const player =
        v.playerX !== undefined && v.playerY !== undefined
          ? {
              x: v.playerX,
              y: v.playerY - playerH / 2,
              halfW: playerH * 0.28 + 6,
              halfH: playerH / 2 + 7,
            }
          : null;
      const busy: Box[] = player ? [player] : [];
      const onScreen = points.filter(
        (p) => !p.edge && p.y >= top && p.y <= bottom,
      );
      const nearest = (edge: string) =>
        points
          .filter((p) => p.edge === edge)
          .sort((a, b) => Math.abs(a.x - w / 2) - Math.abs(b.x - w / 2))[0];
      const shown = [...onScreen, nearest('left'), nearest('right')];
      for (const p of points) {
        const hide = !shown.includes(p);
        if (p.button.hidden !== hide) p.button.hidden = hide;
      }
      for (const p of onScreen)
        busy.push({ x: p.x, y: p.y, halfW: 15, halfH: 15 });
      for (const p of shown) {
        if (!p) continue;
        const { button, tag, edge } = p;
        const halfW = (p.width + (edge ? 22 : 0)) / 2 + 4,
          halfH = 22;
        const margin = 8 + halfW;
        const x =
          edge === 'left' ? margin : edge === 'right' ? w - margin : p.x;
        const y = clamp(p.y, top, bottom);
        const centred = clamp(x, margin, w - margin);
        // The three courtyard doors already have a diamond in the artwork.
        // Lead their names out over the open sky, clear of the rooftop sculpture.
        const door = scene.id === 'hub' && !edge;
        const middle = Math.abs(p.across - 0.5) < 0.09;
        const side = p.across < 0.41 ? -1 : 1;
        const reach = (middle ? 134 : 196) * v.scale;
        const outside = x + side * (reach + halfW);
        const room = side === 1 ? w - margin - x : x - margin;
        const trials = edge
          ? [
              [x, y],
              [x, y - 48],
              [x, y + 48],
              [x, y - 96],
              [x, y + 96],
            ]
          : [
              ...(door && room >= halfW + 30 ? [[outside, y]] : []),
              [centred, y - 39],
              [centred, y + 39],
              [x + halfW + 18, y],
              [x - halfW - 18, y],
              [centred, y - 73],
              [centred, y + 73],
            ];
        const boxes = trials.map(([tx, ty]) => ({
          x: clamp(tx, margin, w - margin),
          y: clamp(ty, top, bottom),
          halfW,
          halfH,
        }));
        const label =
          boxes.find((b) => !busy.some((z) => overlaps(b, z))) ?? boxes[0];
        busy.push(label);
        const px = edge ? label.x : x,
          py = edge ? label.y : y;
        const leader =
          door && label.y === y && Math.abs(label.x - px) > halfW + 20
            ? label.x - px
            : 0;
        const length = Math.max(0, Math.abs(leader) - halfW - 10) + 'px';
        if (button.style.getPropertyValue('--leader') !== length)
          button.style.setProperty('--leader', length);
        const direction = leader < 0 ? 'left' : 'right';
        if (button.dataset.line !== direction) button.dataset.line = direction;
        const over = String(
          !edge && !!player && overlaps(player, { x, y, halfW: 12, halfH: 12 }),
        );
        if (button.dataset.edge !== edge) button.dataset.edge = edge;
        if (button.dataset.overPlayer !== over)
          button.dataset.overPlayer = over;
        const pos = 'translate3d(' + px + 'px,' + py + 'px,0)';
        if (button.style.transform !== pos) button.style.transform = pos;
        const tx = 22 + label.x - px + 'px',
          ty = 22 + label.y - py + 'px';
        if (tag.style.left !== tx) tag.style.left = tx;
        if (tag.style.top !== ty) tag.style.top = ty;
      }
    };
    draw.current = paint;
    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      const shell = el.closest('.expedition');
      const head = shell?.querySelector('.exp-head')?.getBoundingClientRect();
      const dock = shell?.querySelector('.exp-dock')?.getBoundingClientRect();
      const origin = el.getBoundingClientRect().top;
      top = (head ? head.bottom - origin : 54) + 23;
      bottom = (dock ? dock.top - origin : h - 54) - 23;
      // Cache intrinsic widths once per resize. Camera movement only writes
      // transforms and label offsets and never forces a layout read.
      for (const m of markers) {
        const wasHidden = m.button.hidden;
        m.button.hidden = false;
        m.width =
          m.tag.querySelector('span')!.getBoundingClientRect().width + 22;
        m.button.hidden = wasHidden;
      }
      if (last.current) paint(last.current);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => {
      observer.disconnect();
      draw.current = () => {};
    };
  }, [scene, hidden]);
  return (
    <nav
      className="waypoints"
      ref={layer}
      hidden={hidden}
      data-scene={scene.id}
      aria-label="场景中的目的地"
    >
      {visibleStops(scene).map((n) => {
        const point = n.effectPoint ?? { x: n.x, y: n.y - 25 };
        const name = waypointName(n);
        return (
          <button
            key={n.id}
            type="button"
            className="waypoint"
            data-x={point.x}
            data-y={point.y}
            data-active={target === n.id || near === n.id}
            aria-label={near === n.id ? '打开' + name : '走到' + name}
            title={n.hint}
            onClick={() => walk(n.id)}
          >
            <span className="waypoint-tag">
              <ArrowLeft className="waypoint-left" size={17} aria-hidden />
              <span>{name}</span>
              <ArrowRight className="waypoint-right" size={17} aria-hidden />
            </span>
            <span className="waypoint-pin" aria-hidden />
          </button>
        );
      })}
    </nav>
  );
}
