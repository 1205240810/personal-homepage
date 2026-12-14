/**
 * 云上回声 — a small 6/8 score in D. The three keepsakes each play one
 * fragment of the closing phrase. Passing through a door changes the player
 * and the rhythm of the broken chords without restarting the underlying bar.
 */
type Room = 'hub' | 'life' | 'undergraduate' | 'graduate' | 'vault';
type Voice = 'strings' | 'felt' | 'harp' | 'glass' | 'wood';

// Bass, then an open three-note voicing. Let common tones ring over barlines.
const changes = [
  [38, 57, 62, 66],
  [35, 54, 57, 62],
  [31, 50, 59, 66],
  [33, 52, 57, 62],
  [40, 55, 62, 66],
  [42, 57, 62, 69],
  [31, 55, 59, 64],
  [33, 52, 59, 61],
  [35, 54, 62, 69],
  [42, 52, 57, 61],
  [31, 55, 62, 66],
  [38, 54, 57, 64],
  [40, 55, 59, 62],
  [31, 54, 59, 62],
  [33, 52, 59, 62],
  [38, 54, 59, 64],
];
// Sparse top line in pairs of eighth-note offsets and MIDI notes.
const air: [number, number][][] = [
  [
    [0, 69],
    [3, 74],
    [5, 76],
  ],
  [
    [2, 73],
    [4, 71],
  ],
  [
    [1, 69],
    [3, 66],
  ],
  [],
  [
    [1, 64],
    [2, 66],
    [4, 67],
  ],
  [
    [0, 69],
    [5, 62],
  ],
  [
    [0, 71],
    [3, 69],
  ],
  [[1, 64]],
  [
    [0, 66],
    [2, 69],
    [3, 74],
  ],
  [
    [2, 73],
    [4, 69],
  ],
  [
    [0, 71],
    [3, 74],
  ],
  [
    [1, 69],
    [4, 66],
  ],
  [
    [0, 67],
    [3, 66],
    [4, 64],
  ],
  [[2, 62]],
  [
    [0, 64],
    [2, 69],
    [4, 71],
  ],
  [[0, 62]],
];
const keepsakes = {
  life: [69, 74, 76],
  undergraduate: [78, 76, 71],
  graduate: [66, 69, 74],
};
// Relative to each bar's voicing. A rest changes the silhouette of each room.
const rooms: Record<
  Room,
  { voice: Voice; pattern: number[]; entrance: number[] }
> = {
  hub: { voice: 'felt', pattern: [0, 1, 2, 0, 3, 0], entrance: [62, 69] },
  life: { voice: 'harp', pattern: [0, 1, 3, 2, 0, 3], entrance: [69, 76] },
  undergraduate: {
    voice: 'felt',
    pattern: [0, 0, 2, 1, 0, 3],
    entrance: [66, 62],
  },
  graduate: { voice: 'wood', pattern: [1, 0, 2, 3, 0, 2], entrance: [54, 69] },
  vault: { voice: 'glass', pattern: [0, 1, 0, 0, 2, 0], entrance: [71, 66] },
};
const eighth = 0.46;
const envelopes: Record<
  Voice,
  [attack: number, tail: number, harmonics: number[]]
> = {
  strings: [0.92, 5.3, [1, 0.29, 0.13, 0.061, 0.033]],
  felt: [0.021, 2.65, [1, 0.39, 0.18, 0.084, 0.06, 0.023, 0.008]],
  glass: [0.015, 2.25, [1, 0.14, 0.017, 0.085, 0.03, 0.01]],
  harp: [0.012, 2.05, [1, 0.29, 0.26, 0.072, 0.046, 0.065]],
  wood: [0.007, 0.72, [1, 0.065, 0.015, 0.29, 0.02, 0.021, 0.013]],
};

