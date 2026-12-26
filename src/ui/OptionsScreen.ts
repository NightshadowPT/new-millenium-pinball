import type { GameOptions, InputAction } from '../types/game';
import { drawPixelText } from '../engine/dmd/DmdFont';
import { drawBevelBox, fillVerticalDitherGradient } from '../engine/rendering/PixelPrimitives';

export interface OptionRow {
  id: string;
  label: string;
  value: () => string;
  cycle: (dir: 1 | -1) => void;
  remapAction?: InputAction;
}

export class OptionsScreen {
  public selectedRow = 0;
  public remappingAction: InputAction | null = null;
  public rowRects: Array<{ index: number; x: number; y: number; w: number; h: number }> = [];

  public buildRows(options: GameOptions, onChange: () => void): OptionRow[] {
    const angles = ['relaxed', 'normal', 'steep'] as const;
    const views = ['classic_scroll', 'hires_scroll', 'full_table'] as const;
    const scrolls = ['smooth', 'locked'] as const;
    const scans = ['off', 'subtle', 'classic'] as const;
    const audios = ['music_sfx', 'sfx_only', 'mute'] as const;
    const savers = ['off', 'standard', 'generous'] as const;

    const cycleList = <T,>(arr: readonly T[], cur: T, dir: 1 | -1): T => {
      const idx = arr.indexOf(cur);
      return arr[(idx + dir + arr.length) % arr.length];
    };

    return [
      {
        id: 'balls',
        label: 'BALLS PER GAME',
        value: () => `${options.ballsPerGame} BALLS`,
        cycle: () => {
          options.ballsPerGame = options.ballsPerGame === 3 ? 5 : 3;
          onChange();
        }
      },
      {
        id: 'angle',
        label: 'TABLE ANGLE / SPEED',
        value: () =>
          options.tableAngle === 'relaxed'
            ? 'RELAXED 5.5 DEG'
            : options.tableAngle === 'steep'
            ? 'STEEP 7.5 DEG'
            : 'NORMAL 6.5 DEG',
        cycle: (dir) => {
          options.tableAngle = cycleList(angles, options.tableAngle, dir);
          onChange();
        }
      },
      {
        id: 'viewport',
        label: 'VIEWPORT MODE',
        value: () =>
          options.viewportMode === 'classic_scroll'
            ? 'CLASSIC 320X240'
            : options.viewportMode === 'hires_scroll'
            ? 'HI-RES 360X350'
            : 'FULL TABLE',
        cycle: (dir) => {
          options.viewportMode = cycleList(views, options.viewportMode, dir);
          onChange();
        }
      },
      {
        id: 'scroll',
        label: 'SCROLL TRACKING',
        value: () => (options.scrollMode === 'smooth' ? 'SMOOTH (DICE)' : 'HARD LOCK'),
        cycle: (dir) => {
          options.scrollMode = cycleList(scrolls, options.scrollMode, dir);
          onChange();
        }
      },
      {
        id: 'scanlines',
        label: 'CRT SCANLINES',
        value: () => options.scanlines.toUpperCase(),
        cycle: (dir) => {
          options.scanlines = cycleList(scans, options.scanlines, dir);
          onChange();
        }
      },
      {
        id: 'audio',
        label: 'AUDIO OUTPUT',
        value: () =>
          options.audioMode === 'music_sfx'
            ? 'MUSIC + SFX'
            : options.audioMode === 'sfx_only'
            ? 'SFX ONLY'
            : 'MUTED',
        cycle: (dir) => {
          options.audioMode = cycleList(audios, options.audioMode, dir);
          onChange();
        }
      },
      {
        id: 'saver',
        label: 'BALL SAVER',
        value: () =>
          options.ballSaver === 'off'
            ? 'OFF (CLASSIC)'
            : options.ballSaver === 'generous'
            ? 'GENEROUS (15S)'
            : 'STANDARD (10S)',
        cycle: (dir) => {
          options.ballSaver = cycleList(savers, options.ballSaver, dir);
          onChange();
        }
      },
      {
        id: 'key_left',
        label: 'KEY: LEFT FLIPPER',
        value: () => formatKeyLabel(options.keyBindings.leftFlipper[0]),
        cycle: () => {
          this.remappingAction = 'leftFlipper';
        },
        remapAction: 'leftFlipper'
      },
      {
        id: 'key_right',
        label: 'KEY: RIGHT FLIPPER',
        value: () => formatKeyLabel(options.keyBindings.rightFlipper[0]),
        cycle: () => {
          this.remappingAction = 'rightFlipper';
        },
        remapAction: 'rightFlipper'
      },
      {
        id: 'key_plunger',
        label: 'KEY: PLUNGER',
        value: () => formatKeyLabel(options.keyBindings.plunger[0]),
        cycle: () => {
          this.remappingAction = 'plunger';
        },
        remapAction: 'plunger'
      },
      {
        id: 'key_nudge',
        label: 'KEY: NUDGE UP',
        value: () => formatKeyLabel(options.keyBindings.nudgeUp[0]),
        cycle: () => {
          this.remappingAction = 'nudgeUp';
        },
        remapAction: 'nudgeUp'
      },
      {
        id: 'back',
        label: 'BACK TO MAIN MENU',
        value: () => '[ESC / ENTER]',
        cycle: () => {}
      }
    ];
  }

  public render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    options: GameOptions,
    onChange: () => void,
    time: number
  ): void {
    const rows = this.buildRows(options, onChange);
    this.rowRects = [];

    fillVerticalDitherGradient(ctx, 0, 0, w, h, ['#101522', '#1b2436', '#0c101a']);
    drawBevelBox(ctx, 6, 6, w - 12, h - 12, '#171d2c', '#505e78', '#090c14');

    drawPixelText(ctx, 'GAME OPTIONS & HARDWARE', w / 2, 16, '#ffce48', 1, 'center', '#000');

    const startY = 34;
    const rowH = 19;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const ry = startY + i * rowH;
      const sel = i === this.selectedRow;
      this.rowRects.push({ index: i, x: 16, y: ry, w: w - 32, h: rowH - 2 });

      if (sel) {
        drawBevelBox(ctx, 16, ry, w - 32, rowH - 2, '#2a3650', '#ffbe33', '#101624');
      } else {
        ctx.fillStyle = i % 2 === 0 ? '#141a26' : '#192030';
        ctx.fillRect(16, ry, w - 32, rowH - 2);
      }

      drawPixelText(ctx, r.label, 24, ry + 5, sel ? '#ffffff' : '#aebad0', 1);
      const valStr =
        this.remappingAction && this.remappingAction === r.remapAction
          ? Math.floor(time * 8) % 2 === 0
            ? 'PRESS ANY KEY...'
            : 'WAITING...'
          : r.value();
      drawPixelText(ctx, valStr, w - 24, ry + 5, sel ? '#ffde44' : '#76c8ff', 1, 'right');
    }

    drawPixelText(
      ctx,
      'UP/DOWN: SELECT   LEFT/RIGHT/ENTER: CHANGE   ESC: BACK',
      w / 2,
      h - 18,
      '#8894a8',
      1,
      'center'
    );
  }
}

export function formatKeyLabel(code: string | undefined): string {
  if (!code) return 'NONE';
  return code
    .replace(/^Key/, '')
    .replace(/^Digit/, '')
    .replace('ShiftLeft', 'L-SHIFT')
    .replace('ShiftRight', 'R-SHIFT')
    .replace('ArrowLeft', 'LEFT')
    .replace('ArrowRight', 'RIGHT')
    .replace('ArrowDown', 'DOWN')
    .replace('ArrowUp', 'UP')
    .toUpperCase();
}
