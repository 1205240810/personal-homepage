/* oxlint-disable nextjs/no-html-link-for-pages -- Each workspace has its own renderer and resources. */
import { Boxes, FlaskConical, PanelsTopLeft, Wrench } from 'lucide-react';
import './work-nav.css';

export const rooms = [
  { path: 'workbench', title: '项目演示', Icon: PanelsTopLeft },
  { path: 'lab', title: '算法实验室', Icon: FlaskConical },
  { path: 'forge', title: '机甲制造局', Icon: Boxes },
  { path: 'tools', title: '工具箱', Icon: Wrench },
] as const;
export type Room = (typeof rooms)[number]['path'];

export function WorkNav({ current }: { current: Room }) {
  return (
    <nav aria-label="工作台分区" className="work-nav">
      {rooms.map(({ path, title, Icon }) => (
        <a
          key={path}
          href={'/' + path}
          aria-current={current === path ? 'page' : undefined}
        >
          <Icon aria-hidden="true" size={17} strokeWidth={1.7} />
          {title}
        </a>
      ))}
    </nav>
  );
}
