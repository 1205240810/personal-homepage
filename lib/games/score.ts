/** Small original scores for the arcade. Digits are scale degrees. A–C
 * extend the melody above the octave, and a dot leaves room to breathe.
 * The four written bars have an eight-bar harmonic answer. */
import type { GameId } from './catalog.ts';

export type ScoreId = Exclude<GameId, 'stud' | 'yahtzee' | 'sudoku'>;
type Voice =
  | 'tines'
  | 'reed'
  | 'pluck'
  | 'glass'
  | 'felt'
  | 'marimba'
  | 'strings'
  | 'chip';
type Groove = 'air' | 'sway' | 'skip' | 'pulse' | 'drift' | 'waltz';
type Surface =
  | 'wood'
  | 'slate'
  | 'wire'
  | 'paper'
  | 'felt'
  | 'glass'
  | 'sand'
  | 'key';
export const MODES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mix: [0, 2, 4, 5, 7, 9, 10],
};
export type Score = {
  title: string;
  bpm: number;
  root: number;
  mode: keyof typeof MODES;
  voice: Voice;
  groove: Groove;
  touch: Surface;
  chords: string;
  theme: string;
};
function score(
  title: string,
  bpm: number,
  root: number,
  mode: Score['mode'],
  voice: Voice,
  groove: Groove,
  touch: Surface,
  chords: string,
  ...melody: string[]
): Score {
  return {
    title,
    bpm,
    root,
    mode,
    voice,
    groove,
    touch,
    chords,
    theme: melody.join(''),
  };
}
export const SCORES: Record<ScoreId, Score> = {
  'holdem-lab': score(
    '湾岸席位',
    82,
    55,
    'dorian',
    'tines',
    'sway',
    'felt',
    '14251465',
    '..5.6..3',
    '4..6.8..',
    '72..4.9.',
    '5..2...3',
  ),
  blackjack: score(
    '午夜蓝调',
    73,
    57,
    'minor',
    'felt',
    'sway',
    'felt',
    '16452351',
    '5..3..21',
    '..3.5..8',
    '6..4.3..',
    '2...5.7.',
  ),
  'signal-pulse': score(
    '守夜频率',
    96,
    60,
    'mix',
    'chip',
    'pulse',
    'key',
    '17541745',
    '1..5.86.',
    '..75.3..',
    '52..9..5',
    '4..6..54',
  ),
  'circuit-repair': score(
    '铜脉',
    104,
    54,
    'dorian',
    'tines',
    'pulse',
    'wire',
    '14161745',
    '1.3.5.32',
    '4.6..83.',
    '5..8.5..',
    '63..2.3.',
  ),
  'mech-sweeper': score(
    '月面回波',
    68,
    55,
    'minor',
    'reed',
    'air',
    'slate',
    '16571451',
    '5...2...',
    '.3..5..3',
    '2...7.5.',
    '...3..2.',
  ),
  'fault-finder': score(
    '指针往返',
    86,
    58,
    'dorian',
    'marimba',
    'skip',
    'key',
    '12451271',
    '..13.5.3',
    '2.4..6..',
    '..46.8.6',
    '5.2...7.',
  ),
  life: score(
    '叶片之间',
    66,
    60,
    'lydian',
    'marimba',
    'drift',
    'wood',
    '12151421',
    '1..35...',
    '..46..9.',
    '8..5...3',
    '..2...5.',
  ),
  langton: score(
    '小径舞曲',
    112,
    59,
    'mix',
    'pluck',
    'waltz',
    'key',
    '14152571',
    '1.3.5.2.',
    '4...6.3.',
    '1.38.5..',
    '..2..7.5',
  ),
  sand: score(
    '沙海午后',
    72,
    57,
    'dorian',
    'reed',
    'drift',
    'sand',
    '14751431',
    '...3.5..',
    '6..4.3..',
    '..27.9.7',
    '5.....2.',
  ),
  laser: score(
    '棱镜折夜',
    76,
    57,
    'lydian',
    'glass',
    'air',
    'glass',
    '12631521',
    '5..8..3.',
    '4..9..6.',
    '..8.6..3',
    '7..5....',
  ),
  flow: score(
    '灯带漫游',
    99,
    56,
    'dorian',
    'chip',
    'skip',
    'wire',
    '14651425',
    '3.51..83',
    '..6..4.8',
    '6...3.5.',
    '2.5.7...',
  ),
  hashi: score(
    '群岛邮差',
    76,
    58,
    'major',
    'pluck',
    'waltz',
    'wood',
    '16451421',
    '3..5.6..',
    '8...6.3.',
    '4..68.6.',
    '..5...2.',
  ),
  maze: score(
    '风追旗影',
    119,
    57,
    'mix',
    'marimba',
    'pulse',
    'sand',
    '15741451',
    '1.355.83',
    '2..5.72.',
    '7.24..57',
    '4..6.8..',
  ),
  rulewords: score(
    '活字印刷间',
    91,
    59,
    'major',
    'marimba',
    'skip',
    'wood',
    '16251451',
    '3..5.1.3',
    '..86.3..',
    '24..6.9.',
    '5...7.2.',
  ),
  timeloop: score(
    '第十三刻',
    74,
    55,
    'minor',
    'glass',
    'waltz',
    'glass',
    '16453721',
    '5.8.3...',
    '6..8..3.',
    '4.6.3..4',
    '..2..7.5',
  ),
  chess: score(
    '雪线之上',
    68,
    54,
    'minor',
    'strings',
    'waltz',
    'slate',
    '16751461',
    '1...5..3',
    '6..3.8..',
    '..24.7..',
    '5..2..5.',
  ),
  go: score(
    '竹间一局',
    59,
    57,
    'major',
    'pluck',
    'air',
    'slate',
    '15641251',
    '3...5.6.',
    '..2.....',
    '6..8..3.',
    '...65...',
  ),
  gomoku: score(
    '静水星图',
    79,
    55,
    'lydian',
    'glass',
    'drift',
    'slate',
    '15321241',
    '1.3..5..',
    '..2...7.',
    '5.3...7.',
    '..69.4..',
  ),
  hanami: score(
    '扇底春色',
    78,
    60,
    'major',
    'pluck',
    'sway',
    'paper',
    '16451251',
    '5.6..8..',
    '..86.3.5',
    '6..8..A.',
    '5...2...',
  ),
  quoridor: score(
    '山口木栈',
    93,
    56,
    'mix',
    'marimba',
    'waltz',
    'wood',
    '14751421',
    '1.5.3..1',
    '..46.8..',
    '7.2.4..9',
    '..5..2.7',
  ),
  junqi: score(
    '山谷列车',
    88,
    52,
    'dorian',
    'strings',
    'pulse',
    'wood',
    '17451461',
    '1..53.21',
    '7...24..',
    '4.66.8.6',
    '..5.7.2.',
  ),
  expedition: score(
    '驼铃以西',
    80,
    55,
    'minor',
    'reed',
    'sway',
    'paper',
    '17651471',
    '5...8.53',
    '2..4...7',
    '6..3.86.',
    '..2..5..',
  ),
  bazaar: score(
    '刺桐晓市',
    102,
    58,
    'major',
    'pluck',
    'skip',
    'paper',
    '15641251',
    '35.6..53',
    '2.5..9..',
    '6..3..8.',
    '..6.8.56',
  ),
  glaze: score(
    '窑火映蓝',
    74,
    60,
    'mix',
    'glass',
    'drift',
    'glass',
    '14361251',
    '3...58.6',
    '..4.6...',
    '5...3.7.',
    '6.8...3.',
  ),
  brocade: score(
    '经纬流光',
    84,
    57,
    'major',
    'strings',
    'sway',
    'paper',
    '16451341',
    '1.3...5.',
    '..6.8.6.',
    '..46.8..',
    '5..2...5',
  ),
};

