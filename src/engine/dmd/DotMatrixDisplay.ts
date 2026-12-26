import type { DmdBannerRequest } from '../../types/table';
import { drawDmdAnimationBackdrop } from './DmdAnimations';
import { drawBitmapTextToDmd, measureBitmapText } from './DmdFont';

export const DMD_WIDTH = 128;
export const DMD_HEIGHT = 32;

// Authentic 4-shade WPC / Pinball Fantasies amber plasma LED palette
const AMBER_SHADES = ['#180800', '#5E2000', '#CC5A00', '#FFBE33'];

interface ActiveBanner extends DmdBannerRequest {
  elapsed: number;
}

export interface DmdHudState {
  playerNumber: number;
  totalPlayers: number;
  ballNumber: number;
  maxBalls: number;
  score: number;
  bonusMultiplier: number;
  modeLine: string;
  ballSaveActive: boolean;
  allPlayerScores?: number[];
}

export class DotMatrixDisplay {
  public readonly width = DMD_WIDTH;
  public readonly height = DMD_HEIGHT;
  public readonly buffer = new Uint8Array(DMD_WIDTH * DMD_HEIGHT);

  private activeBanner: ActiveBanner | null = null;
  private queue: DmdBannerRequest[] = [];
  private overrideRenderer:
    | ((buf: Uint8Array, w: number, h: number, time: number) => void)
    | null = null;
  private time = 0;

  public clearQueue(): void {
    this.activeBanner = null;
    this.queue = [];
    this.overrideRenderer = null;
  }

  public setOverride(
    renderer: ((buf: Uint8Array, w: number, h: number, time: number) => void) | null
  ): void {
    this.overrideRenderer = renderer;
  }

  public pushBanner(req: DmdBannerRequest): void {
    if (this.activeBanner && req.priority >= this.activeBanner.priority) {
      this.activeBanner = { ...req, elapsed: 0 };
      return;
    }
    // Keep queue bounded so bursts never lag behind gameplay
    if (this.queue.length >= 4) {
      this.queue.shift();
    }
    this.queue.push(req);
    this.queue.sort((a, b) => b.priority - a.priority);
  }

  public update(dt: number, hud: DmdHudState): void {
    this.time += dt;
    this.buffer.fill(0);

    if (this.overrideRenderer) {
      this.overrideRenderer(this.buffer, this.width, this.height, this.time);
      return;
    }

    if (this.activeBanner) {
      this.activeBanner.elapsed += dt;
      if (this.activeBanner.elapsed >= this.activeBanner.duration) {
        this.activeBanner = null;
      }
    }

    if (!this.activeBanner && this.queue.length > 0) {
      const next = this.queue.shift()!;
      this.activeBanner = { ...next, elapsed: 0 };
    }

    if (this.activeBanner) {
      this.renderBanner(this.activeBanner);
    } else {
      this.renderScoreHud(hud);
    }
  }

  private renderBanner(banner: ActiveBanner): void {
    if (banner.animation) {
      drawDmdAnimationBackdrop(
        this.buffer,
        this.width,
        this.height,
        banner.animation,
        banner.elapsed
      );
    }

    const flashOff = banner.flash && Math.floor(banner.elapsed * 12) % 2 === 1;
    const titleShade: 1 | 2 | 3 = flashOff ? 2 : 3;

    if (banner.subtitle) {
      const titleW = measureBitmapText(banner.title, 1);
      const subW = measureBitmapText(banner.subtitle, 1);
      const tx = Math.floor((this.width - titleW) / 2);
      const sx = Math.floor((this.width - subW) / 2);
      drawBitmapTextToDmd(this.buffer, this.width, this.height, banner.title, tx, 6, titleShade, 1);
      drawBitmapTextToDmd(this.buffer, this.width, this.height, banner.subtitle, sx, 19, 2, 1);
    } else {
      const canDouble = measureBitmapText(banner.title, 2) <= this.width - 8;
      const scale = canDouble ? 2 : 1;
      const tw = measureBitmapText(banner.title, scale);
      const tx = Math.floor((this.width - tw) / 2);
      const ty = Math.floor((this.height - 7 * scale) / 2);
      drawBitmapTextToDmd(this.buffer, this.width, this.height, banner.title, tx, ty, titleShade, scale);
    }
  }

