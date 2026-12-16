import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoomBack } from '../../../components/games/room-back';
import GoPage from '../../../app/games/go/online/page';
import BlackjackPage from '../../../app/games/blackjack/online/page';
import HoldemPage from '../../../app/games/holdem-lab/online/page';
import GomokuPage from '../../../app/games/gomoku/online/page';
import HanamiPage from '../../../app/games/hanami/online/page';
import QuoridorPage from '../../../app/games/quoridor/online/page';
import ExpeditionPage from '../../../app/games/expedition/online/page';
import BazaarPage from '../../../app/games/bazaar/online/page';
import GlazePage from '../../../app/games/glaze/online/page';
import BrocadePage from '../../../app/games/brocade/online/page';
import JunqiPage from '../../../app/games/junqi/online/page';

vi.mock('../../../components/play/use-room', () => ({
  useRoom: () => [
    {
      status: 'idle',
      code: null,
      seat: null,
      seats: [],
      view: null,
      version: 0,
      clock: null,
      error: null,
    },
    { act: vi.fn(), create: vi.fn(), join: vi.fn() },
  ],
  roomFromUrl: () => null,
  inviteLink: () => '',
}));
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('online game return navigation', () => {
  it('only goes back to the exact previous list entry for an ordinary click', () => {
    const back = vi.spyOn(history, 'back').mockImplementation(() => {});
    const list = location.origin + '/games?mode=online';
    const previous = { url: list };
    const navigation = {
      currentEntry: { index: 1 },
      entries: () => [previous],
    };
    vi.stubGlobal('navigation', navigation);
    render(<RoomBack mode="online" fromExplore={false} />);
    const link = screen.getByRole('link', { name: '返回游戏室' });
    // Stop the native navigation after React so skipped clicks can be checked, too.
    const click = (init: MouseEventInit = {}) => {
      let intercepted = false;
      window.addEventListener(
        'click',
        (event) => {
          intercepted = event.defaultPrevented;
          event.preventDefault();
        },
        { once: true },
      );
      fireEvent.click(link, init);
      return intercepted;
    };
    expect(click({ ctrlKey: true })).toBe(false);
    expect(click({ metaKey: true })).toBe(false);
    expect(click({ shiftKey: true })).toBe(false);
    previous.url = list + '&room=K7M2QX';
    expect(click()).toBe(false);
    previous.url = list;
    navigation.currentEntry.index = 0;
    expect(click()).toBe(false);
    navigation.currentEntry.index = 1;
    expect(click()).toBe(true);
    vi.stubGlobal('navigation', undefined);
    expect(click()).toBe(false);
    expect(back).toHaveBeenCalledTimes(1);
    expect(link.getAttribute('href')).toBe('/games?mode=online');
  });

  for (const [game, Page] of [
    ['go', GoPage],
    ['blackjack', BlackjackPage],
    ['holdem-lab', HoldemPage],
    ['gomoku', GomokuPage],
    ['hanami', HanamiPage],
    ['quoridor', QuoridorPage],
    ['expedition', ExpeditionPage],
    ['bazaar', BazaarPage],
    ['glaze', GlazePage],
    ['brocade', BrocadePage],
    ['junqi', JunqiPage],
  ] as const) {
    for (const fromExplore of [false, true]) {
      it(`${game} ${fromExplore ? 'preserves the explore return path' : 'returns to the online list without a source tag'}`, async () => {
        const page = await Page({
          searchParams: Promise.resolve({
            from: fromExplore ? 'explore' : undefined,
          }),
        });
        render(page);
        const query = fromExplore ? '?from=explore' : '';
        expect(
          screen.getByRole('link', { name: '返回单机' }).getAttribute('href'),
        ).toBe(`/games/${game}${query}`);
        expect(
          screen.getByRole('link', { name: '返回游戏室' }).getAttribute('href'),
        ).toBe(
          fromExplore
            ? '/games?from=explore&mode=online'
            : '/games?mode=online',
        );
        expect(
          screen
            .getByRole('link', { name: fromExplore ? '返回机甲' : '进入机甲' })
            .getAttribute('href'),
        ).toBe('/explore');
      });
    }
  }
});
