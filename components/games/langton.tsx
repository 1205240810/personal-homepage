'use client';
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from 'react';
import {
  Bug,
  ScanSearch,
  Hand,
  Compass,
  ArrowUpRight,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ANT_SIZE,
  ANT_STUDIES,
  antBounds,
  simulateStudy,
  type AntStudy,
  MAX_ANTS,
  PRESETS,
  addAnt,
  createWorld,
  detectHighway,
  mergeLangtonRecord,
  parseRule,
  stepWorld,
  validateLangtonRecords,
  LANGTON_RECORDS_KEY,
  emptyLangtonRecords,
  type Highway,
  type World,
} from '@/lib/games/langton';
import { useLocalRecords, useReducedMotion, useThemeName } from './kit';
import { resizedView, type View } from './canvas-view';
import './kit.css';
import {
  AntStamp,
  ANT_INKS,
  ANT_NIGHT,
  drawAnt,
  antGrid,
} from './atlas/ant-art';
import { useCue } from './atlas/sound';
import './langton.css';

export const LANGTON_SIZE = ANT_SIZE;
const SPEEDS = [
  1, 2, 5, 10, 30, 100, 300, 1000, 3000, 10000, 30000, 100000,
] as const;
const EMPTY = emptyLangtonRecords();
const TURN_TITLE = { L: '左转', R: '右转', N: '直行', U: '掉头' };
const point = (w: World) => {
  const { x, y, dir } = w.ants[0];
  return { x, y, dir, state: w.cells[y * w.width + x] };
};
function zoomView(c: HTMLCanvasElement, w: World): View {
  const width = c.clientWidth || 384,
    height = c.clientHeight || 384;
  const b = antBounds(w);
  const cell = Math.max(
    Math.min(width, height) / LANGTON_SIZE,
    Math.min(40, Math.min(width, height) / Math.max(14, b.size * 1.24)),
  );
  return { cell, x: width / 2 - b.x * cell, y: height / 2 - b.y * cell };
}

