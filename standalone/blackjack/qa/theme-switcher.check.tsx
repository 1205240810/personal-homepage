import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest';
import { runInNewContext } from 'node:vm';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToString } from 'react-dom/server';
import { ThemeSwitcher } from '../../../components/theme/theme-switcher';
import { THEME_BOOT_SCRIPT, THEME_STORAGE_KEY } from '../../../lib/theme';

const css = document.createElement('style');
beforeAll(() => {
  // Exercise the actual document listener, including duplicate script execution.
  for (let i = 0; i < 2; i++)
    runInNewContext(THEME_BOOT_SCRIPT, {
      document,
      window,
      localStorage,
      Event,
    });
  css.textContent = readFileSync(
    resolve(__dirname, '../../../app/theme-tech.css'),
    'utf8',
  );
  document.head.append(css);
});
afterAll(() => css.remove());
const paper = /当前\s*纸面\s*主题，切换到科技主题/;
const tech = /当前\s*科技\s*主题，切换到纸面主题/;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.setAttribute('data-theme', 'default');
  document.documentElement.style.colorScheme = '';
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('keeps a local theme choice when storage is readable but writes fail', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Quota exceeded', 'QuotaExceededError');
  });
  const first = render(<ThemeSwitcher />);
  fireEvent.click(screen.getByRole('button', { name: paper }));
  expect(document.documentElement.getAttribute('data-theme')).toBe('tech');
  expect(document.documentElement.style.colorScheme).toBe('dark');
  expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  first.unmount();
  render(<ThemeSwitcher />);
  fireEvent.click(screen.getByRole('button', { name: tech }));
  expect(document.documentElement.getAttribute('data-theme')).toBe('default');
});

it('follows the boot script without reading storage during render', () => {
  document.documentElement.setAttribute('data-theme', 'tech');
  const read = vi.spyOn(Storage.prototype, 'getItem');
  render(<ThemeSwitcher />);
  expect(screen.getByRole('button', { name: tech })).toBeTruthy();
  expect(read).not.toHaveBeenCalled();
});

it('syncs theme changes and clears from other tabs, ignoring unrelated storage', () => {
  render(<ThemeSwitcher />);
  const change = (
    storageArea: Storage,
    key: string | null,
    newValue: string | null,
  ) =>
    act(() => {
      if (key === null) storageArea.clear();
      else if (newValue === null) storageArea.removeItem(key);
      else storageArea.setItem(key, newValue);
      window.dispatchEvent(
        new StorageEvent('storage', { storageArea, key, newValue }),
      );
    });
  change(sessionStorage, THEME_STORAGE_KEY, 'tech');
  change(localStorage, 'game-save', 'tech');
  expect(document.documentElement.getAttribute('data-theme')).toBe('default');
  change(localStorage, THEME_STORAGE_KEY, 'tech');
  expect(screen.getByRole('button', { name: tech })).toBeTruthy();
  change(localStorage, null, null);
  expect(screen.getByRole('button', { name: paper })).toBeTruthy();
});

it('ignores a queued storage value after a newer local choice was saved', () => {
  render(<ThemeSwitcher />);
  localStorage.setItem(THEME_STORAGE_KEY, 'tech');
  const queuedEvent = new StorageEvent('storage', {
    storageArea: localStorage,
    key: THEME_STORAGE_KEY,
    newValue: 'tech',
  });
  fireEvent.click(screen.getByRole('button', { name: paper }));
  fireEvent.click(screen.getByRole('button', { name: tech }));
  expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('default');
  act(() => window.dispatchEvent(queuedEvent));
  expect(screen.getByRole('button', { name: paper })).toBeTruthy();
  expect(document.documentElement.getAttribute('data-theme')).toBe('default');
});

it('persists successful changes and notifies every mounted switcher', () => {
  render(
    <>
      <ThemeSwitcher />
      <ThemeSwitcher />
    </>,
  );
  fireEvent.click(screen.getAllByRole('button')[0]);
  expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('tech');
  expect(screen.getAllByRole('button', { name: tech })).toHaveLength(2);
});

it('exposes the stored label and the other theme as the action even before hydration', () => {
  document.documentElement.dataset.theme = 'tech';
  const container = document.createElement('div');
  document.body.append(container);
  try {
    container.innerHTML = renderToString(<ThemeSwitcher />);
    expect(screen.getByRole('button', { name: tech })).toBeTruthy();
    const visible = () =>
      [...container.querySelectorAll('.theme-choice')].filter(
        (node) => getComputedStyle(node).display !== 'none',
      );
    expect(visible()).toHaveLength(1);
    expect(visible()[0].getAttribute('title')).toBe('切换到纸面主题');
    fireEvent.click(screen.getByRole('button', { name: tech }));
    expect(screen.getByRole('button', { name: paper })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: paper }));
    const view = render(<ThemeSwitcher />, { container, hydrate: true });
    fireEvent.click(screen.getByRole('button', { name: tech }));
    expect(screen.getByRole('button', { name: paper })).toBeTruthy();
    expect(visible()).toHaveLength(1);
    expect(visible()[0].getAttribute('title')).toBe('切换到科技主题');
    view.unmount();
  } finally {
    container.remove();
  }
});
