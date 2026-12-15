/** Training diagrams use public coordinates, with fixed walls shared by
 * the two sides. Distances intentionally ignore jumps, as in the path rule. */
import {
  N,
  newGame,
  wallLegal,
  withWall,
  distance,
  legalWalls,
  play,
  pawnMoves,
  type QuoridorState,
  type Move,
} from './quoridor.ts';

export function readPasses(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  return PASSES.filter((p) => v.includes(p.id)).map((p) => p.id);
}
export type Pass = {
  id: string;
  name: string;
  red: string;
  jade: string;
  walls: string;
  task: 'wall' | 'goal';
  detail: string;
};
export const PASSES: Pass[] = [
  {
    id: 'pass-1',
    name: '抄近路',
    red: 'e7',
    jade: 'e8',
    walls: '',
    task: 'goal',
    detail:
      '两枚棋子面对面，对方身后没有墙。这一步可以直接跳过对方，落到对岸。',
  },
  {
    id: 'pass-2',
    name: '错身',
    red: 'e8',
    jade: 'e9',
    walls: '',
    task: 'goal',
    detail: '黛棋背靠棋盘边缘。不能再往前跳，可以从它的侧面绕到终点。',
  },
  {
    id: 'pass-3',
    name: '独木桥',
    red: 'e8',
    jade: 'e9',
    walls: 'd8v',
    task: 'goal',
    detail: '对手的身后没有空格，左侧又被墙挡住。利用右侧空隙斜跳。',
  },
  {
    id: 'pass-4',
    name: '群山',
    red: 'e2',
    jade: 'a8',
    walls: '',
    task: 'wall',
    detail: '对手紧靠边线。沿边放横墙可以挡住两个格子，迫使对手横向多走两格。',
  },
  {
    id: 'pass-5',
    name: '峡谷',
    red: 'e2',
    jade: 'e7',
    walls: 'd4h g4h',
    task: 'wall',
    detail:
      '两边的棋子都要穿过横墙。试着把墙落在朱棋身后，避开自己的最短路线。',
  },
  {
    id: 'pass-6',
    name: '分水岭',
    red: 'b3',
    jade: 'g8',
    walls: 'c2h e2h f6v',
    task: 'wall',
    detail:
      '在右侧给黛棋设一道横墙，迫使它偏离原来的直线。朱棋在左边，选择时不用顾虑它的路线。',
  },
  {
    id: 'pass-7',
    name: '松林',
    red: 'h4',
    jade: 'c6',
    walls: 'a4h e3h g3h c5v',
    task: 'wall',
    detail: '让对方绕路时也要检查朱棋的路线。只考虑不会增加朱方路程的位置。',
  },
  {
    id: 'pass-8',
    name: '栈桥',
    red: 'a5',
    jade: 'h4',
    walls: 'd4h g5v d6v f2h',
    task: 'wall',
    detail:
      '已有的短墙离对岸只差两格。沿着它延长屏障，能把对手困在右下角的弯路里。',
  },
  {
    id: 'pass-9',
    name: '风口',
    red: 'd4',
    jade: 'g5',
    walls: 'a3h c3h e4h h6v h3h',
    task: 'wall',
    detail: '对方距离终点很近。用一块墙封住最近的开口，给自己争取时间。',
  },
  {
    id: 'pass-10',
    name: '折返',
    red: 'f4',
    jade: 'e6',
    walls: 'd5h b4h d7v d2h a6h',
    task: 'wall',
    detail:
      '横墙挡住了黛棋的正前方，继续堵住它右侧的出口。要记得给对方留一条回头路。',
  },
  {
    id: 'pass-11',
    name: '双关',
    red: 'b6',
    jade: 'b4',
    walls: 'b7h h5h e8v a2v b3h a1h f3v',
    task: 'wall',
    detail: '下方的两堵横墙能配合竖墙逼黛棋多走四格，两种放法都能达成目标。',
  },
  {
    id: 'pass-12',
    name: '天堑',
    red: 'h6',
    jade: 'h2',
    walls: 'f3h h8v h1h',
    task: 'wall',
    detail:
      '黛棋和终点之间已有一堵墙。把它的近侧出口也拦住，就必须折返到上方。',
  },
];
const point = (place: string) =>
  (N - Number(place[1])) * N + place.charCodeAt(0) - 97;
export function trailDiagram(p: Pass) {
  const s: QuoridorState = {
    ...newGame(),
    pawns: [point(p.red), point(p.jade)],
  };
  let side = 1;
  for (const code of p.walls.split(' ').filter(Boolean)) {
    const pos = point(code);
    const x = pos % N,
      y = Math.floor(pos / N) - 1;
    const o = code[2] === 'v' ? 'v' : 'h';
    if (!wallLegal(s, o, x, y))
      throw new Error('Invalid diagram ' + p.name + ' ' + code);
    Object.assign(s, withWall(s, o, x, y));
    s.left[side]--;
    side = 1 - side;
  }
  return s;
}
export function pathLengths(s: QuoridorState): [number, number] {
  return [distance(s, s.pawns[0], 0), distance(s, s.pawns[1], 1)];
}
export function trailOptions(s: QuoridorState, p: Pass) {
  if (p.task === 'goal')
    return {
      moves: pawnMoves(s)
        .filter((i) => i < N)
        .map((to): Move => ({ t: 'm', to })),
      extra: 0,
    };
  const [a, b] = pathLengths(s);
  let extra = 0,
    moves: Move[] = [];
  for (const m of legalWalls(s)) {
    const [r, j] = pathLengths(play(s, m));
    if (r !== a || j <= b || j - b < extra) continue;
    if (j - b > extra) {
      extra = j - b;
      moves = [];
    }
    moves.push(m);
  }
  return { moves, extra };
}
