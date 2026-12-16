import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCanvasLoop } from '../../../components/games/canvas-loop';
import { FallingSand } from '../../../components/games/sand';
import { SAND_SAVE_KEY } from '../../../lib/games/sand';

const canvas = () => screen.getByLabelText(/落沙画布/);
const key = (k: string, o: Record<string, unknown> = {}) =>
  fireEvent.keyDown(canvas(), { key: k, ...o });
const total = () => Number(screen.getByTestId('sand-total').textContent);

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('合并画布请求，切到后台后不补算离开期间的时间，销毁后不再排帧', () => {
  let serial = 0;
  const frames = new Map<number, FrameRequestCallback>();
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
    frames.set(++serial, fn);
    return serial;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
  const visibility = vi.spyOn(document, 'hidden', 'get');
  visibility.mockReturnValue(false);
  const tick = (now: number) => {
    expect(frames.size).toBe(1);
    const [id, fn] = [...frames][0];
    frames.delete(id);
    fn(now);
  };
  const draw = vi.fn(() => true);
  const loop = createCanvasLoop(draw);
  try {
    loop.request();
    loop.request();
    tick(10);
    tick(26);
    expect(draw.mock.calls).toEqual([
      [10, 0, true],
      [26, 16, false],
    ]);
    visibility.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    loop.request();
    expect(frames.size).toBe(0);
    visibility.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    tick(2100);
    expect(draw).toHaveBeenLastCalledWith(2100, 0, true);
  } finally {
    loop.dispose();
  }
  loop.request();
  document.dispatchEvent(new Event('visibilitychange'));
  expect(frames.size).toBe(0);
});

describe('落沙模拟', () => {
  it('清空和读取存档后，实际动画帧也使用新的场景', () => {
    const ctx = {
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      setTransform: vi.fn(),
      drawImage: vi.fn(),
      getImageData: () => ({ data: new Uint8ClampedArray([20, 40, 60, 255]) }),
      createImageData: (w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
      }),
      putImageData: vi.fn(),
    };
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D,
    );
    const frames = new Map<number, FrameRequestCallback>();
    let next = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.set(++next, cb);
      return next;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      frames.delete(id);
    });
    let now = 0;
    const advance = () => {
      // Each edit coalesces into one frame. Idle time must stay unscheduled.
      expect(frames.size).toBe(1);
      act(() => {
        const [id, callback] = [...frames][0];
        frames.delete(id);
        callback((now += 16));
      });
      expect(frames.size).toBe(0);
    };
    render(<FallingSand />);
    key(' ');
    advance();
    expect(total()).toBeGreaterThan(0);
    key('c');
    advance();
    expect(total()).toBe(0);
    key('3');
    key('Enter');
    const savedCount = total();
    expect(savedCount).toBeGreaterThan(0);
    key('s');
    key('c');
    advance();
    expect(total()).toBe(0);
    key('l');
    advance();
    expect(total()).toBe(savedCount);
    // Paused scenes redraw once for each edit, not on every idle frame.
    expect(ctx.drawImage).toHaveBeenCalledTimes(4);
  });

  it('松开笔刷前的快速拖动也补全最后一段', () => {
    vi.stubGlobal('PointerEvent', MouseEvent);
    vi.spyOn(
      HTMLCanvasElement.prototype,
      'getBoundingClientRect',
    ).mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 240,
      height: 160,
      right: 240,
      bottom: 160,
      toJSON: () => ({}),
    });
    render(<FallingSand />);
    key(' ');
    key('c');
    key('3');
    fireEvent.change(screen.getByRole('slider', { name: /^笔刷/ }), {
      target: { value: '0' },
    });
    fireEvent.pointerDown(canvas(), { clientX: 20, clientY: 20, button: 0 });
    fireEvent.pointerMove(canvas(), { clientX: 70, clientY: 20 });
    fireEvent.pointerUp(canvas(), { clientX: 70, clientY: 20 });
    expect(total()).toBe(51);
  });

  it('数字键选元素，[ ] 调笔刷，回车在键盘画笔处放下', () => {
    render(<FallingSand />);
    key('3');
    expect(
      screen.getByRole('button', { name: /墙/, pressed: true }),
    ).toBeTruthy();
    key('c');
    expect(total()).toBe(0);
    key(']');
    expect(screen.getByText('11px')).toBeTruthy();
    key('ArrowDown', { shiftKey: true });
    key('Enter');
    expect(total()).toBeGreaterThan(50);
    expect(screen.getByText(/放下墙/)).toBeTruthy();
    key('0');
    key('Enter');
    expect(total()).toBe(0);
  });

  it('存档与读档；空格暂停', () => {
    render(<FallingSand />);
    const load = screen.getByRole('button', { name: /读取存档/ });
    expect(load).toHaveProperty('disabled', true);
    key('3');
    key('Enter');
    const before = total();
    key('s');
    expect(JSON.parse(localStorage.getItem(SAND_SAVE_KEY)!).width).toBe(240);
    key('c');
    expect(total()).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: /读取存档/ }));
    expect(total()).toBeGreaterThanOrEqual(before);
    key(' ');
    expect(screen.getByRole('button', { name: /继续/ })).toBeTruthy();
  });
});

it('载入实验后暂停观察，单步，撤回笔触和切换场景，不改本机存档', () => {
  render(<FallingSand />);
  key('c');
  key('3');
  key('Enter');
  key('s');
  const orig = total();
  const slot = localStorage.getItem(SAND_SAVE_KEY);
  fireEvent.click(screen.getByRole('button', { name: /山谷沙漏/ }));
  expect(total()).toBeGreaterThan(orig);
  expect(screen.getByRole('button', { name: /继续/ })).toBeTruthy();
  key('n');
  expect(screen.getByTestId('sand-step').textContent).toBe('1');
  const before = total();
  key('2');
  key('Enter');
  expect(total()).not.toBe(before);
  key('z');
  expect(total()).toBe(before);
  key('z');
  expect(total()).toBe(orig);
  key('c');
  expect(total()).toBe(0);
  key('z');
  expect(total()).toBe(orig);
  expect(localStorage.getItem(SAND_SAVE_KEY)).toBe(slot);
});
