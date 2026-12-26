import { drawPixelText } from '../engine/dmd/DmdFont';
import { fillVerticalDitherGradient } from '../engine/rendering/PixelPrimitives';

export class BootScreen {
  private logoImg: HTMLImageElement | null = null;
  private logoLoaded = false;

  constructor() {
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.src = './assets/nmp_logo.jpg';
      img.onload = () => {
        this.logoImg = img;
        this.logoLoaded = true;
      };
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    fillVerticalDitherGradient(ctx, 0, 0, w, h, ['#04050c', '#0b0e20', '#120d26', '#04050c']);

    if (this.logoLoaded && this.logoImg) {
      // Fit 16:9 pixel-art logo cleanly in top/middle
      const targetW = w;
      const targetH = Math.round((w * 9) / 16);
      const y = Math.floor((h - targetH) / 2) - 8;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.logoImg, 0, y, targetW, targetH);

      // Animated diagonal chrome sparkle sweep over logo
      const sweepX = ((time * 140) % (w + 90)) - 45;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.moveTo(sweepX, y);
      ctx.lineTo(sweepX + 18, y);
      ctx.lineTo(sweepX - 10, y + targetH);
      ctx.lineTo(sweepX - 28, y + targetH);
      ctx.closePath();
      ctx.fill();
    } else {
      // Deterministic pure pixel-art fallback if image hasn't loaded
      drawPixelText(ctx, 'NEW MILLENIUM', w / 2, h * 0.34, '#ffce48', 2, 'center', '#1b0d06');
      drawPixelText(ctx, 'PINBALL', w / 2, h * 0.48, '#7ad8ff', 3, 'center', '#0c1830');
    }

    // Twinkling retro starfield
    for (let i = 0; i < 16; i++) {
      const sx = (i * 47 + 13) % w;
      const sy = (i * 29 + 7) % (h - 24);
      if (Math.floor(time * 5 + i) % 3 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    // Bottom blinking arcade start prompt
    if (Math.floor(time * 2.5) % 2 === 0) {
      drawPixelText(ctx, 'PRESS ENTER OR CLICK TO PLAY', w / 2, h - 22, '#ffbe33', 1, 'center', '#000000');
    }
    drawPixelText(ctx, '1994-2000 DIGITAL ARCADE ENGINE', w / 2, h - 10, '#7c88a0', 1, 'center');
  }
}
