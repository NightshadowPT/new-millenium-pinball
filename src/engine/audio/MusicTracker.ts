import type { MusicTrackId } from '../../types/table';

type SampleName =
  | 'slap_bass'
  | 'synth_brass'
  | 'dance_piano'
  | 'harpsichord'
  | 'orch_hit'
  | 'kick'
  | 'snare'
  | 'hat_c'
  | 'hat_o'
  | 'crash'
  | 'tom';

interface ModPattern {
  lead: number[];        // 32 steps (MIDI note, 0 = rest, -1 = cut)
  leadInst?: 'synth_brass' | 'harpsichord';
  chords: number[];      // 32 steps (root MIDI note; played as 3-note Amiga piano/arp chord!)
  chordQuality: string[]; // 32 steps: 'm' minor, 'M' major, '7' dom7, '5' power, 'o' orch_hit, '.' rest
  bass: number[];        // 32 steps (MIDI note)
  drums: string[];       // 32 steps: K=kick, S=snare, H=hat, O=openhat, C=crash, T=tom, B=kick+crash, X=kick+hat, .=rest
}

interface ModSong {
  bpm: number;
  leadInst: 'synth_brass' | 'harpsichord';
  arpMode: boolean; // True = classic ProTracker 0xy rapid chord arpeggio!
  order: number[];  // Multi-bar song order (like ProTracker song positions!)
  patterns: ModPattern[];
}

function midiToRate(midi: number, baseMidi: number): number {
  return Math.pow(2, (midi - baseMidi) / 12);
}

// 8-bit Amiga Paula DAC quantization for authentic 1992-94 MOD grit & punch!
function quantize8Bit(v: number): number {
  const clamped = Math.max(-1, Math.min(1, v));
  return Math.round(clamped * 64) / 64;
}

class AmigaSampleBank {
  private buffers = new Map<SampleName, AudioBuffer>();

