import { describe, expect, it, vi } from 'vitest';
import {
  courses,
  keepMask,
  odds,
  bestRoute,
  restoreCourses,
  percent,
} from './regatta';
import { categories, options } from './logic';
describe('One-roll sailing school', () => {
  it('never uses future randomness and honors used slots and Joker routing', () => {
    const random = vi.spyOn(Math, 'random').mockImplementation(() => {
      throw Error('future RNG');
    });
    try {
      expect(odds([5, 5, 5, 5], 'yahtzee')).toEqual({ wins: 1, all: 6 });
      expect(odds([5, 5, 5, 5], 'yahtzee', { yahtzee: 50 })).toEqual({
        wins: 0,
        all: 6,
      });
      expect(odds([5, 5, 5, 5, 5], 'house', { yahtzee: 50 })).toEqual({
        wins: 0,
        all: 1,
      });
      expect(
        odds([5, 5, 5, 5, 5], 'house', { yahtzee: 50, fives: 15 }),
      ).toEqual({ wins: 1, all: 1 });
      expect(percent(odds([], 'yahtzee'))).toBe('0.08%');
    } finally {
      random.mockRestore();
    }
  });
  it('ignores unknown or duplicate course numbers', () => {
    expect(restoreCourses('[0,0,-1,"a",6,99,1.1]')).toEqual([0, 6]);
    expect(restoreCourses('bad')).toEqual([]);
  });
  const reference = [
    96 / 216,
    20 / 36,
    1 / 6,
    91 / 216,
    2 / 6,
    11 / 36,
    1,
    171 / 1296,
    1 / 216,
    1 / 6,
    2 / 6,
    11 / 36,
    16 / 216,
    276 / 1296,
    1 / 6,
    1 / 6,
  ];
  for (const [id, exercise] of courses.entries()) {
    it('checks every hold against ordered outcomes at buoy ' + (id + 1), () => {
      const { dice, goal } = exercise;
      const best = bestRoute(exercise);
      expect(best.wins / best.all).toBeCloseTo(reference[id], 10);
      let accepted = 0;
      const index = categories.indexOf(goal);
      for (let mask = 0; mask < 32; mask++) {
        const kept = keepMask(dice, mask);
        const all = 6 ** (5 - kept.length);
        let wins = 0;
        for (let n = 0; n < all; n++) {
          const test = kept.slice();
          let x = n;
          while (test.length < 5) {
            test.push(1 + (x % 6));
            x = Math.floor(x / 6);
          }
          if (
            (options(test, {})[goal] ?? 0) >= (index < 6 ? 3 * (index + 1) : 1)
          )
            wins++;
        }
        expect(odds(kept, goal)).toEqual({ wins, all });
        expect(wins * best.all).toBeLessThanOrEqual(best.wins * all);
        if (wins * best.all === best.wins * all) accepted++;
      }
      expect(accepted).toBeGreaterThanOrEqual(
        id === 9 || id === 12 || id === 13 || id === 15 ? 2 : 1,
      );
    });
  }
});
