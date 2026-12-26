import {
  ballSaverSeconds,
  type AppScreen,
  type GameOptions,
  type InputAction,
  type TableLeaderboard
} from '../types/game';
import type {
  BonusBreakdown,
  PlayerTableState,
  TablePlugin,
  TableRuntimeContext
} from '../types/table';
import { RetroAudioEngine } from '../engine/audio/RetroAudioEngine';
import { drawBitmapTextToDmd, measureBitmapText } from '../engine/dmd/DmdFont';
import { DotMatrixDisplay, formatScore } from '../engine/dmd/DotMatrixDisplay';
import { PinballPhysics } from '../engine/physics/PinballPhysics';
import {
  drawChromeBall,
  drawPixelFlipper,
  drawRivet,
  fillDitheredRect
} from '../engine/rendering/PixelPrimitives';
import { PixelRenderer } from '../engine/rendering/PixelRenderer';
import { createTableRegistry } from '../tables/TableRegistry';
import { MedievalMadnessPlugin } from '../tables/medieval-madness/MedievalMadnessPlugin';
import { BootScreen } from '../ui/BootScreen';
import { HighScoreScreen, InitialsEntryController } from '../ui/HighScoreScreen';
import { LoadingScreen } from '../ui/LoadingScreen';
import { MainMenuScreen } from '../ui/MainMenuScreen';
import { OptionsScreen } from '../ui/OptionsScreen';
import { ControlsHelpScreen, PauseOverlay } from '../ui/PauseOverlay';
import { CameraController, getViewportSpec } from './CameraController';
import { InputManager } from './InputManager';
import { StorageService } from './StorageService';

type PlaySubPhase = 'active' | 'bonus_tally' | 'match_roulette';

const MENU_W = 360;
const MENU_H = 290;

export class GameApp {
  private readonly renderer: PixelRenderer;
  private readonly storage = new StorageService();
  private readonly audio = new RetroAudioEngine();
  private readonly dmd = new DotMatrixDisplay();
  private readonly camera = new CameraController();
  private readonly tables: TablePlugin[] = createTableRegistry();
  private readonly input: InputManager;

  // UI Screens
  private readonly bootScreen = new BootScreen();
  private readonly loadingScreen = new LoadingScreen();
  private readonly menuScreen = new MainMenuScreen();
  private readonly optionsScreen = new OptionsScreen();
  private readonly highScoreScreen = new HighScoreScreen();
  private readonly initialsCtrl = new InitialsEntryController();
  private readonly controlsScreen = new ControlsHelpScreen();
  private readonly pauseOverlay = new PauseOverlay();

  private options: GameOptions;
  private leaderboards = new Map<string, TableLeaderboard>();

  private screen: AppScreen = 'boot';
  private selectedTableIdx = 0;
  private playerCount = 1;
  private menuStatusMsg = '';
  private menuStatusTimer = 0;

  // Loading state
  private loadPct = 0;
  private loadLabel = 'INITIALIZING...';

  // Active gameplay state
  private activeTable: TablePlugin | null = null;
  private physics: PinballPhysics | null = null;
  private players: PlayerTableState[] = [];
  private currentPlayerIdx = 0;
  private ballSaveTimer = 0;
  private playSubPhase: PlaySubPhase = 'active';
  private paused = false;
  private confirmQuit = false;
  private flasherColor = '';
  private flasherTimer = 0;
  private statusReportIndex = 0;
  private statusReportTick = 0;

  // End-of-Ball Bonus Tally state
  private bonusData: BonusBreakdown | null = null;
  private bonusStepIdx = 0;
  private bonusTimer = 0;

  // End-of-Game Match Roulette state (00..90)
  private matchTarget = 0;
  private matchDisplay = 0;
  private matchTimer = 0;
  private matchResolved = false;

  // Pending initial-entry queue for multiplayer high scores
  private pendingInitialsQueue: Array<{
    playerNumber: number;
    score: number;
    subtitle: string;
    candidates: Array<{ id: string; value: number }>;
  }> = [];

  private time = 0;
  private lastRaf = 0;
  private touchControlsEl: HTMLElement | null;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new PixelRenderer(canvas);
    this.options = this.storage.loadOptions();
    this.input = new InputManager(this.options.keyBindings);
    this.touchControlsEl = document.getElementById('touch-controls');

    // Load per-table leaderboards
    for (const t of this.tables) {
      this.leaderboards.set(
        t.id,
        this.storage.loadLeaderboard(t.id, t.getDefaultHighScores(), t.getDefaultChampions())
      );
    }

