import type { ChampionRecord, FrameInput, HighScoreEntry } from '../types/game';
import type { PhysicsEvent, TableGeometry } from '../types/physics';
import type {
  BonusBreakdown,
  PlayerTableState,
  TablePlugin,
  TableRuntimeContext
} from '../types/table';
import { drawPixelText } from '../engine/dmd/DmdFont';
import { fillDitheredRect } from '../engine/rendering/PixelPrimitives';

export class ComingSoonTableSlot implements TablePlugin {
  public readonly id: string;
  public readonly slotIndex: 0 | 1 | 2 | 3;
  public readonly title: string;
  public readonly subtitle: string;
  public readonly yearTag: string;
  public readonly status = 'coming_soon' as const;
  public readonly accentColor: string;
  public readonly width = 320 as const;
  public readonly height = 576 as const;

  constructor(cfg: {
    id: string;
    slotIndex: 1 | 2 | 3;
    title: string;
    subtitle: string;
    accentColor: string;
  }) {
    this.id = cfg.id;
    this.slotIndex = cfg.slotIndex;
    this.title = cfg.title;
    this.subtitle = cfg.subtitle;
    this.yearTag = `DISK ${cfg.slotIndex + 1}`;
    this.accentColor = cfg.accentColor;
  }

  public async bakeAssets(): Promise<void> {}
  public createGeometry(): TableGeometry {
    throw new Error('Table slot not yet released');
  }
  public createInitialPlayerState(playerIndex: number): PlayerTableState {
    return {
      playerIndex,
      score: 0,
      ballsPlayed: 0,
      extraBallsPending: 0,
      bonusMultiplier: 1,
      holdBonusMultiplier: false,
      data: {}
    };
  }
  public bindRuntime(_ctx: TableRuntimeContext): void {}
  public setActivePlayerState(_playerState: PlayerTableState): void {}
  public onStartBall(): void {}
  public onPhysicsEvent(_event: PhysicsEvent): void {}
  public onUpdate(_dt: number, _input: FrameInput): void {}
  public onBallDrained(): void {}
  public onTilt(): void {}
  public computeEndOfBallBonus(): BonusBreakdown {
    return { lines: [], baseTotal: 0, multiplier: 1, grandTotal: 0 };
  }
  public getStatusReportPages(): Array<{ title: string; subtitle: string }> {
    return [];
  }
  public extractChampionCandidates(): Array<{ id: string; value: number }> {
    return [];
  }
  public renderBase(): void {}
  public renderDynamicBelowBall(): void {}
  public renderDynamicAboveBall(): void {}
  public renderUpperRamps(): void {}

  public renderMenuPreview(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    time: number
  ): void {
    // Riveted steel shutter bay for future expansion tables
    fillDitheredRect(ctx, x, y, w, h, '#171c26', '#252d3c', 0.45);
    ctx.fillStyle = '#0e1118';
    for (let sy = y + 5; sy < y + h - 4; sy += 6) {
      ctx.fillRect(x + 2, sy, w - 4, 2);
    }

    // Subtle colored LED accent bar
    const pulse = Math.floor(time * 2.5 + this.slotIndex) % 2 === 0;
    ctx.fillStyle = pulse ? this.accentColor : '#3a4254';
    ctx.fillRect(x + 8, y + h - 10, w - 16, 3);

    // Locked badge
    ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
    ctx.fillRect(x + 12, y + Math.floor(h / 2) - 8, w - 24, 15);
    ctx.strokeStyle = '#5a667c';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 12.5, y + Math.floor(h / 2) - 7.5, w - 25, 14);
    drawPixelText(ctx, 'COMING SOON', x + w / 2, y + Math.floor(h / 2) - 4, '#b8c4d8', 1, 'center');
  }

  public getDefaultHighScores(): HighScoreEntry[] {
    return [];
  }
  public getDefaultChampions(): ChampionRecord[] {
    return [];
  }
}
