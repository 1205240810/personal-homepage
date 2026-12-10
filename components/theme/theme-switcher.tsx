'use client';

import { useEffect } from 'react';
import { Cpu, Sun } from 'lucide-react';
import {
  normalizeTheme,
  THEME_EVENT,
  THEME_LABELS,
  THEME_STORAGE_KEY,
  type ThemeId,
} from '@/lib/theme';

function applyTheme(theme: ThemeId) {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;
  root.dataset.theme = theme;
  root.style.colorScheme = theme === 'tech' ? 'dark' : '';
  window.dispatchEvent(new Event(THEME_EVENT));
}

function syncStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
  try {
    if (event.storageArea !== localStorage) return;
    // A newer local choice may have superseded the queued event.
    applyTheme(normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY)));
  } catch {
    // Keep the document's working choice when storage is blocked.
  }
}

export function setTheme(theme: ThemeId) {
  applyTheme(theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Other controls on this page still follow the root attribute.
  }
}

/** The boot script selects one label through CSS before hydration. Both the
 * visible text and the accessible action follow that same source of truth. */
export function ThemeSwitcher({ className = '' }: { className?: string }) {
  useEffect(() => {
    // Multiple headers can mount and unmount independently.
    const sync = (event: StorageEvent) => syncStorage(event);
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  return (
    <button
      type="button"
      className={`theme-switcher ${className}`}
      data-theme-toggle=""
      onClick={(event) => {
        event.preventDefault();
        setTheme(
          document.documentElement.dataset.theme === 'tech'
            ? 'default'
            : 'tech',
        );
      }}
    >
      {(['default', 'tech'] as const).map((id) => {
        const tech = id === 'tech';
        const Icon = tech ? Cpu : Sun;
        const action = `切换到${THEME_LABELS[tech ? 'default' : 'tech']}主题`;
        return (
          <span key={id} className={`theme-choice theme-${id}`} title={action}>
            <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
            <span className="theme-current">当前</span>
            <strong>{THEME_LABELS[id]}</strong>
            <span className="sr-only">主题，{action}</span>
          </span>
        );
      })}
    </button>
  );
}
