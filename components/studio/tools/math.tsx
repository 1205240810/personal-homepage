'use client';
import { useMemo, useState } from 'react';
import { ArrowLeftRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { baseConvert } from '@/lib/studio/tools';
import {
  calculateMatrix,
  expression,
  operations,
  parseMatrix,
  prettyNumber,
  type Operation,
} from '@/lib/studio/math';
import { attempt, CopyText, ErrorNote } from './common';

const baseOptions = Array.from({ length: 35 }, (_, i) => (
  <option key={i + 2} value={i + 2}>
    {i + 2} 进制
  </option>
));
export function RadixTool() {
  const [raw, write] = useState('FF5B23'),
    [base, source] = useState(16),
    [target, dest] = useState(10);
  const { value, error } = useMemo(
    () => attempt(() => baseConvert(raw, base, target)),
    [raw, base, target],
  );
  return (
    <>
      <label>
        整数
        <input
          className="st-input tool-mono"
          spellCheck={false}
          maxLength={4097}
          value={raw}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <div className="tool-base">
        <select
          className="st-input"
          value={base}
          onChange={(e) => source(+e.target.value)}
          aria-label="源进制"
        >
          {baseOptions}
        </select>
        <button
          className="st-btn square"
          disabled={!value || value.replace('-', '').length > 4096}
          aria-label="交换进制"
          onClick={() => {
            source(target);
            dest(base);
            write(value!);
          }}
        >
          <ArrowLeftRight size={16} />
        </button>
        <select
          className="st-input"
          value={target}
          onChange={(e) => dest(+e.target.value)}
          aria-label="目标进制"
        >
          {baseOptions}
        </select>
      </div>
      <ErrorNote message={raw ? error : undefined} />
      {value && (
        <>
          <div className="st-row">
            <span>结果</span>
            <CopyText text={value} />
          </div>
          <pre className="tool-output">{value}</pre>
          <div className="tool-values">
            {[2, 8, 10, 16]
              .filter((n) => n !== target)
              .map((n) => {
                const text = baseConvert(raw, base, n);
                return (
                  <div key={n}>
                    <span>{n} 进制</span>
                    <code>{text}</code>
                    <CopyText text={text} tiny />
                  </div>
                );
              })}
          </div>
        </>
      )}
    </>
  );
}
export function MatrixTool() {
  const [a, first] = useState('1  2\n3  4'),
    [b, second] = useState('2  0\n0  3'),
    [operation, select] = useState<Operation>('A × B');
  const two = operation.endsWith('B');
  const { value, error } = useMemo(
    () =>
      attempt(() => {
        const result = calculateMatrix(
          parseMatrix(a),
          two ? parseMatrix(b) : [],
          operation,
        );
        if (result.some((row) => row.some((x) => !Number.isFinite(x))))
          throw new Error('数值超出计算范围。');
        return result.map((row) => row.map(prettyNumber).join('\t')).join('\n');
      }),
    [a, b, two, operation],
  );
  return (
    <>
      <div className="st-actions">
        {operations.map((op) => (
          <button
            key={op}
            className="st-btn"
            aria-pressed={operation === op}
            onClick={() => select(op)}
          >
            {op}
          </button>
        ))}
      </div>
      <div className={two ? 'tool-pair' : ''}>
        <label>
          矩阵 A
          <textarea
            className="st-input tool-mono"
            maxLength={3000}
            value={a}
            onChange={(e) => first(e.target.value)}
          />
        </label>
        {two && (
          <label>
            矩阵 B
            <textarea
              className="st-input tool-mono"
              maxLength={3000}
              value={b}
              onChange={(e) => second(e.target.value)}
            />
          </label>
        )}
      </div>
      <p className="st-note">
        空格或逗号分列，换行或分号分行。使用双精度浮点数，最多显示 11
        位有效数字。
      </p>
      <ErrorNote message={error} />
      {value && (
        <>
          <div className="st-row">
            <h3>{operation}</h3>
            <CopyText text={value} />
          </div>
          <pre className="tool-output">{value}</pre>
        </>
      )}
    </>
  );
}

const plotColors = ['var(--accent)', 'var(--curve)'];
const samples = [
  ['sin(x)', 'cos(x)'],
  ['x^2/4 - 2', 'x'],
  ['1/x', ''],
  ['sqrt(9-x^2)', '-sqrt(9-x^2)'],
];
export function GraphTool() {
  const [formula, set] = useState(samples[0]);
  const [zoom, scale] = useState(0);
  const [spot, move] = useState(1);
  const step = 2 ** zoom,
    pixels = 48,
    extent = 8 * step;
  const curves = useMemo(
    () =>
      formula.map((raw) =>
        attempt(() => (raw.trim() ? expression(raw) : null)),
      ),
    [formula],
  );
  const paths = useMemo(
    () =>
      curves.map(({ value }) => {
        if (!value) return '';
        let d = '',
          last = NaN;
        for (let i = 0; i <= 1536; i++) {
          const x = ((i / 2 - 384) / pixels) * step,
            y = 216 - (value(x) * pixels) / step;
          if (!Number.isFinite(y) || Math.abs(y - 216) > 1200) {
            last = NaN;
            continue;
          }
          const skip = !Number.isFinite(last) || Math.abs(y - last) > 432;
          d += (skip ? 'M' : 'L') + i / 2 + ' ' + y.toFixed(2);
          last = y;
        }
        return d;
      }),
    [curves, step],
  );
  const lines = Array.from({ length: 17 }, (_, i) => i - 8);
  return (
    <>
      <div className="tool-pair">
        {formula.map((raw, i) => (
          <label key={i}>
            <span style={{ color: plotColors[i] }}>{i ? 'g(x)' : 'f(x)'}</span>
            <input
              className="st-input tool-mono"
              placeholder="可留空"
              spellCheck={false}
              value={raw}
              onChange={(e) =>
                set(formula.map((val, j) => (j === i ? e.target.value : val)))
              }
              maxLength={220}
            />
            <ErrorNote message={curves[i].error} />
          </label>
        ))}
      </div>
      <div className="st-row">
        <div className="st-actions">
          {samples.map(([f, g], i) => (
            <button
              className="st-btn"
              key={i}
              onClick={() => {
                set([f, g]);
                scale(0);
                move(1);
              }}
            >
              {['三角函数', '抛物线', '反比例', '圆'][i]}
            </button>
          ))}
        </div>
        <div className="st-actions">
          <button
            className="st-btn square"
            aria-label="放大坐标"
            disabled={zoom <= -5}
            onClick={() => {
              scale(zoom - 1);
              move(0);
            }}
          >
            <Plus size={16} />
          </button>
          <button
            className="st-btn square"
            aria-label="缩小坐标"
            disabled={zoom >= 6}
            onClick={() => {
              scale(zoom + 1);
              move(0);
            }}
          >
            <Minus size={16} />
          </button>
          <button
            className="st-btn square"
            aria-label="重置坐标"
            onClick={() => {
              scale(0);
              move(1);
            }}
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>
      <svg
        className="function-plot"
        viewBox="0 0 768 432"
        aria-label="函数图像，移动指针或下方滑块查看数值"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          move(
            +((((e.clientX - box.left) / box.width) * 2 - 1) * extent).toFixed(
              3,
            ),
          );
        }}
      >
        {lines.map((i) => (
          <g key={i}>
            <line
              x1={384 + pixels * i}
              x2={384 + pixels * i}
              y1="0"
              y2="432"
              stroke={i ? 'var(--line)' : 'var(--ink-soft)'}
            />
            {Math.abs(i) <= 4 && (
              <line
                y1={216 + pixels * i}
                y2={216 + pixels * i}
                x1="0"
                x2="768"
                stroke={i ? 'var(--line)' : 'var(--ink-soft)'}
              />
            )}
            {i % 2 === 0 && Math.abs(i) < 8 && (
              <text
                x={384 + pixels * i}
                y="241"
                textAnchor="middle"
                className={
                  i % 4 && Math.abs(zoom) >= 3 ? 'plot-minor' : undefined
                }
              >
                {i * step}
              </text>
            )}
            {i !== 0 && Math.abs(i) <= 4 && i % 2 === 0 && (
              <text x="374" y={221 - pixels * i} textAnchor="end">
                {i * step}
              </text>
            )}
          </g>
        ))}
        {paths.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke={plotColors[i]}
            strokeWidth="3"
            fill="none"
          />
        ))}
        <line
          x1={384 + (spot * pixels) / step}
          x2={384 + (spot * pixels) / step}
          y1="0"
          y2="432"
          stroke="var(--ink-faint)"
          strokeDasharray="4 4"
        />
        {curves.map(({ value }, i) => {
          const y = value ? 216 - (value(spot) * pixels) / step : NaN;
          return y >= 0 && y <= 432 ? (
            <circle
              key={i}
              r="6"
              cx={384 + (spot * pixels) / step}
              cy={y}
              stroke="var(--paper)"
              strokeWidth="2"
              fill={plotColors[i]}
            />
          ) : null;
        })}
      </svg>
      <input
        type="range"
        min={-extent}
        max={extent}
        step={extent / 800}
        value={spot}
        onChange={(e) => move(+e.target.value)}
        aria-label="横坐标"
      />
      <div className="st-row tool-mono">
        <span>x = {prettyNumber(spot)}</span>
        {curves.map(
          ({ value }, i) =>
            value && (
              <span key={i} style={{ color: plotColors[i] }}>
                {i ? 'g' : 'f'}(x) = {prettyNumber(value(spot))}
              </span>
            ),
        )}
      </div>
      <p className="st-note">
        支持 + − * / ^、pi、e、sin、cos、tan、sqrt、abs、exp、ln 和 log（底数
        10）等。三角函数采用弧度。图像按点采样，间断处请结合数值判断。
      </p>
    </>
  );
}
