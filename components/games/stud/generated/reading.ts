// Synced from standalone/stud/src by scripts/sync-standalone-games.mjs. Edit the standalone source.
import {
  compare,
  evaluate,
  face,
  names,
  rank,
  type Card,
  type Seat,
} from './engine';

export const readKey = 'velvet-stud:read:v1';
export const birds = ['balanced', 'tight', 'aggressive', 'bluffer'] as const;
export const mural = (index: number) => ({
  backgroundPosition:
    ((index % 4) * 100) / 3 + '% ' + (index < 4 ? 0 : 100) + '%',
});
const suits = 'cdhs',
  faces = '23456789TJQKA';
function parse(line: string): Card[] {
  return line
    .split(' ')
    .map((pair) => 13 * suits.indexOf(pair[1]) + faces.indexOf(pair[0]));
}
function exercise(you: string, bird: string, why: string, dealer?: Seat) {
  const a = parse(you),
    b = parse(bird);
  const exposed = dealer !== undefined;
  const v = compare(
    evaluate(exposed ? a.slice(1) : a, exposed),
    evaluate(exposed ? b.slice(1) : b, exposed),
  );
  return {
    you: a,
    bird: b,
    dealer,
    why,
    answer: v > 0 ? 0 : v < 0 ? 1 : (dealer ?? 2),
  };
}
export const reads = [
  exercise('2d As', 'Qh Jc', '双方各一张明牌。A 比 J 大，所以你先行动。', 0),
  exercise(
    'Ac 4s',
    '5d Ks',
    '只看明牌，K 大于 4。你手里的暗 A 不参与先后顺序。',
    1,
  ),
  exercise(
    '2d 7c 7h',
    '4s As Qd',
    '一对 7 的明牌比 A 高牌更强。同点成对的优先级更高。',
    0,
  ),
  exercise(
    '3s 5c 6c 7c 8c',
    '2d 2s 2h 6h Tc',
    '明牌阶段只比点数与重复组合。连续四张同花仍按高牌计算，比不上一对 2。',
    0,
  ),
  exercise(
    'Js 8d 2c Th',
    '3c Td 8h 2s',
    '双方明牌同为 10、8、2，花色不决胜。轮到庄位夜莺先行动。',
    1,
  ),
  exercise(
    'Qs 4d 4s 8h 8c',
    'Tc 9h 9d 5d Ac',
    '两对在明牌阶段也大于一对。夜莺的一对 9 虽高，仍小于两对。',
    1,
  ),
  exercise(
    'Kc 8s 3c Qd',
    '6c Qh 8d 4s',
    '依次比较明牌。Q 与 8 都相同，最后的 4 胜过 3。',
    0,
  ),
  exercise(
    '9s 2h 2c 2d',
    'Ad Tc Td Ah',
    '三条大于一对，比较时不看对手暗牌。',
    1,
  ),
  exercise(
    '5c 5h Js 7d 3c',
    'Ac Qh Tc 6d 2h',
    '一对 5 胜过 A 高牌，先比牌型再比点数。',
  ),
  exercise(
    '8c 8s Qs 6d 2c',
    '8d 8h Kh 5s 4c',
    '都是一对 8。最大的单张 K 高于 Q，夜莺获胜。',
  ),
  exercise(
    'As 2s 3h 4d 5d',
    '6d 2c 3d 4c 5s',
    'A 在 A、2、3、4、5 中作低点。5 高的顺子小于 6 高的顺子。',
  ),
  exercise(
    '8h 6h 4h Qh Ah',
    '7s 8c 9s Td Jh',
    '你是红桃同花，夜莺是 J 高顺子。同花更大。',
  ),
  exercise(
    'Qc Qs Qh 4d 4h',
    'Js Jc Jd As Ah',
    '双方都是葫芦，先比较三张相同的部分。三张 Q 胜过三张 J。',
  ),
  exercise(
    'Ac Kc 9d 6d 3s',
    'Ad Kh 9c 6s 3c',
    '五张牌点数完全相同。花色没有大小，双方平分。',
  ),
  exercise(
    '7c 7s 7h 7d Jd',
    '9s Ts Js Qs Ks',
    '夜莺是 K 高同花顺，击败你的四条。',
  ),
  exercise(
    'Ah Ac 6s 6d 7s',
    'Ad As 6c 6h 7c',
    '都是 A 和 6 两对，剩余的 7 也相同，底池平分。',
  ),
];
export function restoreReads(raw: string | null): number[] {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    return Array.isArray(value)
      ? Array.from(
          new Set(
            value.filter(
              (x) => Number.isInteger(x) && x >= 0 && x < reads.length,
            ),
          ),
        )
      : [];
  } catch {
    return [];
  }
}
export function visibleName(hand: Card[], exposed = false) {
  if (hand.length === 0) return '暂无明牌';
  const vector = evaluate(hand, exposed);
  if (vector[0] === 0)
    return face(hand.find((c) => rank(c) === vector[1])!) + ' 高牌';
  return names[vector[0]];
}
/** Counts are the unseen cards from the player's point of view, not the actual shuffled deck. */
export function lastCard(own: Card[], publicCards: Card[]) {
  if (own.length !== 4 || publicCards.length !== 3) return [];
  const known = new Set(own.concat(publicCards));
  if (known.size !== 7) return [];
  const shape = names.map((name, i) => ({
    name,
    index: i,
    cards: [] as Card[],
  }));
  for (let c = 0; c < 52; c++) {
    if (!known.has(c)) shape[evaluate([...own, c])[0]].cards.push(c);
  }
  return shape.filter((row) => row.cards.length).reverse();
}
