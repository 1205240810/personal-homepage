'use client';
import { useRef, useEffect, useState, useCallback } from 'react';
import { Music2, Volume2, VolumeX, SlidersHorizontal } from 'lucide-react';
import { DISCOVERIES } from '@/lib/world/discoveries';
import { createCourtyardScore } from '@/lib/music/courtyard-score';
import {
  Popover,
  PopoverTrigger,
  PopoverTitle,
  PopoverContent,
} from '@/components/ui/popover';

const volumeKey = 'courtyard-volume';
export function useCourtyardMusic(
  scene: string,
  reading: boolean,
  found: number | null,
) {
  const score = useRef<ReturnType<typeof createCourtyardScore> | null>(null);
  const enabled = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(() => {
    try {
      const saved = localStorage.getItem(volumeKey);
      const value = Number(saved);
      if (saved !== null && Number.isFinite(value) && value >= 0 && value <= 1)
        return value;
    } catch {}
    return 0.35;
  });
  const [error, setError] = useState('');
  const lastCount = useRef<number | null>(null);
  const playFinale = useCallback(() => score.current?.cue('awaken'), []);
  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(''), 4000);
    return () => window.clearTimeout(timer);
  }, [error]);
  const failed = useCallback(() => {
    enabled.current = false;
    score.current?.destroy();
    score.current = null;
    setPlaying(false);
    setError('声音未能开启，请再点一次。');
  }, []);
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) score.current?.suspend();
      else if (enabled.current) void score.current?.resume().catch(failed);
    };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      score.current?.destroy();
      score.current = null;
      enabled.current = false;
    };
  }, [failed]);
  useEffect(() => {
    if (!score.current) return;
    score.current.setReading(reading);
    if (reading) score.current.cue('open');
  }, [reading]);
  useEffect(() => {
    if (found === null) return;
    score.current?.setScene(scene);
    if (lastCount.current !== null && found > lastCount.current)
      score.current?.cue('found');
    lastCount.current = found;
  }, [found, scene]);
  function toggle() {
    setError('');
    if (enabled.current) {
      score.current?.suspend();
      enabled.current = false;
      setPlaying(false);
      return;
    }
    try {
      const player = (score.current ??= createCourtyardScore());
      player.setScene(scene);
      player.setReading(reading);
      player.setVolume(volume);
      enabled.current = true;
      setPlaying(true);
      void player
        .resume()
        .then(() => {
          if (
            enabled.current &&
            scene === 'hub' &&
            found === DISCOVERIES.length
          )
            player.cue('awaken');
        })
        .catch(failed);
    } catch {
      failed();
    }
  }
  const soundButton = (
    <button
      type="button"
      className="exp-round exp-score"
      onClick={toggle}
      aria-pressed={playing}
      aria-label={playing ? '暂停庭院配乐' : '播放庭院配乐'}
      title={playing ? '暂停《云上回声》' : '播放《云上回声》'}
    >
      {playing ? <Volume2 size={20} /> : <VolumeX size={20} />}
    </button>
  );
  const settings = (
    <Popover>
      <PopoverTrigger className="score-options">
        <SlidersHorizontal size={16} />
        配乐设置
      </PopoverTrigger>
      <PopoverContent className="exp-popup score-mixer" align="end">
        <PopoverTitle>云上回声</PopoverTitle>
        <p>每间屋子都有一段旋律。找齐三段回声，再听庭院里的合奏。</p>
        <button type="button" onClick={toggle}>
          <Music2 size={17} />
          {playing ? '暂停配乐' : '开启配乐'}
        </button>
        <label>
          音量
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(volume * 100)}
            onChange={(e) => {
              const value = Number(e.target.value) / 100;
              setVolume(value);
              score.current?.setVolume(value);
              try {
                localStorage.setItem(volumeKey, String(value));
              } catch {}
            }}
          />
          <span>{Math.round(volume * 100)}%</span>
        </label>
      </PopoverContent>
    </Popover>
  );
  return { soundButton, settings, error, playFinale };
}
