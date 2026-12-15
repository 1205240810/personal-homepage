// Synced from standalone/stud/src by scripts/sync-standalone-games.mjs. Edit the standalone source.
/** Original, self-contained Web Audio score. No fetched files, samples or shared contexts. */
export type AudioTheme = 'sudoku' | 'yahtzee' | 'stud';
export type AudioEvent =
  | 'tap'
  | 'success'
  | 'error'
  | 'roll'
  | 'card'
  | 'win'
  | 'chip'
  | 'check'
  | 'fold';
export interface GameAudio {
  /** Call only from a click/key gesture. False means audio is unavailable/blocked. */
  start(): Promise<boolean>;
  setMusicEnabled(enabled: boolean): void;
  setMusicVolume(volume: number): void;
  setSfxEnabled(enabled: boolean): void;
  setSfxVolume(volume: number): void;
  play(event: AudioEvent): void;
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
/** Original 4/4 bars; MIDI notes are inspectable, with deliberate breathing room. */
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
  // 夜莺小夜曲 · two soft refrains and a chromatic bridge.
  stud: {
    bpm: 72,
    chords: [
      [52, 55, 59, 60],
      [53, 57, 60, 64],
      [53, 57, 59, 62],
      [52, 56, 59, 62],
      [52, 55, 60, 64],
      [52, 55, 58, 61],
      [50, 53, 57, 60],
      [52, 56, 59, 65],
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [52, 55, 59, 60],
      [52, 55, 58, 61],
      [50, 53, 57, 60],
      [50, 53, 55, 59],
      [52, 55, 59, 62],
      [52, 56, 59, 62],
      [52, 55, 59, 60],
      [52, 55, 58, 61],
      [53, 57, 60, 62],
      [53, 56, 59, 62],
      [52, 55, 59, 60],
      [53, 56, 59, 62],
      [52, 57, 59, 60],
      [52, 56, 59, 62],
      [52, 55, 60, 64],
      [52, 55, 59, 62],
      [53, 57, 60, 64],
      [53, 56, 59, 62],
      [53, 57, 60, 62],
      [52, 56, 59, 65],
      [52, 55, 59, 60],
      [52, 57, 59, 60],
    ],
    bass: [
      33, 29, 35, 40, 33, 33, 38, 40, 29, 40, 36, 33, 38, 31, 36, 40, 33, 33,
      38, 32, 33, 35, 33, 40, 33, 31, 29, 40, 38, 40, 33, 33,
    ],
    melody: [
      [64, R, 67, 71],
      [69, 64, R, 60],
      [62, 65, 69, R],
      [68, R, 65, 62],
      [60, 64, 67, R],
      [64, 61, R, 58],
      [57, 62, 65, 69],
      [68, R, 65, R],
      [69, 72, 76, R],
      [74, R, 71, 67],
      [64, 67, R, 71],
      [70, 69, 67, 64],
      [65, R, 62, 60],
      [59, 62, R, 65],
      [64, R, 60, 59],
      [56, R, 59, 62],
      [60, 64, 59, R],
      [61, 64, 67, 70],
      [69, 65, R, 62],
      [59, R, 62, 65],
      [64, 60, 59, 57],
      [56, 59, R, 62],
      [60, R, 64, R],
      [62, 59, R, 56],
      [57, R, 60, 64],
      [67, 71, R, 74],
      [72, 69, 64, R],
      [65, R, 62, 59],
      [57, 62, 65, 69],
      [68, 64, R, 59],
      [60, 59, 57, R],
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
      gain: GainNode | null = null,
      voice: Voice | null = null;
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
      voice = { osc, gain, kind };
      voices.add(voice);
      const playingVoice = voice;
      osc.onended = () => {
        try {
          playingVoice.osc.disconnect();
          playingVoice.gain.disconnect();
        } catch {
          /* Device loss remains silent. */
        } finally {
          voices.delete(playingVoice);
        }
      };
      osc.start(at);
      osc.stop(at + duration + 0.02);
    } catch {
      if (voice) voices.delete(voice);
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
      const chord = score.chords[bar];
      if (position === 0) {
        tone(score.bass[bar], nextBeat, seconds * 3.55, 0.108, 'music');
        tone(
          score.bass[bar] + 12,
          nextBeat + 0.02,
          seconds * 1.1,
          0.017,
          'music',
          'triangle',
        );
        for (const [k, midi] of chord.entries()) {
          tone(
            midi,
            nextBeat + 0.024 * k,
            seconds * 3.75,
            0.023,
            'music',
            'triangle',
          );
        }
      }
      if (position === 2 && bar % 4 !== 3)
        tone(chord[0], nextBeat + 0.03, seconds * 1.6, 0.047, 'music');
      const note = score.melody[bar][position];
      if (note !== null) {
        const time = nextBeat + (position === 1 ? 0.06 : 0.022);
        tone(note, time, seconds * 1.95, 0.09, 'music');
        tone(note + 12.04, time, seconds * 0.75, 0.01, 'music');
        tone(note + 19.01, time, seconds * 0.42, 0.008, 'music');
        if (position === 0 && bar % 4 === 2)
          tone(note + 7, time + seconds * 0.55, seconds * 0.6, 0.012, 'music');
      }
      if (position === 3 && bar % 2)
        tone(
          chord[2] + 12,
          nextBeat + seconds * 0.42,
          seconds * 0.8,
          0.016,
          'music',
        );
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
    play(event) {
      if (!active() || !enabledSfx || !context) return;
      const at = context.currentTime + 0.008;
      const phrases: Record<AudioEvent, number[]> = {
        tap: [64],
        fold: [58, 55, 50],
        chip: [85, 78, 90],
        check: [50, 50],
        card: [67, 57, 64],
        roll: [55, 62, 59, 64],
        success: [60, 64, 67],
        error: [55, 53],
        win: [57, 60, 64, 71, 69],
      };
      const notes = phrases[event];
      if (!notes) return;
      notes.forEach((note, i) =>
        tone(
          note,
          at +
            i * (event === 'chip' ? 0.038 : event === 'card' ? 0.045 : 0.085),
          event === 'win'
            ? 0.58
            : event === 'check'
              ? 0.09
              : event === 'chip'
                ? 0.105
                : event === 'card'
                  ? 0.071
                  : 0.18,
          (event === 'chip' ? 0.089 : 0.135) / Math.sqrt(notes.length),
          'sfx',
          event === 'chip' || event === 'card' ? 'triangle' : 'sine',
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
