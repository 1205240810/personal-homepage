import {
  BLACK,
  SIZE,
  coord,
  fiveAt,
  newGame,
  other,
  play,
  isForbidden,
  type GomokuState,
  type Player,
} from './gomoku.ts';

export type PatternGoal = 'win' | 'block' | 'fork';
export type Pattern = {
  id: string;
  name: string;
  goal: PatternGoal;
  black: string;
  white: string;
  explain: string;
  renju?: boolean;
};
export const PATTERN_TITLES: Record<PatternGoal, string> = {
  win: '一步成五',
  block: '挡住绝杀',
  fork: '造两个赢点',
};
export const PATTERN_TASK: Record<PatternGoal, string> = {
  win: '这一手直接连成五子。',
  block: '对手下一手能赢，先堵住所有能连五的位置。',
  fork: '下一手要留下至少两个可连五的点，并且对手不能先赢。',
};

export const PATTERNS: Pattern[] = [
  {
    id: 'polar',
    name: '北极星',
    goal: 'win',
    black: 'F8 G8 J8 K8',
    white: 'H7 F9 G7 L10',
    explain: '横排中间空了一个点。两侧合在一起正好是五颗黑子。',
  },
  {
    id: 'reed',
    name: '芦苇丛',
    goal: 'win',
    black: 'C4 F5 D6 L8 J5',
    white: 'H5 H6 H7 H8',
    explain: '沿竖线找，两端都空着，任意一端补齐即可。',
  },
  {
    id: 'skate',
    name: '冰面',
    goal: 'win',
    black: 'F6 G7 H8 K10',
    white: 'F7 H9 G6 F5',
    explain: '沿左下到右上的斜线，补齐两段之间的空点。',
  },
  {
    id: 'ridge',
    name: '远山',
    goal: 'win',
    black: 'P5 O6 M8 L9',
    white: 'N6 O8 N9 L8',
    explain: '从右边线向左上看，缺口两边各有两颗同色棋。',
  },
  {
    id: 'crescent',
    name: '弦月',
    goal: 'win',
    black: 'M10 H7 F8 M7 F7',
    white: 'J10 K10 L10 G10',
    explain: '右端被挡住了，左端的一颗白子仍然能接上。',
  },
  {
    id: 'frost',
    name: '霜枝',
    goal: 'win',
    black: 'H8 H9 H10 H11 H13 F9 G10',
    white: 'L8 K9 G6 J8 J11 L10 K11',
    explain: '启用黑棋禁手。接成长连会违规，另一端可以直接成五，也挡住了白棋。',
    renju: true,
  },
  {
    id: 'gale',
    name: '林间风',
    goal: 'win',
    black: 'H5 H6 G6 F7 J4 L9',
    white: 'H7 H8 F9 H11 L7 G9',
    explain: '往左上或右下延伸，斜线两端都能收尾。',
  },
  {
    id: 'cross',
    name: '天鹅座',
    goal: 'win',
    black: 'J6 K9 J10 F7 L6 G6 J7 J9 M4',
    white: 'H6 H7 H9 H10 G8 F8 J8 K8',
    explain: '白棋在横竖方向交汇，补上同一个空位可以同时连成两条五子。',
  },
  {
    id: 'west',
    name: '西风',
    goal: 'block',
    black: 'C6 F9 H7 G8',
    white: 'D6 E6 F6 G6',
    explain: '左侧已有黑子，拦住右端即可避免下一手失守。',
  },
  {
    id: 'ford',
    name: '过河',
    goal: 'block',
    black: 'E7 E8 E10 E11 G8',
    white: 'D7 E6 J9 F10',
    explain: '白棋要截断黑棋在 E 列的跳四。',
  },
  {
    id: 'leaf',
    name: '落叶',
    goal: 'block',
    black: 'K7 H7 G7 E4',
    white: 'F4 G5 H6 K8',
    explain: '白棋沿斜线差一子成五，先抢走唯一的缺口。',
  },
  {
    id: 'pass',
    name: '山口',
    goal: 'block',
    black: 'B12 C11 D10 E9 H7',
    white: 'F8 G7 E8 D11',
    explain: '白棋已经挡住下方，别忘了贴着边线的交叉点。',
  },
  {
    id: 'cliff',
    name: '悬崖',
    goal: 'block',
    black: 'H12 J9 M8 N12 G9',
    white: 'H8 J8 K8 L8 H7',
    explain: '在密集交叉处找白棋唯一的连五点。',
  },
  {
    id: 'shoal',
    name: '浅滩',
    goal: 'block',
    black: 'G4 H4 K4 L4 J5',
    white: 'F4 H5 J6 L7',
    explain: '黑棋在横排留下一个缺口，占住它，就能拦下这一轮攻势。',
  },
  {
    id: 'stairs',
    name: '栈桥',
    goal: 'block',
    black: 'D9 F9 J7 H12 G8',
    white: 'D10 E10 F10 H10 G11',
    explain: '横排有一处缺口。看清缺口的位置，防止对方横向成五。',
  },
  {
    id: 'wave',
    name: '潮汐',
    goal: 'block',
    black: 'K12 K10 L7 J12 M9 F9 G7',
    white: 'K9 J8 H7 F5 E9 H9 G9',
    explain: '对手在斜线上的四子不相邻。抢先截住中间的空点。',
  },
  {
    id: 'gate',
    name: '星门',
    goal: 'fork',
    black: 'F8 G8 J8',
    white: 'J9 K7 G7',
    explain: '填进横向空点后，两端都要能在下一手成五。',
  },
  {
    id: 'arch',
    name: '石拱',
    goal: 'fork',
    black: 'H7 K8 J6 G8',
    white: 'F6 G7 J9',
    explain: '留意从左下到右上的方向，把两段白棋连起来，留出两个活口。',
  },
  {
    id: 'twin',
    name: '双翼',
    goal: 'fork',
    black: 'G8 F8 J8 H6 H7 H9',
    white: 'E8 H5 J7 G9 K9 J10',
    explain: '让横向和纵向各形成一个冲四。下一手白棋只能挡住其中一边。',
  },
  {
    id: 'pool',
    name: '镜湖',
    goal: 'fork',
    black: 'E9 H6 K6 J8 F7 F5 L13',
    white: 'F9 G9 J9 H7 H8 H10',
    explain: '白棋沿竖线和横线各差一个交叉点。先接通两条线。',
  },
  {
    id: 'bridge',
    name: '冰桥',
    goal: 'fork',
    black: 'D5 E6 G8 D9 E8 G6',
    white: 'C4 C10 E5 D6 J8 B6',
    explain: '沿两条对角线同时发起进攻。',
  },
  {
    id: 'raise',
    name: '浮冰',
    goal: 'fork',
    black: 'D6 D7 D9 K11 G10 G9',
    white: 'H5 C8 F9 J9 J7 E7',
    explain: 'D 列有一段断开，两边都需要留出能直接连五的点。',
    renju: true,
  },
  {
    id: 'north',
    name: '极夜',
    goal: 'fork',
    black: 'L10 M11 O13 M12 L12 O12 H8',
    white: 'K9 K12 M9 H7 P13 L7 H6',
    explain: '补上靠近右上角的断点，让横线和斜线各留下一个赢点。',
  },
  {
    id: 'belt',
    name: '猎户腰带',
    goal: 'fork',
    black: 'F5 G9 J10 K11 L8 G11 M5',
    white: 'G5 H6 K8 G7 H7 K7',
    explain: '白棋在横线和斜线上相交，可以同时留下多个赢点。',
  },
];

