import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../lib/games/catalog.ts';
import { LESSONS, ONLINE_OPENERS } from '../lib/games/lessons.ts';
import { arrange, SCORES } from '../lib/games/score.ts';
import { TRACKS, readTrackRecords, recordStop } from '../lib/games/tracks.ts';
import * as sw from '../lib/games/mech-sweeper.ts';
import {
  consistentFaults,
  generateFaultPuzzle,
} from '../lib/games/fault-finder.ts';
import {
  generateCircuit,
  currentMasks,
  looseContacts,
  isCircuitSolved,
} from '../lib/games/circuit-repair.ts';
import { generateFlow, flowStatus } from '../lib/games/flow.ts';
import {
  generateHashi,
  hashiStatus,
  countSolutions,
} from '../lib/games/hashi.ts';
import { generateMaze, solve } from '../lib/games/maze.ts';

void test('每款游戏都有独立插画、练习和联机开场说明', () => {
  const images = new Set<string>();
  for (const id of [
    ...GAMES.map((g) => g.id),
    'sunny',
    'cafe',
    'night',
    'day',
  ]) {
    for (const suffix of ['', '-sm']) {
      if (suffix && ['cafe', 'night', 'day'].includes(id)) continue;
      const file = 'public/art/arcade/atlas/' + id + suffix + '.webp';
      const data = readFileSync(file);
      assert.equal(data.toString('ascii', 8, 12), 'WEBP', file);
      assert.ok(data.length > 800 && data.length < 300000, file);
      const key = data.toString('hex', 20, 120);
      assert(!images.has(key), file);
      images.add(key);
    }
  }
  for (const atlas of [
    'astrolabe',
    'compass',
    'crew',
    'damask',
    'equinox',
    'liner',
    'nightingale',
    'opera',
    'quay',
    'regatta',
    'seasons',
    'silkroad',
    'teahouse',
  ]) {
    const file = 'public/art/arcade/atlas/' + atlas + '.webp';
    const data = readFileSync(file);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', file);
    assert.ok(data.length > 10000 && data.length < 500000, file);
    const key = data.toString('hex', 20, 120);
    assert(!images.has(key), file);
    images.add(key);
  }
  for (const name of [
    'astrolabe',
    'crew',
    'damask',
    'day',
    'equinox',
    'liner',
    'night',
    'nightingale',
    'opera',
    'quay',
    'silkroad',
    'teahouse',
    ...['seasons', 'regatta'].flatMap((sheet) =>
      Array.from({ length: 8 }, (_, i) => sheet + '-' + i),
    ),
  ]) {
    const file = 'public/art/arcade/atlas/web/' + name + '.webp';
    const data = readFileSync(file);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', file);
    assert.ok(data.length > 1000 && data.length <= 160 * 1024, file);
    const key = data.toString('hex', 20, 120);
    assert(!images.has(key), file);
    images.add(key);
  }
  const examples = new Set<string>();
  for (const { id, online } of GAMES) {
    const l = LESSONS[id];
    assert.ok(
      l.start && l.example && l.why && l.next && l.choices[l.correct],
      id,
    );
    assert.equal(new Set(l.choices).size, 3, id);
    assert.equal(examples.has(l.example), false, id);
    examples.add(l.example);
    assert.equal(!!ONLINE_OPENERS[id], !!online, id);
  }
});
void test('乐谱的 32 小节完整可循环，音高、声像和音量有效', () => {
  const entries = Object.values(SCORES);
  assert.equal(new Set(entries.map((s) => s.theme)).size, entries.length);
  assert.equal(new Set(entries.map((s) => s.title)).size, entries.length);
  for (const s of entries) {
    assert.match(s.theme, /^[.1-9ABC]{32}$/, s.title);
    assert.match(s.chords, /^[1-7]{8}$/, s.title);
    assert.deepEqual(arrange(s, 0), arrange(s, 256));
    for (let i = 0; i < 256; i++)
      for (const n of arrange(s, i)) {
        assert.ok(
          n.length > 0 && n.length < 8 && n.level > 0 && n.level < 0.3,
          s.title,
        );
        assert.ok(
          n.after >= 0 &&
            n.after < 1 &&
            Number.isFinite(n.pitch) &&
            Math.abs(n.pan) <= 1,
          s.title,
        );
      }
  }
});
void test('六组固定挑战按种子单独记分，坏记录被忽略且不会覆盖最佳', () => {
  for (const { title, stops } of Object.values(TRACKS)) {
    assert.equal(stops.length, 12, title);
    assert.equal(new Set(stops.map((s) => s.seed)).size, 12, title);
    assert.equal(new Set(stops.map((s) => s.name)).size, 12, title);
    assert.ok(
      stops.every((s) => s.option && Number.isInteger(s.seed) && s.name),
    );
  }
  assert.equal(readTrackRecords(null), null);
  assert.deepEqual(
    readTrackRecords({ x: 4, 1: -1, 2: 5, 3: Infinity, 4: 'a' }),
    { 2: 5 },
  );
  const best = recordStop({}, 37, 4);
  assert.deepEqual(recordStop(best, 37, 7), best);
  assert.deepEqual(recordStop(best, 37, 2), { 37: 2 });
  assert.deepEqual(recordStop(best, 38, NaN), best);
});
void test('主板复电 12 张均可修，断头定位不读取参考布线', () => {
  assert.deepEqual(looseContacts(2, [3, 8, 2, 0]), [1, 0, 2, 0]);
  for (const { seed, option } of TRACKS['circuit-repair'].stops) {
    const p = generateCircuit(option, seed);
    assert.equal(isCircuitSolved(p.size, p.solution, p.source), true);
    assert.ok(looseContacts(p.size, p.solution).every((m) => !m));
    const initial = currentMasks(p, p.scramble);
    assert.equal(isCircuitSolved(p.size, initial, p.source), false);
  }
});
void test('月面勘探 12 张均能从扫描起点只按可见数字与旗帜推理通关', () => {
  for (const { seed, option, name } of TRACKS['mech-sweeper'].stops) {
    const field = sw.generateSweeperField(option, seed);
    const level = sw.getSweeperLevel(option);
    const readings = sw.countNearby(level, field.mines);
    let state = sw.revealCell(sw.createSweeper(field), field.start);
    for (
      let guard = 0;
      guard < state.marks.length && state.status === 'playing';
      guard++
    ) {
      const visible = readings.map((v, i) =>
        state.marks[i] === sw.REVEALED ? v : -1,
      );
      const clue = sw.scanClue(level, state.marks, visible);
      assert.ok(clue, name);
      assert.notEqual(clue.kind, 'conflict', name);
      for (const i of clue.cells) {
        if (state.marks[i] !== sw.HIDDEN) continue;
        state =
          clue.kind === 'safe'
            ? sw.revealCell(state, i)
            : sw.toggleFlag(state, i);
      }
    }
    assert.equal(state.status, 'won', name);
    assert.deepEqual(state.shorted, [], name);
  }
  assert.equal(
    sw.scanClue({ rows: 2, cols: 2 }, [1, 2, 2, 0], [1, -1, -1, -1])?.kind,
    'conflict',
  );
});
void test('检修班次 12 张均有且仅有一个与所有读数相符的故障集', () => {
  for (const { seed, option, name } of TRACKS['fault-finder'].stops) {
    const p = generateFaultPuzzle(option, seed);
    const results = consistentFaults(
      p.size,
      p.faults.length,
      p.sensors,
      p.readings,
      2,
    );
    assert.equal(results.length, 1, name);
    assert.deepEqual(new Set(results[0]), new Set(p.faults), name);
  }
});
void test('城市灯带 12 张有铺满全图的路线，群岛航线 12 张有唯一连通解', () => {
  for (const { seed, option, name } of TRACKS.flow.stops) {
    const p = generateFlow(option, seed);
    assert.ok(flowStatus(p, p.routes).solved, name);
  }
  for (const { seed, option, name } of TRACKS.hashi.stops) {
    const p = generateHashi(option, seed);
    assert.ok(hashiStatus(p, p.solution).solved, name);
    const result = countSolutions(p.islands, p.edges, p.crossings);
    assert.ok(!result.exhausted && result.count === 1, name);
  }
});
void test('逐风赛道 12 张连通，覆盖四种生成算法及三种尺寸', () => {
  const seen = new Set();
  for (const {
    seed,
    option: { size, alg },
    name,
  } of TRACKS.maze.stops) {
    seen.add(size + alg);
    const { maze } = generateMaze(alg, size, seed);
    const goal = maze.cells.length - 1;
    const path = solve(maze, 0, goal);
    assert.ok(path[0] === 0 && path.at(-1) === goal, name);
  }
  assert.equal(seen.size, 12);
});
