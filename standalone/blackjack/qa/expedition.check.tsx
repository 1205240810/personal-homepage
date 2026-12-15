import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExpeditionGame } from '../../../components/games/expedition/local';
import { ExpeditionTable } from '../../../components/games/expedition/table';
import { ExpeditionOnline } from '../../../components/play/online-expedition';
import * as E from '../../../lib/games/expedition';
import {
  expeditionOnline,
  type ExpeditionOnlineView,
} from '../../../lib/multiplayer/expedition-online';
import type { PlaySnapshot } from '../../../lib/multiplayer/client';
const mocks = vi.hoisted(() => ({ useRoom: vi.fn(), act: vi.fn() }));
vi.mock('../../../components/play/use-room', () => ({
  useRoom: mocks.useRoom,
  roomFromUrl: () => null,
  inviteLink: () => 'http://localhost/games/expedition/online',
}));
const originalNewGame = E.newGame;
const fixture = () => originalNewGame(() => 0.37, 0, 1);
class WorkerStub {
  static all: WorkerStub[] = [];
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { preventDefault(): void }) => void) | null = null;
  onmessageerror: (() => void) | null = null;
  terminated = false;
  message: {
    id: number;
    view: E.ExpeditionView;
    side: E.Side;
    level: number;
  } | null = null;
  constructor() {
    WorkerStub.all.push(this);
  }
  postMessage(message: WorkerStub['message']) {
    this.message = message;
  }
  terminate() {
    this.terminated = true;
  }
}
let snap: PlaySnapshot<ExpeditionOnlineView>;
const project = () =>
  expeditionOnline.view(
    {
      ...expeditionOnline.create({ rounds: 1 }, Math.random, 0),
      started: true,
      game: fixture(),
      positionRevision: 7,
    },
    0,
    0,
  ) as ExpeditionOnlineView;
const hand = () =>
  within(screen.getByRole('group', { name: '你的手牌' })).getAllByRole(
    'button',
  );
const start = () =>
  fireEvent.click(screen.getAllByText('开局', { selector: 'button' })[0]);
