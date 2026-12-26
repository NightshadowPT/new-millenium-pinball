import type { ScrollMode, ViewportMode } from '../types/game';
import type { Ball } from '../types/physics';
import { clamp } from '../engine/physics/GeometryMath';

export interface ViewportSpec {
  logicalWidth: number;
  logicalHeight: number;
  dmdHeight: number;
  playfieldViewportHeight: number;
  playfieldOffsetX: number;
}

// Native HD 1:1 viewports for the 672x1523 pixel-art playfield!
export function getViewportSpec(mode: ViewportMode): ViewportSpec {
  switch (mode) {
    case 'classic_scroll':
      return {
        logicalWidth: 672,
        logicalHeight: 620,
        dmdHeight: 96,
        playfieldViewportHeight: 524,
        playfieldOffsetX: 0
      };
    case 'hires_scroll':
      return {
        logicalWidth: 720,
        logicalHeight: 860,
        dmdHeight: 104,
        playfieldViewportHeight: 756,
        playfieldOffsetX: 24
      };
    case 'full_table':
    default:
      return {
        logicalWidth: 672,
        logicalHeight: 1627,
        dmdHeight: 104,
        playfieldViewportHeight: 1523,
        playfieldOffsetX: 0
      };
  }
}

export class CameraController {
  public y = 760;
  public shakeX = 0;
  public shakeY = 0;
  private shakeIntensity = 0;

  public resetToBottom(tableHeight: number, mode: ViewportMode): void {
    const spec = getViewportSpec(mode);
    this.y = Math.max(0, tableHeight - spec.playfieldViewportHeight);
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeIntensity = 0;
  }

  public triggerShake(intensity: number): void {
    this.shakeIntensity = Math.min(14, Math.max(this.shakeIntensity, intensity * 2.1));
  }

  public update(
    balls: Ball[],
    tableHeight: number,
    mode: ViewportMode,
    scrollMode: ScrollMode,
    dt: number
  ): void {
    const spec = getViewportSpec(mode);
    const maxY = Math.max(0, tableHeight - spec.playfieldViewportHeight);

    if (maxY === 0) {
      this.y = 0;
    } else if (balls.length > 0) {
      // Focus on the lowest (most urgent near flippers) active ball during multiball!
      let focus = balls[0];
      for (const b of balls) {
        if (b.y > focus.y) focus = b;
      }

      // Smooth Pinball Fantasies velocity-predictive tracking; locks cleanly onto flippers below y=1060
      const leadY = focus.y + focus.vy * 0.12;
      let targetY = leadY - spec.playfieldViewportHeight * 0.52;
      if (focus.y > 1060) {
        targetY = maxY;
      }
      targetY = clamp(targetY, 0, maxY);

      if (scrollMode === 'locked') {
        this.y = targetY;
      } else {
        const smooth = 1 - Math.exp(-11.5 * dt);
        this.y += (targetY - this.y) * smooth;
      }
    }

    if (this.shakeIntensity > 0.1) {
      this.shakeX = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeY = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-16 * dt);
    } else {
      this.shakeIntensity = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }
}
