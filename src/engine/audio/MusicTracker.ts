import type { MusicTrackId } from '../../types/table';

interface TrackerSong {
  bpm: number;
  lead: number[];    // MIDI note numbers (0 = rest)
  harmony: number[]; // MIDI note numbers
  bass: number[];    // MIDI note numbers
  drums: string[];   // 'K' kick, 'S' snare, 'H' hat, '.' rest
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 5 authentic 90s Amiga 4-channel MOD-style compositions (32 16th-note steps each)
const SONGS: Record<MusicTrackId, TrackerSong> = {
  menu: {
    bpm: 124,
    lead: [
      74, 0, 77, 0, 81, 0, 77, 79, 81, 0, 86, 0, 84, 0, 81, 0,
      79, 0, 77, 0, 74, 0, 76, 77, 79, 0, 81, 0, 76, 0, 72, 0
    ],
    harmony: [
      62, 65, 69, 65, 62, 65, 69, 65, 60, 64, 67, 64, 60, 64, 67, 64,
      58, 62, 65, 62, 58, 62, 65, 62, 57, 60, 64, 60, 57, 61, 64, 61
    ],
    bass: [
      38, 0, 38, 50, 38, 0, 45, 0, 36, 0, 36, 48, 36, 0, 43, 0,
      34, 0, 34, 46, 34, 0, 41, 0, 33, 0, 33, 45, 33, 0, 40, 0
    ],
    drums: [
      'K', '.', 'H', '.', 'S', '.', 'H', 'K', 'K', '.', 'H', '.', 'S', '.', 'H', '.',
      'K', '.', 'H', '.', 'S', '.', 'H', 'K', 'K', '.', 'S', '.', 'S', 'H', 'S', 'H'
    ]
  },
  main: {
    // Heroic medieval baroque-rock pinball groove
    bpm: 134,
    lead: [
      69, 0, 72, 74, 76, 0, 74, 72, 74, 0, 69, 0, 67, 0, 69, 0,
      76, 0, 79, 77, 76, 0, 74, 72, 74, 76, 74, 72, 69, 0, 0, 0
    ],
    harmony: [
      57, 60, 64, 60, 57, 60, 64, 60, 55, 59, 62, 59, 55, 59, 62, 59,
      53, 57, 60, 57, 53, 57, 60, 57, 52, 56, 59, 56, 57, 60, 64, 60
    ],
    bass: [
      45, 45, 0, 45, 48, 0, 45, 0, 43, 43, 0, 43, 47, 0, 43, 0,
      41, 41, 0, 41, 45, 0, 41, 0, 40, 40, 43, 44, 45, 0, 33, 0
    ],
    drums: [
      'K', 'H', 'H', 'K', 'S', 'H', 'H', '.', 'K', 'H', 'K', 'H', 'S', 'H', 'H', 'H',
      'K', 'H', 'H', 'K', 'S', 'H', 'K', 'H', 'K', 'S', 'K', 'S', 'S', 'H', 'K', '.'
    ]
  },
  multiball: {
    // Double-time castle siege frenzy!
    bpm: 156,
    lead: [
      76, 79, 81, 79, 76, 74, 76, 0, 79, 81, 84, 81, 79, 76, 79, 0,
      81, 83, 84, 83, 81, 79, 76, 74, 76, 79, 81, 84, 88, 0, 81, 0
    ],
    harmony: [
      64, 69, 72, 69, 64, 69, 72, 69, 67, 71, 74, 71, 67, 71, 74, 71,
      65, 69, 72, 69, 64, 68, 71, 68, 64, 69, 72, 76, 72, 69, 64, 69
    ],
    bass: [
      45, 57, 45, 57, 45, 57, 45, 57, 43, 55, 43, 55, 43, 55, 43, 55,
      41, 53, 41, 53, 40, 52, 40, 52, 45, 57, 43, 55, 45, 57, 45, 0
    ],
    drums: [
      'K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'H', 'K', 'K', 'S', 'S',
      'K', 'H', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'S', 'K', 'S', 'K', 'S', 'S', 'S'
    ]
  },
  wizard: {
    // Battle for the Kingdom — dramatic minor boss fanfare
    bpm: 164,
    lead: [
      74, 0, 74, 77, 81, 0, 80, 0, 79, 0, 77, 76, 74, 0, 73, 0,
      74, 77, 81, 86, 85, 0, 81, 0, 82, 81, 79, 77, 76, 79, 81, 0
    ],
    harmony: [
      62, 65, 69, 65, 62, 65, 68, 65, 60, 64, 67, 64, 57, 61, 64, 61,
      62, 65, 69, 74, 61, 64, 69, 64, 58, 62, 65, 62, 57, 61, 64, 69
    ],
    bass: [
      38, 38, 50, 38, 38, 38, 49, 38, 36, 36, 48, 36, 33, 33, 45, 33,
      38, 50, 38, 50, 37, 49, 37, 49, 34, 46, 34, 46, 33, 45, 33, 45
    ],
    drums: [
      'K', 'K', 'S', 'H', 'K', 'K', 'S', 'H', 'K', 'H', 'S', 'K', 'K', 'S', 'S', 'H',
      'K', 'K', 'S', 'H', 'K', 'K', 'S', 'K', 'K', 'S', 'K', 'S', 'S', 'S', 'K', 'S'
    ]
  },
  highscore: {
    bpm: 118,
    lead: [
      72, 0, 76, 0, 79, 0, 84, 0, 83, 0, 79, 0, 76, 0, 74, 0,
      72, 0, 76, 79, 84, 0, 86, 0, 88, 0, 84, 0, 79, 0, 0, 0
    ],
    harmony: [
      60, 64, 67, 64, 60, 64, 67, 64, 59, 62, 67, 62, 59, 62, 67, 62,
      57, 60, 64, 60, 53, 57, 60, 57, 55, 59, 62, 59, 60, 64, 67, 64
    ],
    bass: [
      36, 0, 48, 0, 36, 0, 43, 0, 35, 0, 47, 0, 35, 0, 43, 0,
      33, 0, 45, 0, 41, 0, 48, 0, 43, 0, 47, 0, 36, 0, 48, 0
    ],
    drums: [
      'K', '.', 'H', '.', 'S', '.', 'H', '.', 'K', '.', 'H', '.', 'S', '.', 'H', '.',
      'K', '.', 'H', '.', 'S', '.', 'H', '.', 'K', '.', 'S', '.', 'K', 'H', 'S', '.'
    ]
  }
};

export class MusicTracker {
  private currentTrack: MusicTrackId | null = null;
  private stepIndex = 0;
  private nextStepTime = 0;
  private timerId: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public start(ctx: AudioContext, dest: AudioNode, track: MusicTrackId): void {
    if (this.currentTrack === track && this.timerId !== null) return;
    this.stop();
    this.currentTrack = track;
    this.stepIndex = 0;
    this.nextStepTime = ctx.currentTime + 0.04;

    this.timerId = window.setInterval(() => {
      if (!this.currentTrack) return;
      const song = SONGS[this.currentTrack];
      const stepSec = 60 / song.bpm / 4;
      while (this.nextStepTime < ctx.currentTime + 0.12) {
        this.scheduleStep(ctx, dest, song, this.stepIndex, this.nextStepTime, stepSec);
        this.nextStepTime += stepSec;
        this.stepIndex = (this.stepIndex + 1) % song.lead.length;
      }
    }, 30);
  }

