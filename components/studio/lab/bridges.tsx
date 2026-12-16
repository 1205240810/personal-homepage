'use client';
import { useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import {
  bridges,
  connectBridges,
  islands,
  kruskalOrder,
  tree,
} from '@/lib/studio/algorithms';
import { Principle } from './controls';
const label = (id: number) => String.fromCharCode(65 + id);
export function Bridges() {
  const [built, setBuilt] = useState<number[]>([]);
  const [guide, setGuide] = useState(-1);
  const orders = kruskalOrder.slice(0, guide);
  const selected = guide < 0 ? built : connectBridges(orders).accepted;
  const result = connectBridges(selected),
    latest = orders.at(-1);
  const score = result.count === 1 ? result.cost - tree.used : null;
  function pick(i: number) {
    if (guide >= 0) return;
    setBuilt((old) =>
      old.includes(i) ? old.filter((id) => id !== i) : [...old, i],
    );
  }
  return (
    <>
      <div className="algo-split">
        <div>
          <div className="algo-board island-map">
            <svg viewBox="0 0 600 430" aria-label="选择桥梁连接八座浮岛">
              <defs>
                <linearGradient id="isle-edge" x1="0" x2="1">
                  <stop stopColor="#8e9eae" />
                  <stop offset=".5" stopColor="#d0d7dc" />
                  <stop offset=".5" stopColor="#748797" />
                  <stop offset="1" stopColor="#566e82" />
                </linearGradient>
                <g id="island">
                  <path
                    d="M-40 0 0 20 40 0 34 21 17 30 9 51 -5 57 -17 33 -34 24Z"
                    fill="url(#isle-edge)"
                  />
                  <path d="M0 20V55L9 51 16 31 34 21 40 0Z" fill="#142e4536" />
                  <path
                    d="M-40 0 0 -19 40 0 0 20Z"
                    fill="#e1e9e6"
                    stroke="#fff"
                    strokeWidth="2"
                  />
                  <path d="M-32 0 0 -15 32 0 0 15Z" fill="#adc8be" />
                  <path d="M-9 -13 0 -18 10 -13V4L0 9 -9 4Z" fill="#fff7e9" />
                  <path d="M0 -8V9L10 4V-13Z" fill="#adb9c4" />
                  <path d="M-9 -13 0 -18 10 -13 0 -8Z" fill="#fe7035" />
                </g>
              </defs>
              {bridges.map(([a, b], i) => (
                <line
                  key={i}
                  x1={islands[a][0]}
                  x2={islands[b][0]}
                  y1={islands[a][1]}
                  y2={islands[b][1]}
                  className={selected.includes(i) ? 'built' : ''}
                />
              ))}
              {islands.map(([x, y], i) => (
                <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
                  <use href="#island" />
                  <text y="-29">{label(i)}</text>
                </g>
              ))}
            </svg>
            {bridges.map(([a, b, weight], i) => (
              <button
                className="bridge-cost"
                key={i}
                style={{
                  left: (islands[a][0] + islands[b][0]) / 12 + '%',
                  top: (islands[a][1] + islands[b][1]) / 8.6 + '%',
                }}
                aria-label={label(a) + ' 到 ' + label(b) + '，造价 ' + weight}
                disabled={guide >= 0}
                aria-pressed={selected.includes(i)}
                onClick={() => pick(i)}
              >
                {weight}
              </button>
            ))}
          </div>
          <div className="st-row">
            <span className="st-note">数字表示桥的造价</span>
            <div className="st-actions">
              <button
                className="st-btn plain"
                disabled={guide >= 0 || !built.length}
                onClick={() => setBuilt(built.slice(0, -1))}
              >
                <Undo2 size={15} />
                撤回
              </button>
              <button
                className="st-btn plain"
                onClick={() => {
                  setGuide(-1);
                  setBuilt([]);
                }}
              >
                <RotateCcw size={15} />
                重置
              </button>
            </div>
          </div>
        </div>
        <section className="algo-side">
          <h3>{guide < 0 ? '连通八座浮岛' : '看 Kruskal 架桥'}</h3>
          <p>
            {guide < 0
              ? '点数字架桥，再点一次拆除。让每座岛都能相互抵达，看看怎样花费最少。'
              : '从最便宜的一座桥开始，只连接还没连通的两座岛。你的方案会保留。'}
          </p>
          <div className="algo-metrics">
            <span>
              总造价<strong>{result.cost}</strong>
            </span>
            <span>
              还分成
              <strong>
                {result.count}
                <small> 组</small>
              </strong>
            </span>
          </div>
          <div className="algo-comment" aria-live="polite">
            {guide > 0 && latest !== undefined && (
              <p>
                {label(bridges[latest][0])} 到 {label(bridges[latest][1])}，造价{' '}
                {bridges[latest][2]}。
                {selected.includes(latest)
                  ? '连接两组，建桥。'
                  : '已经相通，跳过。'}
              </p>
            )}
            {score !== null
              ? score === 0
                ? '八座岛都通了！总造价已是最低。'
                : '全部连通了，还能省下 ' + score + ' 点造价。'
              : result.rejected.length
                ? '有桥形成了环。拆掉环上最贵的一座试试。'
                : '至少还需要 ' + (result.count - 1) + ' 座桥。'}
          </div>
          {guide < 0 ? (
            <button className="st-btn primary" onClick={() => setGuide(1)}>
              看算法演示
            </button>
          ) : (
            <div className="st-actions">
              <button
                className="st-btn primary"
                onClick={() => setGuide(result.count === 1 ? 1 : guide + 1)}
              >
                {result.count === 1 ? '再演示一次' : '考虑下一座桥'}
              </button>
              <button className="st-btn" onClick={() => setGuide(-1)}>
                回到我的方案
              </button>
            </div>
          )}
        </section>
      </div>
      <Principle title="为什么不用把每座桥都修上？">
        <p>
          只要出现环，就可以拆去环上的任意一座桥，连通性不会受影响。每连通两组，组数就少一。八座岛只需要七座桥。造价相同的桥可能互换，达到最低总造价就算成功。
        </p>
      </Principle>
    </>
  );
}
