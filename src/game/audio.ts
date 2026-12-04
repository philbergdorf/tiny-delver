import { MUTE_STORAGE_KEY } from './config';

// Cozy pentatonic melody notes (C major pentatonic in warm marimba register)
const BGM_NOTES = [
  523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
  523.25, 587.33, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25
];

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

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

  public toggleMuted(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore
    }
    if (this.muted) {
      this.stopBgm();
    } else {
      this.unlock();
      this.startBgm();
    }
    return this.muted;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      const length = Math.floor(this.ctx.sampleRate * 0.45);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < length; i++) ch[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.muted) {
      this.startBgm();
    }
  }

  public startBgm(): void {
    if (this.bgmTimer !== null || this.muted) return;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const freq = BGM_NOTES[this.bgmStep % BGM_NOTES.length];
      this.bgmStep++;
      // Gentle cozy marimba pluck
      this.tone(freq * 0.5, freq * 0.5, 0.24, 'sine', 0.022);
      if (this.bgmStep % 4 === 1) {
        this.tone(freq * 0.25, freq * 0.25, 0.35, 'triangle', 0.02);
      }
    }, 380);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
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

  public playPickaxe(): void {
    this.tone(290, 140, 0.07, 'triangle', 0.09);
    this.vibrate(10);
  }

  public playStoneClack(): void {
    this.tone(540, 320, 0.075, 'square', 0.045);
    this.vibrate(12);
  }

  public playCascade(combo: number): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this.tone(base, base * 1.12, 0.11, 'triangle', 0.09);
    this.tone(base * 1.5, base * 1.5, 0.12, 'sine', 0.06, 0.04);
    this.vibrate(14);
  }

  public playBomb(): void {
    const ctx = this.ready();
    if (ctx && this.noiseBuffer) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(560, now);
      filter.frequency.exponentialRampToValueAtTime(85, now + 0.36);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.4);
    }
    this.tone(150, 44, 0.25, 'sawtooth', 0.09);
    this.vibrate(35);
  }

  public playRocket(): void {
    this.tone(360, 1280, 0.18, 'triangle', 0.085);
    this.tone(540, 1520, 0.16, 'sine', 0.055, 0.03);
    this.vibrate(25);
  }

  public playRainbow(): void {
    const notes = [659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((n, i) => this.tone(n, n * 1.05, 0.14, 'sine', 0.075, i * 0.035));
    this.vibrate(30);
  }

  public playSquish(): void {
    this.tone(420, 220, 0.08, 'sine', 0.09);
    this.tone(240, 560, 0.1, 'triangle', 0.07, 0.04);
    this.vibrate(18);
  }

  public playBerry(): void {
    this.tone(523.25, 783.99, 0.12, 'triangle', 0.08);
    this.tone(783.99, 1046.5, 0.14, 'sine', 0.07, 0.06);
  }

  public playBossBonk(): void {
    this.tone(190, 80, 0.15, 'triangle', 0.11);
    this.tone(320, 180, 0.12, 'square', 0.05, 0.02);
    this.vibrate(30);
  }

  public playVaultClear(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => this.tone(n, n, 0.18, 'triangle', 0.09, i * 0.065));
    this.vibrate(40);
  }

  public playPerkPick(): void {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => this.tone(n, n, 0.13, 'triangle', 0.08, i * 0.05));
    this.vibrate(20);
  }

  public playUpgrade(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => this.tone(n, n, 0.11, 'triangle', 0.075, i * 0.05));
    this.vibrate(18);
  }

  public vibrate(ms: number): void {
    if (this.muted) return;
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore
    }
  }
}

export const sound = new SoundManager();
