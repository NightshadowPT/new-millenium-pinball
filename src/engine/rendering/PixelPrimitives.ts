import type { Flipper } from '../../types/physics';
import { getFlipperTip } from '../physics/FlipperSolver';

// Classic 4x4 ordered Bayer matrix for authentic 1993 Amiga / DOS VGA 256-color dithering
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

export function createPixelCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

export function fillDitheredRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colorA: string,
  colorB: string,
  ratio = 0.5
): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iw = Math.floor(w);
  const ih = Math.floor(h);
  const threshold = Math.round(ratio * 16);

  ctx.fillStyle = colorA;
  ctx.fillRect(ix, iy, iw, ih);

  ctx.fillStyle = colorB;
  for (let py = iy; py < iy + ih; py++) {
    const row = BAYER_4X4[((py % 4) + 4) % 4];
    for (let px = ix; px < ix + iw; px++) {
      if (row[((px % 4) + 4) % 4] < threshold) {
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }
}

export function fillVerticalDitherGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: string[]
): void {
  if (palette.length === 0 || h <= 0) return;
  if (palette.length === 1) {
    ctx.fillStyle = palette[0];
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    return;
  }
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iw = Math.floor(w);
  const ih = Math.floor(h);
  const bands = palette.length - 1;

  for (let py = 0; py < ih; py++) {
    const t = (py / Math.max(1, ih - 1)) * bands;
    const idx = Math.min(bands - 1, Math.floor(t));
    const frac = t - idx;
    const threshold = Math.round(frac * 16);
    const colA = palette[idx];
    const colB = palette[idx + 1];
    const row = BAYER_4X4[(iy + py) & 3];

    ctx.fillStyle = colA;
    ctx.fillRect(ix, iy + py, iw, 1);
    if (threshold > 0) {
      ctx.fillStyle = colB;
      for (let px = 0; px < iw; px++) {
        if (row[(ix + px) & 3] < threshold) {
          ctx.fillRect(ix + px, iy + py, 1, 1);
        }
      }
    }
  }
}

export function drawBevelBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  light: string,
  dark: string,
  border = '#090b10'
): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iw = Math.floor(w);
  const ih = Math.floor(h);

  ctx.fillStyle = border;
  ctx.fillRect(ix, iy, iw, ih);

  ctx.fillStyle = fill;
  ctx.fillRect(ix + 1, iy + 1, iw - 2, ih - 2);

  // Top & left highlight
  ctx.fillStyle = light;
  ctx.fillRect(ix + 1, iy + 1, iw - 3, 1);
  ctx.fillRect(ix + 1, iy + 1, 1, ih - 3);

  // Bottom & right shadow
  ctx.fillStyle = dark;
  ctx.fillRect(ix + 2, iy + ih - 2, iw - 3, 1);
  ctx.fillRect(ix + iw - 2, iy + 2, 1, ih - 3);
}

export function drawRivet(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  ctx.fillStyle = '#181c24';
  ctx.fillRect(ix, iy, 3, 3);
  ctx.fillStyle = '#7e889b';
  ctx.fillRect(ix, iy, 2, 2);
  ctx.fillStyle = '#d6e0f0';
  ctx.fillRect(ix, iy, 1, 1);
}

export function drawChromeBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  elevated: boolean
): void {
  const cx = Math.round(x);
  const cy = Math.round(y);
  const r = Math.round(radius);

  // Drop shadow (offset further when flying over elevated ramps!)
  const shX = elevated ? 4 : 1;
  const shY = elevated ? 6 : 2;
  ctx.fillStyle = elevated ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(cx + shX, cy + shY, r, 0, Math.PI * 2);
  ctx.fill();

  // Dark 1px steel rim
  ctx.fillStyle = '#141822';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Mid steel sphere
  ctx.fillStyle = '#6c798f';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Bright chrome body shifted top-left
  ctx.fillStyle = '#b9c8dc';
  ctx.beginPath();
  ctx.arc(cx - 1, cy - 1, r - 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Warm lower horizon bounce reflection (Amiga chrome look!)
  ctx.fillStyle = '#c88c48';
  ctx.fillRect(cx - 2, cy + 2, 4, 1);

  // Crisp pixel specular glint
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 3, cy - 3, 2, 2);
  ctx.fillRect(cx - 1, cy - 3, 1, 1);
}

export function drawPixelFlipper(ctx: CanvasRenderingContext2D, flipper: Flipper): void {
  const tip = getFlipperTip(flipper);
  const dx = tip.x - flipper.pivotX;
  const dy = tip.y - flipper.pivotY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  const drawTaper = (extraRadius: number, fill: string): void => {
    const r0 = flipper.baseRadius + extraRadius;
    const r1 = flipper.tipRadius + extraRadius;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(flipper.pivotX + nx * r0, flipper.pivotY + ny * r0);
    ctx.lineTo(tip.x + nx * r1, tip.y + ny * r1);
    ctx.arc(tip.x, tip.y, r1, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
    ctx.lineTo(flipper.pivotX - nx * r0, flipper.pivotY - ny * r0);
    ctx.arc(
      flipper.pivotX,
      flipper.pivotY,
      r0,
      Math.atan2(-ny, -nx),
      Math.atan2(ny, nx),
      false
    );
    ctx.closePath();
    ctx.fill();
  };

  // Shadow
  ctx.save();
  ctx.translate(1, 2);
  drawTaper(0.6, 'rgba(0,0,0,0.45)');
  ctx.restore();

  // Dark outline + crimson rubber band + ivory core + gold pivot screw
  drawTaper(1.0, '#120a0d');
  drawTaper(0.1, '#c81c24');
  drawTaper(-1.4, '#f2e4bd');

  // Center crease highlight
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(flipper.pivotX + dx * 0.14, flipper.pivotY + dy * 0.14 - 0.5);
  ctx.lineTo(flipper.pivotX + dx * 0.84, flipper.pivotY + dy * 0.84 - 0.5);
  ctx.stroke();

  // Metallic pivot cap
  ctx.fillStyle = '#404856';
  ctx.beginPath();
  ctx.arc(flipper.pivotX, flipper.pivotY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dce6f5';
  ctx.fillRect(Math.round(flipper.pivotX) - 1, Math.round(flipper.pivotY) - 1, 2, 2);
}
