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
  const sync = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    let frame: number | undefined;
    let layout: { board: HTMLElement; kit: HTMLElement } | undefined;
    const measure = () => {
      if (!layout) return;
      const { board, kit } = layout;
      // Document coordinates keep the board steady when scrolling.
      const top = board.getBoundingClientRect().top + window.scrollY;
      const height =
        Math.max(0, Math.floor(window.innerHeight - top - 16)) + 'px';
      if (kit.style.getPropertyValue('--board-available-height') !== height)
        kit.style.setProperty('--board-available-height', height);
    };
    const schedule = () => {
      // A resize can reflow a sidebar. Avoid resizing its grid mid-delivery.
      if (frame === undefined)
        frame = window.requestAnimationFrame(() => {
          frame = undefined;
          measure();
        });
    };
    const observer =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(schedule)
        : null;
    let watched = new Set<Element>();
    sync.current = () => {
      // Reconcile only when a status row, toolbar or the board itself changes.
      // Moving the keyboard cursor needs no new observers or layout reads.
      const board = boardRef.current;
      const kit = board?.closest<HTMLElement>('.kit');
      const next = new Set<Element>();
      if (board && kit) {
        for (let node: Element | null = board; node; node = node.parentElement)
          for (
            let before = node.previousElementSibling;
            before;
            before = before.previousElementSibling
          )
            next.add(before);
      }
      if (
        observer &&
        layout?.board === board &&
        layout?.kit === kit &&
        next.size === watched.size &&
        [...next].every((el) => watched.has(el))
      )
        return;
      for (const el of watched) if (!next.has(el)) observer?.unobserve(el);
      for (const el of next) if (!watched.has(el)) observer?.observe(el);
      watched = next;
      layout = board && kit ? { board, kit } : undefined;
      measure();
    };
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
    };
  }, [boardRef]);
  useLayoutEffect(() => sync.current());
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
