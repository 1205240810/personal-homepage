/** 《落日航线》. 32 bars in AABA form. Every bar carries a bass root,
 * a piano voicing, and offbeat melody notes in swung eighths. */
type Bar = readonly [
  root: number,
  voicing: number[],
  ...lead: Array<[step: number, midi: number, length: number]>,
];
const verse: Bar[] = [
  [38, [53, 60, 64, 69], [1, 69, 2], [3, 72, 3], [6, 76, 2]],
  [43, [53, 59, 64, 69], [0, 74, 4], [5, 69, 1], [6, 67, 3]],
  [36, [52, 59, 62, 67], [1, 64, 2], [3, 67, 2], [5, 71, 4]],
  [33, [55, 61, 64, 70], [2, 70, 1], [3, 69, 4]],
  [38, [53, 60, 64, 69], [0, 65, 3], [4, 69, 2], [6, 72, 2]],
  [43, [53, 59, 62, 69], [0, 74, 2], [3, 71, 3], [6, 67, 2]],
  [36, [52, 57, 62, 67], [0, 64, 5]],
  [33, [55, 61, 64, 69], [3, 61, 2], [5, 64, 2], [7, 67, 1]],
];
const bridge: Bar[] = [
  [43, [53, 58, 62, 69], [0, 70, 4], [4, 69, 2], [6, 67, 3]],
  [36, [52, 58, 62, 67], [1, 64, 2], [3, 67, 4]],
  [41, [52, 57, 60, 67], [0, 69, 3], [3, 72, 1], [4, 76, 4]],
  [41, [51, 56, 60, 63], [0, 75, 3], [3, 72, 2], [6, 68, 2]],
  [40, [50, 55, 59, 66], [1, 67, 3], [4, 66, 3]],
  [33, [49, 55, 59, 64], [0, 64, 3], [3, 67, 2], [6, 73, 3]],
  [38, [53, 57, 60, 64], [1, 72, 2], [3, 69, 3], [6, 65, 2]],
  [43, [53, 59, 64, 69], [0, 64, 6]],
];
const score: Bar[] = [
  ...verse,
  ...verse.slice(0, 4),
  [38, [53, 57, 60, 64], [1, 65, 2], [3, 69, 2], [5, 72, 4]],
  [43, [53, 59, 64, 69], [1, 76, 2], [3, 74, 4]],
  [36, [52, 59, 62, 67], [1, 71, 2], [3, 67, 5]],
  [36, [52, 57, 62, 67], [5, 64, 2], [7, 67, 1]],
  ...bridge,
  ...verse.slice(0, 6),
  [36, [52, 59, 62, 67], [0, 64, 3], [3, 62, 2], [5, 60, 7]],
  [33, [55, 61, 64, 70]],
];

export class HoldemLoungeMusic {
  private context: AudioContext;
  private master: GainNode;
  private noise: AudioBuffer;
  private piano: StereoPannerNode;
  private melody: StereoPannerNode;
  private sources = new Set<AudioScheduledSourceNode>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private tick = 0;
  private nextTime = 0;
  private generation = 0;
  private closed = false;

  constructor() {
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.22;
    const softener = this.context.createBiquadFilter();
    softener.type = 'lowpass';
    softener.frequency.value = 4000;
    this.master.connect(softener);
    softener.connect(this.context.destination);
    this.piano = this.context.createStereoPanner();
    this.piano.pan.value = -0.24;
    this.piano.connect(this.master);
    this.melody = this.context.createStereoPanner();
    this.melody.pan.value = 0.21;
    this.melody.connect(this.master);
    this.noise = this.context.createBuffer(
      1,
      this.context.sampleRate,
      this.context.sampleRate,
    );
    const noise = this.noise.getChannelData(0);
    // A deterministic noise texture keeps this composition reproducible.
    let seed = 1948;
    for (let i = 0; i < noise.length; i++) {
      seed = (seed * 16807) % 2147483647;
      noise[i] = ((seed / 2147483647) * 2 - 1) * 0.55;
    }
  }

  setVolume(volume: number) {
    if (this.closed) return;
    this.master.gain.setTargetAtTime(
      Math.min(0.6, Math.max(0, volume)),
      this.context.currentTime,
      0.06,
    );
  }

  /** Unlock in the music-setting click while the modal has paused the table. */
  async unlock() {
    if (this.closed) return;
    const generation = this.generation;
    await this.context.resume();
    if (!this.closed && generation === this.generation && !this.timer)
      await this.context.suspend();
  }

  async play() {
    if (this.closed || this.timer) return;
    const generation = ++this.generation;
    await this.context.resume();
    if (this.closed || generation !== this.generation) return;
    this.nextTime = this.context.currentTime + 0.07;
    this.schedule();
    this.timer = setInterval(() => this.schedule(), 250);
  }

