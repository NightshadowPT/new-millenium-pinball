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

  // Drop shadow — deeper & offset when soaring OVER wireform ramps (layer 1)!
  const shX = elevated ? Math.round(r * 0.65) : Math.round(r * 0.22);
  const shY = elevated ? Math.round(r * 0.95) : Math.round(r * 0.32);
  ctx.fillStyle = elevated ? 'rgba(0,0,0,0.52)' : 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.arc(cx + shX, cy + shY, r * 1.02, 0, Math.PI * 2);
  ctx.fill();

  // Crisp dark outer rim
  ctx.fillStyle = '#0f131c';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1, 0, Math.PI * 2);
  ctx.fill();

  // Metallic multi-band chrome sphere (matches painted chrome ball in MM_PixelVersion!)
  const grad = ctx.createRadialGradient(
    cx - r * 0.34,
    cy - r * 0.36,
    r * 0.1,
    cx,
    cy,
    r
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, '#dce6f4');
  grad.addColorStop(0.62, '#7d8ca2');
  grad.addColorStop(0.86, '#394252');
  grad.addColorStop(1, '#1a202c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Warm gold-crimson playfield bounce rim on bottom edge
  ctx.strokeStyle = 'rgba(235, 165, 80, 0.45)';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, 0.35, Math.PI - 0.35);
  ctx.stroke();

  // Crisp pixel specular glint
  const glintSize = Math.max(2, Math.round(r * 0.3));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - Math.round(r * 0.48), cy - Math.round(r * 0.48), glintSize, glintSize);
}

export function drawPixelFlipper(ctx: CanvasRenderingContext2D, flipper: Flipper): void {
  const tip = getFlipperTip(flipper);
  const dx = tip.x - flipper.pivotX;
  const dy = tip.y - flipper.pivotY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  const drawTaper = (extraRadius: number, fill: string): void => {
    const r0 = Math.max(1, flipper.baseRadius + extraRadius);
    const r1 = Math.max(1, flipper.tipRadius + extraRadius);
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

  // Shadow underneath bat
  ctx.save();
  ctx.translate(3, 5);
  drawTaper(1.2, 'rgba(0,0,0,0.52)');
  ctx.restore();

  // Dark outline + authentic Williams Medieval Madness bright GOLD-YELLOW rubber + glossy ivory bat!
  drawTaper(1.8, '#140c08');
  drawTaper(0.2, '#f5c224'); // Bright yellow rubber sleeve matching MM_PixelVersion.webp!
  drawTaper(-2.6, '#d69614');
  drawTaper(-3.6, '#fff2c2'); // Sculpted ivory-gold inner bat

  // Crisp top glossy highlight ridge
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(flipper.pivotX + dx * 0.14, flipper.pivotY + dy * 0.14 - 1.5);
  ctx.lineTo(flipper.pivotX + dx * 0.86, flipper.pivotY + dy * 0.86 - 1.5);
  ctx.stroke();

  // Metallic bolt pivot cap
  ctx.fillStyle = '#2a303c';
  ctx.beginPath();
  ctx.arc(flipper.pivotX, flipper.pivotY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8effa';
  ctx.beginPath();
  ctx.arc(flipper.pivotX - 1, flipper.pivotY - 1, 3, 0, Math.PI * 2);
  ctx.fill();
}
