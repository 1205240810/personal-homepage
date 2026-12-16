import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installDialogMock } from './dialog';
import { Lobby } from '../../../components/play/lobby';
import { PlayClient } from '../../../lib/multiplayer/client';
import { GameRoom, GamePageFrame } from '../../../components/games/game-room';
import { RecentGames } from '../../../components/games/recent-games';
import { GAMES, getGame } from '../../../lib/games/catalog';
import { RECENT_GAMES_KEY } from '../../../lib/games/recent';

installDialogMock();
function openRecent() {
  const trigger = screen.getByRole('button', { name: '最近玩过' });
  expect(screen.queryByRole('dialog', { name: '最近玩过' })).toBeNull();
  fireEvent.click(trigger);
  return screen.getByRole('dialog', { name: '最近玩过' });
}

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, '', '/games');
});
afterEach(cleanup);

describe('game room shortcuts', () => {
  it('finds the game from the name of a study or route', () => {
    render(<GameRoom />);
    for (const [query, path] of [
      ['月面勘探', 'mech-sweeper'],
      ['最佳五张', 'holdem-lab'],
      ['主板复电', 'circuit-repair'],
      ['走法练习', 'junqi'],
      ['商队委托', 'expedition'],
      ['行商账单', 'bazaar'],
      ['分礼', 'hanami'],
      ['群岛航线', 'hashi'],
      ['逐风赛道', 'maze'],
      ['检修班次', 'fault-finder'],
      ['城市灯带', 'flow'],
    ]) {
      fireEvent.change(screen.getByRole('searchbox'), {
        target: { value: query },
      });
      const cards = document.querySelectorAll('.arcade-open');
      expect(cards).toHaveLength(1);
      expect(cards[0]?.getAttribute('href')).toBe('/games/' + path);
    }
  });
  it('keeps an invitation pasted into the native field before hydration', () => {
    const client = new PlayClient();
    const join = vi.spyOn(client, 'join').mockImplementation(() => {});
    const lobby = (
      <Lobby snap={client.getSnapshot()} client={client} game="go" />
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(lobby);
    document.body.append(container);
    const input = container.querySelector('input')!;
    input.value = 'https://example.org/games/go/online?room=k7m2qx';
    render(lobby, { container, hydrate: true });
    expect(input.value).toBe('K7M2QX');
    expect(join).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '加入' }));
    expect(join).toHaveBeenCalledWith('K7M2QX');
  });
  it('extracts an invitation code without following the pasted URL and rejects malformed codes', () => {
    const client = new PlayClient();
    const join = vi.spyOn(client, 'join').mockImplementation(() => {});
    render(<Lobby snap={client.getSnapshot()} client={client} game="go" />);
    const input = screen.getByLabelText('房间码');
    const submit = screen.getByRole('button', { name: '加入' });
    fireEvent.change(input, { target: { value: 'AAAA01' } });
    fireEvent.submit(submit.closest('form')!);
    expect(join).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('核对');
    fireEvent.change(input, {
      target: { value: 'https://example.org/games/go/online?room=k7m2qx' },
    });
    fireEvent.click(submit);
    expect(join).toHaveBeenCalledWith('K7M2QX');
    expect(location.pathname).toBe('/games');
  });

  it('offers the actual invitation to copy by hand if clipboard access is denied', async () => {
    const client = new PlayClient();
    const snap = {
      ...client.getSnapshot(),
      code: 'K7M2QX',
      seats: [{ taken: false, name: '', online: false }],
    };
    const previous = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
    try {
      render(<Lobby snap={snap} client={client} game="go" />);
      fireEvent.click(screen.getByRole('button', { name: '复制邀请链接' }));
      const fallback = await screen.findByLabelText('请手动复制邀请链接');
      expect(fallback.getAttribute('value')).toBe(location.href);
      expect(location.search).toBe('?room=K7M2QX');
    } finally {
      if (previous) Object.defineProperty(navigator, 'clipboard', previous);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });
  it.each([false, true])(
    'lists playable online rooms separately and preserves explore=%s',
    (fromExplore) => {
      render(<GameRoom fromExplore={fromExplore} />);
      const solo = screen.getByRole('region', { name: '单机' });
      const suffix = fromExplore ? '?from=explore' : '';
      expect(
        within(solo)
          .getAllByRole('heading')
          .map((heading) =>
            within(heading).getByRole('link').getAttribute('href'),
          ),
      ).toEqual(GAMES.map((game) => `${game.href}${suffix}`));
      const modes = screen.getByRole('navigation', { name: '游戏模式' });
      fireEvent.click(within(modes).getByRole('link', { name: /联机对战/ }));
      const online = screen.getByRole('region', { name: '联机对战' });
      expect(
        within(online)
          .getAllByRole('link')
          .map((link) => link.getAttribute('href')),
      ).toEqual(
        GAMES.filter((game) => game.online).map(
          (game) => `${game.online!.href}${suffix}`,
        ),
      );
      expect(new URL(location.href).searchParams.get('mode')).toBe('online');
    },
  );

  it.each([
    ['', '晴空尸潮'],
    ['围棋', ''],
  ])(
    'keeps a search edited from "%s" to "%s" before hydration',
    (query, edit) => {
      const path = '/games?from=explore&mode=online';
      history.replaceState(null, '', path + (query ? '&q=' + query : ''));
      const room = <GameRoom fromExplore mode="online" query={query} />;
      const container = document.body.appendChild(
        document.createElement('div'),
      );
      container.innerHTML = renderToString(room);
      const input = within(container).getByRole<HTMLInputElement>('searchbox');
      input.value = edit;

      render(room, { container, hydrate: true });

      expect(input.value).toBe(edit);
      expect(location.search).toBe(
        '?from=explore&mode=online' +
          (edit ? '&q=' + encodeURIComponent(edit) : ''),
      );
      const list = within(screen.getByRole('region', { name: '联机对战' }));
      expect(list.getAllByRole('heading')).toHaveLength(
        edit ? 1 : GAMES.filter((game) => game.online).length,
      );
      if (edit) {
        expect(
          list.getByRole('link', { name: edit }).getAttribute('href'),
        ).toBe('https://tscjj.com/sunny/');
      }
    },
  );

  it('links to the hosted game from the toolbar and filtered results without forwarding local parameters', () => {
    history.replaceState(null, '', '/games?from=explore');
    render(<GameRoom fromExplore />);
    const url = 'https://tscjj.com/sunny/';
    const shortcut = () => screen.queryByRole('link', { name: /晴空尸潮/ });
    const search = screen.getByRole('searchbox');
    expect(shortcut()?.getAttribute('href')).toBe(url);
    expect(shortcut()?.textContent).toContain('1–4 人合作');
    expect(screen.getByRole('status').textContent).toBe(
      `${GAMES.length} 款游戏`,
    );

    for (const value of [
      '晴空尸潮',
      'ＳＵＮＮＹ Side Z',
      'suuny',
      '潮声来信',
    ]) {
      fireEvent.change(search, { target: { value } });
      expect(new URL(location.href).searchParams.get('q')).toBe(value);
      expect(shortcut()?.closest('article')).toBeTruthy();
      expect(shortcut()?.getAttribute('href')).toBe(url);
      expect(screen.getByRole('status').textContent).toBe('1 款游戏');
      expect(
        screen
          .getByRole('button', { name: '随机玩一款' })
          .hasAttribute('disabled'),
      ).toBe(false);
    }

    fireEvent.click(screen.getByRole('button', { name: /^棋类(?:\s*\d+)?$/ }));
    expect(shortcut()).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: /联机对战/ }));
    expect(shortcut()?.getAttribute('href')).toBe(url);
    expect(screen.queryByText(/六位房间码/)).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: /今日挑战/ }));
    expect(shortcut()).toBeNull();
    expect(
      screen
        .getByRole('button', { name: '随机玩一款' })
        .hasAttribute('disabled'),
    ).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '清空搜索' }));
    expect(shortcut()).toBeNull();
    expect(location.search).toBe('?from=explore&mode=daily');
  });

  it('lists the date-seeded games under 今日挑战 and keeps the explore return path', () => {
    render(<GameRoom fromExplore />);
    fireEvent.click(screen.getByRole('link', { name: /今日挑战/ }));
    const daily = screen.getByRole('region', { name: '今日挑战' });
    const links = within(daily).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/games/signal-pulse?from=explore&mode=daily',
      '/games/circuit-repair?from=explore&mode=daily',
      '/games/mech-sweeper?from=explore&mode=daily',
      '/games/fault-finder?from=explore&mode=daily',
      '/games/life?from=explore&mode=daily',
      '/games/laser?from=explore&mode=daily',
      '/games/flow?from=explore&mode=daily',
      '/games/hashi?from=explore&mode=daily',
      '/games/maze?from=explore&mode=daily',
    ]);
  });

  it('clears search on Escape without dismissing an input method or losing keyboard focus', () => {
    render(<GameRoom />);
    const field = screen.getByRole('searchbox');
    field.focus();
    fireEvent.change(field, { target: { value: '围棋' } });
    for (const extra of [{ isComposing: true }, { keyCode: 229 }]) {
      fireEvent.keyDown(field, { key: 'Escape', ...extra });
      expect(new URL(location.href).searchParams.get('q')).toBe('围棋');
    }
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(new URL(location.href).searchParams.has('q')).toBe(false);
    expect(document.activeElement).toBe(field);
  });

  it('combines category and normalized search, restores a shared filter, and offers recovery from empty results', () => {
    history.replaceState(null, '', '/games?from=explore&group=棋类&q=陆战');
    render(<GameRoom fromExplore />);
    expect(
      screen
        .getByRole('button', { name: /^棋类(?:\s*\d+)?$/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      screen.getByRole('link', { name: '军棋' }).getAttribute('href'),
    ).toBe('/games/junqi?from=explore');
    expect(
      screen.getByRole('link', { name: /军棋联机/ }).getAttribute('href'),
    ).toBe('/games/junqi/online?from=explore');
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: '２１ 点' },
    });
    expect(
      screen
        .getByRole('button', { name: '随机玩一款' })
        .hasAttribute('disabled'),
    ).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^全部(?:\s*\d+)?$/ }));
    expect(screen.getByRole('link', { name: '暗牌 21' })).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: '无匹配' },
    });
    fireEvent.click(screen.getByRole('button', { name: '查看全部游戏' }));
    expect(
      within(screen.getByRole('region', { name: '单机' })).getAllByRole(
        'heading',
      ),
    ).toHaveLength(GAMES.length);
    expect(location.search).toBe('?from=explore');
  });

  it('remembers online mode without keeping an invitation, and understands old #online bookmarks', () => {
    history.replaceState(null, '', '/games/go/online?room=K7M2QX');
    const page = render(
      <GamePageFrame game={getGame('go')} online>
        <p>board</p>
      </GamePageFrame>,
    );
    page.unmount();
    expect(localStorage.getItem(RECENT_GAMES_KEY)).not.toContain('K7M2QX');
    history.replaceState(null, '', '/games#online');
    render(<GameRoom />);
    expect(screen.getByRole('region', { name: '联机对战' })).toBeTruthy();
    expect(within(openRecent()).getByRole('link').getAttribute('href')).toBe(
      '/games/go/online',
    );
  });

  it('renders no recent list on the server or for a first visit', () => {
    expect(renderToString(<RecentGames />)).toBe('');
    render(<RecentGames />);
    expect(screen.queryByRole('button', { name: '最近玩过' })).toBeNull();
  });

  it('a game page records the visit and the room shows it newest first', () => {
    const a = render(
      <GamePageFrame game={getGame('mech-sweeper')}>
        <p>board</p>
      </GamePageFrame>,
    );
    a.unmount();
    const b = render(
      <GamePageFrame game={getGame('signal-pulse')}>
        <p>board</p>
      </GamePageFrame>,
    );
    b.unmount();
    render(<GameRoom />);
    const recent = openRecent();
    const links = within(recent).getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual([
      '信号接力今天',
      '机甲扫雷今天',
    ]);
    expect(links[0].getAttribute('href')).toBe('/games/signal-pulse');
    fireEvent.click(
      within(recent).getByRole('button', { name: '关闭最近玩过' }),
    );
    expect(recent.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: '最近玩过' }),
    );
  });

  it('ignores tampered storage and refreshes on a storage event', () => {
    localStorage.setItem(RECENT_GAMES_KEY, '[{"id":"evil","at":1}]');
    render(<RecentGames />);
    expect(screen.queryByRole('button', { name: '最近玩过' })).toBeNull();
    act(() => {
      localStorage.setItem(
        RECENT_GAMES_KEY,
        JSON.stringify([{ id: 'sudoku', at: Date.now() }]),
      );
      window.dispatchEvent(
        new StorageEvent('storage', { key: RECENT_GAMES_KEY }),
      );
    });
    expect(within(openRecent()).getByRole('link').textContent).toBe(
      '九间数独今天',
    );
  });
});