const points = new Map(
  Array.from({ length: SIZE * SIZE }, (_, i) => [coord(i), i] as const),
);
export function diagram(p: Pattern) {
  let g = newGame(!!p.renju);
  const a = p.black.split(' '),
    b = p.white.split(' ');
  for (let i = 0; i < a.length; i++) {
    g = play(g, points.get(a[i])!);
    if (b[i]) g = play(g, points.get(b[i])!);
  }
  return g;
}

/** Exact immediate wins, including the black exact-five exception. */
export function finishes(s: GomokuState, color: Player) {
  const a = s.cells.slice();
  const wins: number[] = [];
  for (let i = 0; i < a.length; i++)
    if (!a[i]) {
      a[i] = color;
      if (fiveAt(a, s.size, i, s.renju)) wins.push(i);
      a[i] = 0;
    }
  return wins;
}

export function studyAnswers(s: GomokuState, goal: PatternGoal) {
  if (goal === 'win') return finishes(s, s.toPlay);
  const incoming = finishes(s, other(s.toPlay));
  if (goal === 'block')
    return incoming.filter(
      (i) =>
        incoming.length === 1 && !(s.toPlay === BLACK && isForbidden(s, i)),
    );
  if (incoming.length) return [];
  const answers: number[] = [];
  for (let i = 0; i < s.cells.length; i++) {
    if (s.cells[i] || (s.toPlay === BLACK && isForbidden(s, i))) continue;
    const trial = play(s, i);
    if (trial.winner === null && finishes(trial, s.toPlay).length >= 2)
      answers.push(i);
  }
  return answers;
}

export function readBadges(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return PATTERNS.filter((p) => value.includes(p.id)).map((p) => p.id);
}
