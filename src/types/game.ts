export type ViewportMode = 'classic_scroll' | 'hires_scroll' | 'full_table';
export type TableAngle = 'relaxed' | 'normal' | 'steep';
export type ScrollMode = 'smooth' | 'locked';
export type ScanlineMode = 'off' | 'subtle' | 'classic';
export type AudioMode = 'music_sfx' | 'sfx_only' | 'mute';
export type BallSaverMode = 'off' | 'standard' | 'generous';

export type AppScreen =
  | 'boot'
  | 'menu'
  | 'options'
  | 'highscores'
  | 'controls'
  | 'loading'
  | 'playing'
  | 'initials';

export type InputAction =
  | 'leftFlipper'
  | 'rightFlipper'
  | 'plunger'
  | 'nudgeUp'
  | 'nudgeLeft'
  | 'nudgeRight'
  | 'trollBomb'
  | 'pause'
  | 'cycleView'
  | 'toggleMusic';

export interface KeyBindings {
  leftFlipper: string[];
  rightFlipper: string[];
  plunger: string[];
  nudgeUp: string[];
  nudgeLeft: string[];
  nudgeRight: string[];
  trollBomb: string[];
  pause: string[];
  cycleView: string[];
  toggleMusic: string[];
}

export interface GameOptions {
  ballsPerGame: 3 | 5;
  tableAngle: TableAngle;
  viewportMode: ViewportMode;
  scrollMode: ScrollMode;
  scanlines: ScanlineMode;
  audioMode: AudioMode;
  musicVolume: number;
  sfxVolume: number;
  ballSaver: BallSaverMode;
  keyBindings: KeyBindings;
}

export interface HighScoreEntry {
  initials: string;
  score: number;
  dateIso: string;
}

export interface ChampionRecord {
  id: string;
  title: string;
  initials: string;
  value: number;
  unitLabel: string;
}

export interface TableLeaderboard {
  highScores: HighScoreEntry[];
  champions: ChampionRecord[];
}

export interface FrameInput {
  leftFlipper: boolean;
  rightFlipper: boolean;
  leftFlipperJustPressed: boolean;
  rightFlipperJustPressed: boolean;
  plungerHeld: boolean;
  plungerJustReleased: boolean;
  nudgeUpJustPressed: boolean;
  nudgeLeftJustPressed: boolean;
  nudgeRightJustPressed: boolean;
  trollBombJustPressed: boolean;
  flipperHoldDuration: number;
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  leftFlipper: ['ShiftLeft', 'KeyZ', 'ArrowLeft'],
  rightFlipper: ['ShiftRight', 'Slash', 'ArrowRight'],
  plunger: ['ArrowDown', 'Enter'],
  nudgeUp: ['Space', 'ArrowUp'],
  nudgeLeft: ['KeyX', 'KeyA'],
  nudgeRight: ['Period', 'KeyD'],
  trollBomb: ['KeyB'],
  pause: ['KeyP'],
  cycleView: ['KeyV', 'F10'],
  toggleMusic: ['KeyM']
};

export const DEFAULT_OPTIONS: GameOptions = {
  ballsPerGame: 3,
  tableAngle: 'normal',
  viewportMode: 'hires_scroll',
  scrollMode: 'smooth',
  scanlines: 'subtle',
  audioMode: 'music_sfx',
  musicVolume: 0.55,
  sfxVolume: 0.78,
  ballSaver: 'standard',
  keyBindings: DEFAULT_KEY_BINDINGS
};

export function gravityForAngle(angle: TableAngle): number {
  switch (angle) {
    case 'relaxed':
      return 920;
    case 'steep':
      return 1340;
    case 'normal':
    default:
      return 1120;
  }
}

export function ballSaverSeconds(mode: BallSaverMode): number {
  switch (mode) {
    case 'off':
      return 0;
    case 'generous':
      return 15;
    case 'standard':
    default:
      return 10;
  }
}