export type GameCue =
  | 'select'
  | 'place'
  | 'turn'
  | 'move'
  | 'erase'
  | 'connect'
  | 'flip'
  | 'flag'
  | 'open'
  | 'deal'
  | 'chip'
  | 'lift'
  | 'block'
  | 'capture'
  | 'pass'
  | 'undo'
  | 'hint'
  | 'win'
  | 'lose'
  | 'rewind'
  | 'reset'
  | 'ready'
  | 'tick';
export const degreePitch = (s: Score, d: number) =>
  s.root + MODES[s.mode][((d % 7) + 7) % 7] + Math.floor(d / 7) * 12;
const beatOf = (symbol: string) => parseInt(symbol, 16) - 1;

export type Note = {
  pitch: number;
  after: number;
  length: number;
  level: number;
  voice: Voice | 'bass' | 'haze' | 'beat' | 'brush';
  pan: number;
};
/** Pure eighth-note score. The middle section changes register and lead /
 * accompaniment roles. The pickup returns every 32 bars, without a hard cut. */
export function arrange(s: Score, tick: number): Note[] {
  const bar = Math.floor(tick / 8) % 32;
  const step = tick % 8;
  const root = beatOf(s.chords[bar % 8]);
  const section = Math.floor(bar / 8);
  const pace = 30 / s.bpm;
  const quiet = s.groove === 'air' || s.groove === 'drift';
  const swing =
    (s.groove === 'sway' || s.groove === 'skip') && step % 2 ? 0.15 : 0;
  const out: Note[] = [];
  const put = (
    voice: Note['voice'],
    d: number,
    length: number,
    level: number,
    pan = 0,
    delay = 0,
  ) => {
    out.push({
      voice,
      pitch: degreePitch(s, d),
      after: (swing + delay) * pace,
      length: length * pace,
      level,
      pan,
    });
  };
  const bass = root > 3 ? root - 14 : root - 7;
  if (step === 0) {
    put('bass', bass, quiet ? 6.5 : 4.1, 0.156);
    [root - 7, root - 3, root + 2].forEach((n, i) =>
      put('haze', n, 9, 0.046, (i - 1) * 0.42, i * 0.045),
    );
  }
  if (!quiet && step === (s.groove === 'waltz' ? 6 : 4) && bar % 4 !== 3)
    put('bass', bass + 4, 2.9, 0.094);
  const picked =
    s.groove === 'pulse'
      ? [0, 3, 4, 6]
      : s.groove === 'waltz'
        ? [2, 4, 7]
        : s.groove === 'skip'
          ? [1, 3, 6]
          : s.groove === 'sway'
            ? [2, 5]
            : s.groove === 'drift'
              ? [3, 6]
              : [4];
  const index = picked.indexOf(step);
  if (index >= 0 && (bar % 4 !== 3 || step < 5)) {
    const pitch = root + ([0, 2, 4, 2][index] ?? 0) - (section === 2 ? 0 : 7);
    put(
      s.voice === 'pluck' ? 'felt' : 'tines',
      pitch,
      2.75,
      quiet ? 0.041 : 0.061,
      -0.38,
    );
    if (section === 1 && index === 1)
      put('pluck', root + 4, 1.75, 0.032, 0.42, 0.43);
  }
  const isB = bar % 8 >= 4;
  const part = ((bar % 4) + (section === 2 ? 2 : 0)) % 4;
  const key = s.theme[part * 8 + step];
  if (
    key !== '.' &&
    !(section === 2 && step > 4) &&
    !(bar % 8 === 7 && step >= 4)
  ) {
    let n = beatOf(key);
    if (isB) n += beatOf(s.chords[bar % 8]) - beatOf(s.chords[part]);
    if (section === 2 && !isB) n += root - beatOf(s.chords[part]);
    if (n > 11) n -= 7;
    if (n < -2) n += 7;
    put(s.voice, n, quiet ? 4.6 : 2.8, quiet ? 0.123 : 0.132, 0.12);
    if (section === 3 && (step === 0 || step === 4))
      put('glass', n + 7, 2.85, 0.025, -0.22, 0.12);
  }
  if (bar % 8 === 7 && step === 5) put(s.voice, 0, 3, 0.083, 0.12);
  if (!quiet) {
    if (step === 0 || (step === 4 && s.groove === 'pulse'))
      put('beat', -14, 0.52, s.groove === 'pulse' ? 0.13 : 0.078);
    if (s.groove === 'skip' ? step % 2 === 1 : step === 2 || step === 6)
      put('brush', 0, 0.38, step === 2 ? 0.04 : 0.026, 0.3);
  }
  return out;
}
