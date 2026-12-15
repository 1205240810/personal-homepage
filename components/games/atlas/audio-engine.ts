import {
  arrange,
  degreePitch,
  type GameCue,
  type Score,
  type Note,
} from '@/lib/games/score';
import { mulberry32 } from '@/lib/games/kit';

type Voice = Exclude<Note['voice'], 'brush' | 'beat'>;
/** Harmonic spectra, attack time and release. Plucked voices bloom briefly
 * and decay, the air layer bridges bar changes. No samples or file requests. */
const voices: Record<Voice, [number[], number, number]> = {
  tines: [[1, 0.14, 0.04, 0.066, 0, 0.02], 0.009, 0.35],
  pluck: [[1, 0.34, 0.15, 0.07, 0.026, 0.007], 0.006, 0.31],
  reed: [[1, 0.06, 0.23, 0.072, 0.05, 0.018], 0.073, 0.63],
  strings: [[1, 0.41, 0.27, 0.104, 0.094, 0.042, 0.035], 0.16, 0.74],
  felt: [[1, 0.24, 0.088, 0.023], 0.014, 0.43],
  glass: [[1, 0.03, 0.008, 0.175, 0, 0.04], 0.019, 0.49],
  marimba: [[1, 0.024, 0.021, 0.13, 0, 0.03, 0.016], 0.003, 0.25],
  chip: [[1, 0, 0.21, 0, 0.062, 0, 0.028], 0.008, 0.36],
  bass: [[1, 0.235, 0.064], 0.034, 0.55],
  haze: [[1, 0.13, 0.08, 0.012], 0.42, 0.82],
};
const texture: Record<Score['touch'], [number, number, Voice, number]> = {
  wood: [840, 0.045, 'marimba', 0.4],
  slate: [2120, 0.044, 'glass', 0.36],
  wire: [3550, 0.063, 'chip', 0.12],
  paper: [1730, 0.13, 'felt', 0.33],
  felt: [3600, 0.094, 'tines', 0.35],
  glass: [4600, 0.04, 'glass', 0.09],
  sand: [1450, 0.115, 'reed', 0.22],
  key: [1940, 0.033, 'pluck', 0.33],
};
const gestures: Record<GameCue, number[]> = {
  select: [4],
  place: [0],
  turn: [2, 4],
  move: [2],
  erase: [3, 0],
  connect: [0, 4, 7],
  flip: [4, 2],
  flag: [7],
  open: [0, 2],
  deal: [2],
  chip: [9, 7],
  lift: [4, 6],
  block: [-3, -7],
  capture: [7, 4, 0],
  pass: [4, 1],
  undo: [4, 2, 0],
  hint: [4, 7, 8],
  win: [0, 2, 4, 7, 9, 11, 14],
  lose: [4, 2, 0, -3],
  rewind: [11, 9, 7, 4, 2, 0],
  reset: [0, 7],
  ready: [2, 4, 7],
  tick: [4],
};
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** One rack for the active table. Sparse scheduled notes instead of per-frame
 * audio updates. All nodes belong to this context and die on route change. */
