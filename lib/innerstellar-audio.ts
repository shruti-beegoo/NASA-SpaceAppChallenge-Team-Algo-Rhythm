/**
 * Innerstellar soundscape engine.
 * Every sound is synthesised live with the Web Audio API, so it works fully offline
 * and needs no audio files or licences.
 */

export type MoonLayer = "wind" | "static" | "radio" | "lofi";
export type MoonMix = Record<MoonLayer, number>;

export const MOON_PRESETS: Record<string, { label: string; mix: MoonMix }> = {
  lofi: { label: "Lo-fi drift", mix: { wind: 0.18, static: 0.3, radio: 0.08, lofi: 0.8 } },
  wind: { label: "Quiet wind", mix: { wind: 0.75, static: 0.08, radio: 0, lofi: 0 } },
  radio: { label: "Deep-space radio", mix: { wind: 0.3, static: 0.45, radio: 0.7, lofi: 0 } },
  hush: { label: "Barely there", mix: { wind: 0.25, static: 0.12, radio: 0.05, lofi: 0.15 } },
};

const LAYER_MAX: MoonMix = { wind: 0.55, static: 0.16, radio: 0.5, lofi: 0.42 };

type AudioCtor = typeof AudioContext;

function noiseBuffer(ctx: AudioContext, seconds: number, kind: "white" | "crackle" = "white") {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  if (kind === "white") {
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  } else {
    for (let i = 0; i < length; i += 1) {
      const pop = Math.random() < 0.00035;
      data[i] = pop ? (Math.random() * 2 - 1) * 0.9 : (Math.random() * 2 - 1) * 0.015;
    }
  }
  return buffer;
}

const NOTE = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
// Fmaj7 → Em7 → Dm7 → Cmaj7, voiced softly around middle C.
const PROGRESSION = [
  [53, 57, 60, 64],
  [52, 55, 59, 62],
  [50, 53, 57, 60],
  [48, 52, 55, 59],
];

