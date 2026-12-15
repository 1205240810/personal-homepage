// Synced from standalone/blackjack/src by scripts/sync-blackjack.mjs. Edit the standalone source.
import { useCallback, useEffect, useRef } from 'react';

// A brushed attack for the shoe and a muted pair of glass tones for decisions.
export type Accent =
  | 'deal'
  | 'turn'
  | 'lock'
  | 'coin'
  | 'rise'
  | 'fall'
  | 'level'
  | 'mark';
export function chime(ctx: AudioContext, accent: Accent) {
  if (document.hidden || ctx.state !== 'running') return;
  const at = ctx.currentTime;
  function strike(
    hz: number,
    duration: number,
    level: number,
    delay = 0,
    slide = 1,
    shape: OscillatorType = 'sine',
  ) {
    const t = at + delay,
      tone = ctx.createOscillator(),
      envelope = ctx.createGain();
    tone.type = shape;
    tone.frequency.setValueAtTime(hz, t);
    tone.frequency.exponentialRampToValueAtTime(hz * slide, t + duration);
    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.exponentialRampToValueAtTime(level, t + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    tone.connect(envelope);
    envelope.connect(ctx.destination);
    tone.onended = () => {
      tone.disconnect();
      envelope.disconnect();
    };
    tone.start(t);
    tone.stop(t + duration + 0.01);
  }
  try {
    if (accent === 'deal' || accent === 'turn') {
      const n = Math.ceil(ctx.sampleRate * 0.084);
      const brush = ctx.createBuffer(1, n, ctx.sampleRate),
        samples = brush.getChannelData(0);
      // Never advance gameplay's random stream for audio.
      let seed = 143;
      for (let i = 0; i < n; i++) {
        seed = (Math.imul(16807, seed) + 4137) >>> 0;
        samples[i] =
          (seed / 2147483648 - 1) * Math.sin((Math.PI * i) / n) ** 3 * 0.064;
      }
      const source = ctx.createBufferSource(),
        band = ctx.createBiquadFilter();
      source.buffer = brush;
      band.type = 'bandpass';
      band.frequency.setValueAtTime(3200, at);
      band.frequency.exponentialRampToValueAtTime(900, at + 0.08);
      source.connect(band);
      band.connect(ctx.destination);
      source.onended = () => {
        source.disconnect();
        band.disconnect();
      };
      source.start();
      strike(
        accent === 'turn' ? 440 : 228,
        0.09,
        0.042,
        0.044,
        0.59,
        'triangle',
      );
      if (accent === 'turn') strike(659, 0.29, 0.019, 0.07);
      return;
    }
    const notes = {
      mark: [523, 784],
      lock: [330, 247],
      coin: [988, 1319, 1976],
      rise: [392, 494, 587, 784],
      fall: [330, 294, 220],
      level: [392, 392],
    }[accent];
    const quick = accent === 'coin' || accent === 'lock';
    notes.forEach((note, i) => {
      strike(
        note,
        quick ? 0.18 : 0.43,
        quick ? 0.038 : 0.04,
        i * (quick ? 0.036 : 0.092),
        1,
        'triangle',
      );
      strike(note * 2.007, 0.16, 0.011, i * (quick ? 0.036 : 0.092), 0.988);
    });
  } catch {
    /* On older devices, a missing sound must never block an action. */
  }
}

// A separate, optional sound switch for practice exercises. Table settings remain independent.
export function usePracticeSound(enabled: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      void ctx.current?.close().catch(() => {});
      ctx.current = null;
    },
    [],
  );
  const prime = useCallback(() => {
    try {
      ctx.current ??= new AudioContext();
      const owner = ctx.current;
      void owner
        .resume()
        .then(() => {
          if (ctx.current === owner) chime(owner, 'mark');
        })
        .catch(() => {});
    } catch {
      /* Visual feedback remains available without audio. */
    }
  }, []);
  const play = useCallback(
    (accent: Accent) => {
      if (enabled && ctx.current) chime(ctx.current, accent);
    },
    [enabled],
  );
  return { prime, play };
}
