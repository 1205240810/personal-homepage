import { rankHand } from './holdem-cards.ts';
import type { PokerAction } from './holdem-engine.ts';

export const VOYAGE = ['启航', '灯塔', '转舵', '夜曲'] as const;

// Board first, then the two pocket cards. "T" stands for ten.
// Each explanation names the winning ranks, not one particular set of suits.
const hands = [
  [
    '甲板',
    'As 2h 9c 4d Ks Jh 6c',
    '七张都不成对。从大到小留 A、K、J、9、6，舍掉 4 和 2。',
  ],
  [
    '靠岸',
    'Qd 3h 8d 6c 2s Qs As',
    '两张 Q 配三张最大的单牌。把 A、8、6 都留下。',
  ],
  [
    '双桅',
    'Kd 7c 3h 3d Js Kh 4s',
    'K 和 3 各成一对，最后一张要用公共牌里的 J。只需要一张底牌。',
  ],
  [
    '水花',
    '9h 7s Qc 4s 2d 9d 9c',
    '两张底牌和公共牌里的 9 组成三条。Q 和 7 是比大小用的两张踢脚牌。',
  ],
  [
    '海风',
    '5s 7c 8d 9h Kh 6h Jc',
    '6 填上了缺口，5 到 9 可以连起来。K 再大也要放下。',
  ],
  [
    '日光',
    '4d Qd 7d Ks Ac Td 2d',
    '一共五张方块。Q 是同花里的最高牌，其他花色的 A 和 K 都用不到。',
  ],
  [
    '礁石',
    'Kh 4d 7c Kd 7s 2h 2c',
    '三对只能用两对。留下更大的 K 和 7，第五张用 4，手里的两个 2 都不用。',
  ],
  [
    '潮汐',
    '5s 4c 3h Ah Js 2c As',
    'A 可以当 1 用。A、2、3、4、5 连成顺子，两张 A 任选一张。',
  ],
  [
    '塔顶',
    'Ts Js Qh Kc 3c As 9d',
    '从 9 开始也能成顺，但 10、J、Q、K、A 高一档。A 可以收尾。',
  ],
  [
    '灯影',
    '9s 3h 5s 7d 8h 6d 6h',
    '顺子只看各个点数。5 到 9 之间的 6 可选任意花色。',
  ],
  [
    '浪沫',
    'Ah 8h 3h Th 2h Jh Ks',
    '六张红心里留下 A、J、10、8、3。K 的花色不对，2 最小。',
  ],
  [
    '回声',
    'Ks 5s 5c 8d Kd Kh Qh',
    'K 凑成三条，5 成对。葫芦正好五张，不再需要 Q 踢脚。',
  ],
  [
    '罗盘',
    'Ah Ad Kc Kd 3s 3d 8h',
    '两对 A 和 K 已经在桌上。手里的 3 虽然也成对，只能用 8 来改善第五张。',
  ],
  [
    '西南',
    'Th Ts 3d 4c 3s Td 3h',
    '两组三条里，10 比 3 大。三张 10 配任意两张 3，比三张 3 配一对 10 大。',
  ],
  [
    '航标',
    '8s 8c 8d 8h 9c Jh As',
    '桌上四条，仍需要比第五张。用手里的 A 替换 9，J 也不用。',
  ],
  [
    '折返',
    '4h 5h 6h 7h Ks 8d Ah',
    '4 到 8 成顺，但 8 是方块。A 和另外四张红心组成的同花更大。',
  ],
  [
    '海峡',
    '7h 8h 9h Th 2s Jh Ah',
    '7 到 J 全是红心，正好同花顺。把 A 换进来只剩普通同花。',
  ],
  [
    '右舷',
    '2c 3c 4c 5c Ac 6c 7s',
    'A 到 5 也是同花顺。向上挪一格，2 到 6 更大，黑桃 7 不能再接。',
  ],
  [
    '前奏',
    'Qh Kd Ac 2d 3c 4s Jd',
    'A 可以在开头或结尾，却不能把 K 和 2 连起来。选 A、K、Q、J、4 的高牌。',
  ],
  [
    '中音',
    '5s 5c 5d 2h 2s 8s 8d',
    '桌面已经是葫芦。保留三张 5，把一对 2 换成底牌那对 8。',
  ],
  [
    '高音',
    'Qc 9c 7c 4c 2c Ac Kc',
    '七张梅花只取最大的五张。舍掉 2、4，留下 A、K、Q、9、7。',
  ],
  [
    '独奏',
    'Js Jc Jd Kh Ks Jh Kc',
    '四张 J 比任何葫芦都大。三张 K 随便取一张作踢脚牌。',
  ],
  [
    '和声',
    '6s 7d 8s 9c Th 5s 4h',
    '公共牌的 6 到 10 已经是最大顺子。换上任一张底牌都会降低顶张。',
  ],
  [
    '终曲',
    'Ts Js Qs Ks 9s As Ah',
    '把公牌里的黑桃 9 换成黑桃 A。10 到 A 是最高的同花顺，红心 A 不参与。',
  ],
] as const;

export const HOLD_EM_STUDIES = hands.map(([name, hand, note]) => ({
  name,
  cards: hand
    .split(' ')
    .map(
      (token) =>
        '23456789TJQKA'.indexOf(token[0]) * 4 + 'shcd'.indexOf(token[1]),
    ),
  note,
}));

// Start with all five board cards when the board plays. The first match is
// just for highlighting. A player's answer is evaluated by rank, never by suit.
export function bestFive(cards: readonly number[]) {
  const rank = rankHand(cards);
  function search(
    pool: readonly number[],
    before: number,
  ): readonly number[] | null {
    if (pool.length === 5)
      return rankHand(pool).value === rank.value ? pool : null;
    for (let i = before - 1; i >= 0; i--) {
      const found = search(
        pool.filter((_, index) => index !== i),
        i,
      );
      if (found) return found;
    }
    return null;
  }
  const five = search(cards, cards.length);
  if (!five) throw new Error('找不到匹配的五张牌');
  return { rank, five };
}

type Sizing = { minTo: number; maxTo: number; call: number; pot: number };
export function potRaiseTo(legal: Sizing, paid: number, fraction: number) {
  const called = paid + legal.call;
  const size = called + Math.round((legal.pot + legal.call) * fraction);
  return Math.min(legal.maxTo, Math.max(legal.minTo, size));
}

export function wagerPreview(legal: Sizing, paid: number, action: PokerAction) {
  const cost =
    action.type === 'call'
      ? legal.call
      : action.type === 'raise'
        ? action.to - paid
        : 0;
  const left = legal.maxTo - paid - cost;
  return { cost, left, allIn: cost > 0 && left === 0 };
}