function toRgb(
  ctx: CanvasRenderingContext2D,
  color: string,
): [number, number, number] {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
type Rgb = [number, number, number];
function paintWorld(d: Uint8ClampedArray, w: World, palette: Rgb[]) {
  const cells = w.cells;
  for (let i = 0; i < cells.length; i++) {
    const p = palette[cells[i]] ?? palette[1];
    const j = i * 4;
    d[j] = p[0];
    d[j + 1] = p[1];
    d[j + 2] = p[2];
    d[j + 3] = 255;
  }
}
function fitView(c: HTMLCanvasElement): View {
  const cell = Math.min(c.clientWidth, c.clientHeight) / LANGTON_SIZE || 2;
  return {
    cell,
    x: (c.clientWidth - LANGTON_SIZE * cell) / 2,
    y: (c.clientHeight - LANGTON_SIZE * cell) / 2,
  };
}
function freshWorld(ruleText: string) {
  const parsed = parseRule(ruleText);
  const w = createWorld(
    LANGTON_SIZE,
    LANGTON_SIZE,
    parsed.ok ? parsed.rule : ['R', 'L'],
  );
  addAnt(w, LANGTON_SIZE / 2, LANGTON_SIZE / 2);
  return w;
}

export function LangtonAnt() {
  const cue = useCue();
  const camera = useRef(true);
  const [automatic, setAutomatic] = useState(true);
  const [study, setStudy] = useState<AntStudy | null>(null);
  const [head, setHead] = useState({ x: 128, y: 128, dir: 0, state: 0 });
  const reduced = useReducedMotion();
  const theme = useThemeName();
  const [records, saveRecords] = useLocalRecords(
    LANGTON_RECORDS_KEY,
    validateLangtonRecords,
    EMPTY,
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const viewRef = useRef<View | null>(null);
  const dirtyRef = useRef(true);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(
    null,
  );

  const [ruleText, setRuleText] = useState('RL');
  const [draft, setDraft] = useState('RL');
  const [ruleError, setRuleError] = useState('');
  const [running, setRunning] = useState(false);
  const [speedPick, setSpeedPick] = useState<number | null>(null);
  const [tool, setTool] = useState<'ant' | 'pan'>('ant');
  const [stats, setStats] = useState({ steps: 0, ants: 1 });
  const [highway, setHighway] = useState<(Highway & { at: number }) | null>(
    null,
  );
  const [announce, setAnnounce] = useState('');

  const speedIndex = speedPick ?? (reduced ? 1 : 3);
  const speed = SPEEDS[speedIndex];
  const best = records.rules[ruleText];

  function world() {
    if (!worldRef.current) worldRef.current = freshWorld(ruleText);
    return worldRef.current;
  }
  function view() {
    if (!viewRef.current)
      viewRef.current = canvasRef.current
        ? fitView(canvasRef.current)
        : { cell: 2, x: 0, y: 0 };
    return viewRef.current;
  }
  function record(w: World, hw: (Highway & { at: number }) | null) {
    if (w.steps > 0)
      saveRecords(mergeLangtonRecord(records, ruleText, w.steps, hw?.at));
  }

  const live = useRef({ running, speed, onTick: (_w: World) => {} });
  useEffect(() => {
    live.current = {
      running,
      speed,
      onTick: (w) => {
        setStats({ steps: w.steps, ants: w.ants.length });
        setHead(point(w));
        if (!highway && w.ants.length === 1 && w.steps >= 3000) {
          const h = detectHighway(w);
          if (h) {
            const found = { ...h, at: w.steps };
            setHighway(found);
            cue('win');
            setAnnounce(
              `第 ${w.steps} 步附近发现高速路：每 ${h.period} 步平移 (${h.dx}, ${h.dy})`,
            );
            record(w, found);
          }
        }
      },
    };
    dirtyRef.current = true;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const off = document.createElement('canvas');
    off.width = LANGTON_SIZE;
    off.height = LANGTON_SIZE;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return;
    const tech = theme === 'tech';
    const paper = tech ? '#102a36' : '#faf1db';
    const initial =
      worldRef.current ?? (worldRef.current = freshWorld(ruleText));
    const states = initial.rule.length;
    const palette = [
      toRgb(octx, paper),
      ...(tech ? ANT_NIGHT : ANT_INKS)
        .slice(0, states - 1)
        .map((ink) => toRgb(octx, ink)),
    ];

    const img = octx.createImageData(LANGTON_SIZE, LANGTON_SIZE);
    let fit = fitView(canvas);
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      const next = fitView(canvas);
      viewRef.current = resizedView(
        viewRef.current ?? fit,
        fit,
        next,
        LANGTON_SIZE,
        LANGTON_SIZE,
      );
      if (camera.current && canvas.clientWidth && canvas.clientHeight)
        viewRef.current = zoomView(canvas, worldRef.current ?? initial);
      fit = next;
      dirtyRef.current = true;
    };
    resize();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    let raf = 0;
    let lastUi = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const w = worldRef.current;
      if (!w) return;
      const l = live.current;
      if (l.running && w.ants.length) {
        stepWorld(w, l.speed);
        dirtyRef.current = true;
        if (now - lastUi > 120) {
          lastUi = now;
          l.onTick(w);
        }
      }
      if (!dirtyRef.current) return;
      dirtyRef.current = false;
      paintWorld(img.data, w, palette);
      octx.putImageData(img, 0, 0);
      const dpr = canvas.width / Math.max(1, canvas.clientWidth);
      let v = viewRef.current ?? fitView(canvas);
      if (
        camera.current &&
        canvas.clientWidth &&
        canvas.clientHeight &&
        v.cell > fit.cell &&
        w.ants.some((a) => {
          const x = v.x + (a.x + 0.5) * v.cell,
            y = v.y + (a.y + 0.5) * v.cell;
          return (
            x < 16 ||
            x > canvas.clientWidth - 16 ||
            y < 16 ||
            y > canvas.clientHeight - 16
          );
        })
      )
        v = viewRef.current = zoomView(canvas, w);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = tech ? '#081921' : '#e6d7b7';
      ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        off,
        v.x,
        v.y,
        LANGTON_SIZE * v.cell,
        LANGTON_SIZE * v.cell,
      );
      antGrid(ctx, v, w, tech, canvas.clientWidth, canvas.clientHeight);
      drawAnt(ctx, v, w, tech);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [theme, ruleText]);

  function lens(auto: boolean) {
    camera.current = auto;
    setAutomatic(auto);
    if (auto && canvasRef.current)
      viewRef.current = zoomView(canvasRef.current, world());
    dirtyRef.current = true;
  }
  function zoomBy(f: number, px?: number, py?: number) {
    lens(false);
    const c = canvasRef.current;
    const v = view();
    const cx = px ?? (c ? c.clientWidth / 2 : 0);
    const cy = py ?? (c ? c.clientHeight / 2 : 0);
    const cell = Math.max(0.5, Math.min(40, v.cell * f));
    const k = cell / v.cell;
    viewRef.current = { cell, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    dirtyRef.current = true;
  }
  function fit() {
    lens(false);
    if (canvasRef.current) viewRef.current = fitView(canvasRef.current);
    dirtyRef.current = true;
  }
  const zoomWheel = useEffectEvent(zoomBy);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = c.getBoundingClientRect();
      zoomWheel(
        Math.exp(-e.deltaY * 0.0015),
        e.clientX - r.left,
        e.clientY - r.top,
      );
    };
    c.addEventListener('wheel', onWheel, { passive: false });
    return () => c.removeEventListener('wheel', onWheel);
  }, []);

  function reset(nextRule = ruleText) {
    const w = world();
    record(w, highway);
    worldRef.current = freshWorld(nextRule);
    setStudy(null);
    setTool('ant');
    lens(true);
    setHead(point(worldRef.current));
    cue('reset');
    setRunning(false);
    setHighway(null);
    setStats({ steps: 0, ants: 1 });
    dirtyRef.current = true;
  }
  function applyRule(text: string) {
    const r = parseRule(text);
    if (!r.ok) {
      setRuleError(r.reason);
      setAnnounce(r.reason);
      return;
    }
    const t = r.rule.join('');
    setRuleError('');
    setDraft(t);
    reset(t);
    setRuleText(t);
    setAnnounce(`规则改为 ${t}`);
  }
  function togglePlay() {
    const w = world();
    if (running) {
      // Save before the tick so a newly detected highway isn't overwritten.
      record(w, highway);
      live.current.onTick(w);
    }
    cue(running ? 'pass' : 'ready');
    setRunning(!running);
    setAnnounce(running ? `已暂停，第 ${w.steps} 步` : '开始');
  }
  function stepOnce(n = 1) {
    if (running) return;
    const w = world();
    cue(n === 1 ? 'tick' : 'move', point(w).state);
    stepWorld(w, n);
    live.current.onTick(w);
    dirtyRef.current = true;
  }
  function placeAnt(x: number, y: number) {
    const w = world();
    if (x < 0 || y < 0 || x >= LANGTON_SIZE || y >= LANGTON_SIZE) return;
    if (!addAnt(w, x, y, w.ants.length % 4)) {
      setAnnounce(`最多 ${MAX_ANTS} 只蚂蚁`);
      return;
    }
    setStats({ steps: w.steps, ants: w.ants.length });
    if (highway) record(w, highway);
    setHighway(null);
    setStudy(null);
    cue('place', w.ants.length);
    dirtyRef.current = true;
    setAnnounce(`放下第 ${w.ants.length} 只蚂蚁，位置 (${x}, ${y})`);
  }
  function onPointerDown(e: RPointerEvent<HTMLCanvasElement>) {
    const v = view();
    if (tool === 'pan' || e.button !== 0) {
      lens(false);
      e.currentTarget.setPointerCapture?.(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y };
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    placeAnt(
      Math.floor((e.clientX - r.left - v.x) / v.cell),
      Math.floor((e.clientY - r.top - v.y) / v.cell),
    );
  }
  function onPointerMove(e: RPointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    if (!d) return;
    viewRef.current = {
      ...view(),
      x: d.vx + e.clientX - d.x,
      y: d.vy + e.clientY - d.y,
    };
    dirtyRef.current = true;
  }

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e) => {
      const t = e.target as HTMLElement | null;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (t && /INPUT|SELECT|TEXTAREA/.test(t.tagName))
      )
        return;
      const map: Record<string, () => void> = {
        ' ': togglePlay,
        n: () => stepOnce(),
        r: () => reset(),
        a: () =>
          placeAnt(
            Math.floor(Math.random() * LANGTON_SIZE),
            Math.floor(Math.random() * LANGTON_SIZE),
          ),
        '+': () => zoomBy(1.25),
        '=': () => zoomBy(1.25),
        '-': () => zoomBy(0.8),
        '0': fit,
        ']': () => setSpeedPick(Math.min(SPEEDS.length - 1, speedIndex + 1)),
        '[': () => setSpeedPick(Math.max(0, speedIndex - 1)),
      };
      const fn = map[e.key.toLowerCase()];
      if (!fn || (e.key === ' ' && t instanceof HTMLButtonElement)) return;
      e.preventDefault();
      fn();
    };
  });
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const on = (e: KeyboardEvent) => keyRef.current(e);
    root.addEventListener('keydown', on);
    return () => root.removeEventListener('keydown', on);
  }, []);

  function openStudy(sample: AntStudy) {
    const next = simulateStudy(sample);
    record(world(), highway);
    worldRef.current = next;
    setRunning(false);
    setStudy(sample);
    setDraft(sample.rule);
    setRuleText(sample.rule);
    setRuleError('');
    setHead(point(next));
    setStats({ steps: next.steps, ants: next.ants.length });
    const h = next.ants.length === 1 ? detectHighway(next) : null;
    setHighway(h ? { ...h, at: next.steps } : null);
    lens(true);
    setTool('pan');
    if (canvasRef.current && window.innerWidth <= 780)
      canvasRef.current.closest('.ant-field')?.scrollIntoView?.({
        block: 'nearest',
        behavior: reduced ? 'instant' : 'smooth',
      });
    setAnnounce(
      '已载入' + sample.title + '，第 ' + sample.steps + ' 步。' + sample.note,
    );
    cue('open');
  }
  const facing = ['北', '东', '南', '西'][head.dir];
  const reading =
    TURN_TITLE[ruleText[head.state] as keyof typeof TURN_TITLE] || '右转';
  const colors = theme === 'tech' ? ANT_NIGHT : ANT_INKS;
  const paint = theme === 'tech' ? '#102a36' : '#faf1db';
  const meter = (
    <div className="ant-reading">
      <b>
        <Compass size={17} aria-hidden="true" />{' '}
        {stats.ants > 1 ? '首只' : '当前'}朝{facing}
      </b>
      <span>
        下一步 <strong>{reading}</strong>
      </span>
      <span className="kit-mono">
        ({head.x}, {head.y})
      </span>
    </div>
  );
  const studies = (
    <section className="ant-studies">
      <div>
        <strong>轨迹标本</strong>
        <span>点击载入，接着走</span>
      </div>
      <div>
        {ANT_STUDIES.map((sample) => (
          <button
            type="button"
            key={sample.title}
            onClick={() => openStudy(sample)}
            aria-pressed={sample === study}
          >
            <AntStamp study={sample} />
            <span>
              {sample.title}
              <small>{sample.steps.toLocaleString('en-US')} 步</small>
            </span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
  const ruleKey = (
    <fieldset className="ant-colors" aria-label="转向色序">
      {ruleText.split('').map((turn, i) => (
        <span
          key={i}
          data-current={i === head.state}
          title={
            '状态 ' + i + ' · ' + TURN_TITLE[turn as keyof typeof TURN_TITLE]
          }
        >
          <i style={{ background: i === 0 ? paint : colors[i - 1] }} />
          {turn}
        </span>
      ))}
    </fieldset>
  );

  return (
    <div className="kit langton" ref={rootRef}>
      <div className="ant-field">
        <div className="ant-top">
          <div className="kit-stats">
            <span>
              步数{' '}
              <strong data-testid="langton-steps">
                {stats.steps.toLocaleString('en-US')}
              </strong>
            </span>
            <span>
              蚂蚁 <strong data-testid="langton-ants">{stats.ants}</strong>/
              {MAX_ANTS}
            </span>
            <span className="kit-mono">
              {LANGTON_SIZE}×{LANGTON_SIZE} 环面
            </span>
          </div>
          {meter}
        </div>
        <div className="ant-window">
          {!running && stats.steps === 0 && stats.ants === 1 && automatic && (
            <div className="ant-begin" aria-hidden="true">
              <b>从这里出发</b>
              <em>单步看转向，运行看轨迹</em>
            </div>
          )}
          <canvas
            ref={canvasRef}
            className="kit-canvas"
            data-tool={tool}
            onLostPointerCapture={() => (drag.current = null)}
            tabIndex={0}
            aria-label="朗顿蚂蚁棋盘。点击放蚂蚁，空格运行，A 随机放一只"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onContextMenu={(e) => e.preventDefault()}
          />
        </div>
        <div className="ant-zoom kit-row">
          <button
            type="button"
            aria-pressed={automatic}
            onClick={() => lens(!automatic)}
            title="根据轨迹调整视野"
          >
            <ScanSearch size={16} aria-hidden="true" />
            跟随
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1.25)}
            aria-label="放大 (+)"
          >
            <ZoomIn size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(0.8)}
            aria-label="缩小 (-)"
          >
            <ZoomOut size={16} aria-hidden="true" />
          </button>
          <button type="button" onClick={fit} aria-label="适配 (0)">
            <Maximize2 size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-pressed={tool === 'ant'}
            onClick={() => setTool('ant')}
          >
            <Bug size={16} aria-hidden="true" /> 放蚂蚁
          </button>
          <button
            type="button"
            aria-pressed={tool === 'pan'}
            onClick={() => setTool('pan')}
          >
            <Hand size={15} aria-hidden="true" /> 平移
          </button>
        </div>
        <div className="ant-run">
          <div
            className="kit-row ant-transport"
            role="toolbar"
            aria-label="运行控制"
          >
            <button
              type="button"
              className="kit-primary"
              onClick={togglePlay}
              aria-label={running ? '暂停 (空格)' : '运行 (空格)'}
            >
              {running ? (
                <Pause size={16} aria-hidden="true" />
              ) : (
                <Play size={16} aria-hidden="true" />
              )}
              {running ? '暂停' : '运行'}
            </button>
            <button
              type="button"
              onClick={() => stepOnce()}
              disabled={running}
              aria-label="单步 (N)"
            >
              <SkipForward size={16} aria-hidden="true" /> 单步
            </button>
            <button
              type="button"
              onClick={() => stepOnce(1000)}
              disabled={running}
            >
              +1000
            </button>
            <label>
              速度
              <input
                type="range"
                min={0}
                max={SPEEDS.length - 1}
                value={speedIndex}
                onChange={(e) => setSpeedPick(Number(e.target.value))}
                aria-valuetext={`每帧 ${speed} 步`}
              />
              <span className="kit-mono">
                {speed >= 1000 ? `${speed / 1000}k` : speed}/帧
              </span>
            </label>
            <button type="button" onClick={() => reset()} aria-label="重置 (R)">
              <RotateCcw size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <div className="ant-settings">
        <div className="ant-land" aria-hidden="true" />
        <header className="kit-head">
          <div>
            <p className="kit-kicker">TURMITE · {ruleText}</p>
            <h2 className="kit-sr">朗顿蚂蚁</h2>
          </div>
          <fieldset className="kit-row" aria-label="预设规则">
            <select
              aria-label="预设规则"
              value={PRESETS.find((p) => p.rule === ruleText)?.id ?? ''}
              onChange={(e) => {
                const p = PRESETS.find((x) => x.id === e.target.value);
                if (p) applyRule(p.rule);
              }}
            >
              <option value="" disabled>
                自定义
              </option>
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.rule} · {p.name}
                </option>
              ))}
            </select>
          </fieldset>
        </header>

        <form
          className="kit-row ant-form"
          onSubmit={(e) => {
            e.preventDefault();
            applyRule(draft);
          }}
        >
          <label>
            转向规则
            <input
              type="text"
              value={draft}
              maxLength={16}
              spellCheck={false}
              aria-invalid={!!ruleError}
              aria-describedby="langton-rule-help"
              onChange={(e) => setDraft(e.target.value.toUpperCase())}
              className="kit-mono"
              size={14}
            />
          </label>
          <button type="submit">应用</button>
          <span
            id="langton-rule-help"
            className={ruleError ? 'kit-bad' : 'kit-help'}
          >
            {ruleError || '按颜色读取规则。L 左转、R 右转、N 直行、U 掉头'}
          </span>
        </form>

        {ruleKey}
        <div className="kit-brief">
          {study && <p>{study.note}</p>}
          {highway ? (
            <p className="kit-ok" data-testid="langton-highway">
              第 {highway.at.toLocaleString('en-US')} 步附近检测到高速路：每{' '}
              {highway.period} 步平移 ({highway.dx}, {highway.dy})。
            </p>
          ) : (
            <p>
              {PRESETS.find((p) => p.rule === ruleText)?.note ??
                '自定义规则。只有一只蚂蚁时会自动检测「高速路」——轨迹开始周期性地平移。'}
            </p>
          )}
          {highway && (
            <button
              type="button"
              disabled={running}
              onClick={() => stepOnce(highway.period)}
            >
              走一个周期 · {highway.period} 步
            </button>
          )}
        </div>

        {studies}
        {best && (
          <p className="kit-help">
            本机最长 {best.maxSteps.toLocaleString('en-US')} 步
            {best.highway !== undefined &&
              ' · 最早高速路 ' + best.highway.toLocaleString('en-US') + ' 步'}
          </p>
        )}
      </div>
      <p className="kit-help ant-notes">
        看尖角判断前进方向。单只蚂蚁走出重复位移会标记高速路，绕过边界可能撞上旧轨迹。空格运行或暂停，N
        单步，[ ] 调速，R 重置，A 随机放蚂蚁。用滚轮或 + − 缩放，按 0 看全图。
      </p>
      <p className="kit-sr" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
