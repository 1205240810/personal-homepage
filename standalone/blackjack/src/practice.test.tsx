// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlayingCard } from './PlayingCard';
import { StarCourse } from './StarCourse';
import { BlackjackLobby } from './BlackjackLobby';
import { HiLoTrainer } from './HiLoTrainer';
import {
  readStars,
  studyKey,
  studies,
  draws,
  prepare,
  pointLabel,
  actionLabels,
} from './practice';
import { STANDARD_SAVE_KEY } from './StandardBlackjackGame';
import { chime } from './chimes';

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(document, 'hidden', {
    value: false,
    configurable: true,
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const click = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole('button', { name }));
describe('观测台练习', () => {
  it('mounts exactly one side when a hole card is revealed and concealed again', () => {
    const card = { id: 'hearts-K', suit: 'hearts', rank: 'K' } as const;
    const view = render(<PlayingCard card={card} hidden />);
    for (const hidden of [true, false, true]) {
      view.rerender(<PlayingCard card={card} hidden={hidden} />);
      const el = screen.getByRole('img', { name: hidden ? '暗牌' : '红桃 K' });
      expect(el.querySelectorAll('.bj-card-back')).toHaveLength(hidden ? 1 : 0);
      expect(el.querySelectorAll('.bj-card-face')).toHaveLength(hidden ? 0 : 1);
      expect(el.textContent?.includes('K')).toBe(!hidden);
    }
  });
  it('checks every authored answer against the same engine as the standard table', () => {
    expect(studies).toHaveLength(24);
    expect(studies.map((_, n) => prepare(n).correct)).toEqual([
      '硬 17 点',
      '软 16 点',
      '软 18 点',
      '硬 18 点',
      '软 21 点',
      '爆牌',
      '要牌',
      '停牌',
      '加倍',
      '投降',
      '要牌',
      '要牌',
      '加倍',
      '要牌',
      '停牌',
      '不买保险',
      '加倍',
      '加倍',
      '分牌',
      '停牌',
      '加倍',
      '分牌',
      '分牌',
      '停牌',
    ]);
    for (let i = 0; i < 24; i++) {
      const { correct, options, observation, advice, cards } = prepare(i);
      expect(new Set(options).size).toBe(options.length);
      expect(options.filter((x) => x === correct)).toHaveLength(1);
      if (!observation || !advice) {
        expect(pointLabel(cards)).toBe(correct);
        continue;
      }
      expect(observation.visibleCards).toEqual([
        ...cards,
        observation.dealerUpcard,
      ]);
      expect(observation.legalActions.map((a) => actionLabels[a])).toEqual(
        options,
      );
      const values = Object.values(advice.values);
      expect(values.filter((v) => v === Math.max(...values))).toHaveLength(1);
      expect(values.every(Number.isFinite)).toBe(true);
      if (observation.availableChips === 0)
        expect(options).not.toContain('加倍');
    }
  });
  it('previews all 13 ranks; a soft ace drops and a hard hand may bust', () => {
    const s = draws(prepare(12).cards),
      h = draws(prepare(1).cards);
    expect(s).toHaveLength(13);
    expect(s.every((v) => v.total <= 21)).toBe(true);
    expect(s.find((v) => v.rank === 'Q')).toMatchObject({
      total: 18,
      soft: false,
    });
    expect(s.find((v) => v.rank === '2')).toMatchObject({
      total: 20,
      soft: true,
    });
    expect(h.find((v) => v.rank === '7')).toMatchObject({
      total: 13,
      soft: false,
    });
    expect(draws(prepare(0).cards).filter((v) => v.total > 21)).toHaveLength(9);
  });
  it('starts at first unfinished question and leaves the real shoe, balance and record alone', () => {
    localStorage.setItem(STANDARD_SAVE_KEY, 'unchanged');
    localStorage.setItem(studyKey, JSON.stringify([0, 0, -1, 26, null, 'hi']));
    expect(readStars(true)).toEqual([0]);
    const a = render(<StarCourse />);
    click('硬 16 点');
    expect(readStars(true)).toEqual([0]);
    click('重新判断');
    click('软 16 点');
    click('下一题');
    expect(readStars(true)).toEqual([0, 1]);
    click(/软点与保险/);
    expect(
      a.container.querySelectorAll('.bj-is-hidden .bj-card-face'),
    ).toHaveLength(0);
    click('加倍');
    expect(readStars(true)).toEqual([0, 1, 12]);
    a.unmount();
    render(<StarCourse />);
    expect(
      screen
        .getByRole('button', { name: '第 3 题' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(localStorage.getItem(STANDARD_SAVE_KEY)).toBe('unchanged');
  });
  it('selects all chapters and permits a replay after the last answer', () => {
    const { container } = render(<StarCourse />);
    for (let i = 0; i < studies.length; i++) {
      const controls = within(
        container.querySelector<HTMLElement>('.bj-study-actions')!,
      );
      const key = prepare(i).correct;
      fireEvent.click(controls.getByRole('button', { name: key }));
      click(i === 23 ? /全部通过/ : '下一题');
    }
    expect(readStars(true)).toHaveLength(24);
    expect(
      screen
        .getByRole('button', { name: /第 1 题，已通过/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });
  it('continues if achievements cannot be saved and respects persist=false', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw Error('denied');
    });
    render(<StarCourse />);
    click('硬 17 点');
    expect(screen.getByText(/未能保存/)).toBeTruthy();
    click('下一题');
    cleanup();
    render(<StarCourse persist={false} />);
    click('硬 17 点');
    expect(screen.queryByText(/未能保存/)).toBeNull();
  });
  it('suspends a Hi-Lo shoe behind the site dialog, stops on hide and resumes explicitly', () => {
    vi.useFakeTimers();
    const ui = render(<HiLoTrainer />);
    click(/快 ·/);
    click('10 张');
    click(/洗新牌靴/);
    act(() => vi.advanceTimersByTime(520));
    const first = screen.getByRole('img').getAttribute('aria-label');
    ui.rerender(<HiLoTrainer hostPaused />);
    act(() => vi.advanceTimersByTime(6000));
    expect(screen.getByText('本轮 1 / 10 张')).toBeTruthy();
    ui.rerender(<HiLoTrainer />);
    Object.defineProperty(document, 'hidden', {
      value: true,
      configurable: true,
    });
    fireEvent(document, new Event('visibilitychange'));
    act(() => vi.advanceTimersByTime(2000));
    Object.defineProperty(document, 'hidden', {
      value: false,
      configurable: true,
    });
    fireEvent(document, new Event('visibilitychange'));
    click('继续翻牌');
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(first);
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByText('本轮 2 / 10 张')).toBeTruthy();
    click('放弃本轮');
    expect(screen.getByRole('button', { name: /洗新牌靴/ })).toBeTruthy();
  });
  for (const mode of ['标准规则', '休闲对局'])
    it('blocks dealing and keys behind the site dialog in ' + mode, () => {
      vi.useFakeTimers();
      const ui = render(<BlackjackLobby persist={false} />);
      click(new RegExp(mode));
      click(/开始对局/);
      ui.rerender(<BlackjackLobby persist={false} hostPaused />);
      fireEvent.keyDown(screen.getByRole('main'), { key: 's' });
      act(() => vi.advanceTimersByTime(3500));
      expect(screen.queryAllByRole('img')).toHaveLength(0);
      ui.rerender(<BlackjackLobby persist={false} />);
      act(() => vi.advanceTimersByTime(290));
      expect(screen.getAllByRole('img')).toHaveLength(1);
    });
  for (const mode of ['标准规则', '休闲对局', '记牌练习', '星图练习'])
    it(
      'uses an isolated, gesture-only effects channel in ' + mode,
      async () => {
        const channels: Channel[] = [];
        class Channel {
          state = 'suspended';
          resume = vi.fn(async () => {
            this.state = 'running';
          });
          suspend = vi.fn(async () => {
            this.state = 'suspended';
          });
          close = vi.fn(async () => {
            this.state = 'closed';
          });
          constructor() {
            channels.push(this);
          }
        }
        vi.stubGlobal('AudioContext', Channel);
        try {
          const ui = render(<BlackjackLobby persist={false} />);
          click(new RegExp(mode));
          expect(channels).toHaveLength(0);
          await act(async () => click(/音效关|开启音效/));
          expect(channels).toHaveLength(1);
          const channel = channels[0];
          expect(channel.state).toBe('running');
          ui.rerender(<BlackjackLobby persist={false} hostPaused />);
          expect(channel.state).toBe('suspended');
          ui.rerender(<BlackjackLobby persist={false} />);
          expect(channel.state).toBe('running');
          for (const hidden of [true, false]) {
            Object.defineProperty(document, 'hidden', {
              value: hidden,
              configurable: true,
            });
            fireEvent(document, new Event('visibilitychange'));
            expect(channel.state).toBe(hidden ? 'suspended' : 'running');
          }
          click(/音效开|关闭音效/);
          expect(channel.state).toBe('suspended');
          fireEvent(document, new Event('visibilitychange'));
          expect(channel.state).toBe('suspended');
          ui.unmount();
          expect(channel.state).toBe('closed');
        } finally {
          vi.unstubAllGlobals();
        }
      },
    );
  it('keeps unavailable audio and hidden tabs from touching the random shoe', () => {
    const random = vi.spyOn(Math, 'random');
    const ctx = { state: 'running' } as AudioContext;
    chime(ctx, 'deal');
    chime(ctx, 'rise');
    expect(random).not.toHaveBeenCalled();
  });
});
