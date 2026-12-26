import { drawPixelText } from '../engine/dmd/DmdFont';
import { drawBevelBox, fillVerticalDitherGradient } from '../engine/rendering/PixelPrimitives';

export class LoadingScreen {
  private bgImg: HTMLImageElement | null = null;
  private bgLoaded = false;

  constructor() {
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.src = './assets/nmp_loading.jpg';
      img.onload = () => {
        this.bgImg = img;
        this.bgLoaded = true;
      };
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    tableTitle: string,
    progressPct: number,
    statusLabel: string,
    time: number
  ): void {
    fillVerticalDitherGradient(ctx, 0, 0, w, h, ['#10141e', '#1a2030', '#0c1018']);

    if (this.bgLoaded && this.bgImg) {
      ctx.imageSmoothingEnabled = false;
      // Preserve 4:3 aspect cleanly across logical screen
      const scale = Math.min(w / this.bgImg.width, h / this.bgImg.height);
      const dw = Math.round(this.bgImg.width * scale);
      const dh = Math.round(this.bgImg.height * scale);
      const dx = Math.floor((w - dw) / 2);
      const dy = Math.floor((h - dh) / 2);
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
    } else {
      drawPixelText(ctx, 'NEW MILLENIUM PINBALL', w / 2, 24, '#e0ecff', 2, 'center', '#121824');
      drawPixelText(ctx, tableTitle, w / 2, 68, '#ffbe33', 2, 'center', '#280a08');
    }

    // Live animated Amber LED progress bar overlay at bottom!
    const barBoxX = 16;
    const barBoxY = h - 42;
    const barBoxW = w - 32;
    const barBoxH = 34;

    drawBevelBox(ctx, barBoxX, barBoxY, barBoxW, barBoxH, '#161b24', '#4d586c', '#0b0e14');
    drawPixelText(
      ctx,
      `LOADING ${tableTitle}... ${Math.round(progressPct)}%`,
      barBoxX + 8,
      barBoxY + 5,
      '#ffbe33',
      1,
      'left',
      '#000'
    );

    // Recessed amber dot-matrix track
    const trackX = barBoxX + 8;
    const trackY = barBoxY + 15;
    const trackW = barBoxW - 16;
    const trackH = 10;
    ctx.fillStyle = '#140600';
    ctx.fillRect(trackX, trackY, trackW, trackH);

    const dots = Math.floor(trackW / 4);
    const filledDots = Math.round((Math.min(100, Math.max(0, progressPct)) / 100) * dots);
    for (let i = 0; i < dots; i++) {
      const lit = i < filledDots;
      const head = i === filledDots - 1 && Math.floor(time * 14) % 2 === 0;
      ctx.fillStyle = head ? '#fff0a0' : lit ? '#ff9911' : '#3a1400';
      ctx.fillRect(trackX + 2 + i * 4, trackY + 2, 3, 2);
      ctx.fillRect(trackX + 2 + i * 4, trackY + 6, 3, 2);
    }

    drawPixelText(ctx, statusLabel, w / 2, barBoxY + 27, '#b4c2d8', 1, 'center');
  }
}
