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
// Suspend only after disconnecting queued tails, as the clock stops on suspend.
const ringing = new WeakMap<AudioContext, Set<AudioNode>>();
function silence(ctx: AudioContext) {
  const listeners = ringing.get(ctx);
  listeners?.forEach((n) => n.disconnect());
  listeners?.clear();
  void ctx.suspend().catch(() => {});
}
export function chime(ctx: AudioContext, accent: Accent) {
  if (document.hidden || ctx.state !== 'running') return;
  const at = ctx.currentTime;
  const outputs = ringing.get(ctx) ?? new Set<AudioNode>();
  ringing.set(ctx, outputs);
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
    outputs.add(envelope);
    tone.onended = () => {
      tone.disconnect();
      outputs.delete(envelope);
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
      outputs.add(band);
      source.onended = () => {
        source.disconnect();
        outputs.delete(band);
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

// Each game or drill keeps its own opt-in switch and never creates audio from a stored preference alone.
export function useCardSound(enabled: boolean, paused: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => {
    const sync = () => {
      const owner = ctx.current;
      if (!owner) return;
      if (!enabled || paused || document.hidden) silence(owner);
      else if (owner.state !== 'running') void owner.resume().catch(() => {});
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [enabled, paused]);
  useEffect(
    () => () => {
      void ctx.current?.close().catch(() => {});
      ctx.current = null;
    },
    [],
  );
  const unlock = useCallback((preview = false) => {
    if (document.hidden) return;
    try {
      ctx.current ??= new AudioContext();
      const owner = ctx.current;
      void owner
        .resume()
        .then(() => {
          if (preview && ctx.current === owner) chime(owner, 'mark');
        })
        .catch(() => {});
    } catch {
      /* The cards and buttons still work on browsers without Web Audio. */
    }
  }, []);
  const prime = useCallback(() => unlock(true), [unlock]);
  const activateAudio = useCallback(() => {
    if (enabled) unlock();
  }, [enabled, unlock]);
  const play = useCallback(
    (accent: Accent = 'deal') => {
      if (enabled && ctx.current) chime(ctx.current, accent);
    },
    [enabled],
  );
  return { prime, play, activateAudio };
}
