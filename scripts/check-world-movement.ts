import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GROUND_DEPTH,
  WALK_STRIDE,
  RUN_STRIDE,
  STAIR_STRIDE,
  footstep,
  frameFor,
  poseFor,
  POSES,
} from '../lib/world/jointed-player.ts';
import { insidePolygon } from '../lib/world/geometry.ts';
import { SCENES, getScene } from '../lib/world/registry.ts';
import {
  clearSegment,
  stageRoute,
  traversable,
  slideMove,
  nearestFloor,
} from '../lib/world/navigation.ts';
import {
  followRoute,
  facingFor,
  Gait,
  landingDirection,
  stairDepth,
  hitNode,
  cameraProjection,
  sceneViewTop,
  unproject,
  stillTap,
} from '../lib/world/movement.ts';
import {
  isInteractionKey,
  shouldCaptureWorldKey,
} from '../lib/world/keyboard.ts';

void test('沿折线消耗同样路程，低帧率也不抄近路、不丢掉拐角后的余量', () => {
  const path = [
    { x: 10, y: 0 },
    { x: 10, y: 1 },
    { x: 10, y: 1 },
    { x: 20, y: 1 },
  ];
  const start = { x: 0, y: 0 };
  const route = path.slice();
  const once = followRoute(start, route, 15);
  assert.deepEqual(once, { position: { x: 14, y: 1 }, travelled: 15 });
  let position = start;
  for (let i = 0; i < 15; i++)
    position = followRoute(position, path, 1).position;
  assert.deepEqual(position, once.position);
  assert.deepEqual(followRoute(position, path, 20), {
    position: { x: 20, y: 1 },
    travelled: 6,
  });
  assert.equal(path.length, 0);
});

void test('从每个出生点或交互物出发，都能沿合法路线到达本场景的所有目标', () => {
  for (const scene of SCENES)
    for (const start of [...Object.values(scene.spawnPoints), ...scene.nodes])
      for (const node of scene.nodes) {
        const route = stageRoute(start, node, scene);
        assert.ok(route, `${scene.id}: ${node.id}`);
        let position = start;
        for (const corner of route) {
          assert.ok(
            clearSegment(position, corner, scene.walkable, scene.obstacles),
          );
          position = corner;
        }
        position = start;
        for (let i = 0; route.length && i < 3000; i++) {
          const next = followRoute(
            position,
            route,
            [1.2, 9.7, 2.4, 3.6][i % 4],
          );
          assert.ok(
            traversable(next.position, scene.walkable, scene.obstacles),
          );
          position = next.position;
        }
        assert.deepEqual(position, { x: node.x, y: node.y });
      }
});

void test('八向朝向还原地面投影，边界微动不抖，停下保留最后方向', () => {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    assert.equal(
      facingFor(Math.sin(angle), Math.cos(angle) * GROUND_DEPTH, 4),
      i,
    );
  }
  assert.equal(facingFor(0.47, GROUND_DEPTH, 0), 0);
  assert.equal(facingFor(0.47, GROUND_DEPTH, 1), 1);
  assert.equal(facingFor(0.61, GROUND_DEPTH, 0), 1);
  assert.equal(facingFor(0, 0, 3), 3);
});

void test('平路和楼梯以地面距离计步，斜向上楼保持建筑轴朝向', () => {
  for (const depth of [stairDepth(), stairDepth({ rise: 1.6, run: 3.5 })]) {
    const route = [{ x: 20, y: -20 * depth }];
    const result = followRoute({ x: 0, y: 0 }, route, 10 * Math.SQRT2, depth);
    assert.ok(Math.abs(result.position.x - 10) < 1e-10);
    assert.ok(Math.abs(result.position.y + 10 * depth) < 1e-10);
    assert.equal(facingFor(result.position.x, result.position.y, 4, depth), 3);
  }
});