  private renderScoreHud(hud: DmdHudState): void {
    // Top bar: Player & Ball info
    const leftLabel =
      hud.totalPlayers > 1 ? `P${hud.playerNumber}/${hud.totalPlayers}` : 'PLAYER 1';
    const rightLabel = `BALL ${hud.ballNumber}/${hud.maxBalls}`;
    drawBitmapTextToDmd(this.buffer, this.width, this.height, leftLabel, 3, 1, 2, 1);
    const rw = measureBitmapText(rightLabel, 1);
    drawBitmapTextToDmd(
      this.buffer,
      this.width,
      this.height,
      rightLabel,
      this.width - rw - 3,
      1,
      2,
      1
    );

    // Center: Huge crisp score readout with clear separation from top status row
    const scoreStr = formatScore(hud.score);
    const useDouble = measureBitmapText(scoreStr, 2) <= this.width - 4;
    if (useDouble) {
      const sw = measureBitmapText(scoreStr, 2);
      drawBitmapTextToDmd(
        this.buffer,
        this.width,
        this.height,
        scoreStr,
        Math.floor((this.width - sw) / 2),
        12,
        3,
        2
      );
    } else {
      const sw = measureBitmapText(scoreStr, 1);
      drawBitmapTextToDmd(
        this.buffer,
        this.width,
        this.height,
        scoreStr,
        Math.floor((this.width - sw) / 2),
        12,
        3,
        1
      );
    }

    // Bottom status bar (only when single-scale score or bottom 6px ribbon)
    const bottomText = hud.ballSaveActive && Math.floor(this.time * 6) % 2 === 0
      ? 'BALL SAVER LIT'
      : hud.modeLine || `BONUS ${hud.bonusMultiplier}X`;
    if (!useDouble) {
      const bw = measureBitmapText(bottomText, 1);
      drawBitmapTextToDmd(
        this.buffer,
        this.width,
        this.height,
        bottomText,
        Math.floor((this.width - bw) / 2),
        23,
        2,
        1
      );
    } else {
      // Subtle multiplier indicator dots along bottom edge
      for (let x = 2; x < this.width - 2; x += 2) {
        this.buffer[30 * this.width + x] = 1;
      }
      if (hud.ballSaveActive && Math.floor(this.time * 8) % 2 === 0) {
        for (let x = 2; x < this.width - 2; x += 2) {
          this.buffer[30 * this.width + x] = 3;
        }
      }
    }
  }

  public renderToCanvas(
    ctx: CanvasRenderingContext2D,
    destX: number,
    destY: number,
    destW: number,
    destH: number
  ): void {
    // Riveted steel bezel around DMD panel
    ctx.fillStyle = '#080504';
    ctx.fillRect(destX, destY, destW, destH);
    ctx.strokeStyle = '#3c4252';
    ctx.lineWidth = 1;
    ctx.strokeRect(destX + 0.5, destY + 0.5, destW - 1, destH - 1);

    const padX = 4;
    const padY = 2;
    const innerW = destW - padX * 2;
    const innerH = destH - padY * 2;
    const cellW = innerW / this.width;
    const cellH = innerH / this.height;
    const dotW = Math.max(1, Math.floor(cellW * 0.82));
    const dotH = Math.max(1, Math.floor(cellH * 0.82));

    for (let y = 0; y < this.height; y++) {
      const py = Math.floor(destY + padY + y * cellH);
      const rowOffset = y * this.width;
      for (let x = 0; x < this.width; x++) {
        const shade = this.buffer[rowOffset + x];
        ctx.fillStyle = AMBER_SHADES[shade];
        ctx.fillRect(Math.floor(destX + padX + x * cellW), py, dotW, dotH);
      }
    }
  }
}

export function formatScore(score: number): string {
  return Math.max(0, Math.floor(score))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
