import type { SfxId } from '../../types/table';

export class SoundEffects {
  private noiseBuffer: AudioBuffer | null = null;

  private ensureNoise(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // 8-bit quantized retro LFSR-like white noise
    for (let i = 0; i < len; i++) {
      data[i] = Math.round((Math.random() * 2 - 1) * 16) / 16;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  public play(ctx: AudioContext, dest: AudioNode, id: SfxId): void {
    const now = ctx.currentTime;
    switch (id) {
      case 'flipper_up':
        this.tone(ctx, dest, 'triangle', 190, 62, 0.055, 0.42, now);
        this.noiseBurst(ctx, dest, 1200, 0.035, 0.24, now);
        break;
      case 'flipper_down':
        this.tone(ctx, dest, 'triangle', 110, 48, 0.04, 0.22, now);
        break;
      case 'bumper':
        this.tone(ctx, dest, 'square', 280, 95, 0.09, 0.36, now);
        this.tone(ctx, dest, 'sine', 660, 420, 0.07, 0.22, now);
        this.noiseBurst(ctx, dest, 900, 0.04, 0.18, now);
        break;
      case 'slingshot':
        this.tone(ctx, dest, 'sawtooth', 340, 120, 0.07, 0.34, now);
        this.noiseBurst(ctx, dest, 1600, 0.035, 0.2, now);
        break;
      case 'plunger_pull':
        this.tone(ctx, dest, 'sawtooth', 140, 190, 0.05, 0.12, now);
        break;
      case 'plunger_release':
        this.tone(ctx, dest, 'sawtooth', 120, 460, 0.11, 0.3, now);
        this.noiseBurst(ctx, dest, 1400, 0.05, 0.16, now);
        break;
      case 'target':
        this.tone(ctx, dest, 'square', 520, 740, 0.07, 0.26, now);
        break;
      case 'rollover':
        this.tone(ctx, dest, 'square', 780, 1080, 0.06, 0.2, now);
        break;
      case 'ramp_whoosh':
        this.tone(ctx, dest, 'sawtooth', 260, 880, 0.26, 0.22, now);
        this.noiseBurst(ctx, dest, 2200, 0.16, 0.12, now);
        break;
      case 'wireform_drop':
        this.tone(ctx, dest, 'triangle', 920, 560, 0.045, 0.18, now);
        break;
      case 'saucer_enter':
        this.tone(ctx, dest, 'sine', 420, 180, 0.09, 0.3, now);
        break;
      case 'saucer_eject':
        this.tone(ctx, dest, 'triangle', 140, 420, 0.08, 0.38, now);
        this.noiseBurst(ctx, dest, 1500, 0.04, 0.25, now);
        break;
      case 'drawbridge':
        this.tone(ctx, dest, 'sawtooth', 160, 75, 0.18, 0.36, now);
        this.noiseBurst(ctx, dest, 500, 0.14, 0.24, now);
        break;
      case 'castle_gate':
        this.tone(ctx, dest, 'square', 220, 130, 0.12, 0.38, now);
        this.tone(ctx, dest, 'sawtooth', 620, 310, 0.1, 0.24, now);
        this.noiseBurst(ctx, dest, 1800, 0.08, 0.24, now);
        break;
      case 'castle_explode':
        this.noiseBurst(ctx, dest, 380, 0.52, 0.55, now);
        this.tone(ctx, dest, 'sawtooth', 140, 32, 0.5, 0.45, now);
        this.arp(ctx, dest, [523, 659, 784, 1046], 0.07, 0.2, now + 0.24);
        break;
      case 'troll_pop':
        this.tone(ctx, dest, 'sawtooth', 95, 240, 0.16, 0.32, now);
        break;
      case 'troll_hit':
        this.tone(ctx, dest, 'square', 240, 92, 0.14, 0.36, now);
        this.noiseBurst(ctx, dest, 700, 0.06, 0.22, now);
        break;
      case 'troll_bomb':
        this.noiseBurst(ctx, dest, 520, 0.35, 0.48, now);
        this.tone(ctx, dest, 'sawtooth', 260, 45, 0.32, 0.38, now);
        break;
      case 'catapult':
        this.tone(ctx, dest, 'sawtooth', 180, 660, 0.18, 0.3, now);
        this.noiseBurst(ctx, dest, 1100, 0.09, 0.22, now);
        break;
      case 'cow_moo':
        // Playful retro synthesized MOO! formant glide
        this.tone(ctx, dest, 'sawtooth', 165, 118, 0.38, 0.28, now);
        this.tone(ctx, dest, 'triangle', 330, 236, 0.36, 0.18, now);
        break;
      case 'joust':
        this.arp(ctx, dest, [440, 554, 659, 880], 0.055, 0.22, now);
        break;
      case 'damsel':
        this.arp(ctx, dest, [587, 740, 880, 1175], 0.06, 0.24, now);
        break;
      case 'jackpot':
        this.arp(ctx, dest, [523, 659, 784, 1046, 1318, 1568], 0.055, 0.28, now);
        break;
      case 'extra_ball':
        this.arp(ctx, dest, [440, 554, 659, 880, 1109, 1318], 0.065, 0.3, now);
        break;
      case 'bonus_tick':
        this.tone(ctx, dest, 'square', 640, 860, 0.035, 0.2, now);
        break;
      case 'knocker':
        // Authentic loud wooden arcade cabinet replay KNOCKER CLACK!
        this.noiseBurst(ctx, dest, 2600, 0.055, 0.72, now);
        this.tone(ctx, dest, 'square', 150, 48, 0.06, 0.55, now);
        break;
      case 'tilt_warn':
        this.tone(ctx, dest, 'sawtooth', 150, 120, 0.14, 0.35, now);
        break;
      case 'tilt':
        this.tone(ctx, dest, 'sawtooth', 110, 62, 0.45, 0.45, now);
        this.tone(ctx, dest, 'square', 92, 55, 0.45, 0.3, now);
        break;
      case 'drain':
        this.arp(ctx, dest, [392, 330, 262, 196], 0.085, 0.24, now);
        break;
      case 'menu_move':
        this.tone(ctx, dest, 'square', 520, 620, 0.035, 0.16, now);
        break;
      case 'menu_select':
        this.arp(ctx, dest, [523, 784, 1046], 0.045, 0.22, now);
        break;
      case 'video_shoot':
        this.tone(ctx, dest, 'square', 980, 320, 0.06, 0.22, now);
        break;
      case 'video_hit':
        this.tone(ctx, dest, 'sawtooth', 440, 880, 0.08, 0.24, now);
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    dest: AudioNode,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    dur: number,
    vol: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + dur);
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.01);
  }

  private noiseBurst(
    ctx: AudioContext,
    dest: AudioNode,
    cutoff: number,
    dur: number,
    vol: number,
    startTime: number
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, startTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(startTime);
    src.stop(startTime + dur + 0.01);
  }

  private arp(
    ctx: AudioContext,
    dest: AudioNode,
    freqs: number[],
    stepDur: number,
    vol: number,
    startTime: number
  ): void {
    freqs.forEach((f, idx) => {
      this.tone(
        ctx,
        dest,
        'square',
        f,
        f * 1.01,
        stepDur * 1.15,
        vol,
        startTime + idx * stepDur
      );
    });
  }
}
