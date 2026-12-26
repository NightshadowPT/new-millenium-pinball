import type { TableGeometry } from '../../types/physics';
import type { LampMode, LampSpec } from '../../types/table';
import { drawPixelText } from '../../engine/dmd/DmdFont';
import {
  createPixelCanvas,
  drawRivet,
  fillDitheredRect,
  fillVerticalDitherGradient
} from '../../engine/rendering/PixelPrimitives';
import { CASTLE_BOSSES, MM_LAMPS, MM_PALETTE } from './mmConstants';
import type { MedievalMadnessData } from './mmRuleset';

export class MedievalArtBakery {
  public baseCanvas: HTMLCanvasElement | null = null;
  public upperRampsCanvas: HTMLCanvasElement | null = null;

  public async bake(
    geometry: TableGeometry,
    onProgress: (pct: number, label: string) => void
  ): Promise<void> {
    onProgress(15, 'UNPACKING 256-COLOR VGA PALETTE...');
    await this.yieldTick();

    const base = createPixelCanvas(geometry.width, geometry.height);
    this.paintPlayfieldBase(base.ctx, geometry);
    this.baseCanvas = base.canvas;

    onProgress(55, 'FORGING STONE CASTLE & REIGN SHIELD...');
    await this.yieldTick();

    const upper = createPixelCanvas(geometry.width, geometry.height);
    this.paintUpperRamps(upper.ctx, geometry);
    this.upperRampsCanvas = upper.canvas;

    onProgress(85, 'CALIBRATING 240HZ SOLENOIDS...');
    await this.yieldTick();

    onProgress(100, 'READY TO PLAY!');
  }

