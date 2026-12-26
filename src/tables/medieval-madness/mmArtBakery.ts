import type { TableGeometry } from '../../types/physics';
import type { LampMode, LampSpec } from '../../types/table';
import { MM_LAMPS } from './mmConstants';
import type { MedievalMadnessData } from './mmRuleset';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export class MedievalArtBakery {
  public baseImg: HTMLImageElement | null = null;
  public upperImg: HTMLImageElement | null = null;
  public drawbridgeImg: HTMLImageElement | null = null;
  public trollLeftImg: HTMLImageElement | null = null;
  public trollRightImg: HTMLImageElement | null = null;

  private preloadPromise: Promise<void>;

  constructor() {
    // Pre-fetch all 5 HD pixel layers at boot so menu preview & over/under layers are instant!
    this.preloadPromise = Promise.all([
      loadImage('./assets/mm/mm_base.png'),
      loadImage('./assets/mm/mm_upper.png'),
      loadImage('./assets/mm/mm_drawbridge.png'),
      loadImage('./assets/mm/mm_troll_left.png'),
      loadImage('./assets/mm/mm_troll_right.png')
    ]).then(([base, upper, db, tl, tr]) => {
      if (base) this.baseImg = base;
      if (upper) this.upperImg = upper;
      if (db) this.drawbridgeImg = db;
      if (tl) this.trollLeftImg = tl;
      if (tr) this.trollRightImg = tr;
    });
  }

  public async bake(
    _geometry: TableGeometry,
    onProgress: (pct: number, label: string) => void
  ): Promise<void> {
    onProgress(15, 'LOADING HD PIXEL PLAYFIELD (672X1523)...');
    await this.preloadPromise;
    await this.yieldTick(200);

    onProgress(48, 'SEPARATING WIREFORMS, RAMPS & CASTLE PARAPET...');
    if (!this.upperImg) this.upperImg = await loadImage('./assets/mm/mm_upper.png');
    await this.yieldTick(200);

    onProgress(76, 'MOUNTING DRAWBRIDGE & POP-UP TROLL SPRITES...');
    if (!this.drawbridgeImg) this.drawbridgeImg = await loadImage('./assets/mm/mm_drawbridge.png');
    if (!this.trollLeftImg) this.trollLeftImg = await loadImage('./assets/mm/mm_troll_left.png');
    if (!this.trollRightImg) this.trollRightImg = await loadImage('./assets/mm/mm_troll_right.png');
    await this.yieldTick(200);

    onProgress(100, 'READY TO PLAY!');
  }

  private yieldTick(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  public renderBase(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = false;
    if (this.baseImg) {
      ctx.drawImage(this.baseImg, 0, 0);
    } else {
      ctx.fillStyle = '#3a0a10';
      ctx.fillRect(0, 0, 672, 1523);
    }
  }

  public renderUpperRamps(ctx: CanvasRenderingContext2D): void {
    ctx.imageSmoothingEnabled = false;
    if (this.upperImg) {
      ctx.drawImage(this.upperImg, 0, 0);
    }
  }

  public renderDynamicBelowBall(
    ctx: CanvasRenderingContext2D,
    geometry: TableGeometry,
    data: MedievalMadnessData,
    getLampMode: (id: string) => LampMode,
    time: number
  ): void {
    // 1. Translucent Glowing Backlit Inserts (preserves 100% of underlying HD pixel art!)
    const blinkSlow = Math.floor(time * 3.8) % 2 === 0;
    const blinkFast = Math.floor(time * 9.5) % 2 === 0;

    ctx.save();
    for (const lamp of MM_LAMPS) {
      const mode = getLampMode(lamp.id);
      const isLit =
        mode === 'on' ||
        (mode === 'blink' && blinkSlow) ||
        (mode === 'fast_blink' && blinkFast);
      if (isLit) {
        this.drawAdditiveInsertGlow(ctx, lamp);
      }
    }
    ctx.restore();

    // 2. Animated Castle Drawbridge & Iron Portcullis Gate
    if (!data.drawbridgeDown) {
      // Exact HD pixel-art wooden drawbridge standing UP blocking the castle archway!
      if (this.drawbridgeImg) {
        ctx.drawImage(this.drawbridgeImg, 254, 344);
      }
      // Subtle impact flash when bashed
      const dbWall = geometry.walls.find((w) => w.id === 'castle_drawbridge');
      if (dbWall && dbWall.hitFlash > 0.1) {
        ctx.fillStyle = `rgba(255, 240, 170, ${dbWall.hitFlash * 0.55})`;
        ctx.fillRect(254, 344, 76, 74);
      }
    } else {
      // Lowered Drawbridge lying flat across moat (squashed perspective of exact drawbridge planks!)
      if (this.drawbridgeImg) {
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.drawImage(this.drawbridgeImg, 256, 396, 72, 40);
        ctx.restore();
      }
      // Iron Portcullis Gate guarding open fiery archway until smashed!
      if (!data.gateDestroyed) {
        ctx.fillStyle = '#1b202a';
        ctx.fillRect(256, 350, 72, 18);
        ctx.fillStyle = '#bcc8d8';
        for (let gx = 262; gx <= 322; gx += 10) {
          ctx.fillRect(gx, 346, 4, 24);
        }
        ctx.fillRect(256, 354, 72, 4);
        const gWall = geometry.walls.find((w) => w.id === 'castle_gate');
        if (gWall && gWall.hitFlash > 0.1) {
          ctx.fillStyle = `rgba(255, 255, 220, ${gWall.hitFlash * 0.7})`;
          ctx.fillRect(256, 346, 72, 24);
        }
      } else {
        // Open fiery castle doorway pulsing invitation to DESTROY THE CASTLE!
        const pulse = 0.25 + Math.sin(time * 12) * 0.15;
        ctx.fillStyle = `rgba(255, 140, 20, ${pulse})`;
        ctx.fillRect(262, 336, 60, 62);
      }
    }

    // 3. Jet Bumper Illuminated Flash Halos (aligns over the 3 real Jet Bumpers!)
    for (const c of geometry.circles) {
      if (c.kind !== 'bumper') continue;
      if (c.hitFlash > 0.08 || data.superJetsTimer > 0) {
        const alpha = c.hitFlash > 0.08 ? Math.min(0.85, c.hitFlash * 0.85) : 0.35;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.radius + 14);
        grad.addColorStop(0, `rgba(255, 245, 180, ${alpha})`);
        grad.addColorStop(0.55, `rgba(255, 110, 30, ${alpha * 0.75})`);
        grad.addColorStop(1, 'rgba(255, 60, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius + 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 4. Slingshot & Standup Target Crisp Impact Flashes
    for (const w of geometry.walls) {
      if (w.hitFlash > 0.08 && (w.kind === 'slingshot' || w.kind === 'target')) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255, 240, 150, ${w.hitFlash * 0.9})`;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Raised Physical HD Pixel-Art Pop-Up Trolls!
    for (const c of geometry.circles) {
      if (c.kind !== 'troll' || !c.enabled) continue;
      const isLeft = c.id === 'troll_left';
      const sprite = isLeft ? this.trollLeftImg : this.trollRightImg;
      const bob = Math.round(Math.sin(time * 11 + (isLeft ? 0 : 1.7)) * 3);
      const drawX = isLeft ? 162 : 332;
      const drawY = (isLeft ? 342 : 304) + bob;

      // Ground drop shadow under raised troll
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(c.x + 3, c.y + 18, 30, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      if (sprite) {
        ctx.drawImage(sprite, drawX, drawY);
      } else {
        ctx.fillStyle = '#38b832';
        ctx.beginPath();
        ctx.arc(c.x, c.y + bob, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      if (c.hitFlash > 0.1) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 255, 200, ${c.hitFlash * 0.7})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y + bob, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  public renderDynamicAboveBall(
    ctx: CanvasRenderingContext2D,
    data: MedievalMadnessData,
    plungerCharge: number,
    time: number
  ): void {
    // 1. Crisp HD Coiled Steel Spring Plunger inside Right Shooter Lane (x=610..650, y=1352..1384)
    const restTopY = 1352;
    const pullPx = Math.round(plungerCharge * 58);
    const tipY = restTopY + pullPx;
    const bottomY = 1438;

    // Steel center rod
    ctx.fillStyle = '#4c5668';
    ctx.fillRect(625, tipY + 10, 10, Math.max(8, bottomY - tipY));
    ctx.fillStyle = '#b4c2d6';
    ctx.fillRect(627, tipY + 10, 4, Math.max(8, bottomY - tipY));

    // Coiled metal spring rings
    const coils = 8;
    const span = Math.max(12, bottomY - (tipY + 12));
    for (let i = 0; i < coils; i++) {
      const cy = Math.round(tipY + 12 + (i / coils) * span);
      ctx.fillStyle = '#202632';
      ctx.fillRect(615, cy, 30, 5);
      ctx.fillStyle = '#d4e0f0';
      ctx.fillRect(616, cy + 1, 28, 2);
    }

    // Authentic red/cream rubber plunger bumper tip
    ctx.fillStyle = '#180c0c';
    ctx.fillRect(613, tipY - 1, 34, 13);
    ctx.fillStyle = '#cc2222';
    ctx.fillRect(615, tipY + 1, 30, 9);
    ctx.fillStyle = '#ff9878';
    ctx.fillRect(617, tipY + 2, 26, 3);

    // 2. Castle Destruction Crumbling Explosion Sparks!
    if (data.castleExplodeTimer > 0) {
      const t = 2.0 - data.castleExplodeTimer;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + i * 0.25;
        const dist = t * (105 + (i % 4) * 44);
        const px = Math.round(292 + Math.cos(ang) * dist);
        const py = Math.round(290 + Math.sin(ang) * dist * 0.78);
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffbb33' : '#ff3a14';
        ctx.fillRect(px - 5, py - 5, 10, 10);
      }
      if (Math.floor(time * 18) % 2 === 0) {
        const g = ctx.createRadialGradient(292, 290, 12, 292, 290, 115);
        g.addColorStop(0, 'rgba(255, 240, 160, 0.72)');
        g.addColorStop(0.6, 'rgba(255, 100, 20, 0.36)');
        g.addColorStop(1, 'rgba(255, 40, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(292, 290, 115, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawAdditiveInsertGlow(ctx: CanvasRenderingContext2D, lamp: LampSpec): void {
    const x = Math.round(lamp.x);
    const y = Math.round(lamp.y);
    const r = lamp.radius;

    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r * 1.45);
    grad.addColorStop(0, '#ffffffcc');
    grad.addColorStop(0.45, lamp.color + 'cc');
    grad.addColorStop(1, lamp.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
    ctx.fill();
  }

  public renderMenuPreview(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    time: number
  ): void {
    ctx.imageSmoothingEnabled = false;
    if (this.baseImg) {
      // Pan smoothly across the glorious HD pixel-art Castle & Reign of Payne playfield!
      const srcW = 600;
      const srcH = Math.round((srcW * h) / Math.max(1, w));
      const maxSy = Math.max(0, 1150 - srcH);
      const sy = Math.round(((Math.sin(time * 0.55) + 1) * 0.5) * maxSy);
      ctx.drawImage(this.baseImg, 16, sy, srcW, srcH, x, y, w, h);

      // Subtle glossy arcade marquee highlight strip
      ctx.fillStyle = 'rgba(255, 220, 120, 0.08)';
      ctx.fillRect(x, y, w, 4);
      return;
    }

    // Crisp fallback while image loads
    ctx.fillStyle = '#3a0a14';
    ctx.fillRect(x, y, w, h);
  }
}