void test('支撑脚抵消前进量，抬脚有离地高度，上下楼前脚高度相反', () => {
  for (const [stride, run, grade] of [
    [WALK_STRIDE, false, 0],
    [RUN_STRIDE, true, 0],
    [STAIR_STRIDE, false, 0.3],
    [STAIR_STRIDE, false, -0.3],
  ] as const) {
    const start = footstep(0, run, 1, -1, grade);
    const stance = footstep(0.25, run, 1, -1, grade);
    assert.ok(Math.abs(stance.y + stride * 0.25 - start.y) < 1e-10);
    assert.equal(stance.lift, 0);
    assert.ok(footstep(0.74, run, 1, -1, grade).lift > 0);
    assert.equal(Math.sign(start.ground), Math.sign(grade));
  }
});

void test('贴图帧与步态采样一一对应，转身和停步经过中间姿势', () => {
  for (let i = 0; i < POSES; i++) {
    const { phase, run, amount, grade } = poseFor(i, 3);
    assert.equal(frameFor(phase, run, amount, grade !== 0), i);
  }
  const gait = new Gait();
  const step = (d: number) =>
    gait.advance(0, d, d, GROUND_DEPTH, 1 / 60, false, false);
  step(5);
  step(5);
  assert.notEqual(gait.direction, 0);
  assert.notEqual(gait.direction, 4);
  for (let i = 0; i < 12; i++) step(5);
  assert.equal(gait.direction, 0);
  assert.ok(poseFor(gait.frame, 0).run);
  step(0);
  assert.notEqual(gait.frame, 0);
  for (let i = 0; i < 12; i++) step(0);
  assert.equal(gait.frame, 0);
  assert.equal(gait.direction, 0);
});

void test('相同路程在不同帧率下步态一致，楼梯切换为抬脚动作', () => {
  const walk = (fps: number) => {
    const gait = new Gait();
    for (let i = 0; i < fps; i++)
      gait.advance(1, 0, 150 / fps, GROUND_DEPTH, 1 / fps, false, false);
    return gait;
  };
  const gait = walk(30);
  assert.equal(gait.frame, walk(120).frame);
  const depth = stairDepth({ rise: 1, run: 3 });
  gait.advance(1, -depth, 3, depth, 1 / 60, true, true);
  assert.ok(poseFor(gait.frame, gait.direction).grade > 0);
  gait.advance(-1, depth, 3, depth, 1 / 60, true, true);
  assert.ok(poseFor(gait.frame, gait.direction).grade < 0);
});

void test('斜墙滑步与墙平行，近距离点偏可以落到地面，远处不会误走', () => {
  const floor = [
    [
      [0, 0],
      [200, 80],
      [200, 180],
      [0, 100],
    ],
  ];
  const p = { x: 70, y: 37.05 };
  const next = slideMove(p, { x: 2, y: 0 }, floor);
  assert.ok(next.x > p.x);
  assert.ok(Math.abs(next.y - p.y - (next.x - p.x) * 0.4) < 1e-8);
  const goal = nearestFloor({ x: 70, y: 33 }, 10, floor);
  assert.ok(goal && traversable(goal, floor));
  assert.equal(nearestFloor({ x: 70, y: 0 }, 10, floor), null);
});

void test('相机 CSS 坐标可逆，重叠物件取最近者，触控有独立命中下限', () => {
  const view = cameraProjection(143.4, 23.7, 1.625, true, 'folded-page');
  const nodes = getScene('undergraduate').nodes;
  const p = nodes.find((n) => n.id === 'folded-page')!.effectPoint!;
  const roundTrip = unproject(
    view,
    view.left + p.x * view.scale,
    view.top + p.y * view.scale,
  );
  assert.ok(Math.hypot(roundTrip.x - p.x, roundTrip.y - p.y) < 1e-8);
  for (const order of [nodes, nodes.slice().reverse()])
    assert.equal(hitNode(order, roundTrip, 0.4, true)?.id, 'folded-page');
  assert.equal(
    hitNode(nodes, { x: p.x + 44, y: p.y }, 0.4, true)?.id,
    'folded-page',
  );
  assert.equal(hitNode(nodes, { x: p.x + 44, y: p.y }, 0.4, false), undefined);
});

