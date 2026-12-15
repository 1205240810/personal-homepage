import {
  EMPTY,
  FIRE,
  PLANT,
  SAND,
  WATER,
  WALL,
  type Sand,
} from '@/lib/games/sand';
type Rgb = [number, number, number];
const DAY: Rgb[] = [
  [0, 0, 0],
  [244, 175, 77],
  [34, 147, 205],
  [85, 77, 78],
  [240, 98, 37],
  [74, 145, 72],
  [135, 147, 170],
  [100, 56, 44],
];
const NIGHT: Rgb[] = [
  [0, 0, 0],
  [234, 181, 101],
  [25, 119, 180],
  [59, 67, 98],
  [255, 116, 46],
  [66, 161, 130],
  [151, 149, 193],
  [155, 88, 184],
];
/** Each material gets a shaded interior, a lit upper edge and a shadowed foot.
 * Lookups keep the active simulation at its original 240 by 160 resolution. */
export function sandPalette(tech: boolean) {
  const out = new Uint8ClampedArray(8 * 32 * 3 * 3);
  const base = tech ? NIGHT : DAY;
  for (let e = 1; e < base.length; e++)
    for (let v = 0; v < 32; v++)
      for (let side = 0; side < 3; side++) {
        const j = (e * 96 + v * 3 + side) * 3;
        const k =
          (v - 16) *
          (e === FIRE ? 3.2 : e === PLANT ? 1.8 : e === WATER ? 0.47 : 1.1);
        for (let i = 0; i < 3; i++) {
          const edge =
            side === 0
              ? 0
              : side === 1
                ? e === WATER
                  ? 99
                  : e === PLANT
                    ? 60
                    : 42
                : -21;
          out[j + i] =
            base[e][i] + k + edge * (i === 2 && e !== WATER ? 0.54 : 1);
        }
      }
  return out;
}
export function paintSand(
  d: Uint8ClampedArray,
  s: Sand,
  pal: Uint8ClampedArray,
) {
  const { cells, life, width: w } = s;
  for (let i = 0, j = 0; i < cells.length; i++, j += 4) {
    const e = cells[i];
    if (e === EMPTY) {
      d[j + 3] = 0;
      continue;
    }
    const top = i < w ? EMPTY : cells[i - w];
    const edge = top !== e && top !== WALL ? 1 : cells[i + w] !== e ? 2 : 0;
    const p = (e * 96 + (life[i] & 31) * 3 + edge) * 3;
    const y = Math.floor(i / w);
    // Horizontal strata on the cliffs; keep loose sand visibly separate.
    const rock =
      e === WALL
        ? (y + ((i % w) >> 4)) % 6 === 0
          ? -11
          : y % 6 === 1
            ? 8
            : 0
        : 0;
    d[j] = pal[p] + rock;
    d[j + 1] = pal[p + 1] + rock;
    d[j + 2] = pal[p + 2] + rock;
    d[j + 3] = e === WATER ? 226 : e === SAND ? 252 : 255;
  }
}
