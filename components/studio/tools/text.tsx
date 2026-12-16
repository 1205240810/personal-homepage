'use client';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Clock3, RotateCcw } from 'lucide-react';
import {
  diffLines,
  formatJson,
  localDate,
  parseTimestamp,
} from '@/lib/studio/tools';
import { attempt, CopyText, ErrorNote } from './common';
import { Markdown } from './markdown';
// oxlint-disable-next-line import/default
import matchUrl from './match-worker.ts?worker&url';

const demoJson =
  '{"name":"勘测机甲","serial":10000000000000001,"tools":["radar","camera"],"online":true}';
export function JsonTool() {
  const [raw, write] = useState(demoJson),
    [indent, change] = useState(2);
  const { value, error } = useMemo(
    () => attempt(() => (raw.trim() ? formatJson(raw, indent) : '')),
    [raw, indent],
  );
  return (
    <>
      <div className="st-row">
        <div className="st-actions">
          {[2, 4, 0].map((n) => (
            <button
              key={n}
              className="st-btn"
              aria-pressed={n === indent}
              onClick={() => change(n)}
            >
              {n ? n + ' 空格' : '压缩'}
            </button>
          ))}
        </div>
        <div className="st-actions">
          <button className="st-btn plain" onClick={() => write('')}>
            清空
          </button>
          <button className="st-btn plain" onClick={() => write(demoJson)}>
            <RotateCcw size={14} />
            示例
          </button>
        </div>
      </div>
      <div className="tool-pair">
        <label>
          输入 JSON
          <textarea
            className="st-input code-pad"
            spellCheck={false}
            maxLength={500000}
            value={raw}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        <label>
          处理结果
          <textarea
            className="st-input code-pad"
            readOnly
            value={value ?? ''}
            placeholder="等待有效的 JSON"
          />
        </label>
      </div>
      <ErrorNote message={error} />
      <div className="st-row">
        <p aria-live="polite" className="st-note">
          {value
            ? '校验通过 · ' + value.length + ' 个字符'
            : '请输入完整的 JSON。'}
        </p>
        <CopyText text={value ?? ''} label="复制结果" />
      </div>
    </>
  );
}
type Match = { start: number; end: number; groups: string[] };
type Matched = { hits?: Match[]; clipped?: boolean; error?: string };
export function RegexTool() {
  const [pattern, change] = useState('TS-(\\d{2,4})'),
    [flags, toggle] = useState('gi'),
    [source, write] = useState('TS-07 出发\nTS-127 已返回\nts-30 正在充电');
  const [match, setMatch] = useState<{
    pattern: string;
    flags: string;
    source: string;
    result: Matched;
  }>();
  const report =
    match &&
    match.pattern === pattern &&
    match.flags === flags &&
    match.source === source
      ? match.result
      : {};
  useEffect(() => {
    const publish = (result: Matched) =>
      setMatch({ pattern, flags, source, result });
    if (!pattern) return;
    let worker: Worker | undefined, stop: number | undefined;
    const run = window.setTimeout(() => {
      try {
        worker = new Worker(matchUrl, { type: 'module' });
        stop = window.setTimeout(() => {
          worker?.terminate();
          publish({ error: '匹配耗时过长，已停止。请简化表达式。' });
        }, 1200);
        worker.onmessage = (e) => {
          window.clearTimeout(stop);
          worker?.terminate();
          publish(e.data);
        };
        worker.onerror = () => {
          window.clearTimeout(stop);
          worker?.terminate();
          publish({ error: '匹配器没有启动，请刷新重试。' });
        };
        worker.postMessage({ pattern, flags, source });
      } catch {
        publish({ error: '此浏览器暂不支持独立匹配。' });
      }
    }, 230);
    return () => {
      worker?.terminate();
      window.clearTimeout(run);
      window.clearTimeout(stop);
    };
  }, [pattern, flags, source]);
  const hits = report.hits;
  return (
    <>
      <label>
        表达式
        <input
          className="st-input tool-mono"
          value={pattern}
          onChange={(e) => change(e.target.value)}
          spellCheck={false}
          maxLength={2048}
          placeholder="不需要两侧的斜线"
        />
      </label>
      <div className="st-actions">
        {['g 全局', 'i 忽略大小写', 'm 多行', 's 含换行', 'u Unicode'].map(
          (flag) => (
            <button
              className="st-btn"
              key={flag}
              aria-pressed={flags.includes(flag[0])}
              onClick={() =>
                toggle(
                  flags.includes(flag[0])
                    ? flags.replace(flag[0], '')
                    : flags + flag[0],
                )
              }
            >
              {flag}
            </button>
          ),
        )}
      </div>
      <label>
        测试文本
        <textarea
          className="st-input tool-mono"
          maxLength={100000}
          value={source}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <ErrorNote message={report.error} />
      <div className="tool-rule" aria-live="polite">
        {hits
          ? '匹配 ' +
            hits.length +
            ' 处' +
            (report.clipped ? '，仅展示前 300 处' : '')
          : pattern && !report.error
            ? '正在匹配…'
            : '匹配结果'}
      </div>
      {hits && (
        <>
          <pre className="tool-output">
            {hits.map((m, i) => (
              <Fragment key={i}>
                {source.slice(hits[i - 1]?.end ?? 0, m.start)}
                <mark>{source.slice(m.start, m.end) || '∅'}</mark>
              </Fragment>
            ))}
            {source.slice(hits.at(-1)?.end ?? 0)}
          </pre>
          {!!hits.length && (
            <div className="tool-matches">
              {hits.map(({ start, end, groups }, i) => (
                <div key={i}>
                  <span>
                    {start} – {end}
                  </span>
                  <code>{source.slice(start, end) || '空匹配'}</code>
                  <span>
                    {groups.map((g, k) => '$' + (k + 1) + ' = ' + g).join('　')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
export function TimestampTool() {
  const [raw, set] = useState(''),
    [unit, switchUnit] = useState<'s' | 'ms'>('ms');
  const [zone, name] = useState('');
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      set(String(Date.now()));
      name(Intl.DateTimeFormat().resolvedOptions().timeZone);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  const date = parseTimestamp(raw, unit);
  const stamp = date ? date.getTime() : 0;
  return (
    <>
      <div className="st-actions">
        <button
          className="st-btn"
          onClick={() => {
            set(String(Date.now() / (unit === 's' ? 1000 : 1)));
          }}
        >
          <Clock3 size={16} />
          当前时间
        </button>
      </div>
      <div className="tool-stamp">
        <label>
          Unix 时间戳
          <input
            className="st-input tool-mono"
            type="text"
            inputMode={unit === 's' ? 'decimal' : 'numeric'}
            maxLength={20}
            onPaste={(e) => {
              const text = e.clipboardData.getData('text').trim();
              const input = e.currentTarget;
              if (
                input.value &&
                (input.selectionStart !== 0 ||
                  input.selectionEnd !== input.value.length)
              )
                return;
              if (!/^-?(?:\d{10}(?:\.\d{1,3})?|\d{13})$/.test(text)) return;
              e.preventDefault();
              switchUnit(/^-?\d{13}$/.test(text) ? 'ms' : 's');
              set(text);
            }}
            value={raw}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          单位
          <select
            className="st-input"
            value={unit}
            onChange={(e) => {
              const target = e.target.value === 's' ? 's' : 'ms';
              if (date) set(String(target === 's' ? stamp / 1000 : stamp));
              switchUnit(target);
            }}
          >
            <option value="s">秒</option>
            <option value="ms">毫秒</option>
          </select>
        </label>
      </div>
      <label>
        本地日期和时间 · {zone}
        <input
          className="st-input"
          type="datetime-local"
          step=".001"
          min="0001-01-01T00:00"
          max="9999-12-31T23:59:59.999"
          value={date ? localDate(date) : ''}
          onChange={(e) => {
            const value = new Date(e.target.value).getTime();
            set(
              Number.isFinite(value)
                ? String(unit === 's' ? value / 1000 : value)
                : '',
            );
          }}
        />
      </label>
      {date ? (
        <div className="tool-values">
          {[
            ['秒', String(stamp / 1000)],
            ['毫秒', String(stamp)],
            ['UTC', date.toISOString()],
          ].map(([label, text]) => (
            <div key={label}>
              <span>{label}</span>
              <code>{text}</code>
              <CopyText text={text} tiny />
            </div>
          ))}
        </div>
      ) : (
        raw && (
          <ErrorNote
            message={
              unit === 's'
                ? '秒数最多保留三位小数，年份范围为 0001 到 9999。'
                : '毫秒数必须是整数，年份范围为 0001 到 9999。'
            }
          />
        )
      )}
    </>
  );
}
export function DiffTool() {
  const [old, first] = useState('装上地形雷达\n抵达海岸\n记录风向'),
    [next, second] = useState('装上全景相机\n抵达海岸\n记录风向\n沿原路返回');
  const { value, error } = useMemo(
    () => attempt(() => diffLines(old, next)),
    [old, next],
  );
  const [only, filter] = useState(false);
  return (
    <>
      <div className="tool-pair">
        <label>
          原文
          <textarea
            className="st-input"
            value={old}
            maxLength={150000}
            onChange={(e) => first(e.target.value)}
          />
        </label>
        <label>
          新版
          <textarea
            className="st-input"
            value={next}
            maxLength={150000}
            onChange={(e) => second(e.target.value)}
          />
        </label>
      </div>
      <div className="st-row">
        <div className="st-actions">
          <button
            className="st-btn"
            onClick={() => {
              first(next);
              second(old);
            }}
          >
            <ArrowLeftRight size={15} />
            交换
          </button>
          <button
            className="st-btn"
            aria-pressed={only}
            onClick={() => filter(!only)}
          >
            只看差异
          </button>
        </div>
        {value && (
          <p className="st-note" aria-live="polite">
            新增 {value.filter((v) => v.type === 'add').length} 行　删除{' '}
            {value.filter((v) => v.type === 'remove').length} 行
          </p>
        )}
      </div>
      <ErrorNote message={error} />
      {value && (
        <div className="tool-diff">
          {old === next && <p>两段文本完全相同。</p>}
          {value.map(({ type, left, right, line }, i) =>
            only && type === 'same' ? null : (
              <div key={i} data-change={type}>
                <span>{left}</span>
                <span>{right}</span>
                <span>
                  {type === 'add' ? '+' : type === 'remove' ? '−' : ''}
                </span>
                <code>{line}</code>
              </div>
            ),
          )}
        </div>
      )}
    </>
  );
}

const demoMarkdown =
  '# 沿海岸出发\n\n在清晨的第一班车上，列出今天的计划。\n\n- [x] 背上相机\n- [ ] 记录 **风向和潮汐**\n\n> 回来时，再看一次海。';
export function MarkdownTool() {
  const [source, write] = useState(demoMarkdown);
  return (
    <>
      <div className="st-row">
        <button className="st-btn plain" onClick={() => write(demoMarkdown)}>
          恢复示例
        </button>
        <CopyText text={source} label="复制源码" />
      </div>
      <div className="tool-pair markdown-pair">
        <label>
          Markdown 源码
          <textarea
            className="st-input code-pad"
            maxLength={60000}
            value={source}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        <div>
          <span className="tool-label">排版预览</span>
          <Markdown source={source} />
        </div>
      </div>
    </>
  );
}
