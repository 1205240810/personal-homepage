'use client';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ChartNoAxesCombined,
  ChevronDown,
  RotateCcw,
  Play,
  Pause,
  StepForward,
} from 'lucide-react';
export function Principle({
  children,
  title = '算法是怎么选的？',
}: {
  children: ReactNode;
  title?: string;
}) {
  return (
    <details className="algo-why">
      <summary>
        <ChartNoAxesCombined size={19} />
        {title}
        <ChevronDown size={17} />
      </summary>
      {children}
    </details>
  );
}
export function usePlayback(max: number, ms = 95, stride = 1) {
  const [step, setStep] = useState(0);
  const [running, run] = useState(false);
  const playing = running && step < max;
  function seek(index: number) {
    run(false);
    setStep(Math.max(0, Math.min(index, max)));
  }
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setStep((i) => Math.min(i + stride, max)), ms);
    return () => clearInterval(id);
  }, [max, ms, playing, stride]);
  return {
    step,
    playing,
    seek,
    toggle: () => {
      if (step >= max) setStep(0);
      run(!playing);
    },
    max,
  };
}
export function Playback({
  play,
  unit = '步',
}: {
  play: ReturnType<typeof usePlayback>;
  unit?: string;
}) {
  const { step, playing, seek, toggle, max } = play;
  return (
    <div className="algo-play">
      <div className="st-actions">
        <button className="st-btn primary" onClick={toggle}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
          {playing
            ? '暂停'
            : step === max
              ? '再演示一次'
              : step
                ? '继续'
                : '开始演示'}
        </button>
        <button
          className="st-btn"
          disabled={step >= max}
          onClick={() => seek(step + 1)}
        >
          <StepForward size={16} />
          单步
        </button>
        <button
          className="st-btn plain square"
          onClick={() => seek(0)}
          aria-label="重置演示"
          title="重置演示"
        >
          <RotateCcw size={16} />
        </button>
      </div>
      <label>
        <input
          type="range"
          min="0"
          max={max}
          value={step}
          aria-label="演示进度"
          onChange={(e) => seek(+e.target.value)}
        />
        <span>
          {step} / {max} {unit}
        </span>
      </label>
    </div>
  );
}
