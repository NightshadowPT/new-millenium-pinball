import type { TableLeaderboard } from '../types/game';
import type { TablePlugin } from '../types/table';
import { drawPixelText } from '../engine/dmd/DmdFont';
import { formatScore } from '../engine/dmd/DotMatrixDisplay';
import {
  drawBevelBox,
  drawRivet,
  fillVerticalDitherGradient
} from '../engine/rendering/PixelPrimitives';

export interface MenuHitTarget {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export class MainMenuScreen {
  public hitTargets: MenuHitTarget[] = [];

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    tables: TablePlugin[],
    selectedIndex: number,
    playerCount: number,
    leaderboards: Map<string, TableLeaderboard>,
    statusMessage: string,
    time: number
  ): void {
    this.hitTargets = [];

    // Riveted Amiga steel backdrop
    fillVerticalDitherGradient(ctx, 0, 0, w, h, ['#101522', '#1c2438', '#141926', '#0a0d14']);

    // Outer steel bezel + rivets
    drawBevelBox(ctx, 2, 2, w - 4, h - 4, '#1a202e', '#4c5870', '#0a0d14');
    drawRivet(ctx, 6, 6);
    drawRivet(ctx, w - 9, 6);
    drawRivet(ctx, 6, h - 9);
    drawRivet(ctx, w - 9, h - 9);

    // Header Title Banner
    drawBevelBox(ctx, 10, 8, w - 20, 26, '#141926', '#566480', '#080b12');
    drawPixelText(ctx, 'NEW MILLENIUM PINBALL', w / 2, 13, '#ffce48', 1, 'center', '#080404');
    drawPixelText(
      ctx,
      'SELECT TABLE (F1-F4)  |  1-8 PLAYERS',
      w / 2,
      23,
      '#8ad4ff',
      1,
      'center'
    );

    // 2x2 Classic 4-Table Selector Grid!
    const gridX = 12;
    const gridY = 39;
    const gap = 8;
    const cardW = Math.floor((w - 24 - gap) / 2);
    const cardH = Math.floor((h - 104 - gap) / 2);

    for (let i = 0; i < 4; i++) {
      const table = tables[i];
      if (!table) continue;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = gridX + col * (cardW + gap);
      const cy = gridY + row * (cardH + gap);
      const isSelected = i === selectedIndex;

      this.hitTargets.push({ id: `table_${i}`, x: cx, y: cy, w: cardW, h: cardH });

      const borderCol = isSelected
        ? Math.floor(time * 8) % 2 === 0
          ? '#ffde44'
          : '#ff8811'
        : '#080b10';
      drawBevelBox(
        ctx,
        cx,
        cy,
        cardW,
        cardH,
        isSelected ? '#273046' : '#181e2c',
        isSelected ? '#ffd855' : '#4a566e',
        '#0c1018',
        borderCol
      );

      // Table Mini-Art Preview inside card
      const artX = cx + 4;
      const artY = cy + 14;
      const artW = cardW - 8;
      const artH = cardH - 31;
      table.renderMenuPreview(ctx, artX, artY, artW, artH, time);

      // Card Header Strip (F1..F4 + Title)
      drawPixelText(
        ctx,
        `F${i + 1}`,
        cx + 5,
        cy + 4,
        isSelected ? '#ffee55' : '#7ea8d8',
        1
      );
      drawPixelText(
        ctx,
        table.title.slice(0, 17),
        cx + 22,
        cy + 4,
        table.status === 'playable' ? '#ffffff' : '#8b96a8',
        1
      );

      // Card Footer Strip (Playable badge or Disk Slot)
      const board = leaderboards.get(table.id);
      const topScore = board?.highScores[0]?.score ?? 0;
      const footer =
        table.status === 'playable'
          ? `HI: ${formatScore(topScore)}`
          : `${table.yearTag} - LOCKED`;
      drawPixelText(
        ctx,
        footer,
        cx + cardW / 2,
        cy + cardH - 12,
        table.status === 'playable' ? '#ffbe33' : '#6c778a',
        1,
        'center'
      );
    }

    // Action Bar (Players + Play + Options + High Scores + Controls)
    const barY = h - 58;
    const btnH = 18;
    const buttons: Array<{ id: string; label: string; color: string; w: number }> = [
      { id: 'players', label: `PLYR:${playerCount}`, color: '#78d8ff', w: 66 },
      { id: 'play', label: 'PLAY', color: '#44ff66', w: 58 },
      { id: 'options', label: 'F5 OPT', color: '#ffbe33', w: 62 },
      { id: 'highscores', label: 'F6 HI', color: '#ff8844', w: 56 },
      { id: 'controls', label: 'F7 KEY', color: '#d090ff', w: 62 }
    ];

    const totalBtnW = buttons.reduce((s, b) => s + b.w, 0) + (buttons.length - 1) * 4;
    let bx = Math.floor((w - totalBtnW) / 2);
    for (const btn of buttons) {
      this.hitTargets.push({ id: btn.id, x: bx, y: barY, w: btn.w, h: btnH });
      drawBevelBox(ctx, bx, barY, btn.w, btnH, '#202838', '#5c6b86', '#0c1018');
      drawPixelText(ctx, btn.label, bx + btn.w / 2, barY + 6, btn.color, 1, 'center', '#000');
      bx += btn.w + 4;
    }

    // Bottom Amber LED High-Score Ticker (classic Pinball Fantasies touch!)
    const tickerY = h - 34;
    ctx.fillStyle = '#120600';
    ctx.fillRect(10, tickerY, w - 20, 24);
    ctx.strokeStyle = '#523418';
    ctx.strokeRect(10.5, tickerY + 0.5, w - 21, 23);

    if (statusMessage) {
      drawPixelText(ctx, statusMessage, w / 2, tickerY + 8, '#ff5533', 1, 'center');
    } else {
      const mmBoard = leaderboards.get('medieval_madness');
      const top = mmBoard?.highScores
        .slice(0, 4)
        .map((e, idx) => `#${idx + 1} ${e.initials} ${formatScore(e.score)}`)
        .join('   *   ') ?? 'MEDIEVAL MADNESS READY';
      const tickerStr = `*** GRAND CHAMPIONS: ${top}   ***   PRESS ENTER TO LAUNCH TABLE   `;
      const scrollPx = Math.floor(time * 42) % (tickerStr.length * 6);

      ctx.save();
      ctx.beginPath();
      ctx.rect(12, tickerY + 2, w - 24, 20);
      ctx.clip();
      drawPixelText(ctx, tickerStr + tickerStr, 14 - scrollPx, tickerY + 8, '#ffaa22', 1);
      ctx.restore();
    }
  }

  public hitTest(x: number, y: number): string | null {
    for (const t of this.hitTargets) {
      if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
        return t.id;
      }
    }
    return null;
  }
}
