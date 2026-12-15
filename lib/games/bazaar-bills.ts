import {
  newGame,
  apply,
  BONUS,
  CAMEL,
  GOODS,
  type BazaarState,
  type Card,
  type Good,
} from './bazaar.ts';

export type Bill = {
  name: string;
  hand: Good[];
  market: Card[];
  camels: number;
  sold: number[];
  swap: number;
  target: number;
  hint: string;
};
export const BILLS: readonly Bill[] = [
  {
    name: '头班茶船',
    hand: [5, 5, 5, 0, 5],
    market: [],
    camels: 0,
    sold: [0, 0, 0, 0, 0, 0],
    swap: 0,
    target: 14,
    hint: '茶叶满四件可领四件档暗赏。孤零零的一颗明珠还卖不了。',
  },
  {
    name: '两船争市',
    hand: [1, 1, 3, 3, 3, 3, 5],
    market: [],
    camels: 0,
    sold: [0, 0, 0, 0, 0, 0],
    swap: 0,
    target: 17,
    hint: '两件金锭有 12 两。别忘了大宗丝绸还有暗赏。',
  },
  {
    name: '早市余银',
    hand: [0, 0, 2, 2, 2, 5, 4],
    market: [],
    camels: 0,
    sold: [2, 0, 0, 1, 1, 0],
    swap: 0,
    target: 16,
    hint: '看剩余的银牌，已经售过两件的明珠价格变了。',
  },
  {
    name: '合舱出货',
    hand: [0, 0, 0, 5, 5, 5, 5],
    market: [],
    camels: 0,
    sold: [2, 0, 0, 0, 0, 0],
    swap: 0,
    target: 16,
    hint: '比较三件档和四件档的下限。暗赏有浮动，只算能保证拿到的部分。',
  },
  {
    name: '码头换手',
    hand: [0, 3, 3, 5],
    market: [0, 0, 4, 6, 5],
    camels: 0,
    sold: [0, 0, 0, 0, 0, 0],
    swap: 2,
    target: 20,
    hint: '拿两颗明珠凑足三件，换出去的货里不能再有明珠。',
  },
  {
    name: '借驼运货',
    hand: [1, 1, 4],
    market: [1, 1, 2, 6, 3],
    camels: 1,
    sold: [0, 0, 0, 0, 1, 2],
    swap: 2,
    target: 26,
    hint: '骆驼在手牌之外，也能拿来交换。保住手里两件金锭。',
  },
  {
    name: '南岸香市',
    hand: [4, 4, 4, 2, 2, 5],
    market: [4, 4, 2, 5, 6],
    camels: 2,
    sold: [2, 0, 0, 0, 0, 0],
    swap: 2,
    target: 23,
    hint: '还有一个空位。用两匹骆驼会让手牌超过上限，试着换掉一件别的货。',
  },
  {
    name: '满舱回港',
    hand: [5, 5, 5, 3, 3, 3, 2],
    market: [5, 5, 3, 0, 6],
    camels: 2,
    sold: [0, 0, 0, 1, 0, 0],
    swap: 2,
    target: 19,
    hint: '七件货已满。先找出能凑到五件的货，换出时只用手里的货物。',
  },
  {
    name: '折价金锭',
    hand: [1, 1, 2, 2, 5, 3],
    market: [1, 2, 2, 6, 4],
    camels: 1,
    sold: [0, 2, 0, 0, 0, 0],
    swap: 2,
    target: 24,
    hint: '旧货价已跌。四件银锭和三件金锭，哪种保底更高？',
  },
  {
    name: '海风送信',
    hand: [3, 3, 3, 5, 5, 0],
    market: [3, 3, 5, 5, 2],
    camels: 1,
    sold: [2, 0, 0, 2, 1, 0],
    swap: 3,
    target: 17,
    hint: '同时换三件，留意哪种五件货还能领到完整的银牌。',
  },
  {
    name: '重整货栈',
    hand: [2, 2, 4, 4, 0, 5],
    market: [4, 4, 4, 2, 0],
    camels: 1,
    sold: [0, 0, 2, 0, 2, 0],
    swap: 3,
    target: 17,
    hint: '一批五件货可以多拿至少 8 两。两件明珠只是看起来贵。',
  },
  {
    name: '潮平归帆',
    hand: [5, 5, 5, 1, 1, 3, 4],
    market: [1, 1, 5, 5, 5],
    camels: 2,
    sold: [0, 2, 0, 0, 0, 4],
    swap: 3,
    target: 13,
    hint: '买进一种货，换出去的货中就不能有同种。别把暗赏按最高额度算。',
  },
];

// Local price exercises only use visible stock. No drawing, live view or
// opponent information participates. Each sale is graded by its lower bound.
export function stall(b: Bill): BazaarState {
  return {
    ...newGame(() => 0.5),
    hands: [b.hand.slice(), []],
    camels: [b.camels, 0],
    market: b.market.slice(),
    deck: [],
    tokens: GOODS.map((g, i) => g.tokens.slice(b.sold[i])),
    sold: b.sold.slice(),
    bonus: { 3: [...BONUS[3]], 4: [...BONUS[4]], 5: [...BONUS[5]] },
  };
}
export function billStock(b: Bill): Card[] {
  return [...b.hand, ...Array.from({ length: b.camels }, () => CAMEL as Card)];
}
export function trade(b: Bill, take: number[], give: number[]) {
  if (take.length !== b.swap || give.length !== b.swap)
    throw new Error('请从两边各选 ' + b.swap + ' 件。');
  if (give.length !== new Set(give).size)
    throw new Error('同一张牌只能使用一次。');
  const s = stall(b);
  if (!b.swap) return s;
  const cards = billStock(b);
  const swapped = apply(s, 0, {
    t: 'swap',
    take,
    give: give.map((i) => cards[i]),
  });
  // Prices are held for the two parts of this exercise.
  return { ...swapped, toPlay: 0 as const };
}
export function receipt(s: BazaarState, g: Good, n: number) {
  const tier = n >= 5 ? 5 : n === 4 ? 4 : n === 3 ? 3 : null;
  const reward = tier === null ? [] : BONUS[tier];
  const tokens = s.tokens[g].slice(0, n);
  const base = tokens.reduce((a, b) => a + b, 0);
  const min = reward.length ? Math.min(...reward) : 0;
  const max = reward.length ? Math.max(...reward) : 0;
  return { tokens, min, max, total: base + min, base };
}
