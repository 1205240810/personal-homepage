import { useId } from 'react';
import {
  shortestPath,
  type QuoridorState,
  type Side,
} from '@/lib/games/quoridor';

export function MountainPawn({ side }: { side: Side }) {
  const id = useId().replace(/[^a-z0-9_-]/gi, '');
  const [dark, shade, paint, highlight] = side
    ? ['#092a38', '#095266', '#1c99a4', '#a2f4d9']
    : ['#632010', '#9b2e12', '#e35425', '#ffbc64'];
  const head = 'head' + id,
    body = 'body' + id;
  return (
    <svg viewBox="0 0 52 60" className="qd-piece">
      <defs>
        <linearGradient id={body}>
          <stop stopColor={shade} />
          <stop offset=".2" stopColor={paint} />
          <stop offset=".33" stopColor={highlight} />
          <stop offset=".46" stopColor={paint} />
          <stop offset=".75" stopColor={shade} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <radialGradient id={head} cx=".3" cy=".22" r=".78">
          <stop stopColor={highlight} />
          <stop offset=".42" stopColor={paint} />
          <stop offset=".87" stopColor={shade} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <ellipse cx="28" cy="53" rx="22" ry="6" fill="#21150d" opacity=".35" />
      <g stroke={dark} strokeWidth={1.1}>
        <path
          fill={'url(#' + body + ')'}
          d="M11 43Q6 45 6 49V52C7 59 45 59 46 52V49Q46 45 41 43Z"
        />
        <path
          fill={'url(#' + body + ')'}
          d="M20 24Q19 33 10 45C7 53 45 53 42 45Q33 33 32 24Z"
        />
        <path d="M18 24Q26 26 34 24V28Q26 31 18 28Z" fill="#edba67" />
        <circle fill={'url(#' + head + ')'} cx="26" cy="15" r="13.2" />
      </g>
      <path
        fill="none"
        stroke={highlight}
        d="M7 49Q26 56 45 49M18 13Q19 8 25 7"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <path
        d={side ? 'M20 38L26 44L32 38' : 'M20 43L26 37L32 43'}
        fill="none"
        stroke="#fff4c8"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RidgePaths({
  state,
  size,
  step,
}: {
  state: QuoridorState;
  size: number;
  step: number;
}) {
  return (
    <svg className="qd-paths" aria-hidden="true" viewBox="0 0 100 100">
      {([0, 1] as Side[]).map((side) => {
        const start = state.pawns[side];
        const shift = side ? 0.92 : -0.92;
        const p = [start, ...shortestPath(state, start, side)].map((i) => [
          (i % 9) * step + size / 2 + shift,
          Math.floor(i / 9) * step + size / 2 + shift,
        ]);
        return (
          <g key={side} className={'p' + side}>
            <polyline
              points={p.map(([x, y]) => x + ',' + y).join(' ')}
              fill="none"
              stroke="currentColor"
              strokeWidth={0.76}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="1 1.35"
            />
            {p.slice(1).map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={i === p.length - 2 ? 1.32 : 0.66}
                fill="currentColor"
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
