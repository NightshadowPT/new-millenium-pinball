import type { ChampionRecord, FrameInput, HighScoreEntry } from '../../types/game';
import type { PhysicsEvent, TableGeometry } from '../../types/physics';
import type {
  BonusBreakdown,
  PlayerTableState,
  TablePlugin,
  TableRuntimeContext
} from '../../types/table';
import { MedievalArtBakery } from './mmArtBakery';
import { DEFAULT_MM_CHAMPIONS, DEFAULT_MM_HIGH_SCORES } from './mmConstants';
import { createMedievalMadnessGeometry } from './mmGeometry';
import {
  createDefaultMedievalData,
  MedievalMadnessRuleset
} from './mmRuleset';

export class MedievalMadnessPlugin implements TablePlugin {
  public readonly id = 'medieval_madness';
  public readonly slotIndex = 0 as const;
  public readonly title = 'MEDIEVAL MADNESS';
  public readonly subtitle = 'SIEGE THE KING OF PAYNE';
  public readonly yearTag = '1997 EDITION';
  public readonly status = 'playable' as const;
  public readonly accentColor = '#e83d2e';
  public readonly width = 320 as const;
  public readonly height = 576 as const;

  public readonly rules = new MedievalMadnessRuleset();
  public readonly art = new MedievalArtBakery();
  private geometry: TableGeometry = createMedievalMadnessGeometry();
  private plungerChargeRef = () => 0;

  public setPlungerReader(fn: () => number): void {
    this.plungerChargeRef = fn;
  }

  public async bakeAssets(onProgress: (pct: number, label: string) => void): Promise<void> {
    this.geometry = createMedievalMadnessGeometry();
    await this.art.bake(this.geometry, onProgress);
  }

  public createGeometry(): TableGeometry {
    this.geometry = createMedievalMadnessGeometry();
    return this.geometry;
  }

  public createInitialPlayerState(playerIndex: number): PlayerTableState {
    return {
      playerIndex,
      score: 0,
      ballsPlayed: 0,
      extraBallsPending: 0,
      bonusMultiplier: 1,
      holdBonusMultiplier: false,
      data: createDefaultMedievalData() as unknown as Record<string, unknown>
    };
  }

  public bindRuntime(ctx: TableRuntimeContext): void {
    this.rules.bindRuntime(ctx);
  }

  public setActivePlayerState(playerState: PlayerTableState): void {
    this.rules.setActivePlayerState(playerState);
  }

  public onStartBall(playerState: PlayerTableState, ballNumber: number, isExtraBall: boolean): void {
    this.rules.onStartBall(playerState, ballNumber, isExtraBall);
  }

  public onPhysicsEvent(event: PhysicsEvent): void {
    this.rules.onPhysicsEvent(event);
  }

  public onUpdate(dt: number, input: FrameInput): void {
    this.rules.onUpdate(dt, input);
  }

  public onBallDrained(remainingBallsInPlay: number): void {
    this.rules.onBallDrained(remainingBallsInPlay);
  }

  public onTilt(): void {
    this.rules.onTilt();
  }

  public computeEndOfBallBonus(playerState: PlayerTableState): BonusBreakdown {
    return this.rules.computeEndOfBallBonus(playerState);
  }

  public getStatusReportPages(playerState: PlayerTableState): Array<{ title: string; subtitle: string }> {
    return this.rules.getStatusReportPages(playerState);
  }

  public extractChampionCandidates(playerState: PlayerTableState): Array<{ id: string; value: number }> {
    return this.rules.extractChampionCandidates(playerState);
  }

  public renderBase(ctx: CanvasRenderingContext2D): void {
    if (this.art.baseCanvas) {
      ctx.drawImage(this.art.baseCanvas, 0, 0);
    }
  }

  public renderDynamicBelowBall(ctx: CanvasRenderingContext2D, time: number): void {
    this.art.renderDynamicBelowBall(
      ctx,
      this.geometry,
      this.rules.getData(),
      (id) => this.rules.getLampMode(id),
      time
    );
  }

  public renderDynamicAboveBall(ctx: CanvasRenderingContext2D, time: number): void {
    this.art.renderDynamicAboveBall(ctx, this.rules.getData(), this.plungerChargeRef(), time);
  }

  public renderUpperRamps(ctx: CanvasRenderingContext2D): void {
    if (this.art.upperRampsCanvas) {
      ctx.drawImage(this.art.upperRampsCanvas, 0, 0);
    }
  }

  public renderMenuPreview(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    time: number
  ): void {
    this.art.renderMenuPreview(ctx, x, y, w, h, time);
  }

  public getDefaultHighScores(): HighScoreEntry[] {
    return DEFAULT_MM_HIGH_SCORES;
  }

  public getDefaultChampions(): ChampionRecord[] {
    return DEFAULT_MM_CHAMPIONS;
  }
}
