'use client';
import { createCanvasLoop } from './canvas-loop';
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from 'react';
import {
  Pause,
  Play,
  Save,
  FolderOpen,
  Trash2,
  SkipForward,
  Undo2,
  Eraser,
  Hourglass,
  Droplets,
  BrickWall,
  Flame,
  Leaf,
  Cloud,
  Droplet,
  MountainSnow,
  RotateCcw,
} from 'lucide-react';
import { mulberry32 } from '@/lib/games/kit';
import {
  ELEMENTS,
  EMPTY,
  SAND,
  SAND_SAVE_KEY,
  countElements,
  createSand,
  decodeScene,
  encodeScene,
  paint,
  stepSand,
  validateSandSave,
  type Element,
  type Sand,
  type SandSave,
} from '@/lib/games/sand';
import {
  useHydrated,
  useLocalRecords,
  useReducedMotion,
  useThemeName,
} from './kit';
import './kit.css';
import './sand.css';

import {
  copySand,
  growGarden,
  SAND_W,
  SAND_H,
  GARDENS,
  type GardenId,
} from '@/lib/games/sand-gardens';
export { SAND_W, SAND_H };
import { useCue } from './atlas/sound';
import { SandSky } from './atlas/sand-sky';
import { sandPalette, paintSand } from './atlas/sand-render';
type Stroke = { x: number; y: number; px: number; py: number; down: boolean };

/** Commit the unpainted segment, including the last move before pointerup. */
function paintStroke(
  s: Sand,
  p: Stroke,
  brush: number,
  element: Element,
  random: () => number,
) {
  const n = Math.max(
    1,
    Math.ceil(Math.hypot(p.x - p.px, p.y - p.py) / Math.max(1, brush)),
  );
  for (let k = 1; k <= n; k++)
    paint(
      s,
      Math.round(p.px + ((p.x - p.px) * k) / n),
      Math.round(p.py + ((p.y - p.py) * k) / n),
      brush,
      element,
      random,
    );
  p.px = p.x;
  p.py = p.y;
}