const passTurn = () => {
  fireEvent.click(hand()[0]);
  fireEvent.click(screen.getByRole('button', { name: /^弃到/ }));
  fireEvent.click(screen.getByRole('button', { name: /^牌堆剩/ }));
};
beforeEach(() => {
  localStorage.clear();
  WorkerStub.all = [];
  vi.stubGlobal('Worker', WorkerStub);
  vi.spyOn(E, 'newGame').mockImplementation(fixture);
  mocks.act.mockReset();
  mocks.useRoom.mockReset();
  snap = {
    status: 'open',
    code: 'ABCDEF',
    seat: 0,
    seats: [
      { name: '甲', online: true, taken: true },
      { name: '乙', online: true, taken: true },
    ],
    view: project(),
    version: 10,
    clock: null,
    error: null,
  };
  mocks.useRoom.mockImplementation(() => [snap, { act: mocks.act }]);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe('丝路远行交互', () => {
  it('plans two roads, undoes a missed stop and keeps AI matches separate', () => {
    render(<ExpeditionGame />);
    const press = (name: string) =>
      fireEvent.click(screen.getByRole('button', { name }));
    press('商队委托');
    press('长安10');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: '长安8，已错过' })
        .disabled,
    ).toBe(true);
    press('撤回');
    press('长安8');
    press('长安10');
    expect(screen.getByRole('status').textContent).toContain('委托达成');
    expect(localStorage.getItem('tscjj:expedition:study:v1')).toEqual('[0]');
    press('下一题');
    expect(screen.getByLabelText<HTMLSelectElement>('商队委托题目').value).toBe(
      '1',
    );
    expect(WorkerStub.all).toHaveLength(0);
    start();
    expect(hand()).toHaveLength(8);
    expect(screen.queryByLabelText('商队委托题目')).toBeNull();
  });
  it('prices the eighth route card after two contracts and removes the bonus when rewinding', () => {
    render(<ExpeditionGame />);
    const calc = document.querySelector('.ex-journal')!;
    const first = calc.querySelector('button')!;
    fireEvent.click(first);
    fireEvent.click(first);
    for (let i = 2; i <= 7; i++)
      fireEvent.click(screen.getByText(String(i), { selector: 'button' }));
    expect(calc.textContent).toContain('+41 分');
    expect(calc.textContent).toContain('（27 − 20）× 3 + 20');
    expect(first.disabled).toBe(true);
    fireEvent.click(screen.getByText('撤回'));
    expect(calc.textContent).toContain('0 分');
    expect(calc.textContent).not.toContain('已含长途奖励');
    expect(WorkerStub.all).toHaveLength(0);
  });

  it('projects only newly stranded cards in the visible hand and leaves the move uncommitted', () => {
    const v = { ...E.viewFor(fixture(), 0), hand: [0, 3, 8, 11, 12] };
    const move = vi.fn();
    render(<ExpeditionTable v={v} onMove={move} names={['你', 'AI']} />);
    fireEvent.click(hand()[2]);
    const detail = document.querySelector('.ex-ledger')!.textContent;
    expect(detail).toContain('0 → -13 分');
    expect(detail).toContain('投契、2只能弃');
    expect(document.querySelectorAll('.ex-waymark.is-preview')).toHaveLength(1);
    fireEvent.click(hand()[2]);
    expect(document.querySelector('.ex-ledger')).toBeNull();
    expect(move).not.toHaveBeenCalled();
  });
  it('names each hand card and binds actions to the displayed online revision', () => {
    render(<ExpeditionOnline />);
    const card = (snap.view as E.ExpeditionView).hand[0];
    expect(hand()[0].getAttribute('aria-label')).toBe(E.cardName(card));
    fireEvent.click(hand()[0]);
    fireEvent.click(screen.getByRole('button', { name: /^弃到/ }));
    expect(mocks.act).toHaveBeenLastCalledWith({
      type: 'move',
      move: { t: 'discard', card },
      positionRevision: 7,
    });
  });
  it('clears selection on new revisions and a same-revision reconnect without remounting the table', () => {
    const ui = render(<ExpeditionOnline />);
    const node = document.querySelector('.ex-table');
    fireEvent.click(hand()[0]);
    snap.view = { ...snap.view!, positionRevision: 8 };
    ui.rerender(<ExpeditionOnline />);
    expect(document.querySelector('.ex-table')).toBe(node);
    expect(screen.queryByRole('button', { name: /^弃到/ })).toBeNull();
    fireEvent.click(hand()[0]);
    snap.status = 'reconnecting';
    ui.rerender(<ExpeditionOnline />);
    expect(hand()[0]).toHaveProperty('disabled', true);
    snap.status = 'open';
    ui.rerender(<ExpeditionOnline />);
    expect(screen.queryByRole('button', { name: /^弃到/ })).toBeNull();
    expect(mocks.act).not.toHaveBeenCalled();
    fireEvent.click(hand()[0]);
    fireEvent.click(screen.getByRole('button', { name: /^弃到/ }));
    expect(mocks.act).toHaveBeenCalledTimes(1);
  });
  it('guards synchronous duplicate submissions and leaves rejected choices retryable', () => {
    const move = vi.fn();
    const v = E.viewFor(fixture(), 0);
    const ui = render(
      <ExpeditionTable v={v} names={['你', 'AI']} onMove={move} />,
    );
    fireEvent.click(hand()[0]);
    const button = screen.getByRole('button', { name: /^弃到/ });
    act(() => {
      button.click();
      button.click();
    });
    expect(move).toHaveBeenCalledTimes(1);
    ui.unmount();
    const rejected = vi.fn(() => false);
    render(<ExpeditionTable v={v} names={['你', 'AI']} onMove={rejected} />);
    fireEvent.click(hand()[0]);
    fireEvent.click(screen.getByRole('button', { name: /^弃到/ }));
    fireEvent.click(screen.getByRole('button', { name: /^弃到/ }));
    expect(rejected).toHaveBeenCalledTimes(2);
  });
  it('locks online draws until a position response or new rejection, including after clearing an old error', () => {
    const game = fixture();
    snap.view = {
      ...snap.view!,
      ...E.viewFor(
        E.apply(game, 0, { t: 'discard', card: game.hands[0][0] }),
        0,
      ),
    };
    const ui = render(<ExpeditionOnline />);
    const draw = () => screen.getByRole('button', { name: /^牌堆剩/ });
    act(() => {
      draw().click();
      draw().click();
    });
    expect(mocks.act).toHaveBeenCalledTimes(1);
    expect(draw()).toHaveProperty('disabled', true);
    // Presence-only snapshots do not acknowledge a move.
    snap = { ...snap, version: snap.version + 1 };
    ui.rerender(<ExpeditionOnline />);
    expect(draw()).toHaveProperty('disabled', true);
    snap = { ...snap, error: '操作被拒绝，请重试' };
    ui.rerender(<ExpeditionOnline />);
    expect(draw()).toHaveProperty('disabled', false);
    fireEvent.click(draw());
    expect(mocks.act).toHaveBeenCalledTimes(2);
    // PlayClient.act clears old errors before sending; this is not a reply.
    snap = { ...snap, error: null };
    ui.rerender(<ExpeditionOnline />);
    fireEvent.click(draw());
    expect(mocks.act).toHaveBeenCalledTimes(2);
    expect(draw()).toHaveProperty('disabled', true);
    snap = { ...snap, error: '操作被拒绝，请重试' };
    ui.rerender(<ExpeditionOnline />);
    fireEvent.click(draw());
    expect(mocks.act).toHaveBeenCalledTimes(3);
    snap = { ...snap, view: { ...snap.view!, positionRevision: 8 } };
    ui.rerender(<ExpeditionOnline />);
    expect(draw()).toHaveProperty('disabled', false);
    fireEvent.click(draw());
    expect(mocks.act).toHaveBeenCalledTimes(4);
    snap = { ...snap, status: 'reconnecting' };
    ui.rerender(<ExpeditionOnline />);
    expect(draw()).toHaveProperty('disabled', true);
    snap = { ...snap, status: 'open', error: null };
    ui.rerender(<ExpeditionOnline />);
    expect(draw()).toHaveProperty('disabled', false);
  });
  it('clears an old choice when restarting into an identical opening hand', () => {
    render(<ExpeditionGame />);
    start();
    fireEvent.click(hand()[0]);
    fireEvent.click(screen.getByRole('button', { name: '重新开局' }));
    expect(screen.queryByRole('button', { name: /^弃到/ })).toBeNull();
  });
  it('sends only the private view to the Worker and ignores its result after restart', async () => {
    vi.useFakeTimers();
    render(<ExpeditionGame />);
    start();
    passTurn();
    const worker = WorkerStub.all.at(-1)!;
    expect(worker.message!.view.you).toBe(1);
    expect(worker.message!.view).not.toHaveProperty('hands');
    expect(worker.message!.view).not.toHaveProperty('deck');
    fireEvent.click(screen.getByRole('button', { name: '重新开局' }));
    expect(worker.terminated).toBe(true);
    await act(async () => {
      worker.onmessage?.({
        data: {
          id: 1,
          result: {
            move: { t: 'discard', card: worker.message!.view.hand[0] },
          },
        },
      });
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(hand()[0]).toHaveProperty('disabled', false);
    expect(screen.getByRole('button', { name: '牌堆剩 44 张' })).toBeTruthy();
  });
  it('offers a retry after Worker failure without advancing the game', () => {
    render(<ExpeditionGame />);
    start();
    passTurn();
    const worker = WorkerStub.all.at(-1)!;
    act(() => worker.onerror?.({ preventDefault() {} }));
    expect(worker.terminated).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '重试 AI' }));
    expect(WorkerStub.all).toHaveLength(2);
  });
});