  private yieldTick(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 340));
  }

  private dimHex(hex: string, factor: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return '#2c1418';
    const r = Math.max(12, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
    const g = Math.max(10, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
    const b = Math.max(12, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  private paintPlayfieldBase(ctx: CanvasRenderingContext2D, geometry: TableGeometry): void {
    const W = geometry.width;
    const H = geometry.height;

    // 1. Deep dark cabinet frame
    ctx.fillStyle = '#0c0810';
    ctx.fillRect(0, 0, W, H);

    // 2. Crimson medieval playfield surface (4x4 Bayer dithered vertical gradient)
    fillVerticalDitherGradient(ctx, 10, 12, 282, 558, [
      MM_PALETTE.purpleDark,
      MM_PALETTE.purpleMid,
      MM_PALETTE.crimsonDark,
      MM_PALETTE.crimsonMid,
      MM_PALETTE.crimsonBright,
      MM_PALETTE.crimsonMid,
      MM_PALETTE.crimsonDark
    ]);

    // 3. Purple stormy lightning sky across top arch behind castle
    fillDitheredRect(ctx, 12, 12, 280, 96, MM_PALETTE.purpleDark, MM_PALETTE.purpleMid, 0.45);
    this.drawLightningBolt(ctx, 38, 18, 86, 62);
    this.drawLightningBolt(ctx, 252, 18, 198, 66);
    this.drawLightningBolt(ctx, 148, 12, 166, 48);

    // 4. Painted wood-grain Plunger Shooter Lane (right side x=292..314)
    fillDitheredRect(ctx, 293, 128, 20, 442, '#9a683a', '#c99b63', 0.45);
    ctx.fillStyle = '#6c421d';
    for (let y = 136; y < 566; y += 16) {
      ctx.fillRect(295, y, 16, 1);
    }

    // 5. Cobblestone courtyard leading up to the Castle Moat & Drawbridge
    fillDitheredRect(ctx, 114, 168, 72, 92, '#2d313d', '#454b5c', 0.4);
    ctx.fillStyle = '#1b1e28';
    for (let y = 174; y < 258; y += 8) {
      ctx.fillRect(114, y, 72, 1);
      const offset = (y % 16 === 0) ? 0 : 6;
      for (let x = 116 + offset; x < 184; x += 12) {
        ctx.fillRect(x, y, 1, 8);
      }
    }

    // Moat water beneath drawbridge & lock jump
    fillDitheredRect(ctx, 96, 152, 108, 22, '#0e2444', '#1d4d82', 0.5);
    ctx.fillStyle = '#5bb8ff';
    for (let x = 100; x < 198; x += 14) {
      ctx.fillRect(x, 160, 6, 1);
      ctx.fillRect(x + 4, 166, 5, 1);
    }

    // 6. Painted Catapult Wood Platform (far left)
    fillDitheredRect(ctx, 14, 294, 34, 62, MM_PALETTE.woodDark, MM_PALETTE.woodLight, 0.45);
    ctx.fillStyle = '#221108';
    ctx.fillRect(22, 306, 14, 18); // scoop hole shadow
    drawPixelText(ctx, 'CATAPULT', 14, 382, '#ffd855', 1, 'left', '#220808');

    // 7. Coiled Red Dragon Artwork under Right Damsel Ramp (iconic MM visual!)
    this.paintRedDragonArt(ctx, 218, 174);

    // 8. Painted Stone Castle Base & Flanking Turrets
    this.paintCastleFortressBase(ctx);

    // 9. Lower-Center Heraldic Shield: "THE REIGN OF PAYNE" (signature centerpiece!)
    this.paintReignOfPayneShield(ctx);

    // 10. Painted Slingshot Armored Shields (Left & Right)
    this.paintSlingshotPlastic(ctx, 'left');
    this.paintSlingshotPlastic(ctx, 'right');

    // 11. Bottom Wood Apron & Medieval Madness Banner Card
    fillDitheredRect(ctx, 10, 504, 108, 72, '#180d14', '#2e161d', 0.4);
    fillDitheredRect(ctx, 180, 504, 112, 72, '#180d14', '#2e161d', 0.4);
    // Decorative brass striping on apron
    ctx.fillStyle = MM_PALETTE.goldMid;
    ctx.fillRect(14, 536, 76, 2);
    ctx.fillRect(208, 536, 76, 2);
    drawPixelText(ctx, 'LANE CHANGE', 16, 544, '#f0d890', 1);
    drawPixelText(ctx, 'STATUS HOLD', 214, 544, '#f0d890', 1);

    // 12. Crisp metal guide walls & rails
    for (const wall of geometry.walls) {
      if (wall.kind === 'drawbridge' || wall.kind === 'castle_gate' || wall.kind === 'gate') continue;
      ctx.lineWidth = wall.kind === 'rubber' || wall.kind === 'slingshot' ? 3 : 2;
      ctx.strokeStyle =
        wall.kind === 'target'
          ? '#ffd844'
          : wall.kind === 'rubber' || wall.kind === 'slingshot'
          ? '#ece4d0'
          : '#8e9bb0';
      ctx.beginPath();
      ctx.moveTo(wall.x1, wall.y1);
      ctx.lineTo(wall.x2, wall.y2);
      ctx.stroke();

      // Inner dark outline for pixel contrast
      ctx.lineWidth = 1;
      ctx.strokeStyle = wall.kind === 'target' ? '#9c4e08' : '#262c38';
      ctx.stroke();
    }

    // 13. Rubber Posts
    for (const c of geometry.circles) {
      if (c.kind !== 'post') continue;
      ctx.fillStyle = '#141822';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d42c2c';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius - 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5e8c8';
      ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 2, 2);
    }

    // 14. Recessed Troll Trapdoors (visible when trolls are down!)
    for (const [tx, ty] of [[114, 242], [186, 242]]) {
      fillDitheredRect(ctx, tx - 11, ty - 11, 22, 22, '#2a160c', '#583016', 0.4);
      ctx.strokeStyle = '#120804';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx - 11.5, ty - 11.5, 23, 23);
      drawPixelText(ctx, 'TROLL', tx, ty - 3, '#72c858', 1, 'center');
    }

    // 15. Merlin's Magic Saucer Pit
    ctx.fillStyle = '#19062b';
    ctx.beginPath();
    ctx.arc(204, 212, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b462ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 16. Castle Lock Virtual Scoop Pit
    ctx.fillStyle = '#10141c';
    ctx.beginPath();
    ctx.arc(111, 158, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#44dd55';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 17. Unlit Playfield Insert Bezels & Labels (authentic dim tinted translucent plastic)
    for (const lamp of MM_LAMPS) {
      this.drawLampShape(ctx, lamp, this.dimHex(lamp.color, 0.36), '#12080a', false);
    }
    drawPixelText(ctx, 'F', 20, 449, '#fff0c8', 1, 'center');
    drawPixelText(ctx, 'I', 39, 449, '#fff0c8', 1, 'center');
    drawPixelText(ctx, 'R', 259, 449, '#fff0c8', 1, 'center');
    drawPixelText(ctx, 'E', 278, 449, '#fff0c8', 1, 'center');

    // Top cabinet rivets
    drawRivet(ctx, 14, 16);
    drawRivet(ctx, 286, 16);
  }

  private drawLightningBolt(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): void {
    const midX = (x1 + x2) / 2 + 8;
    const midY = (y1 + y2) / 2 - 4;
    ctx.strokeStyle = MM_PALETTE.purpleBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(midX, midY);
    ctx.lineTo(midX - 7, midY + 9);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = MM_PALETTE.lightning;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private paintCastleFortressBase(ctx: CanvasRenderingContext2D): void {
    // Main Stone Keep Body (x=114..186, y=56..154)
    fillDitheredRect(ctx, 118, 72, 64, 78, MM_PALETTE.stoneDark, MM_PALETTE.stoneMid, 0.55);

    // Stone brick pattern
    ctx.fillStyle = '#1b1f28';
    for (let y = 78; y < 146; y += 7) {
      ctx.fillRect(118, y, 64, 1);
      for (let x = 122 + ((y % 14) === 0 ? 0 : 5); x < 180; x += 10) {
        ctx.fillRect(x, y, 1, 7);
      }
    }

    // Castle dark archway interior (revealed when drawbridge & gate open!)
    ctx.fillStyle = '#090306';
    ctx.fillRect(134, 122, 32, 32);
    fillDitheredRect(ctx, 138, 126, 24, 24, '#3b0804', '#b82a0a', 0.45);

    // Twin Flanking Round Turrets (Left at 114, 118; Right at 186, 118)
    for (const tx of [112, 188]) {
      ctx.fillStyle = '#161a22';
      ctx.beginPath();
      ctx.arc(tx, 116, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = MM_PALETTE.stoneMid;
      ctx.beginPath();
      ctx.arc(tx, 116, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = MM_PALETTE.stoneLight;
      ctx.beginPath();
      ctx.arc(tx - 2, 114, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#252a36';
      ctx.beginPath();
      ctx.arc(tx, 116, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central High Keep Tower (at 150, 74)
    ctx.fillStyle = '#141822';
    ctx.beginPath();
    ctx.arc(150, 76, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MM_PALETTE.stoneDark;
    ctx.beginPath();
    ctx.arc(150, 76, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MM_PALETTE.stoneMid;
    ctx.beginPath();
    ctx.arc(148, 74, 11, 0, Math.PI * 2);
    ctx.fill();

    // Crenelations across castle wall
    for (let x = 124; x <= 172; x += 8) {
      ctx.fillStyle = MM_PALETTE.stoneLight;
      ctx.fillRect(x, 108, 5, 6);
      ctx.fillStyle = '#161a22';
      ctx.strokeRect(x + 0.5, 108.5, 4, 5);
    }
  }

  private paintRedDragonArt(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
    // Rich 16-bit crimson dragon silhouette coiled along the right ramp (matching reference photo!)
    ctx.fillStyle = '#52060c';
    ctx.beginPath();
    ctx.ellipse(cx + 24, cy + 28, 22, 34, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b8181f';
    ctx.beginPath();
    ctx.ellipse(cx + 22, cy + 24, 17, 26, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Dragon scale highlights & wing spines
    ctx.fillStyle = '#ff6644';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(cx + 12 + i * 3, cy + 8 + i * 6, 4, 2);
    }
    // Glowing yellow dragon eyes
    ctx.fillStyle = '#ffee33';
    ctx.fillRect(cx + 16, cy + 12, 2, 2);
    ctx.fillRect(cx + 21, cy + 13, 2, 2);
  }

  private paintReignOfPayneShield(ctx: CanvasRenderingContext2D): void {
    const cx = 149;
    // Ornate medieval heraldic shield polygon (x: 102..196, y: 388..500)
    ctx.fillStyle = '#10141c';
    ctx.beginPath();
    ctx.moveTo(cx - 48, 392);
    ctx.lineTo(cx + 48, 392);
    ctx.lineTo(cx + 44, 456);
    ctx.lineTo(cx, 502);
    ctx.lineTo(cx - 44, 456);
    ctx.closePath();
    ctx.fill();

    // Brushed steel rim
    ctx.fillStyle = MM_PALETTE.stoneLight;
    ctx.beginPath();
    ctx.moveTo(cx - 45, 395);
    ctx.lineTo(cx + 45, 395);
    ctx.lineTo(cx + 41, 454);
    ctx.lineTo(cx, 498);
    ctx.lineTo(cx - 41, 454);
    ctx.closePath();
    ctx.fill();

    // Inner dark green/slate royal crest field
    ctx.fillStyle = '#1c3b2e';
    ctx.beginPath();
    ctx.moveTo(cx - 39, 400);
    ctx.lineTo(cx + 39, 400);
    ctx.lineTo(cx + 35, 452);
    ctx.lineTo(cx, 491);
    ctx.lineTo(cx - 35, 452);
    ctx.closePath();
    ctx.fill();

    // Inner gold star emblem
    ctx.fillStyle = MM_PALETTE.goldDark;
    ctx.beginPath();
    ctx.moveTo(cx, 424);
    ctx.lineTo(cx + 14, 440);
    ctx.lineTo(cx, 456);
    ctx.lineTo(cx - 14, 440);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b41a24';
    ctx.beginPath();
    ctx.moveTo(cx, 428);
    ctx.lineTo(cx + 10, 440);
    ctx.lineTo(cx, 452);
    ctx.lineTo(cx - 10, 440);
    ctx.closePath();
    ctx.fill();

    // Top Gold Scroll Ribbon: "THE REIGN OF PAYNE"
    fillDitheredRect(ctx, 94, 380, 110, 12, MM_PALETTE.goldDark, MM_PALETTE.goldBright, 0.55);
    ctx.strokeStyle = '#180d05';
    ctx.lineWidth = 1;
    ctx.strokeRect(94.5, 380.5, 109, 11);
    drawPixelText(ctx, 'REIGN OF PAYNE', cx, 383, '#1c0c04', 1, 'center');

    // Rivets around shield rim
    for (let i = 0; i < 5; i++) {
      drawRivet(ctx, cx - 42 + i * 20, 396);
    }

    // Mini stone tower frames for each of the 6 Castle Bosses
    for (const boss of CASTLE_BOSSES) {
      ctx.fillStyle = '#12161e';
      ctx.fillRect(boss.shieldX - 7, boss.shieldY - 7, 14, 14);
      ctx.fillStyle = '#8b99ab';
      ctx.fillRect(boss.shieldX - 6, boss.shieldY - 6, 12, 12);
    }
  }

  private paintSlingshotPlastic(ctx: CanvasRenderingContext2D, side: 'left' | 'right'): void {
    const pts =
      side === 'left'
        ? [
            [50, 424],
            [78, 478],
            [47, 468]
          ]
        : [
            [248, 424],
            [220, 478],
            [251, 468]
          ];
    ctx.fillStyle = '#240b0e';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = MM_PALETTE.goldMid;
    ctx.strokeStyle = MM_PALETTE.goldBright;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private paintUpperRamps(ctx: CanvasRenderingContext2D, geometry: TableGeometry): void {
    // Translucent plastic ramp bodies + gleaming golden brass wireform habitrails
    // Drawn ABOVE Layer-0 balls and BELOW Layer-1 balls!
    for (const ramp of geometry.ramps) {
      const pts = ramp.points;
      if (pts.length < 2) continue;

      // Drop shadow under elevated ramp
      ctx.save();
      ctx.translate(3, 5);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.lineWidth = ramp.id === 'catapult_habitrail' ? 7 : 12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.restore();

      // Clear amber plastic deck on climb section (segments 0..apexIndex)
      if (ramp.id !== 'catapult_habitrail') {
        ctx.strokeStyle = 'rgba(230, 175, 75, 0.34)';
        ctx.lineWidth = 13;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i <= Math.min(ramp.apexIndex, pts.length - 1); i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      }

      // Twin gleaming golden brass wireform rails along the entire habitrail!
      for (const offset of [-4, 4]) {
        ctx.strokeStyle = MM_PALETTE.goldDark;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pts[0].x + offset, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x + offset, pts[i].y);
        ctx.stroke();

        ctx.strokeStyle = MM_PALETTE.goldBright;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pts[0].x + offset - 0.5, pts[0].y - 0.5);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x + offset - 0.5, pts[i].y - 0.5);
        ctx.stroke();
      }
    }

    // Damsel Tower Roof at top-right (274, 62)
    ctx.fillStyle = '#181d28';
    ctx.beginPath();
    ctx.arc(276, 60, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MM_PALETTE.stoneMid;
    ctx.beginPath();
    ctx.arc(276, 60, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b42028';
    ctx.beginPath();
    ctx.arc(276, 60, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MM_PALETTE.goldBright;
    ctx.fillRect(275, 59, 2, 2);
  }

  public renderDynamicBelowBall(
    ctx: CanvasRenderingContext2D,
    geometry: TableGeometry,
    data: MedievalMadnessData,
    getLampMode: (id: string) => LampMode,
    time: number
  ): void {
    // 1. Backlit Playfield Inserts (Lamps)
    const blinkSlow = Math.floor(time * 3.5) % 2 === 0;
    const blinkFast = Math.floor(time * 9) % 2 === 0;

    for (const lamp of MM_LAMPS) {
      const mode = getLampMode(lamp.id);
      const isLit =
        mode === 'on' ||
        (mode === 'blink' && blinkSlow) ||
        (mode === 'fast_blink' && blinkFast);
      if (isLit) {
        this.drawLampShape(ctx, lamp, lamp.color, '#ffffff', true);
      }
    }

    // 2. Animated Castle Drawbridge & Portcullis Gate
    if (!data.drawbridgeDown) {
      // Raised wooden drawbridge blocking gate
      fillDitheredRect(ctx, 130, 156, 40, 12, MM_PALETTE.woodDark, MM_PALETTE.woodLight, 0.5);
      ctx.strokeStyle = '#180c06';
      ctx.lineWidth = 1;
      ctx.strokeRect(130.5, 156.5, 39, 11);
      // Iron chains
      ctx.fillStyle = '#aab6c8';
      ctx.fillRect(132, 140, 2, 18);
      ctx.fillRect(166, 140, 2, 18);
    } else {
      // Lowered flat wooden bridge planks across moat!
      fillDitheredRect(ctx, 134, 156, 32, 20, '#6a3b18', '#985c28', 0.45);
      ctx.fillStyle = '#2d1608';
      for (let y = 160; y < 176; y += 4) ctx.fillRect(134, y, 32, 1);

      // Portcullis Iron Gate (visible until smashed!)
      if (!data.gateDestroyed) {
        ctx.fillStyle = '#222834';
        ctx.fillRect(132, 146, 36, 9);
        ctx.fillStyle = '#aebcd0';
        for (let x = 135; x <= 165; x += 6) {
          ctx.fillRect(x, 146, 2, 9);
        }
        ctx.fillRect(132, 149, 36, 2);
      }
    }

    // 3. Flickering Castle Torches
    const flicker = Math.floor(time * 12) % 2 === 0;
    for (const [fx, fy] of [[126, 146], [174, 146]]) {
      ctx.fillStyle = flicker ? '#ff5511' : '#ffaa22';
      ctx.fillRect(fx - 2, fy - 4, 4, 5);
      ctx.fillStyle = '#ffee88';
      ctx.fillRect(fx - 1, fy - 3, 2, 2);
    }

    // 4. Jet Bumpers (Pop Bumpers with flash rings!)
    for (const c of geometry.circles) {
      if (c.kind !== 'bumper') continue;
      const lit = c.hitFlash > 0.1 || data.superJetsTimer > 0;
      ctx.fillStyle = '#140c10';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius + 1.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = lit ? '#ffdd44' : '#b82228';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = lit ? '#ffffff' : '#ff8c24';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius - 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#380a0d';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Slingshot Flash Highlight
    for (const w of geometry.walls) {
      if (w.hitFlash > 0.1 && (w.kind === 'slingshot' || w.kind === 'target' || w.kind === 'drawbridge' || w.kind === 'castle_gate')) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();
      }
    }

    // 6. Raised Physical Pop-Up Trolls!
    for (const c of geometry.circles) {
      if (c.kind !== 'troll' || !c.enabled) continue;
      this.drawPopUpTroll(ctx, c.x, c.y, c.hitFlash > 0.1, time);
    }
  }

  public renderDynamicAboveBall(
    ctx: CanvasRenderingContext2D,
    data: MedievalMadnessData,
    plungerCharge: number,
    time: number
  ): void {
    // 1. Animated Coiled Steel Plunger Rod & Spring (right shooter lane x=295..311)
    const restY = 547;
    const pullPx = Math.round(plungerCharge * 22);
    const tipY = restY + pullPx;

    // Coiled spring
    ctx.fillStyle = '#5e6a7e';
    ctx.fillRect(301, tipY + 4, 4, 568 - (tipY + 4));
    ctx.fillStyle = '#ced8e8';
    const coils = 7;
    const span = Math.max(6, 566 - (tipY + 5));
    for (let i = 0; i < coils; i++) {
      const cy = Math.round(tipY + 5 + (i / coils) * span);
      ctx.fillRect(297, cy, 12, 2);
    }
    // Rubber plunger tip
    ctx.fillStyle = '#c82026';
    ctx.fillRect(296, tipY, 14, 5);
    ctx.fillStyle = '#ff8866';
    ctx.fillRect(297, tipY + 1, 12, 1);

    // 2. Castle Destruction Crumbling Explosion FX!
    if (data.castleExplodeTimer > 0) {
      const t = 2.0 - data.castleExplodeTimer;
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2 + i * 0.3;
        const dist = t * (45 + (i % 4) * 18);
        const px = Math.round(150 + Math.cos(ang) * dist);
        const py = Math.round(115 + Math.sin(ang) * dist * 0.75);
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffaa22' : '#ff3311';
        ctx.fillRect(px - 2, py - 2, 5, 5);
      }
      if (Math.floor(time * 18) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 200, 90, 0.35)';
        ctx.beginPath();
        ctx.arc(150, 118, 42, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawPopUpTroll(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    flashing: boolean,
    time: number
  ): void {
    const bob = Math.sin(time * 9) * 1.2;
    const cx = Math.round(x);
    const cy = Math.round(y + bob);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 3, 11, 0, Math.PI * 2);
    ctx.fill();

    // Green troll head & pointed ears
    ctx.fillStyle = '#0d260e';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 13, cy - 2, 26, 4);

    ctx.fillStyle = flashing ? '#ffffff' : '#3ca832';
    ctx.beginPath();
    ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 12, cy - 1, 24, 2);

    // Red glowing troll eyes & jagged teeth
    ctx.fillStyle = '#ff2222';
    ctx.fillRect(cx - 4, cy - 3, 2, 2);
    ctx.fillRect(cx + 2, cy - 3, 2, 2);
    ctx.fillStyle = '#141414';
    ctx.fillRect(cx - 5, cy + 2, 10, 3);
    ctx.fillStyle = '#f8f0cc';
    ctx.fillRect(cx - 4, cy + 2, 2, 2);
    ctx.fillRect(cx + 2, cy + 2, 2, 2);
  }

  private drawLampShape(
    ctx: CanvasRenderingContext2D,
    lamp: LampSpec,
    fill: string,
    rim: string,
    glow: boolean
  ): void {
    const x = Math.round(lamp.x);
    const y = Math.round(lamp.y);
    const r = lamp.radius;

    if (glow) {
      ctx.fillStyle = fill + '55';
      ctx.beginPath();
      ctx.arc(x, y, r + 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = fill;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1;

    switch (lamp.shape) {
      case 'diamond':
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'arrow':
        ctx.beginPath();
        ctx.moveTo(x, y - r - 1);
        ctx.lineTo(x + r, y + r);
        ctx.lineTo(x - r, y + r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'rect':
        ctx.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2);
        ctx.strokeRect(x - r + 0.5, y - r + 1.5, r * 2 - 1, r * 2 - 3);
        break;
      case 'crown':
        ctx.beginPath();
        ctx.moveTo(x - r, y + r - 1);
        ctx.lineTo(x - r, y - r + 2);
        ctx.lineTo(x - r / 2, y);
        ctx.lineTo(x, y - r);
        ctx.lineTo(x + r / 2, y);
        ctx.lineTo(x + r, y - r + 2);
        ctx.lineTo(x + r, y + r - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      default:
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
    }

    if (glow) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  public renderMenuPreview(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    time: number
  ): void {
    // Rich animated pixel-art Medieval Madness marquee card preview
    fillVerticalDitherGradient(ctx, x, y, w, h, [
      '#140628',
      '#3a1468',
      '#7a101c',
      '#46080f'
    ]);

    // Flickering lightning bolt
    if (Math.floor(time * 5) % 4 === 0) {
      ctx.strokeStyle = '#f2e0ff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y + 2);
      ctx.lineTo(x + w * 0.3, y + h * 0.34);
      ctx.lineTo(x + w * 0.24, y + h * 0.42);
      ctx.lineTo(x + w * 0.36, y + h * 0.6);
      ctx.stroke();
    }

    // Mini stone castle silhouette
    const cx = Math.floor(x + w / 2);
    const baseY = Math.floor(y + h - 8);
    ctx.fillStyle = '#2c3240';
    ctx.fillRect(cx - 24, baseY - 22, 48, 22);
    ctx.fillStyle = '#6c7688';
    ctx.fillRect(cx - 28, baseY - 28, 12, 28);
    ctx.fillRect(cx + 16, baseY - 28, 12, 28);
    ctx.fillRect(cx - 10, baseY - 34, 20, 34);
    // Battlements
    ctx.fillStyle = '#aebad0';
    for (let bx = cx - 28; bx <= cx + 24; bx += 6) {
      ctx.fillRect(bx, baseY - 31, 4, 3);
    }
    // Fiery castle doorway
    ctx.fillStyle = Math.floor(time * 8) % 2 === 0 ? '#ff6622' : '#ffbb33';
    ctx.fillRect(cx - 5, baseY - 12, 10, 12);

    // Gleaming pixel pinball orbiting preview
    const bx = Math.round(cx + Math.cos(time * 2.4) * (w * 0.34));
    const by = Math.round(y + h * 0.65 + Math.sin(time * 2.4) * 8);
    ctx.fillStyle = '#dce8f8';
    ctx.fillRect(bx - 2, by - 2, 5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 1, by - 1, 2, 2);
  }
}