    this.audio.configure(this.options.audioMode, this.options.musicVolume, this.options.sfxVolume);
    this.applyLogicalResolution();

    this.bindEvents(canvas);
    window.addEventListener('resize', () => this.renderer.resizeToWindow());
  }

  public start(): void {
    this.lastRaf = performance.now();
    const loop = (now: number): void => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastRaf) / 1000));
      this.lastRaf = now;
      this.update(dt);
      this.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private applyLogicalResolution(): void {
    if (this.screen === 'playing') {
      const spec = getViewportSpec(this.options.viewportMode);
      this.renderer.setLogicalResolution(spec.logicalWidth, spec.logicalHeight);
    } else {
      this.renderer.setLogicalResolution(MENU_W, MENU_H);
    }
    if (this.touchControlsEl) {
      this.touchControlsEl.classList.toggle('active', this.screen === 'playing');
    }
  }

  private bindEvents(canvas: HTMLCanvasElement): void {
    // Pointer click handler for boot / menu / options / high scores
    canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlock();
      const pt = this.renderer.screenToLogical(e.clientX, e.clientY);

      if (this.screen === 'boot') {
        this.enterMainMenu();
        return;
      }
      if (this.screen === 'menu') {
        const hit = this.menuScreen.hitTest(pt.x, pt.y);
        if (!hit) return;
        if (hit.startsWith('table_')) {
          const idx = Number(hit.slice(6));
          if (this.selectedTableIdx === idx) {
            this.tryLaunchSelectedTable();
          } else {
            this.selectedTableIdx = idx;
            this.audio.playSfx('menu_move');
          }
        } else if (hit === 'players') {
          this.playerCount = (this.playerCount % 8) + 1;
          this.audio.playSfx('menu_move');
        } else if (hit === 'play') {
          this.tryLaunchSelectedTable();
        } else if (hit === 'options') {
          this.openScreen('options');
        } else if (hit === 'highscores') {
          this.openScreen('highscores');
        } else if (hit === 'controls') {
          this.openScreen('controls');
        }
        return;
      }
      if (this.screen === 'options') {
        const rows = this.optionsScreen.buildRows(this.options, () => this.onOptionsChanged());
        const rect = this.optionsScreen.rowRects.find(
          (r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h
        );
        if (rect) {
          this.optionsScreen.selectedRow = rect.index;
          const row = rows[rect.index];
          if (row.id === 'back') {
            this.enterMainMenu();
          } else {
            row.cycle(1);
            this.audio.playSfx('menu_move');
          }
        }
        return;
      }
      if (this.screen === 'highscores' || this.screen === 'controls') {
        this.enterMainMenu();
      }
    });

    // Touch buttons for mobile play
    document.querySelectorAll<HTMLButtonElement>('.touch-btn').forEach((btn) => {
      const action = btn.dataset.action as InputAction | undefined;
      if (!action) return;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlock();
        this.input.setVirtualAction(action, true);
      });
      const release = (): void => this.input.setVirtualAction(action, false);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    });

    // Keyboard navigation & in-game hotkeys
    this.input.onRawKeyDown((code) => {
      this.audio.unlock();
      this.handleRawKey(code);
    });
  }

  private handleRawKey(code: string): void {
    if (this.screen === 'boot') {
      this.enterMainMenu();
      return;
    }

    if (this.screen === 'menu') {
      if (code === 'F1') {
        this.selectedTableIdx = 0;
        this.audio.playSfx('menu_move');
      } else if (code === 'F2') {
        this.selectedTableIdx = 1;
        this.audio.playSfx('menu_move');
      } else if (code === 'F3') {
        this.selectedTableIdx = 2;
        this.audio.playSfx('menu_move');
      } else if (code === 'F4') {
        this.selectedTableIdx = 3;
        this.audio.playSfx('menu_move');
      } else if (code === 'ArrowRight') {
        this.selectedTableIdx = (this.selectedTableIdx + 1) % 4;
        this.audio.playSfx('menu_move');
      } else if (code === 'ArrowLeft') {
        this.selectedTableIdx = (this.selectedTableIdx + 3) % 4;
        this.audio.playSfx('menu_move');
      } else if (code === 'ArrowDown') {
        this.selectedTableIdx = (this.selectedTableIdx + 2) % 4;
        this.audio.playSfx('menu_move');
      } else if (code === 'ArrowUp') {
        this.selectedTableIdx = (this.selectedTableIdx + 2) % 4;
        this.audio.playSfx('menu_move');
      } else if (code.startsWith('Digit') && code.length === 6) {
        const n = Number(code[5]);
        if (n >= 1 && n <= 8) {
          this.playerCount = n;
          this.audio.playSfx('menu_move');
        }
      } else if (code === 'Equal' || code === 'NumpadAdd') {
        this.playerCount = (this.playerCount % 8) + 1;
        this.audio.playSfx('menu_move');
      } else if (code === 'Minus' || code === 'NumpadSubtract') {
        this.playerCount = ((this.playerCount + 6) % 8) + 1;
        this.audio.playSfx('menu_move');
      } else if (code === 'Enter' || code === 'Space') {
        this.tryLaunchSelectedTable();
      } else if (code === 'F5' || code === 'KeyO') {
        this.openScreen('options');
      } else if (code === 'F6' || code === 'KeyH') {
        this.openScreen('highscores');
      } else if (code === 'F7' || code === 'KeyK') {
        this.openScreen('controls');
      }
      return;
    }

    if (this.screen === 'options') {
      if (this.optionsScreen.remappingAction) {
        if (code !== 'Escape') {
          const act = this.optionsScreen.remappingAction;
          this.options.keyBindings[act] = [code, ...this.options.keyBindings[act].filter((c) => c !== code)].slice(0, 3);
          this.onOptionsChanged();
          this.audio.playSfx('menu_select');
        }
        this.optionsScreen.remappingAction = null;
        return;
      }

      const rows = this.optionsScreen.buildRows(this.options, () => this.onOptionsChanged());
      if (code === 'Escape') {
        this.enterMainMenu();
      } else if (code === 'ArrowUp') {
        this.optionsScreen.selectedRow = (this.optionsScreen.selectedRow - 1 + rows.length) % rows.length;
        this.audio.playSfx('menu_move');
      } else if (code === 'ArrowDown') {
        this.optionsScreen.selectedRow = (this.optionsScreen.selectedRow + 1) % rows.length;
        this.audio.playSfx('menu_move');
      } else if (code === 'ArrowLeft') {
        rows[this.optionsScreen.selectedRow].cycle(-1);
        this.audio.playSfx('menu_move');
      } else if (code === 'ArrowRight' || code === 'Enter' || code === 'Space') {
        const row = rows[this.optionsScreen.selectedRow];
        if (row.id === 'back') this.enterMainMenu();
        else {
          row.cycle(1);
          this.audio.playSfx('menu_move');
        }
      }
      return;
    }

    if (this.screen === 'highscores' || this.screen === 'controls') {
      if (code === 'Escape' || code === 'Enter' || code === 'Space') {
        this.enterMainMenu();
      }
      return;
    }

    if (this.screen === 'initials') {
      const res = this.initialsCtrl.handleKey(code);
      if (res === 'move') this.audio.playSfx('menu_move');
      else if (res === 'confirm' || res === 'done') this.audio.playSfx('menu_select');
      return;
    }

    if (this.screen === 'playing') {
      if (this.confirmQuit) {
        if (code === 'KeyY' || code === 'Enter') {
          this.paused = false;
          this.confirmQuit = false;
          this.enterMainMenu();
        } else if (code === 'KeyN' || code === 'Escape') {
          this.confirmQuit = false;
          this.paused = false;
        }
        return;
      }

      if (code === 'Escape') {
        this.paused = true;
        this.confirmQuit = true;
        return;
      }

      if (this.options.keyBindings.pause.includes(code)) {
        this.paused = !this.paused;
        this.audio.playSfx('menu_move');
        return;
      }

      if (this.options.keyBindings.cycleView.includes(code)) {
        const modes = ['classic_scroll', 'hires_scroll', 'full_table'] as const;
        const idx = modes.indexOf(this.options.viewportMode);
        this.options.viewportMode = modes[(idx + 1) % modes.length];
        this.onOptionsChanged();
        this.applyLogicalResolution();
        this.dmd.pushBanner({
          title: 'VIEWPORT MODE',
          subtitle:
            this.options.viewportMode === 'classic_scroll'
              ? 'CLASSIC 320X240'
              : this.options.viewportMode === 'hires_scroll'
              ? 'HI-RES 360X350'
              : 'FULL TABLE',
          duration: 1.4,
          priority: 5
        });
        return;
      }

      if (this.options.keyBindings.toggleMusic.includes(code)) {
        const modes = ['music_sfx', 'sfx_only', 'mute'] as const;
        const idx = modes.indexOf(this.options.audioMode);
        this.options.audioMode = modes[(idx + 1) % modes.length];
        this.onOptionsChanged();
        this.dmd.pushBanner({
          title: 'AUDIO MODE',
          subtitle: this.options.audioMode.replace('_', ' + ').toUpperCase(),
          duration: 1.2,
          priority: 5
        });
      }
    }
  }

  private onOptionsChanged(): void {
    this.storage.saveOptions(this.options);
    this.input.setBindings(this.options.keyBindings);
    this.audio.configure(this.options.audioMode, this.options.musicVolume, this.options.sfxVolume);
    if (this.physics) {
      this.physics.setTableAngle(this.options.tableAngle);
    }
  }

  private enterMainMenu(): void {
    this.screen = 'menu';
    this.paused = false;
    this.confirmQuit = false;
    this.applyLogicalResolution();
    this.audio.setMusicTrack('menu');
    this.audio.playSfx('menu_select');
  }

  private openScreen(next: AppScreen): void {
    this.screen = next;
    this.applyLogicalResolution();
    this.audio.playSfx('menu_select');
  }

  private tryLaunchSelectedTable(): void {
    const table = this.tables[this.selectedTableIdx];
    if (!table) return;
    if (table.status !== 'playable') {
      this.audio.playSfx('tilt_warn');
      this.menuStatusMsg = `${table.title} - COMING SOON IN FUTURE DISK!`;
      this.menuStatusTimer = 2.4;
      return;
    }

    this.audio.playSfx('menu_select');
    this.activeTable = table;
    this.screen = 'loading';
    this.loadPct = 5;
    this.loadLabel = 'MOUNTING PINBALL TABLE...';
    this.applyLogicalResolution();

    void this.loadAndStartTable(table);
  }

  private async loadAndStartTable(table: TablePlugin): Promise<void> {
    await table.bakeAssets((pct, label) => {
      this.loadPct = pct;
      this.loadLabel = label;
    });

    // Give user a crisp authentic glimpse of 100% READY before table opens
    await new Promise((r) => setTimeout(r, 260));

    const geometry = table.createGeometry();
    this.physics = new PinballPhysics(geometry, this.options.tableAngle);

    if (table instanceof MedievalMadnessPlugin) {
      table.setPlungerReader(() => this.physics?.plunger.charge ?? 0);
    }

    const runtimeCtx: TableRuntimeContext = {
      addScore: (pts) => {
        const p = this.currentPlayer();
        if (p) p.score += Math.floor(pts);
      },
      awardExtraBall: () => {
        const p = this.currentPlayer();
        if (p) p.extraBallsPending++;
      },
      spawnMultiball: (targetTotal, saveSecs = 12) => {
        if (!this.physics) return;
        this.ballSaveTimer = Math.max(this.ballSaveTimer, saveSecs);
        let guard = 0;
        while (this.physics.balls.length < targetTotal && guard < 4) {
          this.physics.spawnAutoLaunchedBall();
          guard++;
        }
      },
      activateBallSave: (secs) => {
        this.ballSaveTimer = Math.max(this.ballSaveTimer, secs);
      },
      isBallSaveActive: () => this.ballSaveTimer > 0,
      getBallsInPlayCount: () => this.physics?.balls.length ?? 0,
      getActiveBalls: () => this.physics?.balls ?? [],
      setWallEnabled: (id, en) => this.physics?.setWallEnabled(id, en),
      setCircleEnabled: (id, en) => this.physics?.setCircleEnabled(id, en),
      ejectCapturedBall: (ballId, vx, vy, layer, sx, sy) =>
        this.physics?.ejectCapturedBall(ballId, vx, vy, layer, sx, sy),
      launchBallOnRamp: (ballId, rampId, divert) =>
        this.physics?.launchBallOnRamp(ballId, rampId, divert),
      showDmdBanner: (req) => this.dmd.pushBanner(req),
      setDmdOverride: (fn) => this.dmd.setOverride(fn),
      playSfx: (sfx) => this.audio.playSfx(sfx),
      setMusicTrack: (track) => this.audio.setMusicTrack(track),
      triggerScreenShake: (intensity) => this.camera.triggerShake(intensity),
      triggerFlasher: (color, dur) => {
        this.flasherColor = color;
        this.flasherTimer = Math.max(this.flasherTimer, dur);
      },
      getTiltState: () => (this.physics?.tilt.tilted ? 'tilted' : 'ok')
    };

    table.bindRuntime(runtimeCtx);

    this.players = Array.from({ length: this.playerCount }, (_, i) =>
      table.createInitialPlayerState(i)
    );
    this.currentPlayerIdx = 0;
    this.paused = false;
    this.confirmQuit = false;
    this.playSubPhase = 'active';
    this.dmd.clearQueue();

    this.screen = 'playing';
    this.applyLogicalResolution();
    this.startCurrentPlayerBall(false);
  }

  private currentPlayer(): PlayerTableState | undefined {
    return this.players[this.currentPlayerIdx];
  }

  private startCurrentPlayerBall(isExtraBall: boolean): void {
    if (!this.activeTable || !this.physics) return;
    const p = this.currentPlayer();
    if (!p) return;

    if (!isExtraBall) {
      p.ballsPlayed++;
    }
    this.playSubPhase = 'active';
    this.physics.resetForNewBall();
    this.camera.resetToBottom(this.activeTable.height, this.options.viewportMode);
    this.ballSaveTimer = 0; // Starts counting once ball leaves shooter lane!
    this.activeTable.onStartBall(p, p.ballsPlayed, isExtraBall);
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.menuStatusTimer > 0) {
      this.menuStatusTimer -= dt;
      if (this.menuStatusTimer <= 0) this.menuStatusMsg = '';
    }

    if (this.flasherTimer > 0) {
      this.flasherTimer = Math.max(0, this.flasherTimer - dt);
    }

    if (this.screen !== 'playing' || this.paused || !this.activeTable || !this.physics) {
      return;
    }

    const frameInput = this.input.pollFrame(dt);

    if (this.playSubPhase === 'bonus_tally') {
      this.updateBonusTally(dt);
      return;
    }

    if (this.playSubPhase === 'match_roulette') {
      this.updateMatchRoulette(dt);
      return;
    }

    // Active Pinball Gameplay
    const events = this.physics.stepFrame(dt, frameInput);

    // Activate Ball Saver as soon as the launched ball leaves the shooter lane
    const hasBallInPlayfield = this.physics.balls.some((b) => !b.inShooterLane);
    if (hasBallInPlayfield && this.ballSaveTimer === 0 && this.physics.balls.length === 1) {
      const saveSec = ballSaverSeconds(this.options.ballSaver);
      if (saveSec > 0 && this.physics.tilt.energy === 0 && !this.physics.tilt.tilted) {
        // Trigger initial ball-saver only once per ball via negative sentinel after expiry
        this.ballSaveTimer = saveSec;
      }
    }
    if (this.ballSaveTimer > 0) {
      this.ballSaveTimer = Math.max(-1, this.ballSaveTimer - dt);
    }

    // Dispatch physics events to table rules & handle tilt/drain
    for (const ev of events) {
      if (ev.type === 'nudge') {
        this.camera.triggerShake(2.8);
      } else if (ev.type === 'tilt_warning') {
        const lvl = Number(ev.meta?.level ?? 1);
        this.audio.playSfx('tilt_warn');
        this.dmd.pushBanner({
          title: lvl === 2 ? 'DANGER! DANGER!' : 'DANGER!',
          subtitle: 'EASY ON THE CABINET',
          duration: 1.4,
          priority: 8,
          animation: 'tilt',
          flash: true
        });
      } else if (ev.type === 'tilt') {
        this.audio.playSfx('tilt');
        this.activeTable.onTilt();
        this.dmd.pushBanner({
          title: 'T I L T !',
          subtitle: 'BONUS FORFEITED',
          duration: 2.5,
          priority: 10,
          animation: 'tilt',
          flash: true
        });
      } else if (ev.type === 'drain') {
        this.handleBallDrain();
      } else {
        this.activeTable.onPhysicsEvent(ev);
      }
    }

    this.activeTable.onUpdate(dt, frameInput);
    this.camera.update(
      this.physics.balls,
      this.activeTable.height,
      this.options.viewportMode,
      this.options.scrollMode,
      dt
    );

    // Status Report when player holds flipper for >= 3 seconds (authentic Medieval Madness!)
    const p = this.currentPlayer()!;
    if (frameInput.flipperHoldDuration >= 3.0 && this.physics.balls.length <= 1) {
      this.statusReportTick += dt;
      const pages = this.activeTable.getStatusReportPages(p);
      if (pages.length > 0 && this.statusReportTick > 1.35) {
        this.statusReportTick = 0;
        const page = pages[this.statusReportIndex % pages.length];
        this.statusReportIndex++;
        this.dmd.pushBanner({
          title: page.title,
          subtitle: page.subtitle,
          duration: 1.3,
          priority: 3
        });
      }
    } else {
      this.statusReportIndex = 0;
      this.statusReportTick = 0;
    }

    const modeLine =
      this.activeTable instanceof MedievalMadnessPlugin
        ? this.activeTable.rules.getModeStatusLine()
        : '';

    this.dmd.update(dt, {
      playerNumber: this.currentPlayerIdx + 1,
      totalPlayers: this.players.length,
      ballNumber: p.ballsPlayed,
      maxBalls: this.options.ballsPerGame,
      score: p.score,
      bonusMultiplier: p.bonusMultiplier,
      modeLine,
      ballSaveActive: this.ballSaveTimer > 0
    });
  }

  private handleBallDrain(): void {
    if (!this.physics || !this.activeTable) return;
    const remaining = this.physics.balls.filter((b) => b.active).length;

    // Early Ball Saver auto-relaunch!
    if (remaining === 0 && this.ballSaveTimer > 0 && !this.physics.tilt.tilted) {
      this.ballSaveTimer = -1;
      this.audio.playSfx('extra_ball');
      this.physics.spawnAutoLaunchedBall();
      this.dmd.pushBanner({
        title: 'BALL SAVED!',
        subtitle: 'SHOOT AGAIN!',
        duration: 1.8,
        priority: 8,
        animation: 'extraball',
        flash: true
      });
      return;
    }

    this.activeTable.onBallDrained(remaining);

    if (remaining === 0) {
      this.audio.playSfx('drain');
      const p = this.currentPlayer()!;

      if (this.physics.tilt.tilted) {
        // Skip bonus on TILT!
        this.advanceAfterBallEnd();
        return;
      }

      // Begin authentic Pinball Fantasies End-of-Ball Bonus Tally!
      this.bonusData = this.activeTable.computeEndOfBallBonus(p);
      this.bonusStepIdx = 0;
      this.bonusTimer = 0.75;
      this.playSubPhase = 'bonus_tally';
      this.dmd.setOverride((buf, w, h) => this.renderBonusDmd(buf, w, h));
    }
  }

  private updateBonusTally(dt: number): void {
    if (!this.bonusData) return;
    this.bonusTimer -= dt;
    if (this.bonusTimer <= 0) {
      this.audio.playSfx('bonus_tick');
      this.bonusStepIdx++;
      const totalSteps = this.bonusData.lines.length + 2;
      if (this.bonusStepIdx === this.bonusData.lines.length + 1) {
        const p = this.currentPlayer();
        if (p) p.score += this.bonusData.grandTotal;
        this.audio.playSfx('jackpot');
        this.bonusTimer = 1.5;
      } else if (this.bonusStepIdx >= totalSteps) {
        this.dmd.setOverride(null);
        this.bonusData = null;
        this.advanceAfterBallEnd();
      } else {
        this.bonusTimer = 0.85;
      }
    }
  }

  private renderBonusDmd(buf: Uint8Array, w: number, h: number): void {
    buf.fill(0);
    if (!this.bonusData) return;
    let title = 'END OF BALL BONUS';
    let sub = '';
    if (this.bonusStepIdx < this.bonusData.lines.length) {
      const line = this.bonusData.lines[this.bonusStepIdx];
      title = `${line.count} ${line.label}`;
      sub = `+${formatScore(line.subtotal)}`;
    } else if (this.bonusStepIdx === this.bonusData.lines.length) {
      title = `BASE ${formatScore(this.bonusData.baseTotal)}`;
      sub = `X ${this.bonusData.multiplier} MULTIPLIER`;
    } else {
      title = 'TOTAL BONUS';
      sub = `+${formatScore(this.bonusData.grandTotal)}`;
    }
    drawBitmapTextToDmd(buf, w, h, title, Math.floor((w - measureBitmapText(title)) / 2), 6, 3, 1);
    drawBitmapTextToDmd(buf, w, h, sub, Math.floor((w - measureBitmapText(sub)) / 2), 18, 2, 1);
  }

  private advanceAfterBallEnd(): void {
    const p = this.currentPlayer();
    if (!p) return;

    // Extra ball replays same player immediately!
    if (p.extraBallsPending > 0) {
      p.extraBallsPending--;
      this.startCurrentPlayerBall(true);
      return;
    }

    // Move to next player in 1-8 hot-seat rotation
    const nextIdx = (this.currentPlayerIdx + 1) % this.players.length;
    const allFinished = this.players.every((pl) => pl.ballsPlayed >= this.options.ballsPerGame);

    if (allFinished) {
      this.startMatchSequence();
      return;
    }

    this.currentPlayerIdx = nextIdx;
    this.startCurrentPlayerBall(false);
  }

  private startMatchSequence(): void {
    // Classic 90s Pinball Fantasies End-of-Game Match Sequence (00..90 + KNOCKER!)
    this.playSubPhase = 'match_roulette';
    this.matchTarget = Math.floor(Math.random() * 10) * 10;
    this.matchDisplay = 0;
    this.matchTimer = 2.1;
    this.matchResolved = false;
    this.dmd.setOverride((buf, w, h) => this.renderMatchDmd(buf, w, h));
  }

  private updateMatchRoulette(dt: number): void {
    this.matchTimer -= dt;
    if (!this.matchResolved) {
      if (this.matchTimer > 0.7) {
        if (Math.floor(this.time * 18) !== Math.floor((this.time - dt) * 18)) {
          this.matchDisplay = (this.matchDisplay + 10) % 100;
          this.audio.playSfx('bonus_tick');
        }
      } else {
        this.matchDisplay = this.matchTarget;
        this.matchResolved = true;
        const matched = this.players.some((p) => Math.floor(p.score % 100 / 10) * 10 === this.matchTarget);
        if (matched) {
          this.audio.playSfx('knocker');
          this.audio.playSfx('extra_ball');
        }
      }
    } else if (this.matchTimer <= -1.4) {
      this.dmd.setOverride(null);
      this.finishGameAndCheckHighScores();
    }
  }

  private renderMatchDmd(buf: Uint8Array, w: number, h: number): void {
    buf.fill(0);
    const num = this.matchDisplay.toString().padStart(2, '0');
    const matched =
      this.matchResolved &&
      this.players.some((p) => Math.floor((p.score % 100) / 10) * 10 === this.matchTarget);
    const top = matched ? 'MATCH! FREE REPLAY!' : 'GAME OVER - MATCH';
    drawBitmapTextToDmd(buf, w, h, top, Math.floor((w - measureBitmapText(top)) / 2), 3, 2, 1);
    drawBitmapTextToDmd(buf, w, h, num, Math.floor((w - measureBitmapText(num, 2)) / 2), 14, 3, 2);
  }

  private finishGameAndCheckHighScores(): void {
    if (!this.activeTable) {
      this.enterMainMenu();
      return;
    }

    const tableId = this.activeTable.id;
    const board = this.leaderboards.get(tableId)!;
    this.pendingInitialsQueue = [];

    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      const candidates = this.activeTable.extractChampionCandidates(p);
      const qualifiesHi = this.storage.qualifiesForHighScore(board, p.score);
      const qualifiesChamp = candidates.some((c) => {
        const cur = board.champions.find((ch) => ch.id === c.id);
        return cur && c.value > cur.value;
      });
      if (qualifiesHi || qualifiesChamp) {
        this.pendingInitialsQueue.push({
          playerNumber: i + 1,
          score: p.score,
          subtitle: qualifiesHi ? 'NEW HIGH SCORE!' : 'NEW ROYAL CHAMPION!',
          candidates
        });
      }
    }

    if (this.pendingInitialsQueue.length > 0) {
      this.audio.setMusicTrack('highscore');
      this.promptNextInitials();
    } else {
      this.openScreen('highscores');
    }
  }

  private promptNextInitials(): void {
    if (!this.activeTable || this.pendingInitialsQueue.length === 0) {
      this.openScreen('highscores');
      return;
    }
    const next = this.pendingInitialsQueue.shift()!;
    const tableId = this.activeTable.id;
    this.screen = 'initials';
    this.applyLogicalResolution();

    this.initialsCtrl.start(next.playerNumber, next.score, next.subtitle, (initials) => {
      let board = this.leaderboards.get(tableId)!;
      if (this.storage.qualifiesForHighScore(board, next.score)) {
        board = this.storage.recordHighScore(board, initials, next.score).board;
      }
      board = this.storage.updateChampions(board, initials, next.candidates).board;
      this.leaderboards.set(tableId, board);
      this.storage.saveLeaderboard(tableId, board);
      this.promptNextInitials();
    });
  }

  private render(): void {
    const ctx = this.renderer.getBufferContext();
    const { width: w, height: h } = this.renderer.getLogicalSize();

    ctx.clearRect(0, 0, w, h);

    switch (this.screen) {
      case 'boot':
        this.bootScreen.render(ctx, w, h, this.time);
        break;
      case 'menu':
        this.menuScreen.render(
          ctx,
          w,
          h,
          this.tables,
          this.selectedTableIdx,
          this.playerCount,
          this.leaderboards,
          this.menuStatusMsg,
          this.time
        );
        break;
      case 'options':
        this.optionsScreen.render(ctx, w, h, this.options, () => this.onOptionsChanged(), this.time);
        break;
      case 'highscores': {
        const t = this.tables[0];
        this.highScoreScreen.renderHallOfFame(ctx, w, h, t.title, this.leaderboards.get(t.id)!);
        break;
      }
      case 'controls':
        this.controlsScreen.render(ctx, w, h);
        break;
      case 'loading':
        this.loadingScreen.render(
          ctx,
          w,
          h,
          this.activeTable?.title ?? 'TABLE',
          this.loadPct,
          this.loadLabel,
          this.time
        );
        break;
      case 'initials':
        this.initialsCtrl.render(ctx, w, h, this.time);
        break;
      case 'playing':
        this.renderPlaying(ctx, w, h);
        break;
    }

    this.renderer.present(this.options.scanlines);
  }

  private renderPlaying(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (!this.activeTable || !this.physics) return;
    const spec = getViewportSpec(this.options.viewportMode);

    // 1. Optional riveted steel side cabinet rails in Hi-Res 360x350 mode
    if (spec.playfieldOffsetX > 0) {
      fillDitheredRect(ctx, 0, spec.dmdHeight, spec.playfieldOffsetX, spec.playfieldViewportHeight, '#1a202c', '#2e384c', 0.4);
      fillDitheredRect(
        ctx,
        w - spec.playfieldOffsetX,
        spec.dmdHeight,
        spec.playfieldOffsetX,
        spec.playfieldViewportHeight,
        '#1a202c',
        '#2e384c',
        0.4
      );
      for (let ry = spec.dmdHeight + 14; ry < h - 10; ry += 38) {
        drawRivet(ctx, 8, ry);
        drawRivet(ctx, w - 11, ry);
      }
    }

    // 2. Clipped Playfield Region with Camera Scroll & Nudge Shake
    ctx.save();
    ctx.beginPath();
    ctx.rect(spec.playfieldOffsetX, spec.dmdHeight, this.activeTable.width, spec.playfieldViewportHeight);
    ctx.clip();

    const offsetX = Math.round(spec.playfieldOffsetX + this.camera.shakeX);
    const offsetY = Math.round(spec.dmdHeight - this.camera.y + this.camera.shakeY);
    ctx.translate(offsetX, offsetY);

    // Layer A: Pre-baked 16-bit VGA Playfield Base
    this.activeTable.renderBase(ctx);

    // Layer B: Dynamic Inserts, Drawbridge, Gate, Bumpers, Raised Trolls
    this.activeTable.renderDynamicBelowBall(ctx, this.time);

    // Layer C: Crisp Pixel Flippers
    for (const flipper of this.physics.geometry.flippers) {
      drawPixelFlipper(ctx, flipper);
    }

    // Layer D: Layer-0 Balls (on main playfield) + crisp subtle velocity trails
    for (const ball of this.physics.balls) {
      if (ball.layer !== 0) continue;
      for (let i = ball.trail.length - 1; i >= 1; i--) {
        const tr = ball.trail[i];
        ctx.fillStyle = `rgba(210, 225, 250, ${(0.22 * (ball.trail.length - i)) / ball.trail.length})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, ball.radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      drawChromeBall(ctx, ball.x, ball.y, ball.radius, false);
    }

    // Layer E: Elevated Ramps & Gleaming Golden Wireform Habitrails (drawn ABOVE Layer-0 balls!)
    this.activeTable.renderUpperRamps(ctx);

    // Layer F: Layer-1 Balls (visibly riding ABOVE ramps & wireforms!)
    for (const ball of this.physics.balls) {
      if (ball.layer !== 1) continue;
      drawChromeBall(ctx, ball.x, ball.y, ball.radius + 0.4, true);
    }

    // Layer G: Plunger Spring & Castle Explosion Debris
    this.activeTable.renderDynamicAboveBall(ctx, this.time);

    // Tilt dark-out tint
    if (this.physics.tilt.tilted) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(0, 0, this.activeTable.width, this.activeTable.height);
    }

    // Playfield Flasher strobe
    if (this.flasherTimer > 0) {
      ctx.fillStyle = this.flasherColor;
      ctx.globalAlpha = Math.min(0.35, this.flasherTimer * 0.8);
      ctx.fillRect(0, 0, this.activeTable.width, this.activeTable.height);
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // 3. Fixed Top Amber Dot-Matrix Display (DMD)
    this.dmd.renderToCanvas(ctx, 0, 0, w, spec.dmdHeight);

    // 4. Pause / Quit Confirmation Overlay
    if (this.paused) {
      const viewLabel =
        this.options.viewportMode === 'classic_scroll'
          ? 'CLASSIC 320X240'
          : this.options.viewportMode === 'hires_scroll'
          ? 'HI-RES 360X350'
          : 'FULL TABLE';
      const audioLabel = this.options.audioMode.replace('_', '+').toUpperCase();
      this.pauseOverlay.render(ctx, w, h, this.confirmQuit, viewLabel, audioLabel);
    }
  }
}
