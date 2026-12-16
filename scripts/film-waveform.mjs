// Run on an approved web encode, outside public/. Only the level envelope is published.
import { execFileSync } from 'node:child_process';

const path = process.argv[2];
if (!path) throw new Error('Usage: node scripts/film-waveform.mjs clip.mp4');
const pcm = execFileSync(
  process.env.FFMPEG || 'ffmpeg',
  [
    '-nostdin',
    '-v',
    'error',
    '-i',
    path,
    '-map',
    '0:a:0',
    '-ac',
    '1',
    '-ar',
    '8000',
    '-f',
    's16le',
    'pipe:1',
  ],
  { maxBuffer: 128 * 1024 * 1024 },
);
const count = 192;
const samples = pcm.length / 2;
if (samples < count) throw new Error('Not enough audio samples');
const levels = Array.from({ length: count }, (_, i) => {
  const start = Math.floor((i * samples) / count);
  const end = Math.floor(((i + 1) * samples) / count);
  let energy = 0;
  for (let n = start; n < end; n++) energy += pcm.readInt16LE(n * 2) ** 2;
  return Math.sqrt(energy / (end - start));
});
const peak = Math.max(1, ...levels);
console.log(JSON.stringify(levels.map((v) => Math.round((100 * v) / peak))));
