import { describe, it, expect } from 'vitest';
import { initial, startHand, cardLabel } from './engine';
import { reads, lastCard, visibleName, restoreReads } from './reading';
describe('Visible cards and the last draw', () => {
  const answer = [0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 2, 1, 2];
  it('checks all reading studies, including tied boards, low aces and kickers', () => {
    expect(reads).toHaveLength(16);
    reads.forEach(({ you, bird, answer: choice, dealer }, i) => {
      const all = you.concat(bird);
      expect(choice).toBe(answer[i]);
      expect(new Set(all).size).toBe(all.length);
      expect(all.every((c) => Number.isInteger(c) && c >= 0 && c < 52)).toBe(
        true,
      );
      expect(you.length).toBe(bird.length);
      expect(dealer === undefined).toBe(i >= 8);
    });
  });
  it('restricts the public next card inspector to 45 unknowns and counts a royal flush exactly once', () => {
    const own = [47, 48, 49, 50],
      opponent = [0, 1, 2];
    const result = lastCard(own, opponent);
    const cards = result.flatMap((d) => d.cards);
    expect(cards).toHaveLength(45);
    expect(new Set(cards.concat(own, opponent)).size).toBe(52);
    expect(result[0].cards.map(cardLabel)).toEqual(['♠9', '♠A']);
    expect(result[0].name).toBe('同花顺');
    expect(lastCard(own, opponent.concat(13))).toEqual([]);
    expect(lastCard(own, [51, 1, 2])[0].cards).toEqual([46]);
  });
  it('gives the tied opener to the dealer and describes it truthfully', () => {
    let returnCheck = 0;
    for (const dealer of [0, 1] as const) {
      let seed = 9012;
      const rng = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let i = 0; i < 500; i++) {
        const g = startHand(initial([500, 500], dealer), rng);
        if (
          visibleName(g.cards[0].slice(1)) === visibleName(g.cards[1].slice(1))
        ) {
          expect(g.turn).toBe(dealer);
          expect(g.message).toContain('明牌打平');
          returnCheck++;
          break;
        }
      }
    }
    expect(returnCheck).toBe(2);
  });
  it('sanitizes saved exercises and ignores invalid input', () => {
    expect(restoreReads('[0,2,2,-2,null,16]')).toEqual([0, 2]);
    expect(restoreReads('{')).toEqual([]);
  });
});
