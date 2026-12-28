import { GameEvent } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume = 0.14,
    delay = 0
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, volume = 0.1, delay = 0): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playEvents(events: GameEvent[]): void {
    if (this.muted || events.length === 0) return;
    const pitchVar = () => 0.94 + Math.random() * 0.12;
    for (const ev of events) {
      switch (ev.type) {
        case 'jump':
          this.tone('square', 220 * pitchVar(), 520 * pitchVar(), 0.13, 0.09);
          break;
        case 'doubleJump':
          this.tone('triangle', 360 * pitchVar(), 780 * pitchVar(), 0.16, 0.13);
          this.tone('square', 520 * pitchVar(), 980 * pitchVar(), 0.1, 0.06, 0.03);
          break;
        case 'land':
          this.noise(0.05, 0.05);
          break;
        case 'skid':
          this.noise(0.08, 0.06);
          this.tone('sawtooth', 170, 110, 0.06, 0.04);
          break;
        case 'coin':
          this.tone('square', 988, 988, 0.07, 0.08);
          this.tone('square', 1319, 1319, 0.18, 0.09, 0.065);
          break;
        case 'mercyCoin':
          this.tone('triangle', 659, 659, 0.09, 0.12);
          this.tone('triangle', 784, 784, 0.09, 0.12, 0.07);
          this.tone('triangle', 1046, 1046, 0.24, 0.14, 0.14);
          break;
        case 'trapCoin':
          this.tone('square', 880, 260, 0.16, 0.1);
          break;
        case 'bonk':
          this.tone('square', 180, 95, 0.08, 0.1);
          break;
        case 'invisibleReveal':
          this.tone('square', 280, 560, 0.06, 0.1);
          this.tone('sawtooth', 420, 180, 0.14, 0.09, 0.05);
          break;
        case 'crumbleStart':
          this.noise(0.16, 0.09);
          this.tone('triangle', 140, 75, 0.14, 0.08);
          break;
        case 'spikePop':
          this.tone('sawtooth', 260, 920, 0.09, 0.11);
          this.noise(0.07, 0.07);
          break;
        case 'blockRumble':
          this.noise(0.15, 0.1);
          this.tone('sawtooth', 95, 60, 0.15, 0.09);
          break;
        case 'blockLand':
          this.noise(0.18, 0.14);
          this.tone('triangle', 110, 42, 0.2, 0.16);
          break;
        case 'platformDodge':
          this.tone('square', 320, 680, 0.09, 0.08);
          this.tone('square', 680, 420, 0.09, 0.07, 0.06);
          break;
        case 'checkpoint':
          this.tone('square', 523, 523, 0.08, 0.09);
          this.tone('square', 659, 659, 0.08, 0.09, 0.08);
          this.tone('square', 784, 784, 0.18, 0.1, 0.16);
          break;
        case 'springBounce':
          this.tone('triangle', 260, 880, 0.22, 0.15);
          this.tone('sine', 420, 1180, 0.18, 0.11, 0.04);
          break;
        case 'shieldGain':
          this.tone('triangle', 587, 587, 0.09, 0.13);
          this.tone('triangle', 880, 880, 0.1, 0.13, 0.07);
          this.tone('sine', 1175, 1397, 0.26, 0.14, 0.14);
          break;
        case 'shieldBreak':
          this.noise(0.14, 0.11);
          this.tone('sawtooth', 760, 240, 0.22, 0.12);
          this.tone('triangle', 520, 880, 0.16, 0.1, 0.06);
          break;
        case 'perkBuy':
          this.tone('square', 784, 784, 0.07, 0.09);
          this.tone('square', 1046, 1046, 0.12, 0.1, 0.06);
          this.tone('triangle', 1319, 1568, 0.2, 0.12, 0.12);
          break;
        case 'boostPad':
          this.tone('sawtooth', 260, 880, 0.16, 0.11);
          this.tone('triangle', 520, 1240, 0.18, 0.1, 0.04);
          break;
        case 'oilSlip':
          this.tone('sine', 420, 190, 0.18, 0.11);
          this.noise(0.11, 0.08);
          break;
        case 'lapComplete':
          this.tone('triangle', 587, 587, 0.08, 0.12);
          this.tone('triangle', 880, 880, 0.09, 0.12, 0.07);
          this.tone('square', 1175, 1175, 0.18, 0.1, 0.14);
          break;
        case 'death':
          // Classic sarcastic descending troll sting
          this.tone('square', 440, 415, 0.11, 0.11);
          this.tone('square', 392, 349, 0.11, 0.11, 0.1);
          this.tone('sawtooth', 294, 110, 0.28, 0.12, 0.2);
          break;
        case 'victory': {
          const notes = [523, 659, 784, 1046, 784, 1046];
          const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
          notes.forEach((f, i) => {
            this.tone('square', f, f, i === notes.length - 1 ? 0.42 : 0.09, 0.1, times[i]);
          });
          break;
        }
      }
    }
  }
}
