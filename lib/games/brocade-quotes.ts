import {
  CARDS,
  GEMS,
  GOLD,
  NOBLES,
  bonuses,
  payment,
  type Player,
} from './brocade.ts';

// The quote is read only. It only uses the weave price, our own purse and the
// guests in the public gallery. Gold is a single shared pool across all colours.
export function quote(p: Player, id: number, nobles: number[] = []) {
  const c = CARDS[id],
    b = bonuses(p);
  const discount = c.cost.map((n, g) => Math.min(n, b[g]));
  const net = c.cost.map((n, g) => n - discount[g]);
  const deficits = net.map((n, g) => Math.max(0, n - p.tokens[g]));
  const missing = deficits.reduce((a, b) => a + b, 0);
  const gold = Math.min(p.tokens[GOLD], missing);
  const pay = payment(p, id);
  const guest = nobles.find((x) =>
    NOBLES[x].need.every((n, g) => b[g] + Number(g === c.color) >= n),
  );
  return {
    discount,
    net,
    deficits,
    gold,
    short: missing - gold,
    pay,
    guest,
    points: c.points + (guest === undefined ? 0 : NOBLES[guest].points),
  };
}

export type Sample = {
  card: number;
  cards: number[];
  tokens: number[];
  tip: string;
};
export const SAMPLES: Sample[] = [
  {
    card: 6,
    cards: [],
    tokens: [0, 1, 3, 2, 0, 0],
    tip: '看左下角的小圆点。右上角的朱砂是买到后的加成。',
  },
  {
    card: 12,
    cards: [],
    tokens: [2, 0, 0, 3, 2, 0],
    tip: '黛墨和素丝要一起付，手里多出来的线留下。',
  },
  {
    card: 21,
    cards: [8],
    tokens: [0, 2, 1, 2, 1, 0],
    tip: '石青织品能替你抵掉一枚石青，之后每次购买都有效。',
  },
  {
    card: 24,
    cards: [4, 20],
    tokens: [1, 1, 0, 0, 2, 0],
    tip: '朱砂和藤黄各减一枚。没有黛墨标价就不用付黛墨。',
  },
  {
    card: 36,
    cards: [9, 10, 16],
    tokens: [0, 0, 2, 0, 0, 1],
    tip: '如果加成已经覆盖所有费用，直接交货，一枚丝线也不用付。',
  },
  {
    card: 42,
    cards: [8, 12, 23],
    tokens: [1, 1, 1, 0, 1, 2],
    tip: '先用石青和藤黄的永久加成，再用手里的线，缺少的石青用金线。',
  },
  {
    card: 47,
    cards: [4, 15, 26],
    tokens: [1, 1, 1, 2, 0, 2],
    tip: '每色先用对应的丝线。金线只补缺口，不替代手里已有的颜色。',
  },
  {
    card: 55,
    cards: [34, 32, 25],
    tokens: [1, 0, 2, 1, 2, 2],
    tip: '两种颜色都缺一枚时，要交两枚金线。',
  },
  {
    card: 79,
    cards: [33, 35, 37, 7, 15],
    tokens: [1, 2, 0, 1, 3, 1],
    tip: '素丝标价七枚，先看已有几件素丝织品。',
  },
  {
    card: 85,
    cards: [1, 2, 4, 7, 24, 26, 13],
    tokens: [2, 1, 1, 1, 2, 2],
    tip: '名品右上角的黛墨只有买下以后才能抵扣。',
  },
];
export const purse = (s: Sample): Player => ({
  tokens: s.tokens,
  cards: s.cards,
  reserved: [],
  nobles: [],
});
export const threadList = (a: number[]) =>
  a
    .map((n, g) => (n ? (g === GOLD ? '金线' : GEMS[g].name) + '×' + n : ''))
    .filter(Boolean)
    .join('、');
export const readSamples = (v: unknown): number[] | null =>
  Array.isArray(v)
    ? [
        ...new Set(
          v.filter((n) => Number.isInteger(n) && n >= 0 && n < SAMPLES.length),
        ),
      ]
    : null;
