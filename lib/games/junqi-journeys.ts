import {
  ENG,
  PAI,
  LIAN,
  newGame,
  targetsFrom,
  applyMove,
  type JunqiView,
} from './junqi.ts';
export type Journey = {
  name: string;
  kind: typeof ENG | typeof PAI;
  from: number;
  goal: number;
  closed: number[];
  par: number;
  tip: string;
};

// A solitary route puzzle. Closed stations act as friendly occupied cells
// in the same movement graph used by the live board.
function position(j: Journey, cell: number) {
  const s = newGame();
  s.phase = 'play';
  s.board[cell] = { s: 0, k: j.kind, id: 0 };
  j.closed.forEach((c, i) => {
    s.board[c] = { s: 0, k: LIAN, id: i + 1 };
  });
  return s;
}

export function ride(j: Journey, stops: number[]): JunqiView {
  let state = position(j, j.from);
  let cell = j.from;
  for (const stop of stops) {
    if (!targetsFrom(state.board, cell).has(stop))
      throw new Error('这一步到不了。');
    state = applyMove(state, { from: cell, to: stop });
    state.phase = 'play';
    state.reason = null;
    state.winner = null;
    state.toPlay = 0;
    cell = stop;
  }
  return { ...state, you: 0 };
}

export function shortest(j: Journey, cell: number) {
  const queue = [{ cell, path: [] as number[] }];
  const board = position(j, cell).board;
  const seen = new Set([cell]);
  const piece = board[cell]!;
  board[cell] = null;
  for (const item of queue) {
    if (item.cell === j.goal) return item.path;
    board[item.cell] = piece;
    const to = targetsFrom(board, item.cell);
    board[item.cell] = null;
    for (const i of to.keys()) {
      if (seen.has(i)) continue;
      seen.add(i);
      queue.push({ cell: i, path: [...item.path, i] });
    }
  }
  return null;
}

export const JOURNEYS: readonly Journey[] = [
  {
    name: '第一班车',
    kind: PAI,
    from: 50,
    goal: 5,
    closed: [],
    par: 1,
    tip: '沿外侧双线，可以一口气直达很远的车站。',
  },
  {
    name: '直角转车',
    kind: PAI,
    from: 53,
    goal: 15,
    closed: [34, 31],
    par: 2,
    tip: '普通棋子沿铁路不能一口气转弯，先走到交叉点。',
  },
  {
    name: '山中快线',
    kind: ENG,
    from: 53,
    goal: 15,
    closed: [34, 31],
    par: 1,
    tip: '换成工兵棋子，同一条铁路可以一次拐过转角。',
  },
  {
    name: '山脚小径',
    kind: PAI,
    from: 47,
    goal: 35,
    closed: [41, 46],
    par: 3,
    tip: '借行营的斜线走近路。只有连着线的斜角能走。',
  },
  {
    name: '越过山口',
    kind: PAI,
    from: 31,
    goal: 26,
    closed: [30, 25],
    par: 3,
    tip: '中间的铁路连通两岸，不是每一列都能过山。',
  },
  {
    name: '错过末班',
    kind: ENG,
    from: 57,
    goal: 2,
    closed: [51, 50, 12, 32, 27, 45],
    par: 3,
    tip: '离开底排后，找一条能转弯过山的铁路线。',
  },
  {
    name: '绕过山口',
    kind: ENG,
    from: 52,
    goal: 7,
    closed: [30, 32, 28, 44],
    par: 5,
    tip: '正中的山口不通，先离开这段铁路，向右侧的山口走。',
  },
  {
    name: '雪中驿路',
    kind: PAI,
    from: 46,
    goal: 8,
    closed: [45, 43, 40, 34, 33, 26, 24, 17, 13, 12],
    par: 5,
    tip: '有些路口无法通过，试试偏远一点的站台。',
  },
  {
    name: '穿过营地',
    kind: PAI,
    from: 55,
    goal: 21,
    closed: [30, 34],
    par: 6,
    tip: '沿边线坐两站车，朝中央的斜线走。',
  },
  {
    name: '山海归途',
    kind: PAI,
    from: 57,
    goal: 0,
    closed: [51, 40, 34, 27, 19, 9, 11, 13, 7, 32, 38],
    par: 7,
    tip: '左侧边线有一段很长的铁路，先找到可以上车的站台。',
  },
  {
    name: '东岸封站',
    kind: PAI,
    from: 59,
    goal: 13,
    closed: [49, 51, 39, 35, 33, 29],
    par: 8,
    tip: '从角落出来，先找到可以变线的站点。',
  },
  {
    name: '松林转乘',
    kind: ENG,
    from: 54,
    goal: 2,
    closed: [50, 37, 35, 34, 25, 15, 5, 9, 33, 24],
    par: 9,
    tip: '中路也可以过山。一路走小路时，别忘了有些路口能斜着走。',
  },
];
