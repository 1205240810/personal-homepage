import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, getScene } from '../lib/world/registry.ts';
import {
  clearSegment,
  findRoute,
  traversable,
  slideMove,
  nearestFloor,
} from '../lib/world/navigation.ts';
import {
  followRoute,
  facingFor,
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

void test('每个出生点到本场景所有交互物都能到达，行走过程中始终站在合法区域', () => {
  for (const scene of SCENES)
    for (const start of Object.values(scene.spawnPoints))
      for (const node of scene.nodes) {
        const route = findRoute(start, node, scene.walkable, scene.obstacles);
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

void test('斜向摇杆保持朝向，明显转向后才切换，停下保留最后方向', () => {
  assert.equal(facingFor(1, 1.02, 2), 2);
  assert.equal(facingFor(0.97, -1, 3), 3);
  assert.equal(facingFor(-1, 0.15, 3), 1);
  assert.equal(facingFor(0.1, 1, 2), 0);
  assert.equal(facingFor(0, 0, 3), 3);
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

void test('宽屏首屏可见机甲头部和脚下，边缘跟随连续，竖屏展示完整高度', () => {
  const top = sceneViewTop(783, 830, 1024);
  assert.ok(top >= 40 && top <= 50);
  assert.equal(sceneViewTop(600, 830, 1024), top);
  assert.equal(sceneViewTop(100, 830, 1024), 0);
  assert.equal(sceneViewTop(990, 830, 1024), 194);
  assert.equal(sceneViewTop(783, 1024, 1024), 0);
  const workshop = sceneViewTop(443, 479, 591);
  assert.ok(workshop >= 25 && workshop <= 32);
  assert.ok(sceneViewTop(520, 479, 591) > workshop);
  for (let y = 0; y < 1024; y++) {
    const delta = sceneViewTop(y + 1, 830, 1024) - sceneViewTop(y, 830, 1024);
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
