import { load, save } from "./storage";

/** A tiny synth: key clicks, error buzzes and chimes. Off by default. */
class Synth {
  private ctx: AudioContext | null = null;
  enabled = load<boolean>("sound", false);

  setEnabled(on: boolean): void {
    this.enabled = on;
    save("sound", on);
    if (on) this.chime();
  }

  private audio(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType, volume: number, delay = 0): void {
    const ctx = this.audio();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  key(): void {
    this.tone(1800 + Math.random() * 600, 0.025, "square", 0.015);
  }

  enter(): void {
    this.tone(320, 0.06, "triangle", 0.05);
  }

  error(): void {
    this.tone(110, 0.18, "sawtooth", 0.04);
    this.tone(104, 0.18, "sawtooth", 0.04, 0.02);
  }

  chime(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.5, "sine", 0.05, i * 0.09));
  }

  blip(freq = 660): void {
    this.tone(freq, 0.08, "square", 0.03);
  }

  static_(duration = 1.2): void {
    const ctx = this.audio();
    if (!ctx) return;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.04;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start();
  }
}

export const synth = new Synth();
