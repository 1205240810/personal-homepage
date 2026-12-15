import { ChevronDown, Route } from 'lucide-react';
import type { Move } from '@/lib/games/timeloop';
import './theatre.css';

const direction = { U: '↑', D: '↓', L: '←', R: '→', W: '·' };
const labels = { U: '上', D: '下', L: '左', R: '右', W: '等' };
export function RouteStrip({
  tape,
  index,
  label,
  length = tape.length,
}: {
  tape: string;
  index: number;
  label: string;
  length?: number;
}) {
  return (
    <div
      className="route-strip"
      aria-label={
        label +
        ' ' +
        (tape
          .split('')
          .map((k) => labels[k as Move])
          .join('、') || '尚未移动')
      }
    >
      <span>{label}</span>
      <div aria-hidden="true">
        {Array.from({ length }, (_, i) => {
          const k = tape[i] as Move | undefined;
          return (
            <b
              key={i}
              className={i === index ? 'is-next' : i < index ? 'is-read' : ''}
              title={k ? labels[k] : undefined}
            >
              {k ? direction[k] : ''}
            </b>
          );
        })}
      </div>
    </div>
  );
}
export function Walkthrough({
  solution,
  next,
  loop = 0,
}: {
  solution: string[];
  next: number;
  loop?: number;
}) {
  const step = solution[loop]?.[next] as Move | undefined;
  return (
    <details className="desk-route">
      <summary>
        <Route size={16} aria-hidden="true" />
        参考路线
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <p>
        {next < 0
          ? '你已走上另一条路线。下面从起点演示一种走法。'
          : step
            ? '按参考路线，下一步' +
              (step === 'W' ? '原地等一拍。' : '向' + labels[step] + '。')
            : loop < solution.length - 1
              ? '这一轮到这里回溯。'
              : '已走完参考路线。'}
      </p>
      {solution.map((run, i) => (
        <RouteStrip
          key={i}
          tape={run}
          label={solution.length > 1 ? '第 ' + (i + 1) + ' 轮' : '起点'}
          index={i === loop ? next : i < loop ? run.length : -1}
        />
      ))}
      {solution.length > 1 && (
        <p>圆点代表等待。每行录完后回溯，最后一行走向出口。</p>
      )}
    </details>
  );
}
