// Synced from standalone/blackjack/src by scripts/sync-blackjack.mjs. Edit the standalone source.
import { handValue, type Card } from './engine';
import {
  initialStandardGame,
  standardObservation,
  standardReducer,
} from './standardGame';
import { analyzeStandardDecision } from './standardSolver';
import type { StandardAction } from './standardTypes';

export const actionLabels: Record<StandardAction, string> = {
  hit: '要牌',
  stand: '停牌',
  double: '加倍',
  split: '分牌',
  surrender: '投降',
  insurance: '买保险',
  declineInsurance: '不买保险',
};
export const studyKey = 'twenty-one:study:v1';
export const sections = ['读点数', '硬点数', '软点与保险', '对子'] as const;
export const cardRanks = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];
function hand(ranks: string): Card[] {
  return ranks.split('').map((r, i) => ({
    id: 'lesson-' + i,
    rank: r === 'T' ? '10' : r,
    suit: (['hearts', 'spades', 'diamonds', 'clubs'] as const)[i % 4],
  }));
}
export function pointLabel(cards: Card[]) {
  const { soft, total } = handValue(cards);
  return total > 21 ? '爆牌' : (soft ? '软 ' : '硬 ') + total + ' 点';
}
export function draws(cards: Card[]) {
  return cardRanks.map((rank) => ({
    rank,
    ...handValue([...cards, { id: 'extra', rank, suit: 'spades' }]),
  }));
}
function points(ranks: string, choices: string[], why: string) {
  return { kind: 'points' as const, ranks, choices, why };
}
function action(ranks: string, up: string, why: string, short = false) {
  return { kind: 'action' as const, ranks, up, why, short };
}
export const studies = [
  points(
    'J7',
    ['硬 17 点', '软 17 点', '硬 18 点'],
    'J、Q、K 都只算 10。这里没有 A，点数不能再变。',
  ),
  points(
    'A5',
    ['硬 6 点', '软 16 点', '硬 16 点'],
    'A 先算 11，再加 5。能把 A 从 11 降到 1 的手牌叫软点。',
  ),
  points(
    'AA6',
    ['爆牌', '硬 8 点', '软 18 点'],
    '两个 A 只能有一个算 11。11 加 1 再加 6，保留了一张可降点的 A。',
  ),
  points(
    'A7Q',
    ['硬 18 点', '爆牌', '软 18 点'],
    'Q 算 10。把 A 从 11 降为 1，点数回到 18，没有爆牌。',
  ),
  points(
    'A3A6',
    ['软 21 点', '硬 21 点', '爆牌'],
    '把其中一张 A 算 11，另一张算 1，合计正好 21。四张凑到 21 也不算天然。',
  ),
  points(
    'A8K3',
    ['软 22 点', '爆牌', '硬 12 点'],
    '即使把 A 降到 1，仍有 1 + 8 + 10 + 3 = 22，已经超过 21。',
  ),

  action(
    '95',
    '9',
    '庄家亮 9，硬 14 停牌只能等对方爆牌。这里要牌的平均损失更小。',
  ),
  action(
    'Q7',
    '8',
    '硬 17 再补到 5 或更大的牌就会爆。面对庄家 8，停牌保留现在的点数更划算。',
  ),
  action(
    '74',
    '6',
    '11 点补任何一张都不会爆。庄家亮 6 时，这一次补牌值得多投入一注。',
  ),
  action(
    'K6',
    'Q',
    '庄家已排除天然。硬 16 面对十点牌，要牌和停牌的平均损失都超过半注。这手还能晚投降。',
  ),
  action(
    '83',
    '5',
    '虽然 11 点面对弱明牌，加倍还要另付一份下注。筹码已经用完，保留要牌机会。',
    true,
  ),
  action(
    'K2',
    '3',
    '硬 12 对 3 是个接近的选择。这里要牌的估计值略高。换成庄家亮 5，停牌会更有利。',
  ),

  action(
    'A7',
    '6',
    '软 18 还可以退到 8，下一张不会爆牌。面对明 6，模型更看好加倍。',
  ),
  action(
    'A7',
    'K',
    '同样是软 18，面对十点牌就不同了。补小牌可以继续争取高点数，拿到十点牌仍是 18。',
  ),
  action(
    'A8',
    '5',
    '软 19 已经很强。即使庄家只亮 5，停牌的估计值仍高于只补一张的加倍。',
  ),
  action(
    '56',
    'A',
    '只考虑保险这份独立的半注。暗牌是十点牌的概率约为 4/13，低于保险收支平衡所需的 1/3。',
  ),
  action(
    'A6',
    '3',
    '庄家必须在软 17 停牌，玩家没有这个限制。这里加倍的估计值略高于普通要牌。',
  ),
  action(
    'A3',
    '5',
    '软 14 在补一张时不会爆。庄家亮 5，趁现在加倍略好于保留后续要牌权。',
  ),

  action(
    'AA',
    '9',
    '分出的每手各拿一张就会停牌。两次从 A 开始的机会，优于在软 12 上继续要牌。',
  ),
  action(
    'KJ',
    '6',
    'J、K 点值相同，可以拆开。不过现成的 20 点已经很强，留在一起更好。',
  ),
  action(
    '55',
    '6',
    '一对 5 也可以当硬 10 来看。对面亮 6，加倍优于拆成两手从 5 开始。',
  ),
  action(
    '88',
    '9',
    '把硬 16 拆成两个 8，估计损失小于投降的半注。两手也都可能输，留意总投入。',
  ),
  action(
    '99',
    '6',
    '庄家亮 6，拆成两手从 9 起步。虽然多付一份下注，这里的模型估计值高于保留 18。',
  ),
  action(
    '88',
    '5',
    '筹码不够再付一注，分牌和加倍都不可选。庄家亮 5，硬 16 选择停牌。',
    true,
  ),
];

export function prepare(index: number) {
  const item = studies[index];
  if (item.kind === 'points') {
    const cards = hand(item.ranks);
    return {
      cards,
      options: item.choices,
      correct: pointLabel(cards),
      why: item.why,
      advice: null,
    };
  }
  // Use the real table state machine. The public snapshot is the only solver input.
  const deck = hand(item.ranks[0] + item.up + item.ranks[1] + '4');
  let state = standardReducer(
    initialStandardGame({ bankroll: item.short ? 20 : 1000 }),
    { type: 'START', deck },
  );
  for (let i = 0; i < 4; i++)
    state = standardReducer(state, { type: 'DEAL_STEP' });
  const observation = standardObservation(state);
  if (!observation) throw new Error('习题必须有合法操作');
  const advice = analyzeStandardDecision(observation);
  return {
    cards: observation.cards,
    options: observation.legalActions.map((a) => actionLabels[a]),
    correct: actionLabels[advice.bestAction],
    why: item.why,
    advice,
    observation,
  };
}
export function readStars(persist: boolean) {
  try {
    const parsed: unknown = JSON.parse(
      persist ? (localStorage.getItem(studyKey) ?? '[]') : '[]',
    );
    return Array.isArray(parsed)
      ? Array.from(
          new Set<number>(
            parsed.filter(
              (n) => Number.isSafeInteger(n) && n >= 0 && n < studies.length,
            ),
          ),
        )
      : [];
  } catch {
    return [];
  }
}
