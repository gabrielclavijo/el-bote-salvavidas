// Native Web Audio API synthesizer — zero external audio assets required

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay restrictions until user interacts
      });
    }
    return this.ctx;
  }

  public unlock(): void {
    this.getContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.unlock();
      this.playTone(587.33, 0.08, 'sine', 0.08);
    }
    return this.muted;
  }

  private playTone(
    frequency: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delaySec = 0,
    endFrequency?: number
  ): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Soft double chime when 5 seconds remain in a turn */
  public playFiveSecondWarning(): void {
    this.playTone(659.25, 0.16, 'sine', 0.12, 0); // E5
    this.playTone(880.0, 0.22, 'sine', 0.11, 0.14); // A5
  }

  /** Subtle gentle tick for final 3 seconds (optional soft pulse) */
  public playSoftTick(): void {
    this.playTone(523.25, 0.06, 'triangle', 0.06, 0);
  }

  /** Warm resolving chord when a speaking turn ends */
  public playTurnEnd(): void {
    this.playTone(523.25, 0.28, 'sine', 0.13, 0); // C5
    this.playTone(392.0, 0.36, 'sine', 0.12, 0.13); // G4
  }

  /** Clean subtle pop when a player submits a vote */
  public playVoteConfirm(): void {
    this.playTone(587.33, 0.09, 'sine', 0.09, 0);
    this.playTone(783.99, 0.13, 'sine', 0.08, 0.06);
  }

  /** Water splash / drop sweep when someone is thrown overboard */
  public playOverboard(): void {
    this.playTone(440, 0.35, 'sine', 0.14, 0, 140);
    this.playTone(220, 0.28, 'triangle', 0.09, 0.16, 95);
  }

  /** Celebratory triad for the sole survivor */
  public playVictory(): void {
    this.playTone(523.25, 0.22, 'sine', 0.12, 0); // C5
    this.playTone(659.25, 0.22, 'sine', 0.12, 0.14); // E5
    this.playTone(783.99, 0.26, 'sine', 0.12, 0.28); // G5
    this.playTone(1046.5, 0.55, 'sine', 0.14, 0.42); // C6
  }

  /** Humorous descending horn when the boat sinks */
  public playBoatSunk(): void {
    this.playTone(349.23, 0.28, 'triangle', 0.13, 0, 311.13);
    this.playTone(293.66, 0.32, 'triangle', 0.13, 0.26, 261.63);
    this.playTone(233.08, 0.6, 'sawtooth', 0.07, 0.54, 130.81);
  }
}

export const soundEngine = new SoundEngine();
