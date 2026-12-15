// Synced from standalone/yahtzee/src by scripts/sync-standalone-games.mjs. Edit the standalone source.
import { categories, labels, options, type Card, type Category } from './logic';

export const harbors = [
  '启航',
  '石拱湾',
  '灯塔角',
  '绕标',
  '白浪',
  '夕帆',
  '跨海桥',
  '星港',
];
export const printStyle = (index: number) => ({
  backgroundPosition:
    ((index % 4) * 100) / 3 + '% ' + (index >= 4 ? '100' : '0') + '%',
});
export const routeKey = 'blue-dice:regatta:v1';
export type Goal = Exclude<Category, 'chance'>;
export const goals = categories.filter((c): c is Goal => c !== 'chance');
export const goalName = (goal: Goal) => {
  const index = categories.indexOf(goal);
  return index < 6 ? '至少三个 ' + (index + 1) : labels[goal];
};
export type Exercise = { dice: number[]; goal: Goal; why: string };
export const courses: Exercise[] = [
  {
    dice: [3, 1, 3, 4, 6],
    goal: 'three',
    why: '手里已经有一对 3。三颗散骰只要再来一颗 3 就成功，三颗自己凑成另一个三条也算。',
  },
  {
    dice: [1, 4, 5, 3, 3],
    goal: 'small',
    why: '留下 3、4、5，两个空位中有 2 或 6 就能连四。额外保留 1 只会少一次机会。',
  },
  {
    dice: [4, 2, 5, 6, 2],
    goal: 'large',
    why: '保留 2、4、5、6，只差 3 就能凑齐 2 到 6。重复的 2 没有帮助。',
  },
  {
    dice: [4, 6, 2, 6, 1],
    goal: 'sixes',
    why: '保留两枚 6。只需其余三枚中至少再掷出一个 6。',
  },
  {
    dice: [1, 4, 4, 1, 5],
    goal: 'house',
    why: '两对都保留，最后一枚出 1 或 4 都可以补成葫芦。',
  },
  {
    dice: [2, 5, 2, 3, 2],
    goal: 'four',
    why: '保留三个 2，放开另两枚。它们只要一枚变成 2 就有四条。',
  },
  {
    dice: [1, 3, 4, 5, 2],
    goal: 'large',
    why: '1 到 5 已经是大顺。保留全部，在实战中直接记分就能锁定它。',
  },
  {
    dice: [5, 3, 2, 6, 4],
    goal: 'threes',
    why: '这一题只看 3 的数量。保留一枚 3，其余四枚都应该用来争取另外两枚 3。',
  },
  {
    dice: [4, 1, 5, 1, 3],
    goal: 'yahtzee',
    why: '保留两枚 1 后，剩下三枚必须全部为 1，概率是 1/216。',
  },
  {
    dice: [6, 6, 6, 2, 4],
    goal: 'house',
    why: '保留三枚 6 和任意一枚散骰，只剩下一枚需要掷成相同的散点。这里 2 和 4 等价。',
  },
  {
    dice: [2, 3, 4, 4, 5],
    goal: 'large',
    why: '保留 2 到 5，剩余一枚掷出 1 或 6 都能补齐五连。',
  },
  {
    dice: [1, 2, 6, 4, 6],
    goal: 'small',
    why: '保留 1、2、4，另两枚只要出现 3 即可。如果只留 2 和 4，机会会降到 25%。',
  },
  {
    dice: [1, 5, 1, 5, 4],
    goal: 'four',
    why: '两对都保留最多只能凑成三条。留一对，放开三颗。1 与 5 的成功率相同。',
  },
  {
    dice: [4, 5, 3, 6, 1],
    goal: 'three',
    why: '五枚各不相同，没有天然优势。全掷或只留一枚，组成三条的概率相同。',
  },
  {
    dice: [2, 2, 2, 2, 6],
    goal: 'house',
    why: '葫芦要求恰好三同加二同。留三枚 2 和一枚 6，再找一个 6。',
  },
  {
    dice: [2, 1, 6, 5, 3],
    goal: 'large',
    why: '从 1 到 5 或从 2 到 6 都差 4。留下其中一组的四个点，不能同时保留 1 和 6。',
  },
];
export type Odds = { wins: number; all: number };
export const percent = ({ wins, all }: Odds) => {
  if (!wins) return '0%';
  if (wins === all) return '100%';
  const n = (100 * wins) / all;
  return (n < 1 ? n.toFixed(2) : n.toFixed(1)).replace(/\.0$/, '') + '%';
};
const factorial = [1, 1, 2, 6, 24, 120];
/** Enumerate unordered tails, weighting each by its number of distinct permutations.
 * Only the public dice and unused card slots enter this calculation. No RNG. */
export function odds(kept: number[], goal: Goal, card: Card = {}): Odds {
  const missing = 5 - kept.length;
  let wins = 0;
  const index = categories.indexOf(goal);
  const target = index < 6 ? 3 * (index + 1) : 1;
  const hand = kept.slice();
  function add(first: number, run: number, weight: number) {
    if (hand.length === 5) {
      if ((options(hand, card)[goal] ?? 0) >= target)
        wins += factorial[missing] / weight;
      return;
    }
    for (let n = first; n <= 6; n++) {
      hand.push(n);
      const same = n === first ? run + 1 : 1;
      add(n, same, weight * same);
      hand.pop();
    }
  }
  add(1, 0, 1);
  return { wins, all: 6 ** missing };
}
export const keepMask = (dice: number[], mask: number) =>
  dice.filter((_, i) => mask & (1 << i));
export function bestRoute({ dice, goal }: Exercise) {
  let best = { wins: -1, all: 1 },
    mask = 0;
  const visited = new Set<string>();
  for (let m = 31; m >= 0; m--) {
    const kept = keepMask(dice, m);
    const key = kept
      .slice()
      .sort((a, b) => a - b)
      .join('');
    if (visited.has(key)) continue;
    visited.add(key);
    const result = odds(kept, goal);
    if (result.wins * best.all > best.wins * result.all) {
      best = result;
      mask = m;
    }
  }
  return { ...best, mask };
}
export function restoreCourses(raw: string | null): number[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? 'null');
    return Array.isArray(parsed)
      ? Array.from(
          new Set(
            parsed.filter(
              (i) => Number.isInteger(i) && i >= 0 && i < courses.length,
            ),
          ),
        )
      : [];
  } catch {
    return [];
  }
}