  public ensureBuilt(ctx: AudioContext): void {
    if (this.buffers.size > 0) return;
    const sr = ctx.sampleRate;

    // 1. SLAP BASS (Base C2 = MIDI 36) — Iconic Pinball Fantasies funky FM/slap bass!
    this.buffers.set('slap_bass', this.makeBuffer(ctx, 0.55, (t) => {
      const f = 65.406; // C2
      const env = Math.exp(-t * 5.2);
      const slapEnv = Math.exp(-t * 42);
      const fmIndex = 4.2 * Math.exp(-t * 14) + 0.6;
      const mod = Math.sin(2 * Math.PI * f * 2 * t) * fmIndex;
      const body = Math.sin(2 * Math.PI * f * t + mod);
      const sub = Math.sin(2 * Math.PI * f * t) * 0.55;
      const thumbPop = (Math.random() * 2 - 1) * 0.35 * slapEnv + Math.sin(2 * Math.PI * f * 5 * t) * 0.45 * slapEnv;
      return quantize8Bit((body * 0.62 + sub * 0.42 + thumbPop) * env);
    }));

    // 2. SYNTH BRASS / LEAD (Base C4 = MIDI 60) — Soaring 90s Amiga supersaw brass lead!
    this.buffers.set('synth_brass', this.makeBuffer(ctx, 0.75, (t) => {
      const f = 261.626; // C4
      const attack = Math.min(1, t / 0.012);
      const env = attack * Math.exp(-t * 2.1);
      const vib = 1 + Math.sin(2 * Math.PI * 5.8 * t) * 0.004 * Math.min(1, t * 4);
      // 3 detuned sawtooth oscillators + bright fifth harmonic shimmer
      const saw = (freq: number) => 2 * ((t * freq) % 1) - 1;
      const s1 = saw(f * vib);
      const s2 = saw(f * 1.006 * vib);
      const s3 = saw(f * 0.994 * vib);
      const pulse = Math.sin(2 * Math.PI * f * 2 * t) * 0.25 * Math.exp(-t * 6);
      return quantize8Bit(((s1 + s2 + s3) * 0.27 + pulse) * env);
    }));

    // 3. DANCE PIANO (Base C4 = MIDI 60) — Classic 1992 Pinball Fantasies Korg M1 bright piano!
    this.buffers.set('dance_piano', this.makeBuffer(ctx, 0.55, (t) => {
      const f = 261.626;
      const env = Math.exp(-t * 6.5);
      const hammer = Math.exp(-t * 60);
      const w1 = Math.sin(2 * Math.PI * f * t);
      const w2 = Math.sin(2 * Math.PI * f * 2 * t) * 0.52 * Math.exp(-t * 4);
      const w3 = Math.sin(2 * Math.PI * f * 3 * t) * 0.34 * Math.exp(-t * 9);
      const w4 = Math.sin(2 * Math.PI * f * 4 * t) * 0.22 * Math.exp(-t * 14);
      const click = (Math.random() * 2 - 1) * 0.28 * hammer;
      return quantize8Bit(((w1 + w2 + w3 + w4) * 0.45 + click) * env);
    }));

    // 4. HARPSICHORD / BAROQUE PLUCK (Base C4 = MIDI 60) — Crisp metallic medieval lead!
    this.buffers.set('harpsichord', this.makeBuffer(ctx, 0.5, (t) => {
      const f = 261.626;
      const env = Math.exp(-t * 5.6);
      const saw1 = 2 * ((t * f) % 1) - 1;
      const saw2 = 2 * ((t * f * 2.002) % 1) - 1;
      const sq = ((t * f * 3) % 1) < 0.25 ? 1 : -1;
      const pluck = Math.exp(-t * 36) * 0.4;
      return quantize8Bit((saw1 * 0.42 + saw2 * 0.3 + sq * 0.22 + pluck * (Math.random() * 2 - 1)) * env);
    }));

    // 5. ST-01 ORCHESTRA HIT (Base C4 = MIDI 60) — Iconic 90s Amiga MOD rave/arcade brass+string hit!
    this.buffers.set('orch_hit', this.makeBuffer(ctx, 0.48, (t) => {
      const env = Math.exp(-t * 6.8);
      const freqs = [130.81, 196.0, 261.63, 329.63, 392.0, 523.25, 659.25];
      let sum = 0;
      for (let i = 0; i < freqs.length; i++) {
        const detune = 1 + (i % 2 === 0 ? 0.005 : -0.005);
        const phase = (t * freqs[i] * detune) % 1;
        sum += (2 * phase - 1) * (1 / freqs.length);
      }
      // Timpani punch + cymbal sheen
      const timp = Math.sin(2 * Math.PI * (98 * Math.exp(-t * 8) + 45) * t) * 0.45 * Math.exp(-t * 12);
      const burst = (Math.random() * 2 - 1) * 0.28 * Math.exp(-t * 22);
      return quantize8Bit((sum * 1.15 + timp + burst) * env);
    }));

    // 6. PUNCHY 90s AMIGA KICK DRUM
    this.buffers.set('kick', this.makeBuffer(ctx, 0.22, (t) => {
      const env = Math.exp(-t * 16);
      const freq = 46 + 150 * Math.exp(-t * 38);
      const body = Math.sin(2 * Math.PI * freq * t);
      const click = (Math.random() * 2 - 1) * 0.32 * Math.exp(-t * 110);
      return quantize8Bit(Math.tanh((body * 1.35 + click) * env));
    }));

    // 7. GATED 90s AMIGA SNARE DRUM
    this.buffers.set('snare', this.makeBuffer(ctx, 0.24, (t) => {
      const toneEnv = Math.exp(-t * 24);
      const noiseEnv = t < 0.14 ? Math.exp(-t * 7.5) : Math.exp(-(t - 0.14) * 55) * Math.exp(-0.14 * 7.5);
      const body = Math.sin(2 * Math.PI * (195 - 50 * Math.min(1, t * 20)) * t) * 0.55 * toneEnv;
      const snap = (Math.random() * 2 - 1) * 0.72 * noiseEnv;
      return quantize8Bit(Math.tanh((body + snap) * 1.15));
    }));

    // 8. CRISP CLOSED HI-HAT
    this.buffers.set('hat_c', this.makeBuffer(ctx, 0.06, (t) => {
      const env = Math.exp(-t * 68);
      const metal =
        Math.sign(Math.sin(2 * Math.PI * 3420 * t)) * 0.3 +
        Math.sign(Math.sin(2 * Math.PI * 5180 * t)) * 0.3 +
        (Math.random() * 2 - 1) * 0.6;
      return quantize8Bit(metal * env * 0.65);
    }));

    // 9. OPEN HI-HAT
    this.buffers.set('hat_o', this.makeBuffer(ctx, 0.22, (t) => {
      const env = Math.exp(-t * 14);
      const metal =
        Math.sign(Math.sin(2 * Math.PI * 3420 * t)) * 0.25 +
        Math.sign(Math.sin(2 * Math.PI * 6120 * t)) * 0.25 +
        (Math.random() * 2 - 1) * 0.65;
      return quantize8Bit(metal * env * 0.6);
    }));

    // 10. CRASH CYMBAL (on big chorus downbeats!)
    this.buffers.set('crash', this.makeBuffer(ctx, 0.75, (t) => {
      const env = Math.exp(-t * 4.5);
      const shimmer =
        Math.sin(2 * Math.PI * 2980 * t) * 0.2 +
        Math.sin(2 * Math.PI * 4410 * t) * 0.2 +
        (Math.random() * 2 - 1) * 0.8;
      return quantize8Bit(shimmer * env * 0.65);
    }));

    // 11. AMIGA TOM FILL
    this.buffers.set('tom', this.makeBuffer(ctx, 0.22, (t) => {
      const env = Math.exp(-t * 14);
      const freq = 95 + 115 * Math.exp(-t * 22);
      const body = Math.sin(2 * Math.PI * freq * t);
      return quantize8Bit(body * env * 0.85);
    }));

    void sr;
  }

