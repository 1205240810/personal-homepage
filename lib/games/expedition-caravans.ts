import { canPlay, routeOf, routeScore } from './expedition.ts';

export type Caravan = {
  name: string;
  turns: number;
  target: number;
  hint: string;
  roads: { r: number; start: number[]; bank: number[] }[];
};

// Zeroes in the score are contracts. Contracts of the same colour have
// identical effects, but each one in the deck has its own card ID.
function road(r: number, start: number[], bank: number[]) {
  let contracts = 0;
  const card = (n: number) => r * 12 + (n === 0 ? contracts++ : n + 1);
  return { r, start: start.map(card), bank: bank.map(card) };
}

export const CARAVANS: readonly Caravan[] = [
  {
    name: '开城',
    turns: 2,
    target: 8,
    roads: [road(0, [4, 6], [5, 8, 10]), road(1, [], [7, 9])],
    hint: '先把已经开通的商路连起来。只走两站，新路连 20 点开销都补不回。',
  },
  {
    name: '绿洲岔口',
    turns: 2,
    target: 4,
    roads: [road(1, [2, 3, 4, 7], [6, 10]), road(3, [0, 4, 5], [6, 7, 8])],
    hint: '投契也会放大一张数字牌带来的增益。注意敦煌路已经过了 6。',
  },
  {
    name: '驼铃初响',
    turns: 4,
    target: 12,
    roads: [road(2, [], [0, 4, 7, 9, 10]), road(4, [], [6, 8, 9])],
    hint: '先想好是否投契，再打第一张数字牌。算算翻倍能否多赚一站。',
  },
  {
    name: '抵达西域',
    turns: 3,
    target: 21,
    roads: [road(4, [0, 3, 7], [5, 8, 9]), road(0, [0, 0, 2, 3, 4], [5, 6, 7])],
    hint: '把两边能走的牌都乘上各自倍率。还要看哪一边三步能到第八张。',
  },
  {
    name: '雪线之上',
    turns: 2,
    target: 26,
    roads: [
      road(2, [2, 3, 4, 5, 6, 7], [8, 9]),
      road(1, [0, 4, 7], [5, 6, 8, 9]),
    ],
    hint: '别漏了长途奖励。两张小一点的牌合在一起，也能赢过两张翻倍的大牌。',
  },
  {
    name: '过犹不及',
    turns: 3,
    target: 7,
    roads: [road(3, [0], [0, 3, 7, 8, 10]), road(0, [3, 6, 8], [9, 10])],
    hint: '每多打一张投契，就少走一站。看看数字牌能不能填满已经付出的成本。',
  },
  {
    name: '山海书',
    turns: 4,
    target: 54,
    roads: [
      road(4, [0, 0, 2, 3, 4, 5], [6, 7, 9]),
      road(3, [0, 0, 0, 2, 3], [4, 5, 6, 10]),
    ],
    hint: '双投契与三投契要分开计算。长途奖励固定为 20，不随倍率变化。',
  },
  {
    name: '回身取契',
    turns: 5,
    target: 21,
    roads: [road(1, [], [0, 5, 7, 8, 9, 10]), road(4, [2, 5, 6], [10])],
    hint: '投契能多收多少，要跟剩下那一步可以挣到的分数比较。',
  },
  {
    name: '驿站黄昏',
    turns: 3,
    target: 112,
    roads: [
      road(0, [0, 0, 3, 5, 6, 7], [4, 8, 9, 10]),
      road(2, [0, 0, 0, 2, 3, 4, 5], [6, 7, 8, 9]),
    ],
    hint: '两条路都能领长途奖励。算算同时领两次和专注一条的差别。',
  },
  {
    name: '穿越山口',
    turns: 4,
    target: 17,
    roads: [road(3, [0, 0], [0, 2, 3, 8, 9, 10]), road(2, [0, 3, 5], [8, 10])],
    hint: '已付的成本无法收回。补第三张投契前，先比较走另一条路能增加多少分。',
  },
  {
    name: '两地家书',
    turns: 4,
    target: 85,
    roads: [
      road(1, [0, 2, 3, 4, 5, 6], [7, 8, 10]),
      road(4, [0, 0, 2, 3, 5], [4, 6, 7, 8, 10]),
    ],
    hint: '两条路都能拿长途奖，步数只够一边。试着分别算出两种选择的总分。',
  },
  {
    name: '万里归途',
    turns: 5,
    target: 94,
    roads: [
      road(2, [0, 0, 0, 2, 3], [4, 5, 6, 8]),
      road(0, [0, 2, 3, 4, 5, 6], [7, 8, 9, 10]),
    ],
    hint: '算到第八张时别忘了两份奖励。多一张投契，低面值也能带来高收益。',
  },
];

export function plan(c: Caravan, plays: number[]) {
  const roads = c.roads.map(({ r, start, bank }) => {
    const extra = plays.filter((x) => routeOf(x) === r);
    const played = [...start, ...extra];
    const open = bank.filter((x) => !plays.includes(x) && canPlay(played, x));
    return { r, bank, start, played, open };
  });
  const points = roads.reduce((n, road) => n + routeScore(road.played), 0);
  return {
    roads,
    points,
    won: points >= c.target,
    left: c.turns - plays.length,
  };
}
