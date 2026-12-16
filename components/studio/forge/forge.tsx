'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  finishes,
  parts,
  moduleKeys,
  palettes,
  signals,
  rollBuild,
  standard,
  storageKey,
  validBuild,
  type Build,
} from '@/lib/studio/forge';
import type { startStudio } from './renderer';
import './forge.css';

export function Forge() {
  const viewport = useRef<HTMLButtonElement>(null),
    engine = useRef<ReturnType<typeof startStudio> | null>(null);
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const [build, setBuild] = useState(standard),
    [serial, setSerial] = useState(standard.serial);
  const [split, setSplit] = useState(false),
    [loading, setLoading] = useState(true),
    [failure, fail] = useState(false);
  const [ready, setReady] = useState(false),
    [saved, setSaved] = useState(true),
    [message, say] = useState(''),
    [busy, setBusy] = useState(false);
  const [retry, reload] = useState(0);
  function replace(next: Build) {
    setBuild(next);
    setSerial(next.serial);
    say('');
  }
  function edit(change: Partial<Build>) {
    setBuild((b) => ({ ...b, ...change }));
    say('');
  }
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      let initial = standard;
      try {
        const previous = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
        if (validBuild(previous)) initial = previous;
      } catch {
        setSaved(false);
      }
      replace(initial);
      setReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  const latest = useRef(build);
  useEffect(() => {
    if (!ready) return;
    latest.current = build;
    engine.current?.change(build);
    try {
      localStorage.setItem(storageKey, JSON.stringify(build));
    } catch {
      window.requestAnimationFrame(() => setSaved(false));
    }
  }, [build, ready]);
  useEffect(() => {
    let active = true;
    if (!ready || !viewport.current) return;
    void import('./renderer')
      .then(({ startStudio }) => {
        if (!active || !viewport.current) return;
        engine.current = startStudio(viewport.current, latest.current);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          fail(true);
        }
      });
    return () => {
      active = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [ready, retry]);
  function reset() {
    replace(standard);
    setSplit(false);
    engine.current?.reset();
    engine.current?.split(false);
  }
  function download() {
    if (!engine.current) return;
    setBusy(true);
    say('正在生成设计图…');
    requestAnimationFrame(() => {
      try {
        const poster = engine.current!.poster();
        poster.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob),
              a = document.createElement('a');
            a.download = 'TSCJJ-' + build.serial + '.png';
            a.href = url;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
            say('设计图已生成 · 2400 × 1680 PNG');
          } else say('生成失败，请再试一次。');
          setBusy(false);
        }, 'image/png');
      } catch {
        setBusy(false);
        say('生成失败，请再试一次。');
      }
    });
  }
  return (
    <div className="forge-room">
      <section className="forge-work" aria-label="机甲装配区">
        <div className="forge-stage" data-split={split}>
          <div className="forge-tag">
            <span>TS / {build.serial}</span>
            <small>{split ? '分解视图' : '装配视图'}</small>
          </div>
          <span className="forge-shadow" aria-hidden="true" />
          <button
            type="button"
            className="forge-viewport"
            ref={viewport}
            onClick={(e) => {
              if (e.detail === 0) engine.current?.turn(-0.58, 0);
            }}
            aria-label={
              '勘测机甲 TS ' +
              build.serial +
              '。拖动或用方向键旋转，加减键缩放，回车右转。'
            }
            onKeyDown={(e) => {
              if (e.ctrlKey || e.altKey || e.metaKey) return;
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
                engine.current?.turn(e.key === 'ArrowLeft' ? 0.18 : -0.18, 0);
              else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
                engine.current?.turn(0, e.key === 'ArrowUp' ? 0.1 : -0.1);
              else if (e.key === '+' || e.key === '=')
                engine.current?.zoom(0.1);
              else if (e.key === '-') engine.current?.zoom(-0.1);
              else if (e.key === 'Home') engine.current?.reset();
              else return;
              e.preventDefault();
            }}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const p = pointer.current;
              if (!p || p.id !== e.pointerId) return;
              engine.current?.turn(
                (p.x - e.clientX) * 0.011,
                (e.clientY - p.y) * 0.006,
              );
              p.x = e.clientX;
              p.y = e.clientY;
            }}
            onLostPointerCapture={() => {
              pointer.current = null;
            }}
          />
          {loading && (
            <div className="forge-wait" aria-live="polite">
              正在组装机甲…
            </div>
          )}
          {failure && (
            <div className="forge-wait" role="alert">
              模型加载失败{' '}
              <button
                className="st-btn"
                onClick={() => {
                  setLoading(true);
                  fail(false);
                  reload((v) => v + 1);
                }}
              >
                重新加载
              </button>
            </div>
          )}
          <div className="forge-scale">
            <button
              className="st-btn square"
              aria-label="放大机甲"
              title="放大"
              onClick={() => engine.current?.zoom(0.12)}
            >
              <Plus size={17} />
            </button>
            <button
              className="st-btn square"
              aria-label="缩小机甲"
              title="缩小"
              onClick={() => engine.current?.zoom(-0.12)}
            >
              <Minus size={17} />
            </button>
            <button
              className="st-btn square"
              aria-label="恢复视角"
              title="恢复视角"
              onClick={() => engine.current?.reset()}
            >
              <Expand size={16} />
            </button>
          </div>
          <div className="forge-turn">
            <button
              aria-label="左转"
              onClick={() => engine.current?.turn(0.58, 0)}
            >
              <ChevronLeft size={18} />
            </button>
            <span>拖动旋转</span>
            <button
              aria-label="右转"
              onClick={() => engine.current?.turn(-0.58, 0)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="forge-actions st-row">
          <div className="st-actions">
            <button
              className="st-btn"
              disabled={loading || failure}
              aria-pressed={split}
              onClick={() => {
                engine.current?.split(!split);
                setSplit(!split);
              }}
            >
              {split ? <Box size={16} /> : <Boxes size={16} />}
              {split ? '合拢' : '拆解'}
            </button>
            <button className="st-btn" onClick={() => replace(rollBuild())}>
              <Shuffle size={15} />
              随机
            </button>
          </div>
          <button
            className="st-btn primary"
            onClick={download}
            disabled={busy || loading || failure}
          >
            <Download size={16} />
            导出设计图
          </button>
        </div>
        <p className="st-note" aria-live="polite">
          {message ||
            (saved
              ? '搭配保存在这台设备上。设计图会保留当前角度和拆解状态。'
              : '当前浏览器未开启本机存储。可以导出设计图。')}
        </p>
      </section>
      <section className="forge-controls" aria-label="配置勘测机甲">
        <div className="st-row">
          <h2>勘测机甲</h2>
          <button className="st-btn plain" onClick={reset}>
            <RotateCcw size={15} />
            重置
          </button>
        </div>
        <div className="forge-modules">
          {moduleKeys.map((id) => (
            <fieldset key={id}>
              <legend>{parts[id].label}</legend>
              <div>
                {parts[id].names.map((name, i) => (
                  <button
                    key={name}
                    aria-pressed={build[id] === i}
                    onClick={() => edit({ [id]: i })}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="forge-paint">
          <fieldset>
            <legend>装甲配色</legend>
            <div>
              {palettes.map((p, i) => (
                <button
                  aria-label={p.name}
                  title={p.name}
                  key={p.name}
                  aria-pressed={build.palette === i}
                  onClick={() => edit({ palette: i })}
                >
                  <i
                    style={{
                      background:
                        'linear-gradient(130deg,' +
                        p.shell +
                        ' 65%,' +
                        p.trim +
                        ' 65%)',
                    }}
                  />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>光源</legend>
            <div>
              {signals.map((p, i) => (
                <button
                  aria-label={p.name + '灯'}
                  title={p.name}
                  key={p.name}
                  aria-pressed={build.light === i}
                  onClick={() => edit({ light: i })}
                >
                  <i style={{ background: p.color }} />
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="forge-details">
          <fieldset>
            <legend>表面处理</legend>
            <div>
              {finishes.map((name, i) => (
                <button
                  aria-pressed={build.finish === i}
                  key={name}
                  onClick={() => edit({ finish: i })}
                >
                  {name}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            编号
            <input
              className="st-input"
              aria-label="编号，最多四位字母或数字"
              type="text"
              autoComplete="off"
              maxLength={4}
              placeholder="07"
              value={serial}
              onChange={(e) => {
                const value = e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, '')
                  .slice(0, 4);
                setSerial(value);
                edit({ serial: value || '07' });
              }}
              onBlur={() => setSerial(build.serial)}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
