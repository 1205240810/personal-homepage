'use client';
import {
  Check,
  ChevronRight,
  Radio,
  Origami,
  Bot,
  Orbit,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { DISCOVERIES } from '@/lib/world/discoveries';
import { getScene } from '@/lib/world/registry';
import type { WorldSnapshot } from '@/lib/world/types';
import './quest.css';

const clues = [
  {
    room: 'life',
    node: 'sleeping-signal',
    item: 'sleepy-eye',
    hint: '听一听红色电台',
    icon: Radio,
  },
  {
    room: 'undergraduate',
    node: 'folded-page',
    item: 'paper-crane',
    hint: '找月窗旁的纸鹤',
    icon: Origami,
  },
  {
    room: 'graduate',
    node: 'tiny-repairer',
    item: 'pocket-mecha',
    hint: '看看工作台上的小机甲',
    icon: Bot,
  },
] as const;
export function echoes(snapshot: WorldSnapshot | null) {
  return snapshot
    ? DISCOVERIES.filter((it) => snapshot.discoveries.includes(it.id)).length
    : null;
}
export function Quest({
  snapshot,
  open,
  setOpen,
  onGo,
  onReplay,
  disabled,
}: {
  snapshot: WorldSnapshot | null;
  open: boolean;
  setOpen: (value: boolean) => void;
  onReplay: () => void;
  onGo: (room: string, node?: string) => void;
  disabled: boolean;
}) {
  const count = echoes(snapshot) ?? 0;
  const full = count === DISCOVERIES.length;
  const home = snapshot?.sceneId === 'hub';
  const action = full ? (home ? '机甲已苏醒' : '回声已齐') : '收集回声';
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        className="exp-quest"
        data-complete={full}
        aria-label={`${action} ${count}/${DISCOVERIES.length}，唤醒守望机甲`}
      >
        <Orbit size={17} strokeWidth={1.6} />
        <span>{action}</span>
        <b>
          {count}/{DISCOVERIES.length}
        </b>
      </PopoverTrigger>
      <PopoverContent
        className="exp-popup quest-sheet"
        align="start"
        sideOffset={12}
      >
        <PopoverTitle>
          {full && home ? '守望机甲醒了' : '唤醒守望机甲'}
        </PopoverTitle>
        <p>
          {full
            ? home
              ? '「收到。谢谢你把我的声音带回来。」开启配乐再看一次，可以听见三段回声的合奏。'
              : '三段回声都找到了。回到庭院，听它们连成一首曲子。'
            : '三个房间各藏着一段回声。跟着微光寻找，或点下面的线索自动前往。'}
        </p>
        {clues.map(({ room, node, item, hint, icon: Icon }) => {
          const got = snapshot?.discoveries.includes(item);
          return (
            <button
              key={room}
              data-quest-room={room}
              data-found={got || false}
              onClick={() => onGo(room, node)}
            >
              <Icon size={20} strokeWidth={1.6} />
              <span>
                {getScene(room).title}
                <small>
                  {got ? DISCOVERIES.find((d) => d.id === item)?.title : hint}
                </small>
              </span>
              {got ? (
                <Check size={18} aria-label="已发现" />
              ) : (
                <ChevronRight size={18} />
              )}
            </button>
          );
        })}
        {full && home && (
          <button className="quest-return quest-replay" onClick={onReplay}>
            重看机甲苏醒
            <RotateCcw size={17} />
          </button>
        )}
        {full && !home && (
          <button className="quest-return" onClick={() => onGo('hub')}>
            回庭院唤醒机甲
            <ArrowUpRight size={17} />
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