void test('拖动、长按和第二根手指不会被当成点击', () => {
  const press = { id: 1, x: 7, y: 10, time: 50, touch: true };
  const event = { pointerId: 1, clientX: 10, clientY: 12, timeStamp: 230 };
  assert.ok(stillTap(press, event));
  assert.ok(!stillTap(press, { ...event, clientX: 20 }));
  assert.ok(!stillTap(press, { ...event, pointerId: 2 }));
  assert.ok(!stillTap(press, { ...event, timeStamp: 900 }));
});

void test('宽屏保留上层平台和脚下空间，边缘跟随连续，完整高度无裁切', () => {
  const top = sceneViewTop(710, 760, 900);
  assert.ok(top >= 31 && top <= 40);
  assert.equal(sceneViewTop(450, 760, 900), top);
  assert.equal(sceneViewTop(95, 760, 900), 0);
  assert.equal(sceneViewTop(860, 760, 900), 140);
  assert.equal(sceneViewTop(710, 900, 900), 0);
  for (let y = 0; y < 900; y++) {
    const delta = sceneViewTop(y + 1, 760, 900) - sceneViewTop(y, 760, 900);
    assert.ok(delta >= 0 && delta <= 1);
  }
});

void test('三种互动键只在场景中触发一次，输入法、对话和系统快捷键不触发', () => {
  const base = {
    code: 'Space',
    target: null,
    repeat: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    defaultPrevented: false,
    isComposing: false,
  };
  for (const code of ['Space', 'KeyE', 'Enter', 'NumpadEnter'])
    assert.ok(isInteractionKey({ ...base, code }));
  assert.ok(!isInteractionKey({ ...base, code: 'Escape' }));
  for (const flag of [
    'repeat',
    'ctrlKey',
    'altKey',
    'metaKey',
    'defaultPrevented',
    'isComposing',
  ])
    assert.ok(!isInteractionKey({ ...base, [flag]: true }));
  for (const tag of ['input', 'button', 'dialog', '[role="dialog"]']) {
    const target = Object.assign(new EventTarget(), {
      closest: (selector: string) => selector.split(',').includes(tag),
    });
    assert.ok(!isInteractionKey({ ...base, target }));
    assert.ok(!shouldCaptureWorldKey({ ...base, target }));
  }
});

void test('庭院四段楼梯能从两端用斜向键进入，角色始终留在地面上', () => {
  const hub = getScene('hub');
  for (const [from, to, dx, dy] of [
    ['default', 'cockpit', -1, -1],
    ['default', 'workshop', 1, -1],
    ['cockpit', 'archive', 1, -1],
    ['workshop', 'archive', -1, -1],
    ['archive', 'cockpit', -1, 1],
    ['archive', 'workshop', 1, 1],
    ['workshop', 'default', -1, 1],
    ['cockpit', 'default', 1, 1],
  ] as const) {
    let p = hub.spawnPoints[from];
    const goal = hub.spawnPoints[to];
    let crossed = false;
    for (let i = 0; i < 360; i++) {
      const stair = hub.stairs!.find((s) => insidePolygon(p, s.outline));
      const direction = landingDirection(
        p,
        dx,
        dy,
        stair ? undefined : hub.stairs,
      );
      p = slideMove(
        p,
        { x: direction.x, y: direction.y * stairDepth(stair) },
        hub.walkable,
        hub.obstacles,
      );
      assert(traversable(p, hub.walkable, hub.obstacles));
      if (!stair && Math.hypot(p.x - goal.x, p.y - goal.y) < 65) {
        crossed = true;
        break;
      }
    }
    assert(crossed, from + ' → ' + to);
  }
});

void test('拱门菱形、门身和门槛都能响应，门前平台可单独点击行走', () => {
  const hub = getScene('hub');
  for (const n of hub.nodes.filter((n) => n.action.type === 'enter-scene')) {
    const p = n.effectPoint!;
    for (const t of [0, 0.5, 1]) {
      const target = { x: p.x + (n.x - p.x) * t, y: p.y + (n.y - p.y) * t };
      assert.equal(hitNode(hub.nodes, target, 1, false)?.id, n.id);
    }
    assert.equal(
      hitNode(hub.nodes, { x: n.x, y: n.y + 30 }, 1, false),
      undefined,
    );
  }
});
