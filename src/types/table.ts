import type { ChampionRecord, FrameInput, HighScoreEntry } from './game';
import type { Ball, PhysicsEvent, TableGeometry } from './physics';

export type LampMode = 'off' | 'on' | 'blink' | 'fast_blink';

export interface LampSpec {
  id: string;
  x: number;
  y: number;
  color: string;
  radius: number;
  shape?: 'circle' | 'arrow' | 'diamond' | 'rect' | 'star' | 'crown';
  angle?: number;
  label?: string;
}

export interface BonusLine {
  label: string;
  count: number;
  each: number;
  subtotal: number;
}

export interface BonusBreakdown {
  lines: BonusLine[];
  baseTotal: number;
  multiplier: number;
  grandTotal: number;
}

export interface PlayerTableState {
  playerIndex: number;
  score: number;
  ballsPlayed: number;
  extraBallsPending: number;
  bonusMultiplier: number;
  holdBonusMultiplier: boolean;
  data: Record<string, unknown>;
}

export type MusicTrackId = 'menu' | 'main' | 'multiball' | 'wizard' | 'highscore';

export type SfxId =
  | 'flipper_up'
  | 'flipper_down'
  | 'bumper'
  | 'slingshot'
  | 'plunger_pull'
  | 'plunger_release'
  | 'target'
  | 'rollover'
  | 'ramp_whoosh'
  | 'wireform_drop'
  | 'saucer_enter'
  | 'saucer_eject'
  | 'drawbridge'
  | 'castle_gate'
  | 'castle_explode'
  | 'troll_pop'
  | 'troll_hit'
  | 'troll_bomb'
  | 'catapult'
  | 'cow_moo'
  | 'joust'
  | 'damsel'
  | 'jackpot'
  | 'extra_ball'
  | 'bonus_tick'
  | 'knocker'
  | 'tilt_warn'
  | 'tilt'
  | 'drain'
  | 'menu_move'
  | 'menu_select'
  | 'video_shoot'
  | 'video_hit';

export interface DmdBannerRequest {
  title: string;
  subtitle?: string;
  duration: number;
  priority: number;
  animation?:
    | 'castle'
    | 'explosion'
    | 'joust'
    | 'trolls'
    | 'cow'
    | 'dragon'
    | 'crown'
    | 'multiball'
    | 'merlin'
    | 'tilt'
    | 'extraball';
  flash?: boolean;
}

export interface TableRuntimeContext {
  addScore: (points: number) => void;
  awardExtraBall: () => void;
  spawnMultiball: (targetTotalBalls: number, ballSaveSeconds?: number) => void;
  activateBallSave: (seconds: number) => void;
  isBallSaveActive: () => boolean;
  getBallsInPlayCount: () => number;
  getActiveBalls: () => Ball[];
  setWallEnabled: (wallId: string, enabled: boolean) => void;
  setCircleEnabled: (circleId: string, enabled: boolean) => void;
  ejectCapturedBall: (ballId: number, vx: number, vy: number, layer?: 0 | 1, spawnX?: number, spawnY?: number) => void;
  launchBallOnRamp: (ballId: number, rampId: string, divertToTower?: boolean) => void;
  showDmdBanner: (req: DmdBannerRequest) => void;
  setDmdOverride: (renderer: ((buf: Uint8Array, w: number, h: number, time: number) => void) | null) => void;
  playSfx: (sfx: SfxId) => void;
  setMusicTrack: (track: MusicTrackId) => void;
  triggerScreenShake: (intensity: number) => void;
  triggerFlasher: (color: string, duration: number) => void;
  getTiltState: () => 'ok' | 'tilted';
}

export interface TablePlugin {
  readonly id: string;
  readonly slotIndex: 0 | 1 | 2 | 3;
  readonly title: string;
  readonly subtitle: string;
  readonly yearTag: string;
  readonly status: 'playable' | 'coming_soon';
  readonly accentColor: string;
  readonly width: number;
  readonly height: number;

  bakeAssets(onProgress: (pct: number, label: string) => void): Promise<void>;
  createGeometry(): TableGeometry;
  createInitialPlayerState(playerIndex: number): PlayerTableState;
  bindRuntime(ctx: TableRuntimeContext): void;
  setActivePlayerState(playerState: PlayerTableState): void;
  onStartBall(playerState: PlayerTableState, ballNumber: number, isExtraBall: boolean): void;
  onPhysicsEvent(event: PhysicsEvent): void;
  onUpdate(dt: number, input: FrameInput): void;
  onBallDrained(remainingBallsInPlay: number): void;
  onTilt(): void;
  computeEndOfBallBonus(playerState: PlayerTableState): BonusBreakdown;
  getStatusReportPages(playerState: PlayerTableState): Array<{ title: string; subtitle: string }>;
  extractChampionCandidates(playerState: PlayerTableState): Array<{ id: string; value: number }>;
  renderBase(ctx: CanvasRenderingContext2D): void;
  renderDynamicBelowBall(ctx: CanvasRenderingContext2D, time: number): void;
  renderDynamicAboveBall(ctx: CanvasRenderingContext2D, time: number): void;
  renderUpperRamps(ctx: CanvasRenderingContext2D): void;
  renderMenuPreview(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number): void;
  getDefaultHighScores(): HighScoreEntry[];
  getDefaultChampions(): ChampionRecord[];
}
