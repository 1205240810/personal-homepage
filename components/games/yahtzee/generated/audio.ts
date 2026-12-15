// Synced from standalone/yahtzee/src by scripts/sync-standalone-games.mjs. Edit the standalone source.
/** Original, self-contained Web Audio score. No fetched files, samples or shared contexts. */
export type AudioTheme = 'sudoku' | 'yahtzee' | 'stud';
export type AudioEvent =
  | 'tap'
  | 'success'
  | 'error'
  | 'roll'
  | 'card'
  | 'win'
  | 'release'
  | 'bonus'
  | 'finish';
export interface GameAudio {
  /** Call only from a click/key gesture. False means audio is unavailable/blocked. */
  start(): Promise<boolean>;
  setMusicEnabled(enabled: boolean): void;
  setMusicVolume(volume: number): void;
  setSfxEnabled(enabled: boolean): void;
  setSfxVolume(volume: number): void;
  play(event: AudioEvent, value?: number): void;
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
/** Composed 4/4 bars; MIDI notes are inspectable, with deliberate breathing room. */
export const AUDIO_SCORES: Record<AudioTheme, Score> = {
  sudoku: {
    bpm: 76,
    chords: [
      [60, 64, 67],
      [57, 60, 64],
      [53, 57, 60],
      [55, 59, 62],
      [60, 64, 67],
      [57, 60, 64],
      [53, 57, 60],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
      [60, 64, 67],
      [55, 59, 62],
      [53, 57, 60],
      [55, 59, 62],
      [60, 64, 67],
      [60, 64, 67],
    ],
    bass: [36, 33, 41, 43, 36, 33, 41, 43, 33, 41, 36, 43, 41, 43, 36, 36],
    melody: [
      [64, R, 67, 69],
      [67, 64, R, 60],
      [65, R, 64, 60],
      [62, R, 59, R],
      [64, 67, R, 72],
      [71, 69, 64, R],
      [65, 64, 60, R],
      [62, 67, R, R],
      [69, R, 67, 64],
      [65, 69, R, 67],
      [64, R, 62, 60],
      [62, 59, R, 67],
      [65, R, 64, 60],
      [62, 64, 67, R],
      [64, R, 60, R],
      [67, R, R, R],
    ],
  },
  // 八段风 · eight four-bar coastal scenes, backbeat comping and brushed accents.
  yahtzee: {
    bpm: 104,
    chords: [
      [54, 57, 61, 64],
      [54, 57, 59, 62],
      [52, 55, 59, 62],
      [52, 55, 59, 61],
      [54, 57, 62, 64],
      [54, 57, 59, 62],
      [52, 55, 59, 62],
      [52, 55, 58, 61],
      [54, 59, 62, 66],
      [54, 58, 61, 64],
      [54, 57, 59, 62],
      [52, 55, 58, 62],
      [52, 55, 59, 62],
      [52, 55, 59, 61],
      [54, 57, 61, 64],
      [55, 57, 60, 64],
      [55, 59, 62, 66],
      [55, 59, 62, 64],
      [54, 57, 61, 64],
      [54, 57, 60, 63],
      [52, 55, 59, 62],
      [52, 55, 59, 61],
      [54, 57, 62, 64],
      [54, 57, 60, 62],
      [55, 59, 62, 66],
      [55, 58, 62, 64],
      [54, 57, 62, 66],
      [54, 57, 59, 62],
      [52, 55, 59, 62],
      [52, 55, 59, 61],
      [54, 57, 61, 64],
      [54, 57, 59, 62],
    ],
    bass: [
      38, 35, 40, 33, 38, 35, 40, 33, 35, 42, 35, 34, 40, 33, 38, 38, 43, 43,
      42, 39, 40, 33, 38, 38, 43, 43, 42, 35, 40, 33, 38, 38,
    ],
    melody: [
      [R, 66, 69, 73],
      [71, R, 66, 62],
      [64, 67, R, 71],
      [69, R, 64, R],
      [66, 69, R, 74],
      [71, R, 69, 66],
      [67, 64, 62, R],
      [61, 64, R, 58],
      [59, R, 66, 71],
      [70, 68, 66, R],
      [62, 66, 69, 71],
      [70, R, 67, 64],
      [64, 67, 71, 74],
      [73, R, 69, 67],
      [66, R, 64, 62],
      [60, 64, 67, 69],
      [71, 74, R, 78],
      [76, R, 74, 71],
      [73, 69, R, 66],
      [63, 66, 69, R],
      [67, 71, 74, R],
      [76, 73, R, 69],
      [74, R, 69, 66],
      [64, 66, 67, R],
      [71, 67, 62, 66],
      [67, R, 64, 62],
      [66, 69, 74, R],
      [71, 69, 66, R],
      [64, R, 67, 71],
      [69, 67, 64, 61],
      [62, R, 66, 69],
      [62, R, R, R],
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
        at + Math.min(0.11, duration * 0.2),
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
      const bar = Math.floor(beat / 4) % score.melody.length,
        position = beat % 4;
      const bass = score.bass[bar];
      const keys = score.chords[bar];
      // Syncopated, slightly swung comping under a plucked melody.
      const delay = position % 2 === 0 ? 0 : seconds * 0.075;
      const start = nextBeat + delay;
      if (position === 0 || position === 2)
        tone(
          bass + (position === 2 && bar % 4 !== 3 ? 7 : 0),
          start,
          seconds * 1.67,
          0.105,
          'music',
        );
      if (position === 1 || position === 3) {
        keys.forEach((n, i) =>
          tone(
            n,
            start + 0.01 * i,
            seconds * (position === 1 ? 1.22 : 0.79),
            0.032,
            'music',
            'triangle',
          ),
        );
        tone(86, start, 0.078, 0.014, 'music', 'triangle');
        tone(88.32, start + 0.025, 0.065, 0.009, 'music');
      }
      if (position === 0 && bar % 2 === 0)
        tone(
          keys[1],
          start + seconds * 0.63,
          seconds * 0.72,
          0.027,
          'music',
          'triangle',
        );
      const note = score.melody[bar][position];
      if (note !== null) {
        tone(note, start, seconds * 1.22, 0.095, 'music');
        tone(note + 12, start, seconds * 0.5, 0.017, 'music', 'triangle');
        if (position === 3 && bar % 4 === 2)
          tone(
            note - 12,
            start + seconds * 0.55,
            seconds * 0.6,
            0.036,
            'music',
          );
      }
      nextBeat += seconds;
      beat = (beat + 1) % (score.melody.length * 4);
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
    play(event, value = 2) {
      if (!active() || !enabledSfx || !context) return;
      const at = context.currentTime + 0.008;
      const phrases: Record<AudioEvent, number[]> = {
        tap: [60 + value * 2],
        release: [57, 54],
        bonus: [62, 66, 69, 71, 74],
        finish: [69, 67, 64, 62],
        card: [57, 64],
        roll: [55, 62, 59, 64],
        success: [62, 66, 69],
        error: [55, 53],
        win: [62, 66, 69, 73, 74],
      };
      if (event === 'roll') {
        // Small paired impacts. The rhythm never samples the game's RNG.
        [0, 0.038, 0.091, 0.113, 0.18, 0.226, 0.302].forEach((t, i) => {
          const note = [60, 69, 63, 67, 59, 62, 64][i];
          tone(note, at + t, 0.085, 0.092 - i * 0.006, 'sfx', 'triangle');
          tone(note + 17.72, at + t, 0.044, 0.034, 'sfx');
        });
        return;
      }
      const notes = phrases[event];
      if (!notes) return;
      notes.forEach((note, i) =>
        tone(
          note,
          at + i * 0.085,
          event === 'win' ? 0.55 : 0.22,
          0.14 / Math.sqrt(notes.length),
          'sfx',
        ),
      );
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
