'use client';
import { useState } from 'react';
import { Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import { nimMove, xorSum } from '@/lib/studio/algorithms';
import { Principle } from './controls';
const setups = [
  [3, 5, 7],
  [1, 3, 5, 7],
  [4, 6, 8],
  [2, 3, 7, 8],
];
type Round = { heaps: number[]; note: string; winner?: string };
function take(heaps: number[], heap: number, n: number) {
  return heaps.map((v, i) => (i === heap ? v - n : v));
}
export function Nim() {
  const [game, setGame] = useState(0);
  const [history, setHistory] = useState<Round[]>([
    { heaps: setups[0], note: '你先手。选中一堆，从中取走任意数量。' },
  ]);
  const [index, select] = useState(0),
    [number, choose] = useState(1),
    [help, setHelp] = useState(false);
  const { heaps, note, winner } = history[history.length - 1],
    advice = nimMove(heaps),
    xor = xorSum(heaps);
  function play() {
    if (winner || !number || heaps[index] < number) return;
    const after = take(heaps, index, number);
    const ai = nimMove(after);
    const next = ai.heap === -1 ? after : take(after, ai.heap, ai.take);
    setHistory([
      ...history,
      {
        heaps: next,
        note:
          '你从第 ' +
          (index + 1) +
          ' 堆取走 ' +
          number +
          ' 颗。' +
          (ai.heap < 0
            ? ''
            : '电脑从第 ' + (ai.heap + 1) + ' 堆取走 ' + ai.take + ' 颗。'),
        winner:
          ai.heap < 0 ? '你赢了' : next.some(Boolean) ? undefined : '电脑赢了',
      },
    ]);
    select(
      Math.max(
        0,
        next.findIndex((n) => n > 0),
      ),
    );
    choose(1);
    setHelp(false);
  }
  function reset(id: number) {
    setGame(id);
    setHistory([
      { heaps: setups[id], note: '你先手。选中一堆，从中取走任意数量。' },
    ]);
    select(0);
    choose(1);
    setHelp(false);
  }
  return (
    <>
      <div className="algo-split">
        <div>
          <div className="algo-board nim-board">
            {heaps.map((v, i) => (
              <button
                key={i}
                disabled={!v || !!winner}
                aria-pressed={i === index && !winner}
                onClick={() => {
                  select(i);
                  choose(1);
                }}
              >
                <span>
                  <span className="sr-only">第 </span>
                  {i + 1}
                  <span className="sr-only"> 堆，剩余 </span>
                </span>
                {Array.from({ length: setups[game][i] }, (_, j) => (
                  <i
                    key={j}
                    className={
                      j >= v
                        ? 'empty'
                        : i === index && j >= v - number
                          ? 'taking'
                          : ''
                    }
                  />
                ))}
                <strong>
                  {v}
                  <span className="sr-only"> 颗</span>
                </strong>
              </button>
            ))}
            {winner && (
              <div className="nim-over">
                {winner}
                <button className="st-btn primary" onClick={() => reset(game)}>
                  再来一局
                </button>
              </div>
            )}
          </div>
          <div className="st-row">
            <div className="st-actions">
              <button
                className="st-btn plain"
                disabled={history.length === 1}
                onClick={() => {
                  const previous = history.slice(0, -1);
                  setHistory(previous);
                  select(
                    previous[previous.length - 1].heaps.findIndex(Boolean),
                  );
                  choose(1);
                  setHelp(false);
                }}
              >
                <Undo2 size={15} />
                撤回一轮
              </button>
              <button className="st-btn plain" onClick={() => reset(game)}>
                <RotateCcw size={15} />
                重来
              </button>
            </div>
            <button
              className="st-link"
              onClick={() => reset((game + 1) % setups.length)}
            >
              换个开局
            </button>
          </div>
        </div>
        <section className="algo-side">
          <h3>
            第 {history.length - (winner ? 1 : 0)} 轮
            {winner ? ' · ' + winner : ''}
          </h3>
          <p>
            和电脑轮流取石子，每次只能取一堆中的一颗或多颗。拿到最后一颗的人获胜。
          </p>
          <div className="algo-comment" aria-live="polite">
            {note}
          </div>
          {!winner && (
            <>
              <div className="st-row">
                <label htmlFor="nim-count">从第 {index + 1} 堆取走</label>
                <b>{number} 颗</b>
              </div>
              <input
                id="nim-count"
                type="range"
                min="1"
                max={heaps[index]}
                value={number}
                onChange={(e) => choose(+e.target.value)}
              />
              <div className="st-actions">
                <button className="st-btn primary" onClick={play}>
                  确认取走
                </button>
                <button
                  className="st-btn"
                  aria-pressed={help}
                  onClick={() => setHelp(!help)}
                >
                  <Lightbulb size={15} />
                  看提示
                </button>
              </div>
              {help && (
                <p>
                  {xor
                    ? '异或和为 ' +
                      xor +
                      '。从第 ' +
                      (advice.heap + 1) +
                      ' 堆拿 ' +
                      advice.take +
                      ' 颗，就能把 0 留给对手。'
                    : '当前异或和为 0。如果对手每次都下对，这一局无法保证获胜。'}
                </p>
              )}
            </>
          )}
        </section>
      </div>
      <Principle title="电脑如何决定拿几颗？">
        <p>
          把各堆的数量写成二进制，按位异或。同一列里有奇数个 1，就写 1，否则写
          0。只要异或和不为 0，一定可以通过一次取子把它变为
          0；对手下一次取子后一定又不为 0。
        </p>
        <div className="nim-bits">
          {heaps.map((n, i) => (
            <div key={i}>
              第 {i + 1} 堆　{n.toString(2).padStart(4, '0')}
            </div>
          ))}
          <b>异或和　{xor.toString(2).padStart(4, '0')}</b>
        </div>
      </Principle>
    </>
  );
}
