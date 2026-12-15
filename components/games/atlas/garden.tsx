import { memo } from 'react';
import {
  boardFromRows,
  getPattern,
  patternCells,
  patternSize,
  step,
  type PatternId,
} from '@/lib/games/life';
export const STUDIES = [
  {
    id: 'pulsar',
    title: '脉冲星',
    detail: '观察四个花瓣，三代之后它们回到原位。',
  },
  {
    id: 'twin-gliders',
    title: '双飞',
    detail: '两架滑翔机并排往右下移动，每四代前进一格。',
  },
  {
    id: 'r-pentomino',
    title: '微型星云',
    detail: '从五个细胞开始，看看什么时候人口第一次过百。',
  },
  {
    id: 'gosper-gun',
    title: '滑翔机工厂',
    detail: '留意右下角。每三十代都有一架新的滑翔机离开。',
  },
] as const;
function bloom() {
  let b = boardFromRows(getPattern('pulsar').rows, 17, 17, 2, 2);
  const frames: string[] = [];
  for (let generation = 0; generation < 3; generation++) {
    let path = '';
    b.cells.forEach((on, i) => {
      if (on)
        path +=
          'M' +
          ((i % 17) + 0.5) +
          ' ' +
          (Math.floor(i / 17) + 0.5) +
          ' m-.4 0a.4.4 0 1 0 .8 0a.4.4 0 1 0-.8 0Z';
    });
    frames.push(path);
    b = step(b, false);
  }
  return frames;
}
const flower = bloom();
export const Bloom = memo(function Bloom() {
  return (
    <div className="garden-bloom" aria-hidden="true">
      <svg viewBox="0 0 18 18">
        <circle
          cx="9"
          cy="9"
          r="7.75"
          fill="none"
          stroke="currentColor"
          opacity=".3"
          strokeDasharray=".045 .19"
          strokeWidth=".18"
        />
        <circle
          cx="9"
          cy="9"
          r="8.44"
          fill="none"
          stroke="currentColor"
          opacity=".28"
          strokeWidth=".04"
        />
        {flower.map((d, i) => (
          <path
            d={d}
            key={i}
            fill="currentColor"
            transform="translate(.5 .5)"
          />
        ))}
      </svg>
      <span>演示 · 脉冲星每三代重复一次</span>
    </div>
  );
});
export const PatternIcon = memo(function PatternIcon({
  id,
  turns = 0,
}: {
  id: PatternId;
  turns?: number;
}) {
  const p = getPattern(id);
  const { width, height } = patternSize(p.rows, turns);
  const scale = Math.max(7, width, height) + 1;
  return (
    <svg
      viewBox={`0 0 ${scale} ${scale}`}
      className="garden-stamp"
      aria-hidden="true"
    >
      {patternCells(p.rows, turns).map(([x, y]) => (
        <rect
          key={x + '-' + y}
          x={x + (scale - width) / 2}
          y={y + (scale - height) / 2}
          width=".9"
          height=".9"
          rx=".24"
          fill="currentColor"
        />
      ))}
    </svg>
  );
});
