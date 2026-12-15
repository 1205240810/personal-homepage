import { pressCell, solveDaily } from './pulse-daily.ts';
import { isPlainObject } from './games/kit.ts';

// Six bits per illustrated row. A whole board would overflow a JS bit mask.
function sky(name: string, par: number, rows: number[]) {
  const board = rows.flatMap((bits) =>
    Array.from({ length: 6 }, (_, i) => (bits >> (5 - i)) & 1),
  );
  return { name, board, par };
}
export const SKY_LEVELS = [
  sky('晨星', 4, [0b000000, 0b001100, 0b011110, 0b011110, 0b001100, 0b000000]),
  sky('双峰', 6, [0b000000, 0b010010, 0b101101, 0b101101, 0b000000, 0b111111]),
  sky('日环', 8, [0b011110, 0b100001, 0b100001, 0b100001, 0b100001, 0b011110]),
  sky('曙光', 10, [0b000000, 0b001100, 0b010010, 0b100001, 0b111111, 0b000000]),
  sky('月牙', 12, [0b001110, 0b011000, 0b110000, 0b110000, 0b011000, 0b001110]),
  sky('远帆', 15, [0b000100, 0b001100, 0b011100, 0b011111, 0b111111, 0b011110]),
  sky('蝶翼', 16, [0b100001, 0b110011, 0b011110, 0b011110, 0b110011, 0b100001]),
  sky('灯塔', 18, [0b001100, 0b011110, 0b001100, 0b001100, 0b011110, 0b111111]),
  sky('风车', 20, [0b001100, 0b001101, 0b111001, 0b100111, 0b101100, 0b001100]),
  sky(
    '银河之心',
    22,
    [0b010010, 0b101101, 0b111111, 0b011110, 0b001100, 0b000000],
  ),
  sky('鲸尾', 26, [0b100001, 0b110011, 0b011110, 0b001100, 0b001100, 0b011110]),
  sky('雪晶', 28, [0b101101, 0b011110, 0b111111, 0b111111, 0b011110, 0b101101]),
];
export const SKY_KEY = 'signal-pulse:sky:v1';
export const SKY_LIMIT = 10000;
export type SkySession = {
  active: boolean;
  index: number;
  presses: number[];
  hint: number | null;
  best: Record<number, number>;
};
export function freshSky(): SkySession {
  return { active: false, index: 0, presses: [], hint: null, best: {} };
}
export const skyBoard = ({ index, presses }: SkySession) =>
  presses.reduce((board, i) => pressCell(board, i, 6), SKY_LEVELS[index].board);
const indexIn = (x: unknown, n: number): x is number =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x < n;
export function readSky(raw: unknown): SkySession | null {
  if (
    !isPlainObject(raw) ||
    typeof raw.active !== 'boolean' ||
    !indexIn(raw.index, SKY_LEVELS.length) ||
    !Array.isArray(raw.presses) ||
    raw.presses.length > SKY_LIMIT ||
    !isPlainObject(raw.best)
  )
    return null;
  const { index, active } = raw;
  let board = SKY_LEVELS[index].board;
  const presses: number[] = [];
  for (const i of raw.presses) {
    if (!indexIn(i, 36) || !board.some(Boolean)) return null;
    board = pressCell(board, i, 6);
    presses.push(i);
  }
  const best: Record<number, number> = {};
  for (const [key, value] of Object.entries(raw.best)) {
    const i = Number(key);
    if (
      !indexIn(i, SKY_LEVELS.length) ||
      String(i) !== key ||
      !indexIn(value, SKY_LIMIT + 1) ||
      value < SKY_LEVELS[i].par ||
      (value - SKY_LEVELS[i].par) % 2 !== 0
    )
      return null;
    best[i] = value;
  }
  if (!board.some(Boolean) && (!best[index] || best[index] > presses.length))
    return null;
  const hint = raw.hint;
  if (
    hint !== null &&
    (!indexIn(hint, 36) || solveDaily(board, 6)?.[0] !== hint)
  )
    return null;
  return { index, active, presses, hint, best };
}
export function playSky(s: SkySession, cell: number): SkySession {
  const board = skyBoard(s);
  if (!indexIn(cell, 36) || !board.some(Boolean)) return s;
  const presses = [...s.presses, cell];
  const won = pressCell(board, cell, 6).every((v) => !v);
  const best =
    won && (!s.best[s.index] || presses.length < s.best[s.index])
      ? { ...s.best, [s.index]: presses.length }
      : s.best;
  return { ...s, presses, best, hint: null };
}
