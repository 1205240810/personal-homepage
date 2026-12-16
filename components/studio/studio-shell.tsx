/* oxlint-disable nextjs/no-html-link-for-pages -- Keep media and interactive demos in isolated documents. */
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { SiteHeader } from '@/components/site/site-header';
import { IcpFilingLink } from '@/components/icp-filing-link';
import { WorkNav, type Room } from './work-nav';
import './studio.css';

export function StudioShell({
  room,
  title,
  children,
  tools,
}: {
  room: Room | 'videos' | 'journey' | 'behind';
  title: string;
  children: ReactNode;
  tools?: ReactNode;
}) {
  const work = room !== 'videos' && room !== 'journey' && room !== 'behind';
  const parent =
    room === 'journey'
      ? ['/about', '关于我']
      : room === 'behind'
        ? ['/games', '游戏室']
        : work
          ? ['/workbench', '工作台']
          : ['/', '首页'];
  return (
    <>
      <SiteHeader
        current={
          room === 'behind'
            ? 'games'
            : room === 'videos'
              ? 'videos'
              : room === 'journey'
                ? 'about'
                : 'workbench'
        }
      />
      <main className={'studio studio-' + room}>
        <header className="studio-title">
          <h1>{title}</h1>
          {work ? <WorkNav current={room} /> : tools}
        </header>
        {children}
        <footer className="studio-end">
          <a href={parent[0]}>
            <ArrowLeft size={15} /> {parent[1]}
          </a>
          <IcpFilingLink />
        </footer>
      </main>
    </>
  );
}
