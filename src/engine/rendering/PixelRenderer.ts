import type { ScanlineMode } from '../../types/game';

export class PixelRenderer {
  private readonly displayCanvas: HTMLCanvasElement;
  private readonly displayCtx: CanvasRenderingContext2D;
  private bufferCanvas: HTMLCanvasElement;
  private bufferCtx: CanvasRenderingContext2D;
  private logicalW = 320;
  private logicalH = 240;

  constructor(displayCanvas: HTMLCanvasElement) {
    this.displayCanvas = displayCanvas;
    this.displayCtx = displayCanvas.getContext('2d')!;
    this.displayCtx.imageSmoothingEnabled = false;

    this.bufferCanvas = document.createElement('canvas');
    this.bufferCanvas.width = this.logicalW;
    this.bufferCanvas.height = this.logicalH;
    this.bufferCtx = this.bufferCanvas.getContext('2d')!;
    this.bufferCtx.imageSmoothingEnabled = false;
  }

  public setLogicalResolution(width: number, height: number): void {
    if (this.logicalW === width && this.logicalH === height) return;
    this.logicalW = width;
    this.logicalH = height;
    this.bufferCanvas.width = width;
    this.bufferCanvas.height = height;
    this.bufferCtx.imageSmoothingEnabled = false;
    this.resizeToWindow();
  }

  public getBufferContext(): CanvasRenderingContext2D {
    this.bufferCtx.imageSmoothingEnabled = false;
    return this.bufferCtx;
  }

  public getLogicalSize(): { width: number; height: number } {
    return { width: this.logicalW, height: this.logicalH };
  }

  public resizeToWindow(): void {
    const pad = 16;
    const availW = Math.max(320, window.innerWidth - pad);
    const availH = Math.max(240, window.innerHeight - pad);

    const scaleX = availW / this.logicalW;
    const scaleY = availH / this.logicalH;
    const rawScale = Math.min(scaleX, scaleY);

    // Prefer crisp half-integer/integer upscaling when enlarged, or exact aspect fit when taller than screen!
    const scale = rawScale >= 2 ? Math.floor(rawScale * 2) / 2 : rawScale;
    const outW = Math.max(240, Math.round(this.logicalW * scale));
    const outH = Math.max(240, Math.round(this.logicalH * scale));

    this.displayCanvas.width = outW;
    this.displayCanvas.height = outH;
    this.displayCanvas.style.width = `${outW}px`;
    this.displayCanvas.style.height = `${outH}px`;
    this.displayCtx.imageSmoothingEnabled = false;
  }

  public screenToLogical(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.displayCanvas.getBoundingClientRect();
    const rx = (clientX - rect.left) / Math.max(1, rect.width);
    const ry = (clientY - rect.top) / Math.max(1, rect.height);
    return {
      x: rx * this.logicalW,
      y: ry * this.logicalH
    };
  }

  public present(scanlines: ScanlineMode): void {
    const outW = this.displayCanvas.width;
    const outH = this.displayCanvas.height;
    this.displayCtx.imageSmoothingEnabled = false;
    this.displayCtx.clearRect(0, 0, outW, outH);
    this.displayCtx.drawImage(this.bufferCanvas, 0, 0, outW, outH);

    if (scanlines !== 'off') {
      const alpha = scanlines === 'classic' ? 0.28 : 0.13;
      const step = Math.max(2, Math.round(outH / this.logicalH));
      this.displayCtx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
      for (let y = 0; y < outH; y += step) {
        this.displayCtx.fillRect(0, y + Math.floor(step / 2), outW, Math.max(1, Math.floor(step / 2)));
      }
    }
  }
}
