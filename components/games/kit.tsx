'use client';
// Shared client hooks for the newer games: hydration flag, reduced motion,
// theme changes (for canvas colours) and validated local records.
import {
  useEffect,
  useEffectEvent,
  useRef,
  useLayoutEffect,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { loadJson, saveJson } from '@/lib/games/kit';
import { THEME_EVENT } from '@/lib/theme';

const noop = () => () => {};

/** Keep desktop boards below the actual controls, including wrapped rows. */
export function useBoardViewport(boardRef: RefObject<HTMLElement | null>) {
  // Re-measure after each render: puzzle explanations and status rows can move
  // the board without a window resize. The observer also covers font/layout changes.
  useLayoutEffect(() => {
    const board = boardRef.current;
    const kit = board?.closest<HTMLElement>('.kit');
    if (!board || !kit) return;

    const measure = () => {
      // Use the document position so scrolling never makes the board grow.
      const top = board.getBoundingClientRect().top + window.scrollY;
      const height = `${Math.max(0, Math.floor(window.innerHeight - top - 16))}px`;
      if (kit.style.getPropertyValue('--board-available-height') !== height)
        kit.style.setProperty('--board-available-height', height);
    };
    measure();

    // A sidebar next to the board can wrap when the board shrinks. Updating
    // its grid track during observer delivery would invalidate an earlier
    // notification in the same frame, particularly when closing the rules.
    let frame: number | undefined;
    const schedule = () => {
      if (frame !== undefined) return;
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        measure();
      });
    };
    const observer =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(schedule)
        : null;
    if (observer) {
      // Only watch content before the board, avoiding a size-observer feedback loop.
      for (let node: Element | null = board; node; node = node.parentElement) {
        for (
          let before = node.previousElementSibling;
          before;
          before = before.previousElementSibling
        ) {
          observer.observe(before);
        }
      }
    }
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
    };
  });
}

export const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

// Load today's local puzzle through the same transition as its in-game button.
// Defer date/seed creation until hydration. A second effect pass must never
// replace the board after a player's first move.
export function useDailyLaunch(
  initial: boolean,
  ready: boolean,
  start: () => void,
) {
  const started = useRef(false);
  const launch = useEffectEvent(start);
  useEffect(() => {
    if (!initial || !ready || started.current) return;
    started.current = true;
    launch();
  }, [initial, ready]);
}

const MOTION = '(prefers-reduced-motion: reduce)';
function subscribeMotion(cb: () => void) {
  if (typeof matchMedia === 'undefined') return () => {};
  const mq = matchMedia(MOTION);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}
export const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeMotion,
    () => typeof matchMedia !== 'undefined' && matchMedia(MOTION).matches,
    () => false,
  );

function subscribeTheme(cb: () => void) {
  window.addEventListener(THEME_EVENT, cb);
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => {
    window.removeEventListener(THEME_EVENT, cb);
    mo.disconnect();
  };
}
/** Current data-theme; canvases re-read their CSS colours when it changes. */
export const useThemeName = () =>
  useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme ?? 'default',
    () => 'default',
  );

export function cssColors<T extends Record<string, string>>(
  el: Element,
  fallbacks: T,
): T {
  const s = getComputedStyle(el);
  const out = { ...fallbacks };
  for (const name of Object.keys(fallbacks) as (keyof T & string)[]) {
    const v = s.getPropertyValue(`--${name}`).trim();
    if (v) (out as Record<string, string>)[name] = v;
  }
  return out;
}

const RECORD_EVENT = 'tscjj-kit-records';
type Store = { raw: string | null; value: unknown };
const cache = new Map<string, Store>();

/**
 * Local records as an external store: one validated snapshot per key, shared
 * across components and tabs. Returns [records, save].
 */
export function useLocalRecords<T>(
  key: string,
  validate: (value: unknown) => T | null,
  empty: T,
): [T, (next: T) => 'saved' | 'unavailable'] {
  const value = useSyncExternalStore(
    (cb) => {
      window.addEventListener('storage', cb);
      window.addEventListener(RECORD_EVENT, cb);
      return () => {
        window.removeEventListener('storage', cb);
        window.removeEventListener(RECORD_EVENT, cb);
      };
    },
    () => {
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(key);
      } catch {
        raw = null;
      }
      const hit = cache.get(key);
      if (hit && hit.raw === raw) return hit.value as T;
      const next = loadJson(key, validate, () => empty);
      cache.set(key, { raw, value: next });
      return next;
    },
    () => empty,
  );
  const save = (next: T) => {
    const r = saveJson(key, next);
    window.dispatchEvent(new Event(RECORD_EVENT));
    return r;
  };
  return [value, save];
}
