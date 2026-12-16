'use client';
/* oxlint-disable nextjs/no-html-link-for-pages -- Each game must release its timers, workers and audio on exit. */
import { ArrowLeft } from 'lucide-react';
import {
  returnToDirectory,
  type ArcadeMode,
} from '@/lib/games/room-navigation';
import { useHydrated } from './kit';
import './room-back.css';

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
    <a className={`games-breadcrumb ${className}`.trim()} href={href}>
      <ArrowLeft size={16} aria-hidden="true" />
      返回游戏室
    </a>
  );
}