  public get(name: SampleName): AudioBuffer | undefined {
    return this.buffers.get(name);
  }

  private makeBuffer(ctx: AudioContext, seconds: number, fn: (t: number) => number): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = fn(i / ctx.sampleRate);
    }
    return buf;
  }
}

// Helper to parse compact 32-step drum strings
function dr(s: string): string[] {
  return s.replace(/\s+/g, '').split('');
}

// ============================================================================
// AUTHENTIC 1992-1994 PINBALL FANTASIES / AMIGA MOD COMPOSITIONS
// Each song features 4 distinct 32-step patterns sequenced into 8-12 bar tracks!
// ============================================================================
const SONGS: Record<MusicTrackId, ModSong> = {
  // 1. MAIN MENU: "FANTASY ARCADE" (132 BPM) — Pure Pinball Fantasies funk-pop title banger!
  menu: {
    bpm: 132,
    leadInst: 'synth_brass',
    arpMode: true,
    order: [0, 1, 2, 3, 0, 1, 2, 3],
    patterns: [
      // Pattern 0: Iconic upbeat funk intro/verse A (Dm -> Bb -> C -> Am)
      {
        lead: [
          74, 0, 0, 77, 81, 0, 79, 77, 74, 0, 77, 0, 81, 0, 86, 0,
          84, 0, 81, 0, 79, 0, 77, 79, 81, 0, 76, 0, 72, 0, 74, 0
        ],
        chords: [
          62, 0, 0, 62, 0, 0, 62, 0, 58, 0, 0, 58, 0, 0, 58, 0,
          60, 0, 0, 60, 0, 0, 60, 0, 57, 0, 0, 57, 0, 0, 57, 0
        ],
        chordQuality: dr('o..m..m.M..M..M.M..M..M.m..m..m.'),
        bass: [
          38, 0, 50, 38, 0, 38, 45, 50, 34, 0, 46, 34, 0, 34, 41, 46,
          36, 0, 48, 36, 0, 36, 43, 48, 33, 0, 45, 33, 0, 40, 43, 45
        ],
        drums: dr('B.H.S.HOK.H.S.H.K.H.S.HOK.H.S.HT')
      },
      // Pattern 1: Verse B with syncopated climb & snare fill (Dm -> Gm -> C -> A7)
      {
        lead: [
          74, 77, 81, 0, 86, 0, 84, 81, 79, 0, 74, 77, 79, 82, 86, 0,
          84, 0, 79, 84, 88, 0, 86, 84, 81, 0, 79, 76, 73, 0, 76, 81
        ],
        chords: [
          62, 0, 0, 62, 0, 0, 62, 0, 55, 0, 0, 55, 0, 0, 55, 0,
          60, 0, 0, 60, 0, 0, 60, 0, 57, 0, 57, 0, 57, 0, 57, 0
        ],
        chordQuality: dr('m..m..m.m..m..m.M..M..M.7.7.7.o.'),
        bass: [
          38, 0, 50, 38, 41, 0, 45, 50, 43, 0, 55, 43, 0, 43, 46, 50,
          36, 0, 48, 36, 40, 0, 43, 48, 33, 33, 45, 33, 40, 43, 44, 45
        ],
        drums: dr('K.H.S.HOK.K.S.H.K.H.S.HOK.S.TSST')
      },
      // Pattern 2: Soaring Pinball Fantasies Chorus Hook (Bb -> C -> Dm -> F)
      {
        lead: [
          86, 0, 86, 84, 86, 0, 81, 0, 84, 0, 84, 81, 84, 0, 79, 0,
          81, 0, 81, 79, 81, 84, 86, 0, 89, 0, 88, 0, 86, 0, 84, 81
        ],
        chords: [
          58, 0, 58, 0, 58, 0, 58, 0, 60, 0, 60, 0, 60, 0, 60, 0,
          62, 0, 62, 0, 62, 0, 62, 0, 65, 0, 65, 0, 60, 0, 60, 0
        ],
        chordQuality: dr('o.M.M.M.M.M.M.M.o.m.m.m.M.M.M.M.'),
        bass: [
          34, 46, 34, 46, 34, 46, 41, 46, 36, 48, 36, 48, 36, 48, 43, 48,
          38, 50, 38, 50, 38, 50, 45, 50, 41, 53, 41, 53, 36, 48, 43, 48
        ],
        drums: dr('B.H.S.HOK.K.S.HOK.H.S.HOK.K.S.HO')
      },
      // Pattern 3: Chorus Turnaround + Electric Arpeggio Break!
      {
        lead: [
          82, 0, 86, 0, 89, 0, 86, 82, 84, 0, 88, 0, 91, 0, 88, 84,
          81, 84, 86, 84, 81, 79, 77, 76, 74, 0, 76, 0, 79, 0, 81, 0
        ],
        chords: [
          58, 0, 0, 58, 0, 0, 58, 0, 60, 0, 0, 60, 0, 0, 60, 0,
          57, 0, 57, 0, 57, 0, 57, 0, 57, 0, 0, 0, 57, 0, 0, 0
        ],
        chordQuality: dr('M..M..M.M..M..M.7.7.7.7.o...o...'),
        bass: [
          34, 46, 34, 46, 38, 46, 41, 46, 36, 48, 36, 48, 40, 48, 43, 48,
          33, 45, 33, 45, 37, 45, 40, 45, 33, 0, 33, 33, 45, 0, 40, 43
        ],
        drums: dr('K.H.S.HOK.K.S.HOK.H.S.H.KSKSSTTT')
      }
    ]
  },

  // 2. MEDIEVAL MADNESS MAIN TABLE: "ROYAL SIEGE" (142 BPM, 12-bar epic Pinball Fantasies x Medieval MOD!)
  main: {
    bpm: 142,
    leadInst: 'harpsichord',
    arpMode: true,
    order: [0, 1, 2, 3, 0, 1, 4, 3, 2, 3, 4, 3],
    patterns: [
      // Pattern 0: Heroic Galloping Main Theme A (Am -> G -> F -> E7)
      {
        lead: [
          69, 0, 72, 76, 81, 0, 79, 76, 79, 0, 76, 74, 71, 0, 74, 79,
          77, 0, 76, 74, 72, 0, 76, 72, 71, 0, 74, 76, 79, 76, 74, 71
        ],
        chords: [
          57, 0, 0, 57, 0, 0, 57, 0, 55, 0, 0, 55, 0, 0, 55, 0,
          53, 0, 0, 53, 0, 0, 53, 0, 52, 0, 0, 52, 0, 52, 0, 0
        ],
        chordQuality: dr('o..m..m.M..M..M.M..M..M.7..7.o..'),
        bass: [
          45, 45, 57, 45, 45, 57, 48, 45, 43, 43, 55, 43, 43, 55, 47, 43,
          41, 41, 53, 41, 41, 53, 45, 41, 40, 40, 52, 40, 44, 47, 52, 47
        ],
        drums: dr('B.H.S.HOK.K.S.H.K.H.S.HOK.K.S.HT')
      },
      // Pattern 1: Baroque Counter-Melody B (Am -> C -> Dm -> E7)
      {
        lead: [
          81, 0, 79, 76, 72, 76, 81, 0, 84, 0, 83, 79, 76, 79, 84, 0,
          86, 0, 84, 81, 77, 81, 86, 84, 83, 0, 80, 76, 83, 0, 88, 0
        ],
        chords: [
          57, 0, 57, 0, 57, 0, 57, 0, 60, 0, 60, 0, 60, 0, 60, 0,
          62, 0, 62, 0, 62, 0, 62, 0, 52, 0, 52, 0, 52, 0, 52, 0
        ],
        chordQuality: dr('m.m.m.m.M.M.M.M.m.m.m.m.7.7.o.7.'),
        bass: [
          45, 57, 45, 57, 48, 57, 52, 45, 48, 60, 48, 60, 52, 60, 55, 48,
          38, 50, 38, 50, 41, 50, 45, 50, 40, 52, 40, 52, 44, 47, 50, 52
        ],
        drums: dr('K.H.S.HOK.K.S.HOK.H.S.HOK.S.TSST')
      },
      // Pattern 2: Explosive Brass Chorus Hook! (F -> G -> Am -> C/G)
      {
        leadInst: 'synth_brass',
        lead: [
          81, 0, 81, 84, 86, 0, 84, 81, 79, 0, 79, 83, 86, 0, 83, 79,
          81, 0, 84, 0, 88, 0, 86, 84, 83, 0, 84, 83, 79, 0, 76, 0
        ],
        chords: [
          53, 0, 0, 53, 0, 53, 0, 0, 55, 0, 0, 55, 0, 55, 0, 0,
          57, 0, 0, 57, 0, 57, 0, 0, 60, 0, 0, 55, 0, 55, 0, 0
        ],
        chordQuality: dr('o..M.M..M..M.M..o..m.m..M..M.M..'),
        bass: [
          41, 53, 41, 53, 45, 53, 48, 41, 43, 55, 43, 55, 47, 55, 50, 43,
          45, 57, 45, 57, 48, 57, 52, 45, 48, 60, 48, 43, 55, 43, 47, 50
        ],
        drums: dr('B.H.S.HOK.K.S.HOK.H.S.HOK.K.S.HO')
      },
      // Pattern 3: Chorus Finale + Medieval Harpsichord Shred Turnaround (F -> G -> E7 -> Am)
      {
        leadInst: 'synth_brass',
        lead: [
          89, 0, 88, 86, 84, 0, 81, 0, 86, 0, 84, 83, 79, 0, 83, 86,
          88, 86, 83, 80, 76, 80, 83, 88, 81, 0, 0, 76, 81, 0, 0, 0
        ],
        chords: [
          53, 0, 53, 0, 53, 0, 53, 0, 55, 0, 55, 0, 55, 0, 55, 0,
          52, 0, 52, 0, 52, 0, 52, 0, 57, 0, 0, 0, 57, 0, 0, 0
        ],
        chordQuality: dr('M.M.M.M.M.M.M.M.7.7.7.7.o...o...'),
        bass: [
          41, 53, 41, 53, 41, 53, 45, 48, 43, 55, 43, 55, 43, 55, 47, 50,
          40, 52, 44, 52, 47, 52, 50, 52, 45, 0, 45, 45, 57, 0, 40, 43
        ],
        drums: dr('K.H.S.HOK.K.S.HOK.S.K.S.B.T.SSTT')
      },
      // Pattern 4: Funky Pinball Fantasies Breakdown Bridge (Dm -> Am -> Bb -> E7)
      {
        leadInst: 'harpsichord',
        lead: [
          74, 77, 81, 77, 86, 81, 77, 74, 72, 76, 81, 76, 84, 81, 76, 72,
          70, 74, 77, 74, 82, 77, 74, 70, 71, 76, 80, 83, 88, 83, 80, 76
        ],
        chords: [
          62, 0, 0, 0, 62, 0, 0, 0, 57, 0, 0, 0, 57, 0, 0, 0,
          58, 0, 0, 0, 58, 0, 0, 0, 52, 0, 52, 0, 52, 0, 52, 0
        ],
        chordQuality: dr('m...m...m...m...M...M...7.7.o.o.'),
        bass: [
          38, 0, 50, 38, 41, 0, 45, 50, 45, 0, 57, 45, 48, 0, 52, 45,
          34, 0, 46, 34, 38, 0, 41, 46, 40, 40, 52, 40, 44, 47, 50, 52
        ],
        drums: dr('K.H.O.H.K.H.S.H.K.H.O.H.K.S.STTT')
      }
    ]
  },

  // 3. MULTIBALL FRENZY: "CASTLE OVERDRIVE" (160 BPM Speed Devils Amiga Rave-Pinball!)
  multiball: {
    bpm: 160,
    leadInst: 'synth_brass',
    arpMode: true,
    order: [0, 1, 0, 2],
    patterns: [
      {
        lead: [
          81, 0, 84, 81, 88, 0, 86, 84, 81, 84, 86, 88, 91, 0, 88, 0,
          86, 0, 84, 81, 79, 0, 81, 84, 86, 84, 81, 79, 81, 0, 88, 0
        ],
        chords: [
          57, 0, 57, 0, 57, 0, 57, 0, 55, 0, 55, 0, 55, 0, 55, 0,
          53, 0, 53, 0, 53, 0, 53, 0, 52, 0, 52, 0, 57, 0, 57, 0
        ],
        chordQuality: dr('o.m.m.m.M.M.M.M.o.M.M.M.7.7.o.m.'),
        bass: [
          45, 57, 45, 57, 45, 57, 48, 57, 43, 55, 43, 55, 43, 55, 47, 55,
          41, 53, 41, 53, 41, 53, 45, 53, 40, 52, 44, 52, 45, 57, 45, 57
        ],
        drums: dr('B.H.S.HOK.K.S.HOK.H.S.HOK.K.S.ST')
      },
      {
        lead: [
          88, 86, 84, 81, 84, 86, 88, 0, 91, 88, 86, 83, 86, 88, 91, 0,
          93, 0, 91, 89, 88, 0, 86, 84, 83, 86, 88, 91, 93, 0, 0, 0
        ],
        chords: [
          60, 0, 60, 0, 60, 0, 60, 0, 55, 0, 55, 0, 55, 0, 55, 0,
          53, 0, 53, 0, 53, 0, 53, 0, 52, 0, 52, 0, 52, 0, 52, 0
        ],
        chordQuality: dr('M.M.M.M.M.M.M.M.o.M.M.M.7.7.o.o.'),
        bass: [
          48, 60, 48, 60, 48, 60, 52, 60, 43, 55, 43, 55, 43, 55, 47, 55,
          41, 53, 41, 53, 45, 53, 48, 53, 40, 52, 44, 52, 47, 52, 50, 52
        ],
        drums: dr('K.H.S.HOK.K.S.HOK.S.K.S.K.S.STTT')
      },
      {
        lead: [
          76, 81, 84, 88, 84, 81, 76, 81, 79, 83, 86, 91, 86, 83, 79, 83,
          81, 84, 88, 93, 88, 84, 81, 84, 83, 0, 86, 0, 88, 0, 91, 0
        ],
        chords: [
          57, 0, 0, 57, 0, 0, 57, 0, 55, 0, 0, 55, 0, 0, 55, 0,
          53, 0, 0, 53, 0, 0, 53, 0, 52, 0, 52, 0, 52, 0, 52, 0
        ],
        chordQuality: dr('m..m..m.M..M..M.M..M..M.7.7.o.o.'),
        bass: [
          45, 45, 57, 45, 45, 57, 48, 57, 43, 43, 55, 43, 43, 55, 47, 55,
          41, 41, 53, 41, 41, 53, 45, 53, 40, 52, 40, 52, 44, 47, 50, 52
        ],
        drums: dr('B.K.S.HOK.K.S.HOK.K.S.HOKSKSSSTT')
      }
    ]
  },

  // 4. BATTLE FOR THE KINGDOM WIZARD MODE: "KING OF PAYNE" (166 BPM Neoclassical Boss MOD!)
  wizard: {
    bpm: 166,
    leadInst: 'harpsichord',
    arpMode: true,
    order: [0, 1, 2, 1],
    patterns: [
      {
        lead: [
          74, 0, 74, 77, 81, 0, 80, 0, 79, 0, 77, 76, 74, 76, 77, 81,
          86, 0, 85, 0, 81, 0, 82, 81, 79, 77, 76, 74, 73, 76, 81, 0
        ],
        chords: [
          62, 0, 62, 0, 62, 0, 62, 0, 60, 0, 60, 0, 57, 0, 57, 0,
          58, 0, 58, 0, 57, 0, 57, 0, 55, 0, 55, 0, 57, 0, 57, 0
        ],
        chordQuality: dr('o.m.m.m.M.M.7.7.o.M.7.7.m.m.o.7.'),
        bass: [
          38, 38, 50, 38, 38, 50, 49, 38, 36, 36, 48, 36, 33, 33, 45, 33,
          34, 34, 46, 34, 33, 33, 45, 33, 31, 31, 43, 31, 33, 37, 40, 45
        ],
        drums: dr('B.K.S.HOK.K.S.HOK.K.S.HOK.K.S.ST')
      },
      {
        leadInst: 'synth_brass',
        lead: [
          86, 0, 86, 89, 93, 0, 89, 86, 88, 0, 85, 0, 81, 0, 85, 88,
          89, 88, 86, 84, 82, 81, 79, 77, 76, 79, 81, 85, 88, 0, 86, 0
        ],
        chords: [
          62, 0, 62, 0, 62, 0, 62, 0, 57, 0, 57, 0, 57, 0, 57, 0,
          58, 0, 58, 0, 55, 0, 55, 0, 57, 0, 57, 0, 62, 0, 62, 0
        ],
        chordQuality: dr('o.m.m.m.7.7.7.7.o.M.m.m.7.7.o.o.'),
        bass: [
          38, 50, 38, 50, 41, 50, 45, 50, 33, 45, 33, 45, 37, 45, 40, 45,
          34, 46, 34, 46, 31, 43, 31, 43, 33, 45, 37, 45, 38, 50, 38, 50
        ],
        drums: dr('B.K.S.HOK.K.S.HOK.S.K.S.KSKSSTTT')
      },
      {
        lead: [
          74, 77, 81, 86, 81, 77, 74, 77, 73, 76, 81, 85, 81, 76, 73, 76,
          70, 74, 77, 82, 77, 74, 70, 74, 73, 76, 79, 81, 85, 88, 93, 0
        ],
        chords: [
          62, 0, 0, 0, 62, 0, 0, 0, 57, 0, 0, 0, 57, 0, 0, 0,
          58, 0, 0, 0, 58, 0, 0, 0, 57, 0, 57, 0, 57, 0, 57, 0
        ],
        chordQuality: dr('m...m...7...7...M...M...o.o.o.o.'),
        bass: [
          38, 50, 38, 50, 38, 50, 41, 45, 33, 45, 33, 45, 33, 45, 37, 40,
          34, 46, 34, 46, 34, 46, 38, 41, 33, 45, 37, 45, 40, 45, 43, 45
        ],
        drums: dr('K.K.S.K.K.K.S.K.K.K.S.K.K.S.STTT')
      }
    ]
  },

  // 5. HIGH SCORE VICTORY: "HALL OF CHAMPIONS" (126 BPM Triumphant Pinball Fantasies Funk!)
  highscore: {
    bpm: 126,
    leadInst: 'synth_brass',
    arpMode: false,
    order: [0, 1, 0, 1],
    patterns: [
      {
        lead: [
          72, 0, 76, 79, 84, 0, 83, 79, 81, 0, 79, 76, 74, 0, 79, 0,
          76, 0, 79, 81, 84, 0, 86, 0, 88, 0, 84, 0, 79, 0, 0, 0
        ],
        chords: [
          60, 0, 0, 60, 0, 0, 60, 0, 57, 0, 0, 57, 0, 0, 55, 0,
          53, 0, 0, 53, 0, 0, 55, 0, 60, 0, 0, 60, 0, 0, 55, 0
        ],
        chordQuality: dr('o..M..M.m..m..M.M..M..M.o..M..M.'),
        bass: [
          36, 0, 48, 36, 40, 0, 43, 48, 33, 0, 45, 33, 35, 0, 43, 47,
          41, 0, 53, 41, 43, 0, 47, 50, 36, 0, 48, 36, 43, 0, 47, 43
        ],
        drums: dr('B.H.S.HOK.H.S.H.K.H.S.HOK.H.S.HT')
      },
      {
        lead: [
          84, 0, 86, 88, 91, 0, 88, 84, 86, 0, 84, 81, 79, 0, 81, 84,
          86, 0, 84, 83, 79, 0, 83, 86, 84, 0, 0, 79, 84, 0, 0, 0
        ],
        chords: [
          53, 0, 0, 53, 0, 0, 53, 0, 55, 0, 0, 55, 0, 0, 55, 0,
          57, 0, 0, 57, 0, 0, 55, 0, 60, 0, 0, 0, 60, 0, 0, 0
        ],
        chordQuality: dr('M..M..M.M..M..M.m..m..M.o...o...'),
        bass: [
          41, 0, 53, 41, 45, 0, 48, 53, 43, 0, 55, 43, 47, 0, 50, 55,
          33, 0, 45, 33, 43, 0, 47, 50, 36, 0, 36, 36, 48, 0, 43, 45
        ],
        drums: dr('K.H.S.HOK.K.S.HOK.H.S.H.K.S.STTT')
      }
    ]
  }
};