  pause() {
    this.generation++;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        /* already ended */
      }
    }
    this.sources.clear();
    if (!this.closed) void this.context.suspend().catch(() => {});
  }

  close() {
    if (this.closed) return;
    this.pause();
    this.closed = true;
    void this.context.close().catch(() => {});
  }

  private keep(source: AudioScheduledSourceNode) {
    this.sources.add(source);
    source.onended = () => this.sources.delete(source);
  }

  private note(
    midi: number,
    time: number,
    duration: number,
    strength: number,
    part: 'bass' | 'keys' | 'lead' = 'keys',
  ) {
    const bass = part === 'bass';
    const envelope = this.context.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(
      strength,
      time + (bass ? 0.02 : 0.012),
    );
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    envelope.connect(
      bass ? this.master : part === 'lead' ? this.melody : this.piano,
    );
    const fundamental = 440 * 2 ** ((midi - 69) / 12);
    for (const [multiple, level] of bass
      ? [
          [1, 1],
          [2, 0.11],
        ]
      : [
          [1, 1],
          [2, part === 'lead' ? 0.045 : 0.24],
          [3, 0.055],
        ]) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = fundamental * multiple;
      gain.gain.value = level;
      oscillator.connect(gain);
      gain.connect(envelope);
      this.keep(oscillator);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.03);
    }
  }

  private brush(time: number, accent: boolean) {
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = this.noise;
    filter.type = 'highpass';
    filter.frequency.value = accent ? 1600 : 4200;
    gain.gain.setValueAtTime(accent ? 0.04 : 0.011, time);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      time + (accent ? 0.2 : 0.075),
    );
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    this.keep(source);
    source.start(time, (this.tick % 7) * 0.08);
    source.stop(time + 0.22);
  }

  private schedule() {
    if (this.closed) return;
    const eighth = 60 / 78 / 2;
    const now = this.context.currentTime;
    if (this.nextTime < now - 0.1) this.nextTime = now + 0.045;
    while (this.nextTime < now + 0.8) {
      const bar = Math.floor(this.tick / 8) % score.length;
      const [root, voicing, ...lead] = score[bar];
      const beat = this.tick % 8;
      const time = this.nextTime + (beat % 2 ? eighth * 0.19 : 0);
      const pickup = bar % 4 === 3;
      if (beat === (pickup ? 1 : 0) || beat === (bar % 2 ? 5 : 3)) {
        voicing.forEach((pitch, i) =>
          this.note(
            pitch,
            time + i * 0.013,
            beat < 2 ? 1.75 : 1.16,
            beat < 2 ? 0.046 : 0.034,
          ),
        );
      }
      if (beat === 0 || beat === 4)
        this.note(root + (beat === 4 ? 7 : 0), time, 1.02, 0.16, 'bass');
      if (beat === 7 && pickup)
        this.note(
          score[(bar + 1) % score.length][0] - 1,
          time,
          0.31,
          0.075,
          'bass',
        );
      for (const [step, pitch, length] of lead) {
        if (beat === step)
          this.note(pitch, time + 0.012, length * eighth * 1.23, 0.065, 'lead');
      }
      if (beat % 2 === 0 || beat === 3 || beat === 7)
        this.brush(time, beat === 2 || beat === 6);
      this.tick = (this.tick + 1) % (score.length * 8);
      this.nextTime += eighth;
    }
  }
}

export type TableCue =
  | 'deal'
  | 'pass'
  | 'chip'
  | 'raise'
  | 'won'
  | 'turn'
  | 'end';
/** Short, separate table sounds. No private card influences pitch or timing. */
export function tableCue(ctx: AudioContext, kind: TableCue) {
  const tap = (
    delay: number,
    hz: number,
    duration: number,
    level: number,
    ratio = 1,
  ) => {
    const sound = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + 0.008 + delay;
    sound.frequency.setValueAtTime(hz, t);
    sound.frequency.exponentialRampToValueAtTime(hz * ratio, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    sound.connect(gain).connect(ctx.destination);
    sound.start(t);
    sound.stop(t + duration + 0.01);
  };
  if (kind === 'deal' || kind === 'pass') {
    const n = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 0.115),
      ctx.sampleRate,
    );
    const texture = n.getChannelData(0);
    let seed = 863;
    for (let i = 0; i < texture.length; i++) {
      seed = (seed * 16807) % 2147483647;
      texture[i] = (seed / 2147483647) * 2 - 1;
    }
    for (const delay of kind === 'deal' ? [0, 0.095, 0.19] : [0]) {
      const card = ctx.createBufferSource();
      card.buffer = n;
      const env = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const t = ctx.currentTime + 0.008 + delay;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3200, t);
      filter.frequency.exponentialRampToValueAtTime(700, t + 0.09);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.075, t + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.105);
      card.connect(filter).connect(env).connect(ctx.destination);
      card.start(t);
      tap(delay + 0.045, 272, 0.067, 0.025, 0.58);
    }
  } else if (kind === 'raise' || kind === 'chip') {
    for (const delay of kind === 'raise' ? [0, 0.046, 0.083] : [0]) {
      tap(delay, 1380, 0.059, 0.036, 0.87);
      tap(delay + 0.009, 2200, 0.044, 0.016, 0.94);
      tap(delay + 0.01, 492, 0.076, 0.03, 0.75);
    }
  } else if (kind === 'turn') {
    tap(0, 196, 0.082, 0.055, 0.68);
    tap(0.098, 215, 0.087, 0.05, 0.72);
  } else if (kind === 'won') {
    [392, 493.88, 587.33, 739.99].forEach((hz, i) =>
      tap(i * 0.092, hz, 0.58, 0.044),
    );
  } else tap(0, 293.66, 0.4, 0.041, 0.75);
}