// A shared stereo room with a dark, diffuse tail and an initial clear attack.
function reflections(ctx: AudioContext) {
  const space = ctx.createConvolver();
  const impulse = ctx.createBuffer(
    2,
    Math.ceil(ctx.sampleRate * 2.45),
    ctx.sampleRate,
  );
  let seed = 113;
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let previous = 0;
    for (let i = Math.floor(0.026 * ctx.sampleRate); i < data.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      previous = previous * 0.79 + (seed / 2147483648 - 1) * 0.21;
      data[i] = previous * (1 - i / data.length) ** 3.5;
    }
  }
  space.buffer = impulse;
  return space;
}

export function createCourtyardScore() {
  const browser: Window & { webkitAudioContext?: typeof AudioContext } = window;
  const Constructor = window.AudioContext ?? browser.webkitAudioContext;
  if (!Constructor) throw new Error('此浏览器不支持 Web Audio。');
  const ctx = new Constructor();
  const bus = ctx.createGain(),
    wet = ctx.createGain(),
    master = ctx.createGain();
  const room = reflections(ctx);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 9;
  limiter.ratio.value = 4;
  limiter.attack.value = 0.005;
  limiter.release.value = 0.24;
  master.gain.value = 0;
  wet.gain.value = 0.38;
  bus.connect(room).connect(wet).connect(limiter);
  bus.connect(limiter).connect(master).connect(ctx.destination);

  const waves = new Map<Voice, PeriodicWave>();
  for (const [name, [, , overtones]] of Object.entries(envelopes)) {
    waves.set(
      name as Voice,
      ctx.createPeriodicWave(
        new Float32Array(overtones.length + 1),
        new Float32Array([0, ...overtones]),
      ),
    );
  }
  const playing = new Set<OscillatorNode>();
  let scene: Room = 'hub',
    volume = 0.35,
    reading = false,
    wanted = false,
    disposed = false;
  let clock: number | undefined,
    pauseTimer: number | undefined,
    step = 0,
    next = 0;
  let lastCue = -Infinity,
    lastDoor = -Infinity,
    finaleUntil = 0;

  function tone(
    voice: Voice,
    key: number,
    time: number,
    level: number,
    pan = 0,
  ) {
    if (playing.size >= 32) return;
    const [attack, tail] = envelopes[voice];
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(level, time + attack);
    // The string section sustains through the next change, the mallets decay immediately.
    if (voice === 'strings')
      amp.gain.linearRampToValueAtTime(level * 0.85, time + 2.4);
    amp.gain.exponentialRampToValueAtTime(0.00002, time + tail);
    const stereo = ctx.createStereoPanner?.();
    if (stereo) {
      stereo.pan.value = pan;
      amp.connect(stereo).connect(bus);
    } else amp.connect(bus);
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(waves.get(voice)!);
    osc.frequency.value = 440 * 2 ** ((key - 69) / 12);
    if (voice === 'strings') {
      osc.detune.setValueAtTime(-4, time);
      osc.detune.linearRampToValueAtTime(3, time + tail);
    }
    playing.add(osc);
    osc.onended = () => {
      playing.delete(osc);
      osc.disconnect();
      amp.disconnect();
      stereo?.disconnect();
    };
    osc.connect(amp);
    osc.start(time);
    osc.stop(time + tail + 0.01);
  }

  function schedule(index: number, time: number) {
    const bar = Math.floor(index / 6) % changes.length,
      beat = index % 6;
    const chord = changes[bar],
      { voice, pattern } = rooms[scene];
    const quiet = scene === 'vault';
    if (!beat) {
      tone('strings', chord[0], time, 0.147);
      for (let i = 1; i < 4; i++)
        tone('strings', chord[i], time + 0.047 * i, 0.067, (i - 2) * 0.48);
    }
    if (time < finaleUntil) return;
    const key = pattern[beat];
    if (key && (bar % 4 !== 3 || beat < 3)) {
      const lifted = index % 192 >= 96 && beat === 4;
      tone(
        voice,
        chord[key] + (lifted ? 12 : 0),
        time + 0.014,
        quiet ? 0.075 : 0.118,
        beat % 2 ? -0.31 : 0.32,
      );
    }
    // Leave space at the end of each phrase. The second pass answers in a
    // different register, rather than repeating the same music every 44s.
    const note = air[bar].find(([offset]) => offset === beat);
    if (note && (!quiet || beat < 3)) {
      const answer = index % 192 >= 96;
      tone(
        scene === 'life' || answer ? 'glass' : 'felt',
        note[1] - (answer && bar % 4 === 1 ? 12 : 0),
        time + 0.023,
        quiet ? 0.092 : 0.183,
        0.13,
      );
    }
  }

  function pump() {
    const now = ctx.currentTime;
    // Skip elapsed ticks after a stalled tab, never replay a burst of notes.
    if (next < now) {
      const missed = Math.ceil((now - next) / eighth);
      next += missed * eighth;
      step += missed;
    }
    while (next < now + 0.32) {
      schedule(step++, next);
      next += eighth;
    }
  }
  function mix() {
    if (!disposed)
      master.gain.setTargetAtTime(
        wanted ? volume * (reading ? 0.34 : 1) : 0,
        ctx.currentTime,
        wanted ? 0.1 : 0.017,
      );
  }
  function phrase(keys: number[], gap: number, voice: Voice, level: number) {
    const now = ctx.currentTime;
    keys.forEach((key, i) =>
      tone(voice, key, now + 0.014 + gap * i, level, ((i % 3) - 1) * 0.24),
    );
  }

  return {
    setScene(id: string) {
      if (
        !Object.prototype.hasOwnProperty.call(rooms, id) ||
        scene === id ||
        disposed
      )
        return;
      scene = id as Room;
      if (!wanted || ctx.currentTime - lastDoor < 0.6) return;
      lastDoor = ctx.currentTime;
      phrase(rooms[scene].entrance, 0.21, rooms[scene].voice, 0.152);
    },
    cue(kind: 'found' | 'awaken' | 'open') {
      if (!wanted || disposed) return;
      const now = ctx.currentTime;
      if (now < finaleUntil || (kind === 'open' && now - lastCue < 0.38))
        return;
      lastCue = now;
      if (kind === 'awaken') {
        finaleUntil = now + 4.9;
        phrase(
          [
            ...keepsakes.life,
            ...keepsakes.undergraduate,
            ...keepsakes.graduate,
          ],
          0.345,
          'glass',
          0.215,
        );
        tone('strings', 38, now + 2.2, 0.16);
        tone('felt', 62, now + 2.77, 0.2);
        tone('harp', 81, now + 3.1, 0.128);
      } else if (kind === 'found' && scene !== 'hub' && scene !== 'vault') {
        phrase(keepsakes[scene], 0.23, 'glass', 0.23);
      } else {
        phrase([57, 64], 0.082, 'wood', 0.112);
      }
    },
    setVolume(value: number) {
      if (!Number.isFinite(value)) return;
      volume = Math.max(0, Math.min(1, value));
      mix();
    },
    setReading(value: boolean) {
      reading = value;
      mix();
    },
    suspend() {
      if (disposed || !wanted) return;
      wanted = false;
      window.clearInterval(clock);
      clock = undefined;
      mix();
      pauseTimer = window.setTimeout(() => {
        if (!wanted && !disposed) void ctx.suspend().catch(() => {});
      }, 95);
    },
    async resume() {
      if (disposed) return;
      window.clearTimeout(pauseTimer);
      wanted = true;
      await ctx.resume();
      if (!wanted || disposed || clock !== undefined) return;
      mix();
      if (!step) next = ctx.currentTime + 0.04;
      pump();
      clock = window.setInterval(pump, 120);
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      wanted = false;
      window.clearInterval(clock);
      window.clearTimeout(pauseTimer);
      for (const osc of playing) {
        osc.onended = null;
        osc.stop();
        osc.disconnect();
      }
      playing.clear();
      master.disconnect();
      room.disconnect();
      void ctx.close().catch(() => {});
    },
  };
}
