'use client';
import { useMemo, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { anneal, createStops } from '@/lib/studio/algorithms';
import { Playback, Principle, usePlayback } from './controls';
export function Anneal() {
  const [seed, setSeed] = useState(128),
    [heat, setHeat] = useState(120);
  const stops = useMemo(() => createStops(seed), [seed]);
  const records = useMemo(() => anneal(stops, heat, seed), [stops, heat, seed]);
  const play = usePlayback(records.length - 1, 40, 6);
  const { order, length, best, minimum, temperature, detours } =
    records[play.step];
  const points = (ids: number[]) =>
    ids.map((id) => stops[id].x + ',' + stops[id].y).join(' ');
  const finish = play.step === play.max;
  return (
    <>
      <div className="algo-split">
        <div>
          <div className="algo-board tour-map">
            <svg
              viewBox="0 0 600 390"

              aria-label="巡回路线，细线是当前尝试，实线是目前最短路线"
            >
              <polygon
                points={points(order)}
                stroke="var(--ink-faint)"
                strokeWidth="2"
                strokeDasharray="6 6"
                fill="none"
              />
              <polygon
                points={points(best)}
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinejoin="round"
                fill="none"
              />
              {stops.map(({ x, y }, id) => (
                <g key={id}>
                  <circle
                    cx={x}
                    cy={y}
                    r={id ? 8 : 13}
                    stroke="var(--paper)"
                    strokeWidth="3"
                    fill={id ? 'var(--ink)' : 'var(--signal)'}
                  />
                  {!id && (
                    <text x={x} y={y - 21}>
                      起点
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </div>
          <div className="st-row">
            <span className="st-note">实线为历史最短，虚线为本轮尝试</span>
            <button
              className="st-btn plain"
              onClick={() => {
                setSeed(seed + 1);
                play.seek(0);
              }}
            >
              <Shuffle size={15} />
              换张地图
            </button>
          </div>
        </div>
        <section className="algo-side">
          <h3>路过每一站，再回到原点</h3>
          <p>
            尝试颠倒一段线路，有时先接受一条更长的路，反而能找到更短的下一条。拉高初温，观察绕路的次数。
          </p>
          <div className="algo-metrics">
            <span>
              当前长度<strong>{Math.round(length)}</strong>
            </span>
            <span>
              目前最短<strong>{Math.round(minimum)}</strong>
            </span>
          </div>
          <Playback play={play} unit="轮" />
          <label className="st-row">
            初始温度{' '}
            <input
              type="range"
              min="0"
              max="300"
              step="10"
              value={heat}
              onChange={(e) => {
                setHeat(+e.target.value);
                play.seek(0);
              }}
            />
            {heat}
          </label>
          <div className="algo-comment">
            当前温度 {temperature.toFixed(2)}，已接受 {detours} 次绕路。
            {finish
              ? '比出发时缩短了 ' +
                Math.round(100 * (1 - minimum / records[0].length)) +
                '%。这次找到的路线不保证全局最优。'
              : '试着把初温设为 0，对比同一张地图。'}
          </div>
        </section>
      </div>
      <Principle title="温度为什么影响路线？">
        <p>
          如果新路线短，就采用它。如果长了 Δ，温度为 T 时，以 exp(−Δ / T)
          的概率接受。随着温度下降，算法越来越少绕路。初温为 0
          时，只接受没有变长的路线。这里每次运行会沿用相同的随机序列，方便比较参数。
        </p>
      </Principle>
    </>
  );
}
