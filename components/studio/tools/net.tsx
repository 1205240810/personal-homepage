/* oxlint-disable nextjs/no-html-link-for-pages -- This opens a separate application. */
'use client';
import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Link2,
  Move,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { subnet } from '@/lib/studio/tools';
import { attempt, CopyText, downloadBlob, ErrorNote } from './common';

export function SubnetTool() {
  const [ip, write] = useState('192.168.12.34'),
    [prefix, change] = useState(24);
  const { value, error } = attempt(() => subnet(ip, prefix));
  function address(raw: string) {
    const cidr = raw.trim().match(/^([^/]+)\/(\d|[12]\d|3[0-2])$/);
    write(cidr ? cidr[1] : raw);
    if (cidr) change(+cidr[2]);
  }
  return (
    <>
      <div className="tool-stamp">
        <label>
          IPv4 地址
          <input
            className="st-input tool-mono"
            value={ip}
            maxLength={26}
            onChange={(e) => address(e.target.value)}
            placeholder="可粘贴地址 / 前缀"
          />
        </label>
        <label>
          前缀长度
          <select
            className="st-input tool-mono"
            value={prefix}
            onChange={(e) => change(+e.target.value)}
          >
            {Array.from({ length: 33 }, (_, i) => (
              <option key={i} value={i}>
                / {i}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ErrorNote message={error} />
      {value && (
        <>
          <div className="tool-mask">
            <span>{value.binary.slice(0, prefix)}</span>
            {value.binary.slice(prefix)}
          </div>
          <input
            type="range"
            min="0"
            max="32"
            step="1"
            aria-label="网络位长度"
            value={prefix}
            onChange={(e) => change(+e.target.value)}
          />
          <p className="st-note">
            网络位 {prefix} 位，主机位 {32 - prefix} 位。
            {prefix === 31
              ? '按点对点链路解释，两端都可用。'
              : prefix === 32
                ? '只表示单个地址。'
                : '可用数量仅扣除网络地址和广播地址。'}
          </p>
          <div className="tool-values">
            {[
              ['网络地址', value.network + '/' + prefix],
              ['子网掩码', value.mask],
              ['反掩码', value.wildcard],
              ['广播地址', value.broadcast ?? '无'],
              ['地址范围', value.first + ' – ' + value.last],
              ['地址总数', String(value.total)],
              ['可用数量', String(value.usable)],
            ].map(([key, v]) => (
              <div key={key}>
                <span>{key}</span>
                <code>{v}</code>
                <CopyText text={v} tiny />
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

const roles = ['路由器', '交换机', '主机', '服务器'] as const;
type Device = { id: number; x: number; y: number; name: string; role: number };
type Topology = { nodes: Device[]; edges: [number, number][] };
const labelWidth = (value: string) =>
  Array.from(value).reduce(
    (sum, c) => sum + ((c.codePointAt(0) ?? 0) > 255 ? 17 : 10),
    0,
  );
const sample: Topology = {
  nodes: [
    [110, 206, 2],
    [302, 206, 1],
    [487, 103, 0],
    [681, 103, 3],
    [544, 311, 2],
  ].map(([x, y, role], id) => ({
    x,
    y,
    id,
    role,
    name: roles[role] + ' ' + (id + 1),
  })),
  edges: [
    [0, 1],
    [1, 2],
    [2, 3],
    [1, 4],
  ],
};
function SymbolSvg({ index }: { index: number }) {
  return (
    <g
      stroke="#ffffff"
      strokeWidth="2.4"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {index === 0 ? (
        <>
          <path d="M-16 0H16M-11 -5l-5 5 5 5M11 -5l5 5-5 5M0 -16V16M-5 -11l5-5 5 5M-5 11l5 5 5-5" />
        </>
      ) : index === 1 ? (
        <path d="M-14 -7H14L8 -13M14 7H-14L-8 13" />
      ) : index === 2 ? (
        <>
          <rect x="-16" y="-12" width="32" height="21" rx="3" />
          <path d="M0 9v5M-9 14H9" />
        </>
      ) : (
        <>
          <rect x="-15" y="-13" width="30" height="10" rx="2" />
          <rect x="-15" y="3" width="30" height="10" rx="2" />
          <path d="M-9 -8h4M-9 8h4" />
        </>
      )}
    </g>
  );
}
export function TopologyTool() {
  const [data, set] = useState(sample),
    [past, record] = useState<Topology[]>([]);
  const [active, select] = useState<number | null>(null),
    [connecting, link] = useState(false);
  const svg = useRef<SVGSVGElement>(null),
    serial = useRef(5),
    drag = useRef<{
      id: number;
      dx: number;
      dy: number;
      initial: Topology;
    } | null>(null);
  const selected = data.nodes.find((n) => n.id === active);
  function remember(current: Topology) {
    record((previous) => [...previous.slice(-39), current]);
  }
  function change(next: Topology) {
    remember(data);
    set(next);
  }
  function add(role: number) {
    const id = serial.current++;
    const spaces = Array.from({ length: 24 }, (_, i) => ({
      x: 71 + (i % 6) * 131,
      y: 53 + Math.floor(i / 6) * 101,
    }));
    const spot =
      spaces.find((p) =>
        data.nodes.every((n) => Math.hypot(p.x - n.x, p.y - n.y) > 92),
      ) ?? spaces[id % 24];
    change({
      ...data,
      nodes: [
        ...data.nodes,
        { id, role, ...spot, name: roles[role] + ' ' + (id + 1) },
      ],
    });
    select(id);
    link(false);
  }
  function patch(node: Device, props: Partial<Device>) {
    return {
      ...data,
      nodes: data.nodes.map((n) => (n.id === node.id ? { ...n, ...props } : n)),
    };
  }
  function move(node: Device, x: number, y: number) {
    return patch(node, {
      x: Math.max(58, Math.min(Math.round(x), 742)),
      y: Math.max(38, Math.min(Math.round(y), 355)),
    });
  }
  function project(x: number, y: number) {
    return new DOMPoint(x, y).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
  }
  function pick(id: number) {
    if (connecting && active !== null && active !== id) {
      const exists = data.edges.find(
        (edge) => edge.includes(id) && edge.includes(active),
      );
      change({
        ...data,
        edges: exists
          ? data.edges.filter((edge) => edge !== exists)
          : [...data.edges, [active, id]],
      });
      select(null);
    } else select(id === active ? null : id);
  }
  function exportSVG() {
    const exported = svg.current!.cloneNode(true) as SVGSVGElement;
    exported.setAttribute('width', '1200');
    exported.setAttribute('height', '615');
    exported.querySelectorAll('[data-guide]').forEach((n) => n.remove());
    exported.querySelectorAll('[tabindex]').forEach((n) => {
      n.removeAttribute('tabindex');
      n.removeAttribute('role');
      n.removeAttribute('aria-pressed');
    });
    exported
      .querySelectorAll('[class]')
      .forEach((node) => node.removeAttribute('class'));
    exported.removeAttribute('class');
    const raw = new XMLSerializer().serializeToString(exported);
    downloadBlob(
      new Blob([raw], { type: 'image/svg+xml;charset=utf-8' }),
      'topology.svg',
    );
  }
  return (
    <>
      <div className="st-row">
        <div className="st-actions">
          {roles.map((role, i) => (
            <button
              key={role}
              disabled={data.nodes.length >= 24}
              className="st-btn"
              onClick={() => add(i)}
            >
              <Plus size={14} />
              {role}
            </button>
          ))}
        </div>
        <button
          className="st-btn"
          onClick={exportSVG}
          disabled={!data.nodes.length}
        >
          <Download size={16} />
          导出 SVG
        </button>
      </div>
      <div className="st-row">
        <div className="st-actions">
          <button
            className="st-btn"
            aria-pressed={!connecting}
            onClick={() => {
              link(false);
              select(null);
            }}
          >
            <Move size={15} />
            移动
          </button>
          <button
            className="st-btn"
            aria-pressed={connecting}
            onClick={() => {
              link(true);
              select(null);
            }}
          >
            <Link2 size={15} />
            连线
          </button>
        </div>
        <div className="st-actions">
          <button
            className="st-btn plain"
            disabled={!past.length}
            onClick={() => {
              set(past[past.length - 1]);
              record(past.slice(0, -1));
              select(null);
            }}
          >
            <Undo2 size={15} />
            撤销
          </button>
          <button
            className="st-btn plain"
            onClick={() => {
              change(sample);
              select(null);
            }}
          >
            <RotateCcw size={15} />
            示例
          </button>
          <button
            className="st-btn plain"
            disabled={!data.nodes.length}
            onClick={() => {
              change({ nodes: [], edges: [] });
              select(null);
            }}
          >
            清空
          </button>
        </div>
      </div>
      <svg
        className="net-art"
        ref={svg}
        viewBox="0 0 800 410"
        aria-label="拓扑图"
      >
        <rect
          width="800"
          height="410"
          fill="#f0f3f5"
          onPointerDown={() => select(null)}
        />
        {data.edges.map(([a, b]) => {
          const l = data.nodes.find((n) => n.id === a)!,
            r = data.nodes.find((n) => n.id === b)!;
          return (
            <line
              key={a + '-' + b}
              x1={l.x}
              x2={r.x}
              y1={l.y}
              y2={r.y}
              stroke="#8394a0"
              strokeWidth="3"
            />
          );
        })}
        {data.nodes.map((node) => (
          <g
            key={node.id}
            transform={'translate(' + node.x + ' ' + node.y + ')'}
            /* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Each interactive node must stay inside the exported SVG. */
            role="button"
            aria-label={node.name || roles[node.role]}
            tabIndex={0}
            aria-pressed={active === node.id}
            onPointerDown={(e) => {
              if (e.button !== 0 || !e.isPrimary) return;
              if (connecting) {
                pick(node.id);
                return;
              }
              select(node.id);
              const pos = project(e.clientX, e.clientY);
              drag.current = {
                id: node.id,
                dx: pos.x - node.x,
                dy: pos.y - node.y,
                initial: data,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (d && d.id === node.id) {
                const p = project(e.clientX, e.clientY);
                set(move(node, p.x - d.dx, p.y - d.dy));
              }
            }}
            onLostPointerCapture={() => {
              const before = drag.current?.initial;
              if (before && before !== data) remember(before);
              drag.current = null;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                pick(node.id);
              }
              if (e.key.startsWith('Arrow')) {
                e.preventDefault();
                select(node.id);
                change(
                  move(
                    node,
                    node.x +
                      10 *
                        (Number(e.key === 'ArrowRight') -
                          Number(e.key === 'ArrowLeft')),
                    node.y +
                      10 *
                        (Number(e.key === 'ArrowDown') -
                          Number(e.key === 'ArrowUp')),
                  ),
                );
              }
            }}
          >
            <rect
              data-guide=""
              fill="transparent"
              x="-49"
              y="-43"
              width="98"
              height="100"
            />
            {active === node.id && (
              <circle
                r="34"
                data-guide=""
                fill="none"
                stroke="#cd4c11"
                strokeWidth="3"
              />
            )}
            <g className="net-symbol">
              <rect
                x="-27"
                y="-27"
                width="54"
                height="54"
                rx={node.role === 0 ? 27 : 12}
                fill={['#b94a17', '#426580', '#264153', '#336e67'][node.role]}
              />
              <SymbolSvg index={node.role} />
            </g>
            <text
              y="51"
              lengthAdjust="spacingAndGlyphs"
              textLength={labelWidth(node.name) > 110 ? 110 : undefined}
              fontSize="17"
              fontFamily="sans-serif"
              textAnchor="middle"
              fill="#172633"
              stroke="#f0f3f5"
              paintOrder="stroke"
              strokeWidth="5"
            >
              {node.name || roles[node.role]}
            </text>
          </g>
        ))}
      </svg>
      <p className="st-note" aria-live="polite">
        {connecting
          ? '依次选择两个节点来连线，再选一次同一对节点可断开。'
          : '拖动节点，或用方向键微调位置。选中后可以改名。'}
        　{data.nodes.length} 个节点 · {data.edges.length} 条连线
      </p>
      {selected && (
        <div className="tool-stamp">
          <label>
            设备名称
            <input
              className="st-input"
              maxLength={12}
              value={selected.name}
              onFocus={() => remember(data)}
              onChange={(e) => set(patch(selected, { name: e.target.value }))}
            />
          </label>
          <button
            className="st-btn"
            onClick={() => {
              change({
                nodes: data.nodes.filter((n) => n.id !== active),
                edges: data.edges.filter((e) => !e.includes(selected.id)),
              });
              select(null);
            }}
          >
            <Trash2 size={16} />
            删除设备
          </button>
        </div>
      )}
      <a href="/workbench?project=ospf-v2-demo#lab" className="st-link">
        去工作台看路由演示 <ArrowUpRight size={15} />
      </a>
    </>
  );
}
