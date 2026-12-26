import type { AudioMode } from '../../types/game';
import type { MusicTrackId, SfxId } from '../../types/table';
import { MusicTracker } from './MusicTracker';
import { SoundEffects } from './SoundEffects';

export class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private readonly tracker = new MusicTracker();
  private readonly sfx = new SoundEffects();

  private mode: AudioMode = 'music_sfx';
  private musicVolume = 0.55;
  private sfxVolume = 0.78;
  private desiredTrack: MusicTrackId | null = null;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyGains();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.desiredTrack && this.mode === 'music_sfx' && this.musicGain) {
      this.tracker.start(this.ctx, this.musicGain, this.desiredTrack);
    }
  }

  public configure(mode: AudioMode, musicVolume: number, sfxVolume: number): void {
    this.mode = mode;
    this.musicVolume = musicVolume;
    this.sfxVolume = sfxVolume;
    this.applyGains();

    if (mode !== 'music_sfx') {
      this.tracker.stop();
    } else if (this.ctx && this.musicGain && this.desiredTrack) {
      this.tracker.start(this.ctx, this.musicGain, this.desiredTrack);
    }
  }

  public setMusicTrack(track: MusicTrackId | null): void {
    this.desiredTrack = track;
    if (!track || this.mode !== 'music_sfx') {
      this.tracker.stop();
      return;
    }
    if (this.ctx && this.musicGain) {
      this.tracker.start(this.ctx, this.musicGain, track);
    }
  }

  public playSfx(id: SfxId): void {
    if (this.mode === 'mute') return;
    if (!this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.sfx.play(this.ctx, this.sfxGain, id);
  }

  private applyGains(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const mVol = this.mode === 'music_sfx' ? this.musicVolume : 0;
    const sVol = this.mode === 'mute' ? 0 : this.sfxVolume;
    this.musicGain.gain.setTargetAtTime(mVol, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.01);
  }
}
