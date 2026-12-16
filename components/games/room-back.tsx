'use client';
/* oxlint-disable nextjs/no-html-link-for-pages -- Each game must release its timers, workers and audio on exit. */
import { ArrowLeft } from 'lucide-react';
import type { MouseEvent } from 'react';
import {
  returnToDirectory,
  type ArcadeMode,
} from '@/lib/games/room-navigation';
import { useHydrated } from './kit';
import './room-back.css';

// Only traverse to the exact previous directory entry in this tab. A direct
// invite, a new tab or a different filter must keep the ordinary link.
function returnToList(event: MouseEvent<HTMLAnchorElement>) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  const { navigation } = window as Window & {
    navigation?: {
      currentEntry: NavigationHistoryEntry | null;
      entries(): NavigationHistoryEntry[];
    };
  };
  const index = navigation?.currentEntry?.index ?? -1;
  if (
    index > 0 &&
    navigation?.entries()[index - 1]?.url === event.currentTarget.href
  ) {
    event.preventDefault();
    history.back();
  }
}

export function RoomBack({
  mode = 'solo',
  fromExplore,
  className = '',
}: {
  mode?: ArcadeMode;
  fromExplore: boolean;
  className?: string;
}) {
  const ready = useHydrated();
  const href = returnToDirectory(
    mode,
    fromExplore,
    ready ? document.referrer : undefined,
    ready ? location.origin : undefined,
  );
  return (
    <a
      className={`games-breadcrumb ${className}`.trim()}
      href={href}
      onClick={returnToList}
    >
      <ArrowLeft size={16} aria-hidden="true" />
      返回游戏室
    </a>
  );
}
