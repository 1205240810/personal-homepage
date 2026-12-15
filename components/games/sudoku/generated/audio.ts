// Synced from standalone/sudoku/src by scripts/sync-standalone-games.mjs. Edit the standalone source.
/** Original, self-contained Web Audio score. No fetched files, samples or shared contexts. */
export type AudioTheme = 'sudoku' | 'yahtzee' | 'stud';
export type AudioEvent =
  | 'tap'
  | 'success'
  | 'error'
  | 'roll'
  | 'card'
  | 'win'
  | 'note'
  | 'undo';
export interface GameAudio {
  /** Call only from a click/key gesture. False means audio is unavailable/blocked. */
  start(): Promise<boolean>;
  setMusicEnabled(enabled: boolean): void;
  setMusicVolume(volume: number): void;
  setSfxEnabled(enabled: boolean): void;
  setSfxVolume(volume: number): void;
  play(event: AudioEvent, digit?: number): void;
  pause(): void;
  resume(): Promise<boolean>;
  suspend(): void;
  dispose(): void;
}
interface Score {
  bpm: number;
  chords: number[][];
  bass: number[];
  melody: (number | null)[][];
}
const R = null;
/** Four beats per row. Each score can set its own length. */
export const AUDIO_SCORES: Record<AudioTheme, Score> = {
  // 窗前八景. Eight four-bar phrases over a suspended D pedal.
  sudoku: {
    bpm: 70,
    chords: [
      [57, 62, 64, 66],
      [55, 59, 62],
      [54, 59, 62],
      [52, 57, 64],
      [59, 62, 66],
      [55, 59, 62, 64],
      [54, 57, 62],
      [57, 61, 64],
      [55, 59, 62],
      [54, 59, 62],
      [52, 55, 59],
      [57, 62, 64],
      [55, 59, 64],
      [52, 57, 61],
      [54, 57, 62],
      [57, 62, 64],
      [54, 59, 62, 66],
      [57, 61, 64],
      [55, 59, 62],
      [52, 55, 62],
      [54, 57, 62],
      [57, 61, 64],
      [59, 62, 66],
      [57, 62, 64],
      [55, 59, 62, 66],
      [54, 59, 62],
      [52, 55, 59],
      [52, 57, 64],
      [54, 57, 62],
      [55, 59, 62],
      [52, 57, 62],
      [54, 57, 64],
    ],
    bass: [
      38, 43, 35, 33, 35, 43, 38, 33, 43, 35, 40, 33, 43, 33, 38, 38, 35, 33,
      43, 40, 38, 33, 35, 38, 43, 35, 40, 33, 38, 43, 33, 38,
    ],
    melody: [
      [69, R, 66, 64],
      [62, R, 59, R],
      [62, 66, 69, R],
      [64, R, R, R],
      [71, 69, R, 66],
      [67, R, 64, 62],
      [66, R, 62, 69],
      [64, R, 61, R],
      [62, 67, 69, 71],
      [69, R, 66, R],
      [64, 67, R, 71],
      [69, R, R, 64],
      [67, 66, 62, R],
      [61, R, 64, R],
      [62, R, 57, 59],
      [62, R, R, R],
      [66, R, 71, 74],
      [73, 69, R, 64],
      [67, R, 71, 69],
      [67, R, 64, 62],
      [66, 69, R, 74],
      [73, R, 69, 64],
      [66, R, 62, 59],
      [62, R, 64, R],
      [71, R, 69, 67],
      [66, 62, R, 59],
      [64, R, 67, 66],
      [64, R, R, R],
      [62, R, 66, 69],
      [67, R, 62, 59],
      [57, R, 64, R],
      [62, R, R, R],
    ],
  },
  yahtzee: {
    bpm: 88,
    chords: [
      [62, 66, 69],
      [59, 62, 66],
      [55, 59, 62],
      [57, 61, 64],
      [62, 66, 69],
      [59, 62, 66],
      [55, 59, 62],
      [57, 61, 64],
      [55, 59, 62],
      [62, 66, 69],
      [59, 62, 66],
      [57, 61, 64],
      [55, 59, 62],
      [57, 61, 64],
      [62, 66, 69],
      [62, 66, 69],
    ],
    bass: [38, 35, 43, 45, 38, 35, 43, 45, 43, 38, 35, 45, 43, 45, 38, 38],
    melody: [
      [66, 69, R, 66],
      [62, R, 66, 69],
      [67, 66, 62, R],
      [64, R, 61, 64],
      [66, R, 69, 73],
      [71, 69, R, 66],
      [67, 71, 69, R],
      [64, 61, R, R],
      [67, R, 71, 69],
      [66, 62, R, 66],
      [69, 66, 62, R],
      [64, R, 69, R],
      [67, 66, 62, R],
      [64, 66, 69, R],
      [66, 69, 62, R],
      [66, R, R, R],
    ],
  },
  stud: {
    bpm: 72,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [50, 53, 57],
      [52, 56, 59],
      [57, 60, 64],
      [53, 57, 60],
      [50, 53, 57],
      [52, 56, 59],
      [53, 57, 60],
      [55, 59, 62],
      [57, 60, 64],
      [52, 56, 59],
      [50, 53, 57],
      [52, 56, 59],
      [57, 60, 64],
      [57, 60, 64],
    ],
    bass: [33, 41, 38, 40, 33, 41, 38, 40, 41, 43, 33, 40, 38, 40, 33, 33],
    melody: [
      [64, R, 60, 59],
      [60, R, 57, R],
      [62, R, 60, 57],
      [59, 56, R, R],
      [64, 67, 64, R],
      [60, R, 64, 60],
      [62, 60, 57, R],
      [59, R, 56, R],
      [60, 64, R, 65],
      [62, R, 59, R],
      [60, R, 64, 67],
      [64, 59, R, 56],
      [57, R, 62, 60],
      [59, 56, 59, R],
      [60, R, 57, R],
      [64, R, R, R],
    ],
  },
};
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const clamp = (n: number) =>
  Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
