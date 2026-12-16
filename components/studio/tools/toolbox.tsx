/* oxlint-disable nextjs/no-html-link-for-pages -- Keep tools addressable with ordinary links. */
'use client';
import { useEffect, useState } from 'react';
import {
  Binary,
  Braces,
  ChartSpline,
  Clock3,
  FileText,
  FileDiff,
  Image as ImageIcon,
  Grid3X3,
  Network,
  Regex,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { getTool, toolGroups, type ToolId } from '@/lib/studio/tools';
import { ImageTool } from './image';
import {
  JsonTool,
  RegexTool,
  TimestampTool,
  DiffTool,
  MarkdownTool,
} from './text';
import { SubnetTool, TopologyTool } from './net';
import { GraphTool, MatrixTool, RadixTool } from './math';
import './tools.css';

const panes = {
  image: ImageTool,
  json: JsonTool,
  regex: RegexTool,
  timestamp: TimestampTool,
  subnet: SubnetTool,
  topology: TopologyTool,
  graph: GraphTool,
  matrix: MatrixTool,
  radix: RadixTool,
  markdown: MarkdownTool,
  diff: DiffTool,
};
const icons = {
  image: ImageIcon,
  json: Braces,
  regex: Regex,
  timestamp: Clock3,
  subnet: Network,
  topology: Workflow,
  graph: ChartSpline,
  matrix: Grid3X3,
  radix: Binary,
  markdown: FileText,
  diff: FileDiff,
};
export function Toolbox({ initial }: { initial: ToolId }) {
  const [id, setId] = useState(initial);
  const [opened, setOpened] = useState<ToolId[]>([initial]);
  const current = getTool(id);
  useEffect(() => {
    const restore = () => {
      const { id } = getTool(new URL(location.href).searchParams.get('tool'));
      setId(id);
      setOpened((prev) => (prev.includes(id) ? prev : [...prev, id]));
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  function open(next: ToolId) {
    if (next === id) return;
    setId(next);
    setOpened((previous) =>
      previous.includes(next) ? previous : [...previous, next],
    );
    history.pushState(null, '', '/tools?tool=' + next);
  }
  return (
    <div className="toolbox">
      <nav className="tools-index" aria-label="工具分类">
        {toolGroups.map((group) => (
          <div key={group.name}>
            <h2>{group.name}</h2>
            {group.items.map((item) => {
              const Icon = icons[item.id];
              return (
                <a
                  key={item.id}
                  href={'/tools?tool=' + item.id}
                  aria-current={id === item.id ? 'page' : undefined}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.altKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.button !== 0
                    )
                      return;
                    e.preventDefault();
                    open(item.id);
                  }}
                >
                  <Icon size={17} strokeWidth={1.7} />
                  {item.name}
                </a>
              );
            })}
          </div>
        ))}
      </nav>
      <select
        className="tools-compact st-input"
        value={id}
        onChange={(e) => open(e.target.value as ToolId)}
        aria-label="切换工具"
      >
        {toolGroups.map((group) => (
          <optgroup key={group.name} label={group.name}>
            {group.items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="toolspace">
        <div className="st-row">
          <h2>{current.name}</h2>
          <span className="tools-local">
            <ShieldCheck size={15} />
            仅在本机处理
          </span>
        </div>
        <p className="tool-intro">{current.info}</p>
        {opened.map((key) => {
          const Pane = panes[key];
          return (
            <section
              key={key}
              hidden={key !== id}
              aria-label={getTool(key).name}
              className="tool-pane"
            >
              <Pane />
            </section>
          );
        })}
      </div>
    </div>
  );
}
