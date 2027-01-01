import type { PvpEffectEvent } from '../types/pvpTypes';

class PvpSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseCache = new Map<string, AudioBuffer>();
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext, key: string, dur: number, decay: number): AudioBuffer {
    const cached = this.noiseCache.get(key);
    if (cached && cached.sampleRate === ctx.sampleRate) return cached;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * decay));
    }
    this.noiseCache.set(key, buffer);
    return buffer;
  }

  private playNoiseBurst(
    ctx: AudioContext,
    now: number,
    dur: number,
    freq: number,
    endFreq: number,
    type: BiquadFilterType,
    vol: number,
    decay = 0.28
  ): void {
    const key = `${Math.round(dur * 100)}_${Math.round(decay * 100)}`;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx, key, dur, decay);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(50, endFreq), now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.003, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  private playTone(
    ctx: AudioContext,
    now: number,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    dur: number,
    vol: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.003, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  public playWeaponSwap(slot: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 420 + slot * 110;
    this.playTone(ctx, now, 'triangle', base, base * 1.45, 0.07, 0.08);
    this.playNoiseBurst(ctx, now, 0.04, 2400, 1200, 'highpass', 0.04, 0.35);
  }

  public playVictoryFanfare(won: boolean): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = won ? [523, 659, 784, 1046] : [392, 349, 311, 262];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.11;
      this.playTone(ctx, t, won ? 'triangle' : 'sawtooth', f, f * (won ? 1.01 : 0.96), 0.28, won ? 0.14 : 0.09);
    });
  }

  public playBlast(kind: PvpEffectEvent['kind'], ev?: Partial<PvpEffectEvent>): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'explosion' || kind === 'ko') {
      const isKo = kind === 'ko';
      const dur = isKo ? 0.72 : 0.36;
      this.playNoiseBurst(ctx, now, dur, isKo ? 640 : 480, 95, 'lowpass', isKo ? 0.34 : 0.24, 0.32);
      this.playTone(ctx, now, 'sine', isKo ? 160 : 128, 30, dur * 0.78, isKo ? 0.36 : 0.24);
      if (isKo) {
        this.playTone(ctx, now + 0.06, 'sawtooth', 320, 75, 0.45, 0.14);
        this.playTone(ctx, now + 0.18, 'triangle', 660, 880, 0.25, 0.1);
      }
      return;
    }

    if (kind === 'beam') {
      this.playNoiseBurst(ctx, now, 0.34, 2100, 420, 'bandpass', 0.22);
      this.playTone(ctx, now, 'sawtooth', 520, 110, 0.34, 0.16);
      this.playTone(ctx, now, 'sine', 1200, 260, 0.22, 0.09);
      return;
    }

    if (kind === 'lightning') {
      this.playNoiseBurst(ctx, now, 0.36, 2800, 620, 'bandpass', 0.25, 0.24);
      this.playNoiseBurst(ctx, now + 0.04, 0.46, 360, 70, 'lowpass', 0.19, 0.32);
      this.playTone(ctx, now, 'sawtooth', 980, 140, 0.2, 0.08);
      return;
    }

    if (kind === 'muzzle') {
      const st = ev?.weaponStyle;
      if (st === 'rocket_launcher') {
        this.playNoiseBurst(ctx, now, 0.24, 820, 180, 'lowpass', 0.2, 0.35);
        this.playTone(ctx, now, 'sine', 175, 48, 0.18, 0.18);
      } else if (st === 'flamer' || st === 'fire_blaster') {
        this.playNoiseBurst(ctx, now, 0.14, 1500, 420, 'bandpass', 0.12, 0.45);
        this.playTone(ctx, now, 'sawtooth', 220, 110, 0.11, 0.07);
      } else if (st === 'bubble_gun' || st === 'mega_bubble') {
        this.playTone(ctx, now, 'sine', 240, 760, 0.09, 0.12);
        this.playTone(ctx, now + 0.03, 'triangle', 420, 180, 0.09, 0.07);
      } else if (st === 'saw_launcher') {
        this.playTone(ctx, now, 'sawtooth', 620, 1320, 0.12, 0.11);
        this.playNoiseBurst(ctx, now, 0.09, 2600, 1400, 'bandpass', 0.08);
      } else if (st === 'coil_railgun' || st === 'mint_blaster') {
        this.playTone(ctx, now, 'square', 1320, 260, 0.11, 0.09);
        this.playTone(ctx, now, 'sine', 2200, 880, 0.08, 0.06);
      } else if (st === 'shock_hammer') {
        this.playTone(ctx, now, 'triangle', 260, 62, 0.18, 0.2);
        this.playNoiseBurst(ctx, now, 0.14, 900, 200, 'lowpass', 0.14);
      } else if (st === 'cryo_cannon') {
        this.playTone(ctx, now, 'sine', 1650, 920, 0.14, 0.08);
        this.playNoiseBurst(ctx, now, 0.14, 3400, 1800, 'highpass', 0.08);
      } else if (st === 'plasma_cannon' || st === 'storm_trident') {
        this.playTone(ctx, now, 'sawtooth', 880, 180, 0.14, 0.12);
        this.playTone(ctx, now, 'sine', 1480, 520, 0.12, 0.08);
      } else if (st === 'drone_launcher') {
        this.playTone(ctx, now, 'triangle', 520, 1080, 0.11, 0.09);
        this.playTone(ctx, now + 0.04, 'triangle', 740, 1280, 0.09, 0.07);
      } else {
        // Crisp snappy SMG / Pistol pop
        this.playTone(ctx, now, 'triangle', 780, 185, 0.065, 0.1);
        this.playNoiseBurst(ctx, now, 0.055, 2200, 700, 'bandpass', 0.085);
      }
      return;
    }

    if (kind === 'dash') {
      this.playNoiseBurst(ctx, now, 0.15, 2600, 380, 'bandpass', 0.13, 0.35);
      this.playTone(ctx, now, 'sine', 420, 150, 0.12, 0.08);
      return;
    }

    if (kind === 'wall_slam') {
      this.playNoiseBurst(ctx, now, 0.24, 540, 80, 'lowpass', 0.28, 0.3);
      this.playTone(ctx, now, 'square', 190, 44, 0.22, 0.2);
      return;
    }

    if (kind === 'clash') {
      this.playTone(ctx, now, 'sine', 1480, 880, 0.2, 0.14);
      this.playTone(ctx, now, 'triangle', 2220, 1340, 0.16, 0.11);
      this.playNoiseBurst(ctx, now, 0.12, 3200, 1100, 'bandpass', 0.11);
      return;
    }

    if (kind === 'combo') {
      const stacks = Math.min(8, ev?.amount ?? 3);
      const base = 440 * Math.pow(1.09, stacks);
      this.playTone(ctx, now, 'triangle', base, base * 1.25, 0.14, 0.12);
      this.playTone(ctx, now + 0.04, 'sine', base * 1.5, base * 1.75, 0.14, 0.09);
      return;
    }

    if (kind === 'overdrive' || kind === 'last_stand') {
      const notes = kind === 'overdrive' ? [440, 554, 659, 880] : [330, 440, 659];
      notes.forEach((f, idx) => {
        this.playTone(ctx, now + idx * 0.045, 'sawtooth', f, f * 1.04, 0.22, 0.09);
      });
      this.playNoiseBurst(ctx, now, 0.26, 1800, 500, 'bandpass', 0.13);
      return;
    }

    if (kind === 'sudden_death') {
      this.playTone(ctx, now, 'sawtooth', 220, 196, 0.3, 0.16);
      this.playTone(ctx, now + 0.18, 'sawtooth', 294, 220, 0.42, 0.16);
      return;
    }

    if (kind === 'countdown_tick') {
      const isGo = (ev?.amount ?? 1) <= 0;
      if (isGo) {
        this.playTone(ctx, now, 'triangle', 523, 1046, 0.26, 0.16);
        this.playTone(ctx, now + 0.03, 'sine', 784, 1568, 0.22, 0.12);
      } else {
        this.playTone(ctx, now, 'triangle', 520, 460, 0.1, 0.11);
      }
      return;
    }

    if (kind === 'barrel_spawn') {
      this.playTone(ctx, now, 'sine', 640, 220, 0.18, 0.09);
      return;
    }

    if (kind === 'shield_clang' || kind === 'ricochet') {
      const freqs = kind === 'shield_clang' ? [1120, 1680] : [1380, 2140];
      for (const f of freqs) {
        this.playTone(ctx, now, 'sine', f, f * 0.72, 0.16, kind === 'shield_clang' ? 0.11 : 0.06);
      }
      return;
    }

    if (kind === 'land') {
      this.playNoiseBurst(ctx, now, 0.09, 280, 90, 'lowpass', 0.08);
      return;
    }

    if (kind === 'jump_pad') {
      this.playTone(ctx, now, 'sine', 220, 920, 0.22, 0.14);
      return;
    }

    if (kind === 'pickup') {
      const pkind = ev?.pickupKind;
      if (pkind === 'overdrive') {
        this.playTone(ctx, now, 'triangle', 523, 1046, 0.22, 0.14);
        this.playTone(ctx, now + 0.05, 'sine', 784, 1568, 0.2, 0.1);
      } else if (pkind === 'shield') {
        this.playTone(ctx, now, 'sine', 380, 980, 0.2, 0.13);
      } else if (pkind === 'super_charge') {
        this.playTone(ctx, now, 'sawtooth', 440, 1320, 0.24, 0.11);
      } else {
        this.playTone(ctx, now, 'sine', 520, 1140, 0.18, 0.13);
      }
      return;
    }

    if (kind === 'thruster') {
      this.playNoiseBurst(ctx, now, 0.075, 680, 260, 'bandpass', 0.04);
      return;
    }

    if (kind === 'callout') {
      return;
    }

    // Punchy hit with crisp headshot crystal ding!
    const isCrit = Boolean(ev?.crit);
    this.playNoiseBurst(ctx, now, 0.095, isCrit ? 1900 : 950, 280, 'bandpass', isCrit ? 0.14 : 0.11);
    this.playTone(ctx, now, 'square', isCrit ? 360 : 280, 72, 0.095, 0.09);
    if (isCrit) {
      this.playTone(ctx, now, 'sine', 1520, 2040, 0.14, 0.11);
    }
  }
}

export const pvpSound = new PvpSoundEngine();