type Voice = { osc: OscillatorNode; gain: GainNode; kind: 'music' | 'sfx' };

export function createAudio(theme: AudioTheme): GameAudio {
  const score = AUDIO_SCORES[theme] || AUDIO_SCORES.sudoku;
  let context: AudioContext | null = null;
  let musicBus: GainNode | null = null;
  let sfxBus: GainNode | null = null;
  let enabledMusic = false,
    enabledSfx = false,
    authorized = false,
    paused = false,
    disposed = false;
  let musicVolume = 0.28,
    sfxVolume = 0.35;
  let timer: ReturnType<typeof setInterval> | null = null;
  let nextBeat = 0,
    beat = 0;
  const voices = new Set<Voice>();
  const visible = () =>
    typeof document === 'undefined' || document.visibilityState !== 'hidden';
  const active = () =>
    !disposed &&
    authorized &&
    !paused &&
    visible() &&
    context?.state === 'running';

  function ramp(bus: GainNode | null, value: number) {
    if (!context || !bus) return;
    try {
      const now = context.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.linearRampToValueAtTime(value, now + 0.045);
    } catch {
      /* Device loss should never interrupt a game. */
    }
  }
  function clearTimer() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }
  function stopVoices(kind?: Voice['kind']) {
    if (!context) return;
    for (const voice of voices) {
      if (kind && voice.kind !== kind) continue;
      try {
        const now = context.currentTime;
        if (!kind || (!enabledMusic && !enabledSfx)) {
          // Suspended contexts freeze audio time. Detach old tails before resuming.
          voice.gain.disconnect();
          voice.osc.stop(now);
          voices.delete(voice);
          continue;
        }
        const envelope = voice.gain.gain;
        if (typeof envelope.cancelAndHoldAtTime === 'function')
          envelope.cancelAndHoldAtTime(now);
        else {
          const level = envelope.value;
          envelope.cancelScheduledValues(now);
          envelope.setValueAtTime(level, now);
        }
        envelope.setTargetAtTime(0, now, 0.012);
        voice.osc.stop(now + 0.065);
      } catch {
        /* It may have ended already. */
      }
    }
  }
  function tone(
    note: number,
    at: number,
    duration: number,
    amplitude: number,
    kind: Voice['kind'],
    waveform: OscillatorType = 'sine',
    attack = 0.05,
  ) {
    if (!context || disposed || voices.size >= 96) return;
    let osc: OscillatorNode | null = null,
      gain: GainNode | null = null;
    try {
      osc = context.createOscillator();
      gain = context.createGain();
      osc.type = waveform;
      osc.frequency.value = hz(note);
      // Cancelling a future attack must not expose GainNode's default gain of one.
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(
        amplitude,
        at + Math.min(attack, duration * 0.2),
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(gain);
      gain.connect(kind === 'music' ? musicBus! : sfxBus!);
      const voice: Voice = { osc, gain, kind };
      voices.add(voice);
      osc.onended = () => {
        voice.osc.disconnect();
        voice.gain.disconnect();
        voices.delete(voice);
      };
      osc.start(at);
      osc.stop(at + duration + 0.02);
    } catch {
      try {
        osc?.disconnect();
        gain?.disconnect();
      } catch {
        /* Silent fallback. */
      }
    }
  }
  function tick() {
    if (!active() || !enabledMusic || !context) {
      clearTimer();
      return;
    }
    const seconds = 60 / score.bpm;
    // Rebase after throttling instead of replaying a backlog of missed notes.
    if (nextBeat < context.currentTime - 0.15)
      nextBeat = context.currentTime + 0.04;
    let scheduled = 0;
    while (nextBeat < context.currentTime + 0.18 && scheduled++ < 4) {
      const bar = Math.floor(beat / 4) % score.chords.length,
        position = beat % 4;
      const chord = score.chords[bar],
        note = score.melody[bar][position];
      if (position === 0) {
        tone(
          score.bass[bar],
          nextBeat,
          seconds * 4.35,
          0.068,
          'music',
          'sine',
          0.2,
        );
        tone(
          chord[1],
          nextBeat + 0.018,
          seconds * 4.1,
          0.024,
          'music',
          'sine',
          0.42,
        );
      }
      // A quietly picked pattern alternates with the sustained melody.
      if (position !== 3 || bar % 2 === 0) {
        const pluck = chord[(position + [0, 1, 0, 2][bar % 4]) % chord.length];
        const when = nextBeat + (position % 2 === 1 ? 0.49 * seconds : 0.016);
        tone(pluck, when, seconds * 1.7, 0.046, 'music', 'sine', 0.009);
        tone(pluck + 19.02, when, 0.32, 0.004, 'music', 'sine', 0.004);
      }
      if (note !== null) {
        tone(note, nextBeat, seconds * 2.4, 0.085, 'music', 'sine', 0.04);
        tone(
          note + 12.035,
          nextBeat + 0.014,
          seconds * 0.85,
          0.013,
          'music',
          'sine',
          0.02,
        );
        tone(note + 23.98, nextBeat, 0.33, 0.005, 'music', 'sine', 0.008);
        if (bar % 4 === 2 && position === 2)
          tone(
            note + 12,
            nextBeat + 0.54 * seconds,
            1.2,
            0.019,
            'music',
            'sine',
            0.024,
          );
      }
      nextBeat += seconds;
      beat = (beat + 1) % (score.chords.length * 4);
    }
  }
  function sync() {
    ramp(musicBus, active() && enabledMusic ? musicVolume : 0);
    ramp(sfxBus, active() && enabledSfx ? sfxVolume : 0);
    if (active() && enabledMusic && timer === null && context) {
      nextBeat = context.currentTime + 0.05;
      timer = setInterval(tick, 50);
      tick();
    } else if (!active() || !enabledMusic) clearTimer();
  }
  function suspendIfMuted() {
    if (!enabledMusic && !enabledSfx && context) {
      stopVoices();
      void context.suspend().catch(() => {});
    }
  }
  async function resume(gesture = false): Promise<boolean> {
    if (disposed || !authorized || !context) return false;
    if (!gesture && !enabledMusic && !enabledSfx) return false;
    paused = false;
    if (!visible()) return false;
    try {
      await context.resume();
      if (disposed) return false;
      sync();
      return context.state === 'running';
    } catch {
      return false;
    }
  }
  function pause() {
    if (disposed) return;
    paused = true;
    clearTimer();
    stopVoices();
    sync();
    if (context) void context.suspend().catch(() => {});
  }
  function visibilityChange() {
    if (disposed || !context) return;
    if (!visible()) {
      clearTimer();
      stopVoices();
      void context.suspend().catch(() => {});
    } else if (authorized && !paused && (enabledMusic || enabledSfx)) {
      void resume();
    }
  }
  if (typeof document !== 'undefined')
    document.addEventListener('visibilitychange', visibilityChange);
  return {
    async start() {
      if (disposed) return false;
      try {
        if (!context) {
          const scope = globalThis as typeof globalThis & {
            webkitAudioContext?: typeof AudioContext;
          };
          const Constructor = scope.AudioContext || scope.webkitAudioContext;
          if (!Constructor) return false;
          context = new Constructor();
          musicBus = context.createGain();
          sfxBus = context.createGain();
          musicBus.gain.value = 0;
          sfxBus.gain.value = 0;
          musicBus.connect(context.destination);
          sfxBus.connect(context.destination);
        }
        authorized = true;
        return await resume(true);
      } catch {
        return false;
      }
    },
    setMusicEnabled(value) {
      if (disposed) return;
      enabledMusic = !!value;
      if (!value) stopVoices('music');
      sync();
      suspendIfMuted();
    },
    setMusicVolume(value) {
      musicVolume = clamp(value);
      if (!disposed) sync();
    },
    setSfxEnabled(value) {
      if (disposed) return;
      enabledSfx = !!value;
      if (!value) stopVoices('sfx');
      sync();
      suspendIfMuted();
    },
    setSfxVolume(value) {
      sfxVolume = clamp(value);
      if (!disposed) sync();
    },
    play(event, digit = 0) {
      if (!active() || !enabledSfx || !context) return;
      const at = context.currentTime + 0.008;
      const pitch = [62, 57, 59, 62, 64, 66, 69, 71, 74, 76][digit] ?? 62;
      const phrases: Record<AudioEvent, number[]> = {
        tap: [pitch],
        note: [pitch + 12],
        undo: [62, 57],
        card: [57, 64],
        roll: [55, 62, 59, 64],
        success: [62, 69, 74],
        error: [50, 49],
        win: [62, 66, 69, 71, 74, 81],
      };
      const notes = phrases[event];
      if (!notes) return;
      const length =
        event === 'win'
          ? 0.94
          : event === 'note'
            ? 0.13
            : event === 'tap'
              ? 0.29
              : 0.34;
      notes.forEach((note, i) => {
        const time = at + i * (event === 'win' ? 0.13 : 0.07);
        tone(
          note,
          time,
          length,
          (event === 'note' ? 0.066 : 0.14) / Math.sqrt(notes.length),
          'sfx',
          'sine',
          0.008,
        );
        tone(note + 19, time, length * 0.55, 0.012, 'sfx', 'sine', 0.003);
      });
    },
    pause,
    resume,
    suspend: pause,
    dispose() {
      if (disposed) return;
      disposed = true;
      clearTimer();
      if (typeof document !== 'undefined')
        document.removeEventListener('visibilitychange', visibilityChange);
      for (const voice of voices) {
        try {
          voice.osc.onended = null;
          voice.osc.stop();
          voice.osc.disconnect();
          voice.gain.disconnect();
        } catch {
          /* Already gone. */
        }
      }
      voices.clear();
      try {
        musicBus?.disconnect();
        sfxBus?.disconnect();
      } catch {
        /* Already gone. */
      }
      if (context) void context.close().catch(() => {});
      context = null;
      musicBus = null;
      sfxBus = null;
    },
  };
}
