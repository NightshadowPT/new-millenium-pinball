import type { TableLeaderboard } from '../types/game';
import { drawPixelText } from '../engine/dmd/DmdFont';
import { formatScore } from '../engine/dmd/DotMatrixDisplay';
import { drawBevelBox, fillVerticalDitherGradient } from '../engine/rendering/PixelPrimitives';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export class HighScoreScreen {
  public renderHallOfFame(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    tableTitle: string,
    board: TableLeaderboard
  ): void {
    fillVerticalDitherGradient(ctx, 0, 0, w, h, ['#140814', '#2a1026', '#100c1a']);
    drawBevelBox(ctx, 6, 6, w - 12, h - 12, '#181424', '#6c527a', '#0a0812');

    drawPixelText(ctx, `${tableTitle} - HALL OF FAME`, w / 2, 16, '#ffce48', 1, 'center', '#000');

    // Top 5 High Scores
    drawBevelBox(ctx, 16, 32, w - 32, 92, '#110a16', '#563c66', '#08040c');
    drawPixelText(ctx, 'GRAND CHAMPION & HIGH SCORES', w / 2, 38, '#ff8844', 1, 'center');

    board.highScores.slice(0, 5).forEach((entry, idx) => {
      const y = 52 + idx * 14;
      const rankLabel = idx === 0 ? 'GC' : `#${idx}`;
      const col = idx === 0 ? '#ffee44' : '#e0e8f8';
      drawPixelText(ctx, rankLabel, 26, y, idx === 0 ? '#ff6622' : '#7ea8d8', 1);
      drawPixelText(ctx, entry.initials, 58, y, col, 1);
      drawPixelText(ctx, formatScore(entry.score), w - 26, y, col, 1, 'right');
    });

    // Medieval Madness Title Champions!
    drawBevelBox(ctx, 16, 130, w - 32, 128, '#110a16', '#563c66', '#08040c');
    drawPixelText(ctx, 'ROYAL TITLE CHAMPIONS', w / 2, 136, '#58c8ff', 1, 'center');

    board.champions.slice(0, 7).forEach((champ, idx) => {
      const y = 150 + idx * 15;
      drawPixelText(ctx, champ.title, 24, y, '#c8d4e8', 1);
      drawPixelText(ctx, champ.initials, w - 98, y, '#ffce48', 1);
      drawPixelText(ctx, `${champ.value} ${champ.unitLabel}`, w - 24, y, '#88ff99', 1, 'right');
    });

    drawPixelText(ctx, 'PRESS ESC OR ENTER TO RETURN', w / 2, h - 18, '#9aa8be', 1, 'center');
  }
}

export class InitialsEntryController {
  public active = false;
  public playerNumber = 1;
  public score = 0;
  public subtitle = 'NEW HIGH SCORE!';
  public letters: [number, number, number] = [0, 0, 0];
  public cursor = 0;
  private onComplete: ((initials: string) => void) | null = null;

  public start(
    playerNumber: number,
    score: number,
    subtitle: string,
    onComplete: (initials: string) => void
  ): void {
    this.active = true;
    this.playerNumber = playerNumber;
    this.score = score;
    this.subtitle = subtitle;
    this.letters = [0, 0, 0];
    this.cursor = 0;
    this.onComplete = onComplete;
  }

  public handleKey(code: string): 'move' | 'confirm' | 'done' | null {
    if (!this.active) return null;

    if (code === 'ArrowLeft' || code === 'ShiftLeft' || code === 'KeyZ') {
      this.letters[this.cursor] = (this.letters[this.cursor] - 1 + ALPHABET.length) % ALPHABET.length;
      return 'move';
    }
    if (code === 'ArrowRight' || code === 'ShiftRight' || code === 'Slash') {
      this.letters[this.cursor] = (this.letters[this.cursor] + 1) % ALPHABET.length;
      return 'move';
    }
    if (code === 'Backspace') {
      this.cursor = Math.max(0, this.cursor - 1);
      return 'move';
    }
    if (code.startsWith('Key') && code.length === 4) {
      const ch = code.slice(3).toUpperCase();
      const idx = ALPHABET.indexOf(ch);
      if (idx >= 0) {
        this.letters[this.cursor] = idx;
        if (this.cursor < 2) {
          this.cursor++;
          return 'confirm';
        }
      }
    }
    if (code === 'Enter' || code === 'Space' || code === 'ArrowDown') {
      if (this.cursor < 2) {
        this.cursor++;
        return 'confirm';
      }
      const initials = this.letters.map((i) => ALPHABET[i]).join('');
      this.active = false;
      this.onComplete?.(initials);
      return 'done';
    }
    return null;
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    fillVerticalDitherGradient(ctx, 0, 0, w, h, ['#180814', '#321024', '#0e0a16']);
    drawBevelBox(ctx, 18, 28, w - 36, h - 56, '#1a1226', '#ffbe33', '#0b0812');

    drawPixelText(ctx, `PLAYER ${this.playerNumber}`, w / 2, 42, '#78d8ff', 1, 'center');
    drawPixelText(ctx, this.subtitle, w / 2, 58, '#ffde44', 1, 'center', '#000');
    drawPixelText(ctx, formatScore(this.score), w / 2, 76, '#ffffff', 2, 'center', '#000');

    drawPixelText(ctx, 'ENTER YOUR INITIALS', w / 2, 114, '#ffaa44', 1, 'center');

    // 3 Retro Arcade Letter Slots
    const slotW = 36;
    const gap = 12;
    const totalW = slotW * 3 + gap * 2;
    const startX = Math.floor((w - totalW) / 2);
    const slotY = 136;

    for (let i = 0; i < 3; i++) {
      const sx = startX + i * (slotW + gap);
      const isCur = i === this.cursor;
      drawBevelBox(
        ctx,
        sx,
        slotY,
        slotW,
        42,
        isCur ? '#322048' : '#141020',
        isCur ? '#ffee44' : '#586278',
        '#080610'
      );
      const ch = ALPHABET[this.letters[i]];
      if (!isCur || Math.floor(time * 6) % 2 === 0) {
        drawPixelText(ctx, ch, sx + slotW / 2, slotY + 12, isCur ? '#ffee44' : '#ffffff', 3, 'center');
      }
    }

    drawPixelText(
      ctx,
      'FLIPPERS / ARROWS: LETTER   ENTER: CONFIRM',
      w / 2,
      h - 46,
      '#9cb0cc',
      1,
      'center'
    );
  }
}