export function FallingSand() {
  const hydrated = useHydrated();
  const reduced = useReducedMotion();
  const theme = useThemeName();
  const [save, writeSave] = useLocalRecords<SandSave | null>(
    SAND_SAVE_KEY,
    validateSandSave,
    null,
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<Sand | null>(null);
  const rngRef = useRef(mulberry32(1));
  const pointer = useRef<Stroke | null>(null);
  const [element, setElement] = useState<Element>(SAND);
  const [brush, setBrush] = useState(4);
  const [runningPick, setRunning] = useState<boolean | null>(null);
  const [stepsPerFrame, setStepsPerFrame] = useState<number | null>(null);
  const [cursor, setCursor] = useState<[number, number]>([SAND_W / 2, 20]);
  const [counts, setCounts] = useState<number[]>(() =>
    Array.from({ length: 8 }, () => 0),
  );
  const [announce, setAnnounce] = useState('');
  const running = runningPick ?? true;
  const speed = stepsPerFrame ?? (reduced ? 1 : 2);

  const cue = useCue();
  const history = useRef<{ scene: Sand; id: GardenId | null; step: number }[]>(
    [],
  );
  const [depth, setDepth] = useState(0);
  const [garden, setGarden] = useState<GardenId | null>('bay');
  const [sky, setSky] = useState(true);
  const [notice, setNotice] = useState('');
  const [step, setStep] = useState(0);
  const time = useRef(0);
  const redraw = useRef<() => void>(() => {});
  const nib = useRef<HTMLSpanElement>(null);
  const strokeId = useRef<number | null>(null);
  const study = GARDENS.find((row) => row.id === garden);
  const selected = ELEMENTS.find((e) => e.id === element)!;
  function note(msg: string) {
    setAnnounce(msg);
    setNotice(msg);
  }
  function remember() {
    const stack = history.current;
    if (stack.length >= 12) stack.shift();
    stack.push({ scene: copySand(sim()), id: garden, step: time.current });
    setDepth(stack.length);
  }
  function install(s: Sand, id: GardenId | null, n = 0) {
    pointer.current = null;
    strokeId.current = null;
    simRef.current = s;
    time.current = n;
    setStep(n);
    setGarden(id);
    setCounts(countElements(s));
    redraw.current();
  }
  function undo() {
    const last = history.current.pop();
    if (!last) return;
    install(last.scene, last.id, last.step);
    setDepth(history.current.length);
    setRunning(false);
    cue('undo');
    note('已回到操作前，画布暂停');
  }
  function experiment(item: (typeof GARDENS)[number]) {
    remember();
    install(growGarden(item.id), item.id);
    setRunning(false);
    setElement(item.brush);
    setBrush(4);
    setSky(true);
    cue('open');
    note('已载入' + item.title + '，点继续或单步观察');
    if (window.innerWidth <= 780)
      canvasRef.current?.closest('.sand-desk')?.scrollIntoView?.({
        block: 'nearest',
        behavior: reduced ? 'instant' : 'smooth',
      });
  }
  function once() {
    setRunning(false);
    stepSand(sim(), rngRef.current);
    setStep(++time.current);
    setCounts(countElements(sim()));
    redraw.current();
    cue('tick');
    setNotice('已推进一帧，画布暂停');
  }
  function toggleRun() {
    if (running) {
      setStep(time.current);
      setCounts(countElements(sim()));
    }
    setRunning(!running);
    cue(running ? 'pass' : 'ready');
    setNotice('');
  }
  function choose(id: Element) {
    setElement(id);
    cue('select', id);
    setNotice('');
    setAnnounce('选择' + ELEMENTS.find((item) => item.id === id)?.name);
  }
  function preview(at: [number, number] | null) {
    const tip = nib.current;
    if (!tip) return;
    tip.hidden = at === null;
    if (at) {
      tip.style.left = ((at[0] + 0.5) / SAND_W) * 100 + '%';
      tip.style.top = ((at[1] + 0.5) / SAND_H) * 100 + '%';
    }
  }
  function sim() {
    if (!simRef.current) simRef.current = growGarden('bay');
    return simRef.current;
  }
  const live = useRef({ running, speed, element, brush });
  useEffect(() => {
    live.current = { running, speed, element, brush };
    redraw.current();
  }, [running, speed, element, brush]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const off = document.createElement('canvas');
    off.width = SAND_W;
    off.height = SAND_H;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return;
    if (!simRef.current) simRef.current = growGarden('bay');
    const pal = sandPalette(theme === 'tech');
    setCounts(countElements(simRef.current));
    const img = octx.createImageData(SAND_W, SAND_H);
    const r = rngRef.current;
    let frames = 0;
    const frame = () => {
      const s = simRef.current!;
      const l = live.current;
      const p = pointer.current;
      if (p?.down) paintStroke(s, p, l.brush, l.element, r);
      if (l.running) {
        for (let k = 0; k < l.speed; k++) stepSand(s, r);
        time.current += l.speed;
      }
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const cw = Math.round(canvas.clientWidth * dpr),
        ch = Math.round(canvas.clientHeight * dpr);
      paintSand(img.data, s, pal);
      octx.putImageData(img, 0, 0);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const scale = Math.min(cw / SAND_W, ch / SAND_H);
      const ox = (cw - SAND_W * scale) / 2,
        oy = (ch - SAND_H * scale) / 2;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, ox, oy, SAND_W * scale, SAND_H * scale);
      if (++frames % 15 === 0) {
        setCounts(countElements(s));
        setStep(time.current);
      }
      return l.running || !!p?.down;
    };
    const loop = createCanvasLoop(frame);
    redraw.current = loop.request;
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(loop.request)
        : null;
    ro?.observe(canvas);
    window.addEventListener('resize', loop.request);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', loop.request);
      loop.dispose();
    };
  }, [theme]);

  function toGrid(e: { clientX: number; clientY: number }): [number, number] {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    const scale = Math.min(r.width / SAND_W, r.height / SAND_H) || 1;
    const ox = (r.width - SAND_W * scale) / 2,
      oy = (r.height - SAND_H * scale) / 2;
    return [
      Math.floor((e.clientX - r.left - ox) / scale),
      Math.floor((e.clientY - r.top - oy) / scale),
    ];
  }
  function onDown(e: RPointerEvent<HTMLCanvasElement>) {
    if (strokeId.current !== null || e.button !== 0) return;
    strokeId.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const [x, y] = toGrid(e);
    remember();
    setNotice('');
    preview([x, y]);
    pointer.current = { x, y, px: x, py: y, down: true };
    paint(sim(), x, y, brush, element, rngRef.current);
    redraw.current();
    cue(element === EMPTY ? 'erase' : 'place', element);
  }
  function onMove(e: RPointerEvent<HTMLCanvasElement>) {
    if (strokeId.current !== null && strokeId.current !== e.pointerId) return;
    const [x, y] = toGrid(e);
    preview([x, y]);
    const p = pointer.current;
    if (!p?.down) return;
    p.x = x;
    p.y = y;
    if (!running) {
      paintStroke(sim(), p, brush, element, rngRef.current);
      redraw.current();
    }
  }
  function finish() {
    const p = pointer.current;
    if (!p) return;
    if (p.down) paintStroke(sim(), p, brush, element, rngRef.current);
    pointer.current = null;
    strokeId.current = null;
    redraw.current();
    setCursor([
      Math.max(0, Math.min(SAND_W - 1, p.x)),
      Math.max(0, Math.min(SAND_H - 1, p.y)),
    ]);
    setCounts(countElements(sim()));
  }
  function onUp(e: RPointerEvent<HTMLCanvasElement>) {
    if (e.pointerId !== strokeId.current) return;
    if (e.type === 'pointerup' && pointer.current) {
      const [x, y] = toGrid(e);
      pointer.current.x = x;
      pointer.current.y = y;
    }
    finish();
    if (e.pointerType !== 'mouse') preview(null);
  }
  function clear() {
    remember();
    install(createSand(SAND_W, SAND_H), null);
    note('已清空');
    cue('reset');
  }
  function saveScene() {
    const r = writeSave({
      width: SAND_W,
      height: SAND_H,
      rle: encodeScene(sim()),
      savedAt: new Date().toISOString(),
    });
    note(r === 'saved' ? '场景已存到本机' : '本机存储不可用');
    cue(r === 'saved' ? 'connect' : 'block');
  }
  function loadScene() {
    if (!save) return;
    const s = decodeScene(save.rle, save.width, save.height);
    if (s && s.width === SAND_W && s.height === SAND_H) {
      remember();
      install(s, null);
      note('已读取存档');
      cue('open');
    }
  }
  function stampCursor(x: number, y: number) {
    remember();
    redraw.current();
    preview([x, y]);
    cue(element === EMPTY ? 'erase' : 'place', element);
    paint(sim(), x, y, brush, element, rngRef.current);
    setCounts(countElements(sim()));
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
      const onCanvas = t === canvasRef.current;
      if (onCanvas && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const d = e.shiftKey ? 10 : 2;
        const [x, y] = cursor;
        const nx = Math.max(
          0,
          Math.min(
            SAND_W - 1,
            x + (e.key === 'ArrowRight' ? d : e.key === 'ArrowLeft' ? -d : 0),
          ),
        );
        const ny = Math.max(
          0,
          Math.min(
            SAND_H - 1,
            y + (e.key === 'ArrowDown' ? d : e.key === 'ArrowUp' ? -d : 0),
          ),
        );
        setCursor([nx, ny]);
        preview([nx, ny]);
        setAnnounce(`画笔在 (${nx}, ${ny})`);
        return;
      }
      if (onCanvas && e.key === 'Enter') {
        e.preventDefault();
        stampCursor(cursor[0], cursor[1]);
        setAnnounce(
          `在 (${cursor[0]}, ${cursor[1]}) 放下${ELEMENTS.find((x) => x.id === element)?.name}`,
        );
        return;
      }
      const el = ELEMENTS.find((x) => x.key === e.key);
      if (el) {
        choose(el.id);
        return;
      }
      const map: Record<string, () => void> = {
        ' ': toggleRun,
        n: once,
        z: undo,
        c: clear,
        '[': () => setBrush((b) => Math.max(0, b - 1)),
        ']': () => setBrush((b) => Math.min(12, b + 1)),
        s: saveScene,
        l: loadScene,
      };
      const fn = map[e.key.toLowerCase()];
      if (!fn || (e.key === ' ' && t instanceof HTMLButtonElement)) return;
      e.preventDefault();
      fn();
    };
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const on = (e: KeyboardEvent) => keyRef.current(e);
    root.addEventListener('keydown', on);
    return () => root.removeEventListener('keydown', on);
  }, []);

  const total = counts.reduce((a, b, i) => (i === EMPTY ? a : a + b), 0);
  const icons = [
    Eraser,
    Hourglass,
    Droplets,
    BrickWall,
    Flame,
    Leaf,
    Cloud,
    Droplet,
  ];
  return (
    <div className="kit sand" ref={rootRef}>
      <div className="sand-desk">
        <div
          className="kit-row sand-tools"
          role="toolbar"
          aria-label="运行控制"
        >
          <button
            type="button"
            className="kit-primary"
            onClick={toggleRun}
            aria-label={running ? '暂停 (空格)' : '继续 (空格)'}
          >
            {running ? (
              <Pause size={16} aria-hidden="true" />
            ) : (
              <Play size={16} aria-hidden="true" />
            )}
            {running ? '暂停' : '继续'}
          </button>
          <button
            type="button"
            onClick={once}
            aria-label="单步 (N)"
            title="暂停并前进一步"
          >
            <SkipForward size={16} />
            单步
          </button>
          <button
            type="button"
            onClick={undo}
            disabled={!depth}
            aria-label="撤回操作 (Z)"
            title="回到操作前并暂停"
          >
            <Undo2 size={16} />
            <span>撤回</span>
          </button>
          <button
            type="button"
            onClick={clear}
            aria-label="清空 (C)"
            title="清空"
          >
            <Trash2 size={16} />
          </button>
          <button
            type="button"
            onClick={() => setSky(!sky)}
            aria-pressed={sky}
            aria-label="显示山景"
            title="显示山景"
          >
            <MountainSnow size={17} />
          </button>
          <button
            type="button"
            onClick={saveScene}
            aria-label="存到本机 (S)"
            title="存到本机"
          >
            <Save size={16} />
          </button>
          <button
            type="button"
            onClick={loadScene}
            disabled={!hydrated || !save}
            aria-label="读取存档 (L)"
            title="读取存档"
          >
            <FolderOpen size={16} />
          </button>
        </div>
        <div
          className="sand-field"
          data-running={running}
          data-night={theme === 'tech'}
        >
          {sky && <SandSky night={theme === 'tech'} />}
          <canvas
            ref={canvasRef}
            className="kit-canvas sand-canvas"
            tabIndex={0}
            aria-label="落沙画布。按住拖动撒元素，键盘用方向键移动画笔，回车放下"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onLostPointerCapture={() => finish()}
            onPointerLeave={() => preview(null)}
            onBlur={() => preview(null)}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible')) preview(cursor);
            }}
            onContextMenu={(e) => e.preventDefault()}
          />
          <span
            ref={nib}
            className="sand-nib"
            hidden
            aria-hidden="true"
            style={{ width: ((brush * 2 + 1) / SAND_W) * 100 + '%' }}
          />
        </div>
        <div className="sand-readouts">
          <span>
            颗粒 <strong data-testid="sand-total">{total}</strong>
          </span>
          <span>
            演化{' '}
            <strong data-testid="sand-step">
              {step.toLocaleString('en-US')}
            </strong>{' '}
            步
          </span>
          <span>{running ? '运行中' : '已暂停'}</span>
        </div>
        <fieldset className="sand-elements" aria-label="元素">
          {ELEMENTS.map((el) => {
            const Icon = icons[el.id];
            return (
              <button
                key={el.id}
                type="button"
                aria-pressed={element === el.id}
                onClick={() => choose(el.id)}
                title={el.note + '（' + el.key + '）'}
              >
                <i className={'sand-swatch is-' + el.id} aria-hidden="true">
                  <Icon size={19} />
                </i>
                {el.name}
                <small className="kit-mono">{el.key}</small>
              </button>
            );
          })}
        </fieldset>
        <div className="kit-row sand-knobs">
          <label>
            笔刷
            <input
              type="range"
              min={0}
              max={12}
              value={brush}
              onChange={(e) => setBrush(Number(e.target.value))}
              aria-valuetext={'半径 ' + brush}
            />
            <strong className="kit-mono">{brush * 2 + 1}px</strong>
          </label>
          <label>
            速度
            <input
              type="range"
              min={1}
              max={4}
              value={speed}
              onChange={(e) => setStepsPerFrame(Number(e.target.value))}
              aria-valuetext={'每帧 ' + speed + ' 步'}
            />
            <strong className="kit-mono">×{speed}</strong>
          </label>
        </div>
        <p className="sand-tip">
          <b>{selected.name}</b> {selected.note}。
          {notice || '按住拖动画笔，按单步可暂停观察。'}
        </p>
      </div>
      <div className="sand-catalog">
        <div className="sand-land" aria-hidden="true" />
        <h2>微景观实验</h2>
        <div className="sand-samples">
          {GARDENS.map((row, i) => (
            <button
              type="button"
              key={row.id}
              onClick={() => experiment(row)}
              aria-pressed={garden === row.id}
            >
              <small className="kit-mono">0{i + 1}</small>
              {row.title}
              {garden === row.id && <RotateCcw size={13} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <div className="kit-brief">
          <p>
            {study?.task ??
              '用墙围出一个池子，再倒入水。盖住墙的地方要先用橡皮擦开。'}
          </p>
        </div>
        <div className="sand-counts">
          {ELEMENTS.filter((row) => row.id !== EMPTY).map((row) => (
            <span key={row.id}>
              <i className={'sand-swatch is-' + row.id} aria-hidden="true" />
              {row.name}
              <strong>{counts[row.id]}</strong>
            </span>
          ))}
        </div>
        <p className="kit-help">
          切换实验或清空前会留一份快照，可撤回最近 12 次操作。
          {save && hydrated
            ? '上次存档 ' + new Date(save.savedAt).toLocaleString('zh-CN')
            : '点磁盘图标，保存一个场景到本机。'}
        </p>
      </div>
      <p className="kit-help sand-keys">
        1–7 选材料，0 橡皮，[ ] 调笔刷。空格暂停，N 单步，Z 撤回，C 清空，S
        存档，L 读档。选中画布后用方向键移动画笔，Shift 加速，回车放下。
      </p>
      <p className="kit-sr" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
