/* oxlint-disable nextjs/no-img-element -- Responsive transparent artwork. */
'use client';
import { useState } from 'react';
import {
  Radar,
  Camera,
  Wind,
  Boxes,
  ThermometerSun,
  AudioLines,
  Check,
  Plus,
  Minus,
  RotateCcw,
  ArrowRight,
  ChevronUp,
  X,
} from 'lucide-react';
import {
  gear,
  packTotal,
  greedyPack,
  solvePack,
  packTable,
} from '@/lib/studio/algorithms';
import { Principle } from './controls';
const icons = [Radar, Camera, Wind, Boxes, ThermometerSun, AudioLines];
const names = (ids: number[]) =>
  ids.map((i) => gear[i].name).join('、') || '不带设备';
export function Pack() {
  const [limit, setLimit] = useState(10),
    [pack, setPack] = useState<number[]>([]),
    [show, setShow] = useState(false);
  const { mass, score } = packTotal(pack),
    greedy = greedyPack(limit);
  const best = solvePack(limit),
    skip = solvePack(limit, 1),
    take = solvePack(limit - gear[0].mass, 1);
  const rows = packTable(limit);
  function toggle(i: number) {
    setPack((old) =>
      old.includes(i) ? old.filter((id) => id !== i) : [...old, i],
    );
  }
  function change(n: number) {
    setLimit(n);
    setShow(false);
  }
  const diff = best.score - score;
  return (
    <>
      <div className="algo-split kit-split">
        <section className="kit-inventory">
          <div className="st-row">
            <h3>可选设备</h3>
            <button
              className="st-btn plain"
              onClick={() => setPack([])}
              disabled={!pack.length}
            >
              <RotateCcw size={15} />
              清空行囊
            </button>
          </div>
          <div className="kit-line kit-head">
            <span>设备名称</span>
            <span>重量</span>
            <span>勘测分</span>
          </div>
          {gear.map((item, i) => {
            const Icon = icons[i],
              added = pack.includes(i);
            return (
              <button
                key={item.name}
                className="kit-line"
                aria-pressed={added}
                onClick={() => toggle(i)}
                disabled={!added && mass + item.mass > limit}
              >
                <span>
                  <Icon size={20} strokeWidth={1.6} />
                  {item.name}
                </span>
                <span>{item.mass} kg</span>
                <span>{item.score} 分</span>
                <i>{added ? <Check size={14} /> : <Plus size={13} />}</i>
              </button>
            );
          })}
          <p className="st-note">
            每件设备只能带一件。试试看，怎样在限重内拿到最高分？
          </p>
        </section>
        <section className="kit-content">
          <div className="st-row">
            <h3>载重上限</h3>
            <div className="kit-limit">
              <button
                onClick={() => change(limit - 1)}
                disabled={limit <= 6}
                aria-label="降低载重上限"
              >
                <Minus size={16} />
              </button>
              {limit} kg
              <button
                onClick={() => change(limit + 1)}
                disabled={limit >= 14}
                aria-label="提高载重上限"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
          <div className="kit-scene" aria-hidden="true">
            <i />
            <img alt="" width="960" height="640" src="/art/guardian-960.webp" />
          </div>
          <div className="st-row kit-score" aria-live="polite">
            <span>
              已装 {mass} / {limit} kg
            </span>
            <strong>
              {score}
              <small> 分</small>
            </strong>
          </div>
          <div className="kit-scale" data-over={mass > limit}>
            {Array.from({ length: limit }, (_, i) => (
              <i className={mass > i ? 'full' : ''} key={i} />
            ))}
          </div>
          <div className="kit-bag">
            {pack.map((id) => (
              <button
                onClick={() => toggle(id)}
                key={id}
                aria-label={'卸下' + gear[id].name}
              >
                {gear[id].name}
                <X size={13} />
              </button>
            ))}
            {!pack.length && <span>点选设备，装进行囊。</span>}
          </div>
          {mass > limit && (
            <p className="st-note" role="alert">
              超重 {mass - limit} kg，请卸下一些设备。
            </p>
          )}
          <div className="st-actions kit-solve">
            <button
              className="st-btn primary"
              aria-expanded={show}
              onClick={() => setShow(!show)}
            >
              {show ? '收起最优解' : '揭晓最优解'}
              {show ? <ChevronUp size={16} /> : <ArrowRight size={16} />}
            </button>
            <button className="st-btn plain" onClick={() => setPack(greedy)}>
              按性价比装
            </button>
          </div>
          {show && (
            <div className="kit-result" aria-live="polite">
              <div className="st-row">
                <h3>最优方案</h3>
                <b>{best.score} 分</b>
              </div>
              <p>
                {names(best.ids)} · {packTotal(best.ids).mass} kg
              </p>
              <p className="st-note">
                {mass > limit
                  ? '当前方案超重。'
                  : diff
                    ? '换成这套方案，可以多拿 ' + diff + ' 分。'
                    : '已达到最优分数。'}
                按性价比依次装入能得 {packTotal(greedy).score} 分。
              </p>
              <div className="st-row">
                <button className="st-link" onClick={() => setPack(best.ids)}>
                  <Check size={15} />
                  采用最优方案
                </button>
                <button
                  className="st-link"
                  onClick={() => {
                    setPack([]);
                    change(10);
                  }}
                >
                  重试原题 <RotateCcw size={14} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
      <Principle>
        <p>
          先只看地形雷达。带上它，剩下 {limit - 6} kg 能再得 {take.score} 分，共{' '}
          {30 + take.score} 分。不带它，把 {limit} kg 都留给其他设备，最多能拿{' '}
          {skip.score} 分。每件设备都可以这样拆成两种情况。
        </p>
        <p>
          表格每一行多考虑一件设备，每一列是载重上限。比较上一行的同一列与「腾出这件设备的重量后，上一行能拿的分数加上这件设备的分数」，把较大的数留下来。
        </p>
        <section
          className="kit-table"
          /* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Support keyboard scrolling on narrow screens. */
          tabIndex={0}
          aria-label="背包动态规划表"
        >
          <table>
            <thead>
              <tr>
                <th>限重 / kg</th>
                {rows[0].map((_, i) => (
                  <th key={i}>{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(1).map((row, i) => (
                <tr key={i}>
                  <th>{gear[i].name}</th>
                  {row.map((r, j) => (
                    <td key={j} data-new={r.score !== rows[i][j].score}>
                      {r.score}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </Principle>
    </>
  );
}
