import { MUTE_STORAGE_KEY } from './config';

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastDigTick = 0;
  private lastJetTick = 0;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, val ? '1' : '0');
    } catch {
      // ignore storage failure
    }
  }

  public toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.4);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delay = 0
  ): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDigTick(progress: number): void {
    const now = performance.now();
    if (now - this.lastDigTick < 90) return;
    this.lastDigTick = now;
    const base = 150 + progress * 100 + Math.random() * 25;
    this.tone(base, base * 0.72, 0.055, 'triangle', 0.055);
  }

  public playBlockBreak(): void {
    this.tone(210, 82, 0.085, 'triangle', 0.085);
    this.vibrate(10);
  }

  public playOrePickup(combo: number): void {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const idx = Math.min(pentatonic.length - 1, Math.max(0, combo));
    const f = pentatonic[idx];
    this.tone(f, f * 1.15, 0.09, 'triangle', 0.08);
    this.tone(f * 1.5, f * 1.5, 0.11, 'sine', 0.06, 0.04);
    this.vibrate(12);
  }

  public playGeodeCrack(): void {
    const notes = [659.25, 880, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, i) => this.tone(n, n * 1.03, 0.14, 'triangle', 0.075, i * 0.04));
    this.vibrate(25);
  }

  public playChestOpen(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => this.tone(n, n, 0.14, 'square', 0.055, i * 0.055));
    this.vibrate(30);
  }

  public playQuestDone(): void {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, i) => this.tone(n, n, 0.15, 'triangle', 0.085, i * 0.06));
    this.vibrate(35);
  }

  public playFeverStart(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.05, 0.22, 'triangle', 0.08, i * 0.035);
      this.tone(n * 1.5, n * 1.5, 0.2, 'sine', 0.05, i * 0.035);
    });
    this.vibrate(40);
  }

  public playCoinPlink(step = 0): void {
    const f = 987.77 + Math.min(8, step) * 75;
    this.tone(f, f * 1.1, 0.07, 'sine', 0.05);
  }

  public playClink(): void {
    this.tone(920, 620, 0.09, 'triangle', 0.06);
    this.vibrate(15);
  }

  public playSellCoins(count: number): void {
    const steps = Math.min(7, Math.max(2, count));
    for (let i = 0; i < steps; i++) {
      const freq = 587 + i * 95;
      this.tone(freq, freq * 1.12, 0.08, 'triangle', 0.07, i * 0.042);
    }
    this.vibrate(20);
  }

  public playRefuel(): void {
    this.tone(330, 660, 0.14, 'sine', 0.065);
  }

  public playUpgrade(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => this.tone(n, n, 0.11, 'triangle', 0.075, i * 0.06));
    this.vibrate(22);
  }

  public playRelic(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => this.tone(n, n * 1.02, 0.16, 'triangle', 0.09, i * 0.075));
    this.vibrate(40);
  }

  public playMilestone(): void {
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => this.tone(n, n, 0.14, 'triangle', 0.075, i * 0.07));
    this.vibrate(30);
  }

  public playBomb(): void {
    const ctx = this.ready();
    if (ctx && this.noiseBuffer) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 0.35);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.38);
    }
    this.tone(140, 42, 0.25, 'sawtooth', 0.085);
    this.vibrate(45);
  }

  public playHurt(): void {
    this.tone(220, 95, 0.16, 'triangle', 0.09);
    this.vibrate(30);
  }

  public playJetpackTick(): void {
    const now = performance.now();
    if (now - this.lastJetTick < 110) return;
    this.lastJetTick = now;

    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.022, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.09);
  }

  public vibrate(ms: number): void {
    if (this.muted) return;
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore on unsupported devices
    }
  }
}

export const sound = new SoundManager();
