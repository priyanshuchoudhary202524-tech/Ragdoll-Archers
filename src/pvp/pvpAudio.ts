import type { PvpEffectEvent } from './pvpTypes';

class PvpSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playNoiseBurst(ctx: AudioContext, now: number, dur: number, freq: number, type: BiquadFilterType, vol: number): void {
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.25), now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.004, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playBlast(kind: PvpEffectEvent['kind']): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'explosion' || kind === 'ko') {
      const dur = kind === 'ko' ? 0.65 : 0.36;
      this.playNoiseBurst(ctx, now, dur, kind === 'ko' ? 520 : 420, 'lowpass', kind === 'ko' ? 0.36 : 0.28);
      // Punchy sub-bass impact thump
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(kind === 'ko' ? 140 : 120, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + dur * 0.75);
      sg.gain.setValueAtTime(kind === 'ko' ? 0.35 : 0.24, now);
      sg.gain.exponentialRampToValueAtTime(0.003, now + dur * 0.8);
      sub.connect(sg);
      sg.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + dur);
      return;
    }

    if (kind === 'beam') {
      // Heavy plasma Unibeam cannon roar
      this.playNoiseBurst(ctx, now, 0.34, 1800, 'bandpass', 0.22);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.32);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
      return;
    }

    if (kind === 'lightning') {
      this.playNoiseBurst(ctx, now, 0.38, 2200, 'bandpass', 0.26);
      this.playNoiseBurst(ctx, now + 0.04, 0.48, 320, 'lowpass', 0.2);
      return;
    }

    if (kind === 'muzzle') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.003, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

    if (kind === 'shield_clang' || kind === 'ricochet') {
      // Resonant metallic Vibranium ring
      const freqs = kind === 'shield_clang' ? [1080, 1620] : [1320, 2100];
      for (const f of freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.18);
        gain.gain.setValueAtTime(kind === 'shield_clang' ? 0.12 : 0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.003, now + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      }
      return;
    }

    if (kind === 'land') {
      this.playNoiseBurst(ctx, now, 0.09, 260, 'lowpass', 0.08);
      return;
    }

    if (kind === 'jump_pad') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.22);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
      return;
    }

    if (kind === 'pickup') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.16);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
      return;
    }

    if (kind === 'thruster') {
      this.playNoiseBurst(ctx, now, 0.08, 620, 'bandpass', 0.045);
      return;
    }

    // Punchy hit
    this.playNoiseBurst(ctx, now, 0.1, 900, 'bandpass', 0.11);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.1);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.003, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export const pvpSound = new PvpSoundEngine();