export class MusicTracker {
  private readonly samples = new AmigaSampleBank();
  private currentTrack: MusicTrackId | null = null;
  private orderPos = 0;
  private stepIndex = 0;
  private nextStepTime = 0;
  private timerId: number | null = null;

  public start(ctx: AudioContext, dest: AudioNode, track: MusicTrackId): void {
    if (this.currentTrack === track && this.timerId !== null) return;
    this.stop();
    this.samples.ensureBuilt(ctx);
    this.currentTrack = track;
    this.orderPos = 0;
    this.stepIndex = 0;
    this.nextStepTime = ctx.currentTime + 0.04;

    this.timerId = window.setInterval(() => {
      if (!this.currentTrack) return;
      const song = SONGS[this.currentTrack];
      const stepSec = 60 / song.bpm / 4; // 16th-note ProTracker tick

      while (this.nextStepTime < ctx.currentTime + 0.14) {
        const patternIdx = song.order[this.orderPos % song.order.length];
        const pat = song.patterns[patternIdx];
        this.scheduleStep(ctx, dest, song, pat, this.stepIndex, this.nextStepTime, stepSec);

        this.nextStepTime += stepSec;
        this.stepIndex++;
        if (this.stepIndex >= 32) {
          this.stepIndex = 0;
          this.orderPos = (this.orderPos + 1) % song.order.length;
        }
      }
    }, 25);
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
    song: ModSong,
    pat: ModPattern,
    idx: number,
    t: number,
    stepSec: number
  ): void {
    // Channel 1 (Right-panned): Soaring Lead + classic Amiga 3-step channel echo!
    const leadNote = pat.lead[idx];
    if (leadNote > 0) {
      const inst = pat.leadInst ?? song.leadInst;
      this.triggerSample(ctx, dest, inst, midiToRate(leadNote, 60), 0.28, 0.32, t, stepSec * 2.4);
      // Classic Amiga tracker fake-delay echo on opposite ear!
      this.triggerSample(
        ctx,
        dest,
        inst,
        midiToRate(leadNote, 60),
        0.09,
        -0.38,
        t + stepSec * 3,
        stepSec * 1.6
      );
    }

    // Channel 2 (Left-panned): Dance Piano Chords / ProTracker 0xy Fast Arpeggios / ST-01 Orch Hits!
    const chordRoot = pat.chords[idx];
    const quality = pat.chordQuality[idx];
    if (chordRoot > 0 && quality && quality !== '.') {
      if (quality === 'o') {
        this.triggerSample(ctx, dest, 'orch_hit', midiToRate(chordRoot, 60), 0.34, -0.25, t, 0.42);
      } else {
        const intervals =
          quality === 'm'
            ? [0, 3, 7]
            : quality === '7'
            ? [0, 4, 7, 10]
            : quality === '5'
            ? [0, 7, 12]
            : [0, 4, 7];

        if (song.arpMode) {
          // Authentic ProTracker 0xy rapid chord arpeggio!
          const subDur = stepSec / 2;
          for (let k = 0; k < 3; k++) {
            const note = chordRoot + intervals[k % intervals.length] + (k === 2 ? 12 : 0);
            this.triggerSample(
              ctx,
              dest,
              'dance_piano',
              midiToRate(note, 60),
              0.16,
              -0.42,
              t + k * subDur,
              subDur * 1.5
            );
          }
        } else {
          // Lush 3-note Amiga Korg M1 Dance Piano stab!
          for (const iv of intervals) {
            this.triggerSample(
              ctx,
              dest,
              'dance_piano',
              midiToRate(chordRoot + iv, 60),
              0.12,
              -0.4,
              t,
              stepSec * 2.1
            );
          }
        }
      }
    }

    // Channel 3 (Left-center): Punchy Funky Amiga Slap Bass!
    const bassNote = pat.bass[idx];
    if (bassNote > 0) {
      this.triggerSample(ctx, dest, 'slap_bass', midiToRate(bassNote, 36), 0.42, -0.15, t, stepSec * 1.6);
    }

    // Channel 4 (Right-center): Crisp Sampled Amiga/909 Percussion!
    const drum = pat.drums[idx];
    if (drum && drum !== '.') {
      switch (drum) {
        case 'K':
          this.triggerSample(ctx, dest, 'kick', 1.0, 0.48, 0.05, t);
          break;
        case 'S':
          this.triggerSample(ctx, dest, 'snare', 1.0, 0.36, 0.16, t);
          break;
        case 'H':
          this.triggerSample(ctx, dest, 'hat_c', 1.0, 0.18, 0.25, t);
          break;
        case 'O':
          this.triggerSample(ctx, dest, 'hat_o', 1.0, 0.22, 0.25, t);
          break;
        case 'C':
          this.triggerSample(ctx, dest, 'crash', 1.0, 0.3, 0.28, t);
          break;
        case 'B':
          // Big chorus downbeat: Kick + Crash together!
          this.triggerSample(ctx, dest, 'kick', 1.0, 0.5, 0.05, t);
          this.triggerSample(ctx, dest, 'crash', 1.0, 0.32, 0.25, t);
          break;
        case 'T': {
          // Descending pitch tom fill across the last 4 steps!
          const pitch = idx >= 30 ? 0.78 : idx >= 28 ? 0.96 : 1.15;
          this.triggerSample(ctx, dest, 'tom', pitch, 0.38, (idx % 2 === 0 ? -0.3 : 0.3), t);
          break;
        }
      }
    }
  }

  private triggerSample(
    ctx: AudioContext,
    dest: AudioNode,
    name: SampleName,
    rate: number,
    volume: number,
    pan: number,
    startTime: number,
    maxDur?: number
  ): void {
    const buf = this.samples.get(name);
    if (!buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(Math.max(0.25, Math.min(4.0, rate)), startTime);

    // Warm Amiga 500 hardware Paula low-pass filter (~6.5 kHz) for authentic retro glue
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(name === 'hat_c' || name === 'hat_o' || name === 'crash' ? 9500 : 6200, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    const dur = maxDur ? Math.min(maxDur, buf.duration / rate) : buf.duration / rate;
    if (maxDur && dur > 0.03) {
      gain.gain.setValueAtTime(volume, startTime + Math.max(0.01, dur - 0.025));
      gain.gain.linearRampToValueAtTime(0.001, startTime + dur);
    }

    src.connect(filter);
    filter.connect(gain);

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, startTime);
      gain.connect(panner);
      panner.connect(dest);
    } else {
      gain.connect(dest);
    }

    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }
}
