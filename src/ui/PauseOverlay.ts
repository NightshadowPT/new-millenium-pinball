import { drawPixelText } from '../engine/dmd/DmdFont';
import { drawBevelBox, fillVerticalDitherGradient } from '../engine/rendering/PixelPrimitives';

export class ControlsHelpScreen {
  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    fillVerticalDitherGradient(ctx, 0, 0, w, h, ['#101522', '#1c2538', '#0c1018']);
    drawBevelBox(ctx, 8, 8, w - 16, h - 16, '#171d2c', '#586884', '#090c14');

    drawPixelText(ctx, 'CONTROLS & MEDIEVAL MADNESS GUIDE', w / 2, 18, '#ffce48', 1, 'center', '#000');

    const lines: Array<[string, string]> = [
      ['LEFT FLIPPER', 'L-SHIFT / Z / LEFT'],
      ['RIGHT FLIPPER', 'R-SHIFT / / / RIGHT'],
      ['ANALOG PLUNGER', 'HOLD DOWN OR ENTER'],
      ['NUDGE TABLE', 'SPACE (UP)  X (L)  . (R)'],
      ['TROLL BOMB', 'B KEY (WHEN TROLLS UP)'],
      ['CYCLE VIEWPORT', 'V OR F10 (3 MODES)'],
      ['STATUS REPORT', 'HOLD FLIPPER 3 SECS'],
      ['PAUSE / QUIT', 'P (PAUSE)  ESC (MENU)']
    ];

    lines.forEach(([k, v], i) => {
      const y = 38 + i * 15;
      drawPixelText(ctx, k, 20, y, '#8ad4ff', 1);
      drawPixelText(ctx, v, w - 20, y, '#ffffff', 1, 'right');
    });

    drawBevelBox(ctx, 18, 166, w - 36, 94, '#111622', '#4c5870', '#080b12');
    drawPixelText(ctx, 'HOW TO CONQUER THE KINGDOM:', w / 2, 173, '#ff8833', 1, 'center');
    const tips = [
      '1. BASH DRAWBRIDGE & GATE TO DESTROY 6 CASTLES',
      '2. LOCK 3 BALLS LEFT OF CASTLE -> CASTLE MULTIBALL',
      '3. COMPLETE JOUST/CATAPULT/PEASANT/DAMSEL/TROLLS',
      '4. SHOOT MERLIN SAUCER -> MULTIBALL MADNESS & MAGIC',
      '5. SPELL F-I-R-E 3X -> PLAY DMD VIDEO MODE!',
      '6. EARN ALL 6 BLUE MEDALS -> BATTLE FOR KINGDOM!'
    ];
    tips.forEach((tip, i) => {
      drawPixelText(ctx, tip, 24, 188 + i * 11, '#dce4f0', 1);
    });

    drawPixelText(ctx, 'PRESS ESC OR ENTER TO RETURN', w / 2, h - 18, '#ffbe33', 1, 'center');
  }
}

export class PauseOverlay {
  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    confirmQuit: boolean,
    viewportLabel: string,
    audioLabel: string
  ): void {
    const s = w >= 600 ? 2 : 1;
    ctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
    ctx.fillRect(0, 0, w, h);

    const boxW = Math.min(268 * s, w - 24);
    const boxH = 114 * s;
    const bx = Math.floor((w - boxW) / 2);
    const by = Math.floor((h - boxH) / 2);

    drawBevelBox(ctx, bx, by, boxW, boxH, '#192030', '#ffbe33', '#090c14');

    if (confirmQuit) {
      drawPixelText(ctx, 'ABORT CURRENT GAME?', w / 2, by + 22 * s, '#ff5533', s, 'center', '#000');
      drawPixelText(ctx, 'PRESS Y TO QUIT TO MENU', w / 2, by + 48 * s, '#ffee44', s, 'center');
      drawPixelText(ctx, 'PRESS N OR ESC TO RESUME', w / 2, by + 66 * s, '#b8c8dc', s, 'center');
      return;
    }

    drawPixelText(ctx, 'GAME PAUSED', w / 2, by + 14 * s, '#ffde44', 2 * s, 'center', '#000');
    drawPixelText(ctx, '[P] RESUME GAME', w / 2, by + 42 * s, '#ffffff', s, 'center');
    drawPixelText(ctx, `[V] VIEW: ${viewportLabel}`, w / 2, by + 56 * s, '#78d8ff', s, 'center');
    drawPixelText(ctx, `[M] AUDIO: ${audioLabel}`, w / 2, by + 70 * s, '#88ff99', s, 'center');
    drawPixelText(ctx, '[ESC] QUIT TO MENU', w / 2, by + 88 * s, '#ff8866', s, 'center');
  }
}
