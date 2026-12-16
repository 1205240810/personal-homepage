import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameRules } from '../../../components/games/game-rules';
import { GameStage } from '../../../components/games/shortcuts';
import { installDialogMock } from './dialog';

installDialogMock();
const trigger = () => screen.getByRole('button', { name: /规则与玩法/ });
const closeButton = () => screen.getByRole('button', { name: '收起规则' });
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.style.overflow = '';
});

describe('game rules interaction', () => {
  it('uses a native dialog on desktop, blocks game shortcuts while reading, and restores focus', () => {
    const restart = vi.fn();
    render(
      <GameStage>
        <GameRules gameId="gomoku" />
        <button data-shortcut="r" onClick={restart}>
          重开游戏
        </button>
      </GameStage>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger().hasAttribute('aria-controls')).toBe(false);
    fireEvent.click(trigger());
    const panel = screen.getByRole('dialog', { name: '规则与玩法' });
    expect(trigger().getAttribute('aria-controls')).toBe(panel.id);
    expect(document.activeElement).toBe(closeButton());
    fireEvent.keyDown(panel, { key: 'r' });
    expect(restart).not.toHaveBeenCalled();
    fireEvent.keyDown(panel, { key: '?', keyCode: 229 });
    expect(screen.getByRole('dialog')).toBe(panel);
    fireEvent.keyDown(panel, { key: '?' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger());
    fireEvent.keyDown(trigger(), { key: '?' });
    fireEvent.click(closeButton());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger());
  });

  it('does not intercept typing, composition, held keys, or another dialog', () => {
    render(
      <>
        <GameRules gameId="go" />
        <input aria-label="房间码" />
        <div contentEditable suppressContentEditableWarning>
          编辑内容
        </div>
        <div role="dialog" aria-label="其他弹窗" tabIndex={-1} />
      </>,
    );
    fireEvent.keyDown(screen.getByLabelText('房间码'), { key: '?' });
    fireEvent.keyDown(screen.getByText('编辑内容'), { key: '?' });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: '?' });
    for (const extra of [
      { repeat: true },
      { ctrlKey: true },
      { altKey: true },
      { metaKey: true },
      { isComposing: true },
      { keyCode: 229 },
    ]) {
      fireEvent.keyDown(document.body, { key: '?', ...extra });
    }
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(document.body, { key: '?' });
    expect(screen.getByRole('dialog', { name: '规则与玩法' })).toBeTruthy();
  });

  it('uses the same modal online, preserving the page scroll style and focus', () => {
    document.body.style.overflow = 'auto';
    render(<GameRules gameId="hanami" online />);
    fireEvent.click(trigger());
    const dialog = screen.getByRole('dialog', {
      name: '联机规则与玩法',
    }) as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(trigger().getAttribute('aria-controls')).toBe(dialog.id);
    expect(document.activeElement).toBe(closeButton());
    expect(screen.getByText(/联机对局照常继续/)).toBeTruthy();
    expect(screen.getByText(/藏起的礼物在轮末才向双方公开/)).toBeTruthy();
    act(() => dialog.close());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('auto');
    expect(document.activeElement).toBe(trigger());
  });

  it('closes only for backdrop clicks and keeps the panel open across viewport changes', () => {
    render(<GameRules gameId="flow" />);
    fireEvent.click(trigger());
    const dialog = screen.getByRole('dialog');
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      right: 390,
      top: 300,
      bottom: 800,
      width: 390,
      height: 500,
      x: 0,
      y: 300,
      toJSON: () => ({}),
    });
    fireEvent.click(dialog, { clientX: 100, clientY: 500 });
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent(window, new Event('resize'));
    expect(screen.getByRole('dialog')).toBe(dialog);
    fireEvent.click(dialog, { clientX: 100, clientY: 100 });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('ignores a delayed native close after reopening with the shortcut', () => {
    const active = vi.fn();
    render(<GameRules gameId="flow" onModal={active} />);
    fireEvent.click(trigger());
    const dialog = screen.getByRole('dialog') as HTMLDialogElement;
    dialog.open = false;
    fireEvent.keyDown(trigger(), { key: '?' });
    fireEvent(dialog, new Event('close'));
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(closeButton());
    expect(active.mock.calls).toEqual([[true]]);
    fireEvent.click(closeButton());
    expect(active.mock.calls).toEqual([[true], [false]]);
    expect(document.activeElement).toBe(trigger());
  });

  it('cleans up modal state on unmount and shows the online rules only when requested', () => {
    const view = render(<GameRules gameId="blackjack" online />);
    fireEvent.click(trigger());
    expect(screen.getByText(/轮流坐庄/)).toBeTruthy();
    expect(screen.getByText(/对局计时照常继续/)).toBeTruthy();
    view.unmount();
    expect(document.body.style.overflow).toBe('');
    render(<GameRules gameId="blackjack" />);
    fireEvent.click(trigger());
    expect(
      screen.getByText(/顶部可选标准规则、休闲对局、记牌练习和 24 道星图练习/),
    ).toBeTruthy();
    expect(screen.queryByText(/轮流坐庄/)).toBeNull();
  });
});
