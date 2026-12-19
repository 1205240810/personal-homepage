import { parseClips, replyNotes, root, secret } from './notes';

let bank: Promise<Uint8Array[]> | undefined;
export function prepareSound() {
  return (bank ??= fetch(root + 'loops.bin')
    .then(async (r) => {
      if (!r.ok) throw new Error('Instrument pack not found');
      return parseClips(await r.arrayBuffer());
    })
    .catch((err) => {
      bank = undefined;
      throw err;
    }));
}
const expand = Float32Array.from({ length: 256 }, (_, i) => {
  const x = (i - 128) / 127;
  return (Math.sign(x) * Math.expm1(Math.abs(x) * Math.log(256))) / 255;
});
type Cue = { time: number; slot: number; reverse: boolean };
export class JamAudio {
  private ctx: AudioContext;
  private out: GainNode;
  private sounds: AudioBuffer[] = [];
  private channels: GainNode[] = [];
  private voices = new Set<AudioBufferSourceNode>();
  private phrase = new Set<AudioBufferSourceNode>();
  private events: Cue[] = [];
  private until = 0;
  private clock = -1;
  private tropical = -1;
  constructor() {
    const API =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!API) throw new Error('AudioContext unavailable');
    const ctx = (this.ctx = new API({ latencyHint: 'interactive' }));
    const bus = ctx.createDynamicsCompressor();
    bus.threshold.value = -7;
    bus.ratio.value = 6;
    bus.knee.value = 5;
    bus.attack.value = 0.003;
    bus.release.value = 0.085;
    this.out = ctx.createGain();
    this.out.gain.value = 0.81;
    this.out.connect(bus);
    bus.connect(ctx.destination);
  }
  async ready() {
    const ctx = this.ctx;
    const waking = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
    const [clips] = await Promise.all([prepareSound(), waking]);
    if (!this.sounds.length)
      this.sounds = clips.map((data) => {
        const track = ctx.createBuffer(1, data.length, 24000);
        const samples = track.getChannelData(0);
        for (let j = 0; j < data.length; j++) samples[j] = expand[data[j]];
        return track;
      });
  }
  private sample(
    i: number,
    when: number,
    gain: number,
    loop = false,
    answer = false,
  ) {
    const ctx = this.ctx;
    const player = ctx.createBufferSource();
    player.buffer = this.sounds[i];
    player.loop = loop;
    const strength = ctx.createGain();
    strength.gain.value = gain;
    player.connect(strength);
    strength.connect(this.out);
    player.onended = () => {
      player.disconnect();
      strength.disconnect();
      this.voices.delete(player);
      this.phrase.delete(player);
    };
    this.voices.add(player);
    if (answer) this.phrase.add(player);
    player.start(when);
    return strength;
  }
  private begin() {
    if (this.clock >= 0) return;
    this.clock = this.ctx.currentTime + 0.026;
    this.channels = Array.from({ length: 4 }, (_, i) =>
      this.sample(i, this.clock, 0, true),
    );
  }
  private interrupt() {
    this.phrase.forEach((n) => n.stop());
    this.events = [];
    this.phrase.clear();
    this.tropical = -1;
    this.until = 0;
  }
  track(i: number, on: boolean) {
    this.interrupt();
    this.begin();
    const now = this.ctx.currentTime,
      gain = this.channels[i].gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(on ? 0.81 : 0, now, 0.006);
    this.sample(4 + i, now + 0.006, 0.95);
  }
  join() {
    this.stop();
    this.begin();
    this.channels.forEach((g) => (g.gain.value = 0.82));
    this.sample(18, this.ctx.currentTime, 0.65);
  }
  sing(seq: string) {
    this.interrupt();
    const now = this.ctx.currentTime + 0.044;
    const t =
      this.clock < 0
        ? now
        : this.clock + Math.max(0, Math.ceil((now - this.clock) * 8)) * 0.125;
    this.sample(18, this.ctx.currentTime, 0.58, false, true);
    if (seq === secret) this.tropical = t;
    this.events = replyNotes(seq).map(({ at, slot, index, reverse }, j) => {
      const when = t + at;
      this.sample(8 + index, when, 0.99, false, true);
      if (seq === secret)
        this.sample(12 + slot, when + 0.01, j % 2 ? 0.64 : 0.91, false, true);
      return { time: when, slot, reverse };
    });
    this.until = this.events[this.events.length - 1].time + 0.278;
  }
  live() {
    const now = this.ctx.currentTime;
    let note: Cue | undefined;
    if (this.until > now)
      note = this.events.find((e) => now >= e.time && now < e.time + 0.242);
    const elapsed = this.clock < 0 ? 0 : Math.max(0, now - this.clock);
    return {
      elapsed,
      singing: now < this.until,
      slot: note?.slot ?? -1,
      reverse: note?.reverse ?? false,
      mouth: note ? Math.min(7, 1 + Math.floor((now - note.time) * 29)) : 0,
      peel: this.tropical < 0 ? 0 : Math.max(0, now - this.tropical),
    };
  }
  stop() {
    this.voices.forEach((n) => n.stop());
    this.voices.clear();
    this.phrase.clear();
    this.channels = [];
    this.clock = -1;
    this.tropical = -1;
    this.events = [];
    this.until = 0;
  }
  dispose() {
    this.stop();
    void this.ctx.close().catch(() => {});
  }
}
