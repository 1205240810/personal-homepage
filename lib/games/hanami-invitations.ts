import {
  ACTION_SIZE,
  apply,
  decider,
  newGame,
  nextRound,
  scoreOf,
  type ActionKind,
  type HanamiState,
  type Move,
} from './hanami.ts';
import { mulberry32 } from './kit.ts';

type Pairing = 'gift' | 'contest';
export type Invitation = {
  name: string;
  seed: number;
  last: Pairing;
  round: 1 | 2 | 3;
};

/** Replay a fixed deal to the last response. Secret cards are public only in
 * this local exercise. A live game or network view is never passed in. */
export function invitation({ seed, last, round }: Invitation) {
  const rng = mulberry32(seed);
  let s = newGame(rng, round === 2 ? 1 : 0);
  for (let r = 1; r <= round; r++) {
    if (r > 1) s = nextRound(s, rng);
    const order: ActionKind[] = [
      'secret',
      'discard',
      last === 'gift' ? 'contest' : 'gift',
      last,
    ];
    for (let t = 0; t < 8; t++) {
      const who = decider(s)!;
      const type = order[t >> 1];
      const pool = s.hands[who].slice();
      const cards = Array.from(
        { length: ACTION_SIZE[type] },
        () => pool.splice(Math.floor(rng() * pool.length), 1)[0],
      );
      s = apply(s, who, { type, cards } as Move);
      if (s.offer && (t !== 7 || r !== round))
        s = apply(s, decider(s)!, {
          type: 'pick',
          index: Math.floor(rng() * (type === 'gift' ? 3 : 2)),
        });
    }
  }
  return s;
}
export function giftCount(s: HanamiState) {
  return s.played.map((row, i) =>
    row.map((n, p) => n + Number(s.secret[i] === p)),
  );
}

export function divide(s: HanamiState) {
  const { cards, kind } = s.offer!;
  const trays =
    kind === 'gift'
      ? cards.map((g) => [g])
      : [cards.slice(0, 2), cards.slice(2)];
  return trays.map((tray, index) => {
    const settled = apply(s, 0, { type: 'pick', index });
    const { counts, favour } = settled.summary!;
    return {
      tray,
      counts,
      favour,
      me: scoreOf(favour, 0),
      other: scoreOf(favour, 1),
      winner: settled.result?.winner,
      reason: settled.result?.reason,
    };
  });
}

export const INVITATIONS: readonly Invitation[] = [
  { name: '灯下听雨', seed: 25, last: 'gift', round: 1 },
  { name: '双盘迎客', seed: 3, last: 'contest', round: 1 },
  { name: '春日茶会', seed: 77, last: 'gift', round: 1 },
  { name: '月上花街', seed: 321, last: 'contest', round: 1 },
  { name: '隔帘听琴', seed: 129, last: 'contest', round: 1 },
  { name: '玉阶夜宴', seed: 1116, last: 'gift', round: 1 },
  { name: '旧绸新结', seed: 8, last: 'contest', round: 2 },
  { name: '柳风吹扇', seed: 480, last: 'gift', round: 2 },
  { name: '夜市散场', seed: 471, last: 'contest', round: 2 },
  { name: '四席之争', seed: 449, last: 'gift', round: 2 },
  { name: '巷口更声', seed: 209, last: 'contest', round: 3 },
  { name: '曲终人散', seed: 49, last: 'gift', round: 3 },
];
