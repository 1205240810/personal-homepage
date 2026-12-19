import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import {
  artNames,
  cleanRiff,
  displayRiff,
  keys,
  parseClips,
  replyNotes,
  secret,
  shareLink,
} from '../lib/band/notes.ts';

const origin = 'https://tscjj.com';
for (const invalid of [
  null,
  '',
  'BANDD',
  'BANAN',
  'B/D',
  '出错',
  'B1',
  'B&riff=D',
  'B A N D',
  'a'.repeat(500),
])
  assert.equal(cleanRiff(invalid), '');
assert.equal(displayRiff('DDDABN'), 'DABN');
assert.equal(displayRiff('BA' + secret), secret);
assert.equal(shareLink(origin, '<bad>'), origin + '/band?riff=BAND');
let count = 0;
function check(line: string) {
  if (line) {
    const url = new URL(shareLink(origin, line.toLowerCase()));
    assert.equal(url.pathname, '/band');
    assert.equal(cleanRiff(url.searchParams.get('riff')), line);
    const notes = replyNotes(line);
    assert.equal(
      notes.map((n) => keys[n.index]).join(''),
      line + Array.from(line).reverse().join(''),
    );
    for (const [j, n] of notes.entries()) {
      assert.equal(n.at, j / 4 + (j >= line.length ? 0.125 : 0));
      assert.equal(n.reverse, j >= line.length);
      assert.equal(keys[n.index], line[n.slot]);
    }
    count++;
  }
  if (line.length < 4) for (const k of keys) check(line + k);
}
check('');
check(secret);
assert.equal(count, 341);
const path = 'public/art/band/';
const buf = new Uint8Array(readFileSync(path + 'loops.bin')).buffer;
const samples = parseClips(buf);
assert.equal(samples.length, 19);
for (const clip of samples) assert.ok(clip.some((n) => Math.abs(n - 128) > 10));
assert.throws(() => parseClips(buf.slice(0, -1)));
const art = JSON.parse(readFileSync(path + 'players.json', 'utf-8'));
assert.equal(art.hz, 24);
assert.deepEqual(
  art.frames.map((f: number[][]) => f.length),
  [96, 96, 96, 96, 8, 48],
);
for (const actor of art.frames)
  for (const frame of actor) {
    assert.ok(frame.length > 0);
    for (const cmd of frame)
      assert.ok(Number.isInteger(cmd) && cmd >= 0 && cmd < art.cmd.length);
  }
for (const name of [
  ...artNames.map((n) => n + '.webp'),
  'share.jpg',
  'bc800.ttf',
  'ibm600.ttf',
  'sg700.ttf',
])
  assert.ok(statSync(path + name).size > 1000);
console.log(
  'Keyboard Band verified',
  count,
  'phrases, 19 clips, 6 characters.',
);