export class SoundRack {
  private waves = new Map<Voice, PeriodicWave>();
  private notes = new Set<AudioScheduledSourceNode>();
  private noise: AudioBuffer;
  private echo: GainNode;
  private music: GainNode;
  private effects: GainNode;
  private left: GainNode;
  private right: GainNode;
  private timer: ReturnType<typeof setInterval> | null = null;
  private tick = 0;
  private next = 0;
  private lastCue = -1;
  private disposed = false;
  private revision = 0;
  private cursor = 0;
  private activeMusic = false;
  private activeFx = false;
  private awake = false;
  private readonly context: AudioContext;
  constructor(private readonly score: Score) {
    const ctx = (this.context = new AudioContext());
    const mix = ctx.createGain();
    mix.gain.value = 0.85;
    mix.connect(ctx.destination);
    const music = (this.music = ctx.createGain());
    const effects = (this.effects = ctx.createGain());
    music.gain.value = effects.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 4850;
    music.connect(filter);
    filter.connect(mix);
    effects.connect(mix);
    // Keep the stereo field narrow enough for pencil-sized phone speakers.
    const side = (pan: number) => {
      const bus = ctx.createGain();
      if (typeof ctx.createStereoPanner !== 'function') {
        bus.connect(music);
        return bus;
      }
      const node = ctx.createStereoPanner();
      node.pan.value = pan;
      bus.connect(node);
      node.connect(music);
      return bus;
    };
    this.left = side(-0.26);
    this.right = side(0.23);
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.18;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 45 / score.bpm;
    const damp = ctx.createBiquadFilter();
    damp.frequency.value = 2930;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.235;
    this.echo.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(this.left);
    const random = mulberry32(2106);
    this.noise = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * 0.4),
      ctx.sampleRate,
    );
    const channel = this.noise.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = random() * 2 - 1;
  }
  private voice(voice: Voice) {
    const wave = this.waves.get(voice);
    if (wave) return wave;
    const partials = [0, ...voices[voice][0]];
    const next = this.context.createPeriodicWave(
      new Float32Array(partials.length),
      new Float32Array(partials),
    );
    this.waves.set(voice, next);
    return next;
  }
  private launch(
    source: AudioScheduledSourceNode,
    bus: AudioNode,
    start: number,
    duration: number,
    peak: number,
    attack: number,
    knee: number,
    send = false,
  ) {
    const g = this.context.createGain();
    const end = start + duration;
    attack = Math.min(duration * 0.3, attack);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(
      peak * 0.24,
      start + attack + (duration - attack) * knee,
    );
    g.gain.exponentialRampToValueAtTime(0.00001, end);
    source.connect(g);
    g.connect(bus);
    if (send) g.connect(this.echo);
    if (bus !== this.effects) this.notes.add(source);
    source.onended = () => {
      this.notes.delete(source);
      g.disconnect();
      source.disconnect();
    };
    source.start(start);
    source.stop(end + 0.008);
  }
  private brush(
    time: number,
    length: number,
    level: number,
    hz: number,
    bus: GainNode,
  ) {
    const src = this.context.createBufferSource();
    src.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = 0.7;
    filter.connect(bus);
    this.launch(src, filter, time, length, level, 0.003, 0.37);
  }
  private play(n: Note, start: number) {
    const { pitch, voice, length, pan, level, after } = n;
    const at = start + after;
    if (voice === 'brush') {
      this.brush(at, length, level, 5100, this.right);
      return;
    }
    const osc = this.context.createOscillator();
    if (voice === 'beat') {
      osc.frequency.setValueAtTime(125, at);
      osc.frequency.exponentialRampToValueAtTime(48, at + 0.07);
      this.launch(osc, this.music, at, length, level, 0.003, 0.36);
      return;
    }
    osc.setPeriodicWave(this.voice(voice));
    osc.frequency.value = hz(pitch);
    if (voice === 'haze' || voice === 'strings') {
      osc.detune.setValueAtTime(-4, at);
      osc.detune.linearRampToValueAtTime(3, at + length * 0.6);
    }
    const [, attack, knee] = voices[voice];
    this.launch(
      osc,
      pan < 0 ? this.left : pan > 0 ? this.right : this.music,
      at,
      length,
      level,
      attack,
      knee,
      voice !== 'bass' && voice !== 'haze',
    );
  }
  private schedule = () => {
    if (this.disposed || !this.activeMusic || !this.awake) return;
    const now = this.context.currentTime;
    // A throttled tab must not replay a burst of overdue notes.
    this.next = Math.max(this.next, now + 0.008);
    while (this.next < now + 0.33) {
      for (const note of arrange(this.score, this.tick))
        this.play(note, this.next);
      this.tick = (this.tick + 1) % 256;
      this.next += 30 / this.score.bpm;
    }
  };
  private stop() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    for (const src of this.notes) src.stop(this.context.currentTime + 0.074);
    this.notes.clear();
  }
  async set(music: number, effects: number, visible: boolean) {
    if (this.disposed) return;
    const serial = ++this.revision;
    const ctx = this.context;
    this.activeMusic = music > 0;
    this.activeFx = effects > 0;
    this.awake = visible && (this.activeMusic || this.activeFx);
    this.music.gain.setTargetAtTime(
      visible ? music : 0,
      ctx.currentTime,
      0.022,
    );
    this.effects.gain.setTargetAtTime(
      visible ? effects : 0,
      ctx.currentTime,
      0.012,
    );
    if (!this.activeMusic || !this.awake) this.stop();
    if (!this.awake) {
      await ctx.suspend();
      return;
    }
    if (ctx.state !== 'running') await ctx.resume();
    if (
      this.disposed ||
      this.revision !== serial ||
      !this.activeMusic ||
      this.timer !== null
    )
      return;
    this.next = ctx.currentTime + 0.045;
    this.schedule();
    this.timer = setInterval(this.schedule, 90);
  }
  cue(kind: GameCue, index?: number) {
    if (!this.activeFx || this.disposed || !this.awake) return;
    const ctx = this.context,
      now = ctx.currentTime;
    const result = kind === 'win' || kind === 'lose';
    if (!result && kind !== 'connect' && now - this.lastCue < 0.046) return;
    this.lastCue = now;
    const [freq, duration, voice, strength] = texture[this.score.touch];
    const light = kind === 'tick' || kind === 'move' || kind === 'select';
    const time = now + 0.005;
    const tap = (index ?? this.cursor++) % 5;
    if (!result) {
      this.brush(
        time,
        duration,
        light ? strength * 0.45 : strength,
        freq * (1 + tap * 0.043),
        this.effects,
      );
    }
    const sound = gestures[kind];
    const speed = result ? 0.119 : kind === 'rewind' ? 0.047 : 0.073;
    sound.forEach((d, i) => {
      const at = time + i * speed;
      const osc = ctx.createOscillator();
      const key = d + (light ? [0, 2, 4, 2, 0][tap] : 0);
      osc.setPeriodicWave(this.voice(result ? 'tines' : voice));
      const start = hz(degreePitch(this.score, key));
      osc.frequency.setValueAtTime(start, at);
      if (kind === 'flip' || kind === 'lift' || kind === 'block')
        osc.frequency.exponentialRampToValueAtTime(
          start * (kind === 'lift' ? 1.25 : 0.67),
          at + 0.08,
        );
      this.launch(
        osc,
        this.effects,
        at,
        result ? 0.91 : light ? 0.122 : sound.length > 1 ? 0.34 : 0.23,
        light ? 0.094 : 0.162,
        0.005,
        0.36,
      );
    });
  }
  close() {
    if (this.disposed) return;
    this.disposed = true;
    this.revision++;
    this.stop();
    void this.context.close().catch(() => {});
  }
}
