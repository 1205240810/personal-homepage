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
import { DISTRICTS } from '@/lib/world/registry';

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
// Move the DOM labels with Phaser's rendered camera, without rendering the
// whole React tree on every frame. The dock also lists destinations off screen.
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
      x: Number(button.dataset.x),
      y: Number(button.dataset.y),
    }));
    let w = el.clientWidth,
      h = el.clientHeight;
    const paint = (v: WorldProjection) => {
      // In portrait a whole desk can sit outside the camera. Show the
      // nearest destination on each side, leaving the rest in the dock.
      const points = markers.map((m) => ({
        button: m.button,
        x: v.left + m.x * v.scale,
        y: v.top + m.y * v.scale,
      }));
      const withinHeight = points.filter((p) => p.y >= 22 && p.y <= h - 22);
      const left = withinHeight
        .filter((p) => p.x < 22)
        .sort((a, b) => b.x - a.x)[0];
      const right = withinHeight
        .filter((p) => p.x > w - 22)
        .sort((a, b) => a.x - b.x)[0];
      for (const p of points) {
        const { button, x, y } = p;
        const edge =
          w < h && scene.id !== 'hub'
            ? p === left
              ? 'left'
              : p === right
                ? 'right'
                : ''
            : '';
        const off = !edge && (x < 22 || x > w - 22 || y < 12 || y > h - 10);
        if (button.hidden !== off) button.hidden = off;
        if (off) continue;
        const px = edge === 'left' ? 30 : edge === 'right' ? w - 30 : x;
        // Keep the off-screen workbench away from the central log label.
        const py = edge === 'right' && scene.id === 'graduate' ? y + 60 : y;
        button.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)';
        const side = x > w - 104 ? 'left' : x < 104 ? 'right' : 'center';
        const below = String(y < 74);
        if (button.dataset.edge !== edge) button.dataset.edge = edge;
        if (button.dataset.side !== side) button.dataset.side = side;
        if (button.dataset.below !== below) button.dataset.below = below;
      }
    };
    draw.current = paint;
    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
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
        const i = DISTRICTS.findIndex((d) => d.nodeId === n.id);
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
              {i >= 0 ? <b>0{i + 1}</b> : <WaypointIcon node={n} />}
              <ArrowLeft className="waypoint-left" size={17} aria-hidden />
              {name}
              <ArrowRight className="waypoint-right" size={17} aria-hidden />
            </span>
            <span className="waypoint-pin" aria-hidden />
          </button>
        );
      })}
    </nav>
  );
}
