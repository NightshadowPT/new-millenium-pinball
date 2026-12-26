import type { FrameInput } from '../../types/game';
import { drawBitmapTextToDmd, measureBitmapText } from '../../engine/dmd/DmdFont';

interface Hawk {
  x: number;
  y: number;
  side: 'left' | 'right';
  speed: number;
  alive: boolean;
}

interface Bolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

export interface VideoModeResult {
  finished: boolean;
  won: boolean;
  score: number;
  extraBall: boolean;
}

// Authentic Medieval Madness "Save the Children" playable inside the 128x32 Amber DMD!
export class MedievalVideoMode {
  public active = false;
  private hawks: Hawk[] = [];
  private bolts: Bolt[] = [];
  private hawksDefeated = 0;
  private readonly targetHawks = 12;
  private lives = 3;
  private spawnTimer = 0.6;
  private elapsed = 0;
  private score = 0;
  private endDelay = 0;
  private won = false;

  public start(): void {
    this.active = true;
    this.hawks = [];
    this.bolts = [];
    this.hawksDefeated = 0;
    this.lives = 3;
    this.spawnTimer = 0.5;
    this.elapsed = 0;
    this.score = 0;
    this.endDelay = 0;
    this.won = false;
  }

  public update(
    dt: number,
    input: FrameInput,
    onShoot: () => void,
    onHit: () => void
  ): VideoModeResult | null {
    if (!this.active) return null;
    this.elapsed += dt;

    if (this.endDelay > 0) {
      this.endDelay -= dt;
      if (this.endDelay <= 0) {
        this.active = false;
        return {
          finished: true,
          won: this.won,
          score: this.score,
          extraBall: this.won
        };
      }
      return null;
    }

    // Left Flipper shoots left sky arc, Right Flipper shoots right sky arc
    if (input.leftFlipperJustPressed) {
      this.bolts.push({ x: 60, y: 25, vx: -68, vy: -36, active: true });
      onShoot();
    }
    if (input.rightFlipperJustPressed) {
      this.bolts.push({ x: 68, y: 25, vx: 68, vy: -36, active: true });
      onShoot();
    }

    // Spawn swooping hawks
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.hawks.length < 4) {
      const side: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
      this.hawks.push({
        x: side === 'left' ? 4 : 124,
        y: 5 + Math.random() * 6,
        side,
        speed: 24 + this.hawksDefeated * 1.4,
        alive: true
      });
      this.spawnTimer = Math.max(0.52, 1.05 - this.hawksDefeated * 0.04);
    }

    // Move bolts
    for (const bolt of this.bolts) {
      if (!bolt.active) continue;
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      if (bolt.x < 0 || bolt.x > 128 || bolt.y < 0) bolt.active = false;
    }

    // Move hawks & check collisions
    for (const hawk of this.hawks) {
      if (!hawk.alive) continue;
      const dir = hawk.side === 'left' ? 1 : -1;
      hawk.x += dir * hawk.speed * dt;
      hawk.y += 6.2 * dt;

      for (const bolt of this.bolts) {
        if (!bolt.active) continue;
        if (Math.abs(bolt.x - hawk.x) < 9 && Math.abs(bolt.y - hawk.y) < 6) {
          hawk.alive = false;
          bolt.active = false;
          this.hawksDefeated++;
          this.score += 200_000;
          onHit();
          break;
        }
      }

      if (hawk.alive && ((hawk.side === 'left' && hawk.x >= 58) || (hawk.side === 'right' && hawk.x <= 70))) {
        hawk.alive = false;
        this.lives--;
        if (this.lives <= 0) {
          this.won = false;
          this.endDelay = 1.6;
        }
      }
    }

    this.hawks = this.hawks.filter((h) => h.alive);
    this.bolts = this.bolts.filter((b) => b.active);

    if (this.hawksDefeated >= this.targetHawks && this.endDelay <= 0) {
      this.won = true;
      this.score += 1_000_000;
      this.endDelay = 1.8;
    }

    return null;
  }

  public renderToDmd(buf: Uint8Array, w: number, h: number): void {
    buf.fill(0);

    if (this.endDelay > 0) {
      const msg = this.won ? 'VILLAGE SAVED!' : 'VIDEO MODE OVER';
      const sub = this.won ? 'EXTRA BALL + 3M!' : `SCORE ${this.score.toLocaleString()}`;
      drawBitmapTextToDmd(buf, w, h, msg, Math.floor((w - measureBitmapText(msg)) / 2), 6, 3, 1);
      drawBitmapTextToDmd(buf, w, h, sub, Math.floor((w - measureBitmapText(sub)) / 2), 18, 2, 1);
      return;
    }

    // Top HUD inside video mode
    drawBitmapTextToDmd(buf, w, h, `SAVE KIDS ${this.hawksDefeated}/${this.targetHawks}`, 2, 1, 2, 1);
    drawBitmapTextToDmd(buf, w, h, `HP:${this.lives}`, w - 26, 1, 3, 1);

    // Ground & center archer tower
    for (let x = 0; x < w; x++) buf[(h - 2) * w + x] = 1;
    for (let y = 23; y < 30; y++) {
      for (let x = 60; x < 68; x++) {
        buf[y * w + x] = 2;
      }
    }
    buf[22 * w + 63] = 3;
    buf[22 * w + 64] = 3;

    // Hawks (flapping pixel silhouettes)
    const flap = Math.floor(this.elapsed * 12) % 2 === 0 ? -2 : 1;
    for (const hawk of this.hawks) {
      const hx = Math.round(hawk.x);
      const hy = Math.round(hawk.y);
      const put = (x: number, y: number, s: number): void => {
        if (x >= 0 && x < w && y >= 0 && y < h) buf[y * w + x] = s;
      };
      put(hx, hy, 3);
      put(hx - 1, hy, 3);
      put(hx + 1, hy, 3);
      put(hx - 3, hy + flap, 2);
      put(hx - 2, hy + flap, 2);
      put(hx + 2, hy + flap, 2);
      put(hx + 3, hy + flap, 2);
    }

    // Bolts
    for (const bolt of this.bolts) {
      const bx = Math.round(bolt.x);
      const by = Math.round(bolt.y);
      if (bx >= 1 && bx < w - 1 && by >= 1 && by < h - 1) {
        buf[by * w + bx] = 3;
        buf[by * w + (bx - 1)] = 2;
      }
    }
  }
}