export class MoonMixer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private layers = new Map<MoonLayer, GainNode>();
  private levels: MoonMix = { wind: 0, static: 0, radio: 0, lofi: 0 };
  private analyser: AnalyserNode | null = null;
  private scheduler: number | null = null;
  private nextBeat = 0;
  private beatIndex = 0;
  private nextBlip = 0;
  private white: AudioBuffer | null = null;
  private lofiBus: GainNode | null = null;
  private radioBus: GainNode | null = null;
  private sources: AudioScheduledSourceNode[] = [];

  get running() { return Boolean(this.ctx && this.ctx.state === "running"); }

  static supported() {
    return typeof window !== "undefined" && Boolean(window.AudioContext || (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext);
  }

  async start(mix: MoonMix, volume = 0.8) {
    if (this.ctx) { await this.ctx.resume(); return; }
    const Ctor: AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: AudioCtor }).webkitAudioContext;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.white = noiseBuffer(ctx, 3);

    const master = ctx.createGain();
    master.gain.value = 0;
    master.gain.setTargetAtTime(volume, ctx.currentTime, 0.6);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    master.connect(analyser);
    analyser.connect(ctx.destination);
    this.master = master;
    this.analyser = analyser;

    (["wind", "static", "radio", "lofi"] as MoonLayer[]).forEach((layer) => {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(master);
      this.layers.set(layer, gain);
    });

    this.buildWind(ctx);
    this.buildStatic(ctx);
    this.buildRadio(ctx);
    this.buildLofi(ctx);
    this.setMix(mix);

    this.nextBeat = ctx.currentTime + 0.15;
    this.nextBlip = ctx.currentTime + 1.2;
    this.scheduler = window.setInterval(() => this.schedule(), 90);
  }

  private loopNoise(ctx: AudioContext, buffer: AudioBuffer) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = Math.random();
    source.start(0, Math.random() * buffer.duration);
    this.sources.push(source);
    return source;
  }

  private lfo(ctx: AudioContext, frequency: number, depth: number, target: AudioParam) {
    const osc = ctx.createOscillator();
    osc.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.value = depth;
    osc.connect(gain);
    gain.connect(target);
    osc.start();
    this.sources.push(osc);
  }

  private buildWind(ctx: AudioContext) {
    const out = this.layers.get("wind")!;
    [{ f: 420, q: 0.9, rate: 0.07, depth: 260, pan: -0.4 }, { f: 720, q: 1.4, rate: 0.045, depth: 340, pan: 0.45 }].forEach((band) => {
      const src = this.loopNoise(ctx, this.white!);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = band.f;
      filter.Q.value = band.q;
      const amp = ctx.createGain();
      amp.gain.value = 0.6;
      const pan = ctx.createStereoPanner();
      pan.pan.value = band.pan;
      src.connect(filter).connect(amp).connect(pan).connect(out);
      this.lfo(ctx, band.rate, band.depth, filter.frequency);
      this.lfo(ctx, band.rate * 1.7, 0.35, amp.gain);
    });
  }

  private buildStatic(ctx: AudioContext) {
    const out = this.layers.get("static")!;
    const hiss = this.loopNoise(ctx, this.white!);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 3200;
    const hissGain = ctx.createGain();
    hissGain.gain.value = 0.45;
    hiss.connect(hp).connect(hissGain).connect(out);

    const crackle = this.loopNoise(ctx, noiseBuffer(ctx, 5, "crackle"));
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 5200;
    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 2.2;
    crackle.connect(lp).connect(crackleGain).connect(out);
  }

  private buildRadio(ctx: AudioContext) {
    const out = this.layers.get("radio")!;
    // Distant feel: band-limited with a soft echo.
    const bus = ctx.createGain();
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1100;
    band.Q.value = 1.2;
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.42;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.38;
    bus.connect(band);
    band.connect(out);
    band.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(out);
    this.radioBus = bus;

    // A faint, wavering carrier whistle.
    const carrier = ctx.createOscillator();
    carrier.type = "sine";
    carrier.frequency.value = 1180;
    const carrierGain = ctx.createGain();
    carrierGain.gain.value = 0.035;
    carrier.connect(carrierGain).connect(bus);
    carrier.start();
    this.sources.push(carrier);
    this.lfo(ctx, 0.23, 30, carrier.frequency);
    this.lfo(ctx, 0.09, 0.025, carrierGain.gain);
  }

  private buildLofi(ctx: AudioContext) {
    const out = this.layers.get("lofi")!;
    const bus = ctx.createGain();
    const warm = ctx.createBiquadFilter();
    warm.type = "lowpass";
    warm.frequency.value = 1500;
    warm.Q.value = 0.4;
    bus.connect(warm).connect(out);
    this.lfo(ctx, 0.12, 220, warm.frequency);
    this.lofiBus = bus;
  }

  private tone(time: number, frequency: number, duration: number, peak: number, dest: AudioNode, type: OscillatorType = "triangle", detune = 0) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    osc.detune.value = detune;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(peak, time + Math.min(0.35, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(env).connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private noiseHit(time: number, duration: number, peak: number, filterType: BiquadFilterType, frequency: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.white;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    const env = ctx.createGain();
    env.gain.setValueAtTime(peak, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    src.connect(filter).connect(env).connect(dest);
    src.start(time, Math.random() * 2);
    src.stop(time + duration + 0.02);
  }

  private kick(time: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(110, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.32);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.55, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);
    osc.connect(env).connect(dest);
    osc.start(time);
    osc.stop(time + 0.45);
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.lofiBus || !this.radioBus) return;
    const horizon = ctx.currentTime + 0.4;

    // Lo-fi groove: 72 BPM, eighth-note grid with a lazy swing.
    const eighth = 60 / 72 / 2;
    while (this.nextBeat < horizon) {
      const step = this.beatIndex % 32; // 4 bars of 8 eighths
      const swing = step % 2 === 1 ? eighth * 0.18 : 0;
      const t = this.nextBeat + swing;
      if (this.levels.lofi > 0.01) {
        if (step % 8 === 0) {
          const chord = PROGRESSION[Math.floor(step / 8)];
          chord.forEach((note, i) => {
            this.tone(t + i * 0.025, NOTE(note), eighth * 8.2, 0.07, this.lofiBus!, "triangle", -6);
            this.tone(t + i * 0.025, NOTE(note), eighth * 8.2, 0.045, this.lofiBus!, "sine", 7);
          });
          this.tone(t, NOTE(chord[0] - 12), eighth * 7.5, 0.16, this.lofiBus!, "sine");
        }
        if (step % 8 === 0 || step % 8 === 5) this.kick(t, this.layers.get("lofi")!);
        if (step % 8 === 4) this.noiseHit(t, 0.16, 0.12, "bandpass", 1900, this.layers.get("lofi")!);
        if (step % 2 === 1 || step % 8 === 2) this.noiseHit(t, 0.05, 0.035, "highpass", 7200, this.layers.get("lofi")!);
        if (step % 8 === 6 && Math.random() < 0.6) {
          const chord = PROGRESSION[Math.floor(step / 8)];
          this.tone(t, NOTE(chord[Math.floor(Math.random() * 4)] + 12), eighth * 3, 0.05, this.lofiBus!, "sine");
        }
      }
      this.nextBeat += eighth;
      this.beatIndex += 1;
    }

    // Distant radio: short, irregular Morse-like blips.
    if (this.nextBlip < horizon) {
      if (this.levels.radio > 0.01) {
        let t = this.nextBlip;
        const pitch = [760, 880, 990][Math.floor(Math.random() * 3)];
        const count = 3 + Math.floor(Math.random() * 5);
        for (let i = 0; i < count; i += 1) {
          const long = Math.random() < 0.35;
          const length = long ? 0.24 : 0.08;
          this.tone(t, pitch, length, 0.16, this.radioBus, "sine");
          t += length + 0.09;
        }
      }
      this.nextBlip += 2.2 + Math.random() * 3.4;
    }
  }

  setMix(mix: MoonMix) {
    this.levels = { ...mix };
    if (!this.ctx) return;
    (Object.keys(mix) as MoonLayer[]).forEach((layer) => {
      const gain = this.layers.get(layer);
      const value = Math.pow(Math.max(0, Math.min(1, mix[layer])), 1.6) * LAYER_MAX[layer];
      gain?.gain.setTargetAtTime(value, this.ctx!.currentTime, 0.25);
    });
  }

  setVolume(volume: number) {
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.2);
  }

  /** 0–1 loudness, for visuals. */
  level() {
    if (!this.analyser) return 0;
    const data = new Uint8Array(this.analyser.fftSize);
    this.analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i += 1) { const v = (data[i] - 128) / 128; sum += v * v; }
    return Math.min(1, Math.sqrt(sum / data.length) * 4);
  }

  async stop() {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.scheduler !== null) window.clearInterval(this.scheduler);
    this.scheduler = null;
    this.master?.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    this.ctx = null;
    this.layers.clear();
    this.sources = [];
    window.setTimeout(() => { void ctx.close().catch(() => undefined); }, 900);
  }
}

/** One-shot radio static used when tuning into a signal. */
export function playTuningStatic(seconds = 1.6) {
  if (!MoonMixer.supported()) return;
  const Ctor: AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: AudioCtor }).webkitAudioContext;
  const ctx = new Ctor();
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, seconds);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(600, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(2600, ctx.currentTime + seconds * 0.7);
  filter.Q.value = 2;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.15);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  src.onended = () => { void ctx.close().catch(() => undefined); };
}