  public stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentTrack = null;
  }

  public getCurrentTrack(): MusicTrackId | null {
    return this.currentTrack;
  }

  private scheduleStep(
    ctx: AudioContext,
    dest: AudioNode,
    song: TrackerSong,
    idx: number,
    t: number,
    stepSec: number
  ): void {
    const lead = song.lead[idx];
    const harm = song.harmony[idx];
    const bass = song.bass[idx];
    const drum = song.drums[idx];

    if (lead > 0) {
      this.playVoice(ctx, dest, 'sawtooth', midiToFreq(lead), stepSec * 1.4, 0.14, t, 2400);
    }
    if (harm > 0) {
      this.playVoice(ctx, dest, 'square', midiToFreq(harm), stepSec * 0.85, 0.065, t, 1700);
    }
    if (bass > 0) {
      this.playVoice(ctx, dest, 'triangle', midiToFreq(bass), stepSec * 1.1, 0.22, t, 700);
    }
    if (drum !== '.') {
      this.playDrum(ctx, dest, drum, t);
    }
  }

  private playVoice(
    ctx: AudioContext,
    dest: AudioNode,
    type: OscillatorType,
    freq: number,
    dur: number,
    vol: number,
    t: number,
    filterHz: number
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  private playDrum(ctx: AudioContext, dest: AudioNode, kind: string, t: number): void {
    if (kind === 'K') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.09);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.11);
      return;
    }

    if (!this.noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.round((Math.random() * 2 - 1) * 8) / 8;
      }
      this.noiseBuffer = buf;
    }

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    if (kind === 'S') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(t);
      src.stop(t + 0.11);
    } else {
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(4800, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(t);
      src.stop(t + 0.04);
    }
  }
}
