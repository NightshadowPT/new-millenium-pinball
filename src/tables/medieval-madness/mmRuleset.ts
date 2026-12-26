import type { FrameInput } from '../../types/game';
import type { PhysicsEvent } from '../../types/physics';
import type {
  BonusBreakdown,
  LampMode,
  PlayerTableState,
  TableRuntimeContext
} from '../../types/table';
import { CASTLE_BOSSES, CATAPULT_ITEMS } from './mmConstants';
import { MedievalVideoMode } from './mmVideoMode';

export interface MedievalMadnessData {
  // Castle progression (0..5 -> 6 castles total)
  castlesDestroyed: number;
  drawbridgeHits: number;
  drawbridgeDown: boolean;
  gateHits: number;
  gateDestroyed: boolean;
  castleExplodeTimer: number;

  // Major shots & counts
  joustShots: number;
  joustVictories: number;
  catapultShots: number;
  catapultSlams: number;
  peasantShots: number;
  peasantRevolts: number;
  damselShots: number;
  damselsSaved: number;

  // Trolls
  trollTargetHits: number;
  trollsLit: boolean;
  trollsActiveTimer: number;
  leftTrollHp: number;
  rightTrollHp: number;
  trollsDefeated: number;
  trollBombs: number;
  smackATrollTimer: number;
  smackSide: 'left' | 'right';

  // Castle Multiball
  locksLit: number; // first MB starts with 3 locks pre-lit!
  ballsLocked: number;
  castleMultiballCount: number;
  castleMbPhase: 0 | 1 | 2 | 3; // 0=off, 1=ramps, 2=super lock, 3=victory lap
  castleMbJackpots: number;
  castleMbBaseJackpot: number;
  castleMbVictoryShots: Record<string, boolean>;

  // Madness & Royal Madness
  madnessLit: {
    joust: boolean;
    catapult: boolean;
    peasant: boolean;
    damsel: boolean;
    troll: boolean;
  };
  multiballMadnessActive: boolean;
  multiballMadnessPlayedOnce: boolean;
  royalMadnessLit: boolean;
  royalMadnessTimer: number;
  royalMadnessProgress: Record<string, number>;

  // Castle Hurry-up
  hurryUpValue: number;
  hurryUpTimer: number;

  // Battle for the Kingdom (Wizard Mode!)
  bfkLit: boolean;
  bfkPhase: 0 | 1 | 2; // 0=off, 1=6 shots, 2=7 gate hits + interior
  bfkShots: Record<string, boolean>;
  bfkGateHits: number;
  bfkSingleBallTimer: number;
  bfkVictories: number;

  // Barnyard Multiball Easter Egg
  barnyardActive: boolean;

  // Merlin's Magic & FIRE lanes & Top Lanes & Jets
  merlinLit: boolean;
  merlinStars: [boolean, boolean, boolean];
  extraBallLit: boolean;
  fireLanes: [boolean, boolean, boolean, boolean]; // F I R E
  fireCompletions: number;
  videoModeReady: boolean;
  topLanes: [boolean, boolean, boolean];
  jetHits: number;
  superJetsTimer: number;

  // Skill shot
  skillShotActive: boolean;
  skillShotLane: number;
  superSkillShotTimer: number;

  // Pending saucer release queues
  pendingSaucer: {
    ballId: number;
    saucerId: string;
    timer: number;
    action: () => void;
  } | null;
}

export function createDefaultMedievalData(): MedievalMadnessData {
  return {
    castlesDestroyed: 0,
    drawbridgeHits: 0,
    drawbridgeDown: false,
    gateHits: 0,
    gateDestroyed: false,
    castleExplodeTimer: 0,

    joustShots: 0,
    joustVictories: 0,
    catapultShots: 0,
    catapultSlams: 0,
    peasantShots: 0,
    peasantRevolts: 0,
    damselShots: 0,
    damselsSaved: 0,

    trollTargetHits: 0,
    trollsLit: false,
    trollsActiveTimer: 0,
    leftTrollHp: 0,
    rightTrollHp: 0,
    trollsDefeated: 0,
    trollBombs: 1, // start with 1 Troll Bomb so player can experience it!
    smackATrollTimer: 0,
    smackSide: 'left',

    locksLit: 3, // Authentic MM: first Castle Multiball has all 3 locks pre-lit
    ballsLocked: 0,
    castleMultiballCount: 0,
    castleMbPhase: 0,
    castleMbJackpots: 0,
    castleMbBaseJackpot: 750_000,
    castleMbVictoryShots: {},

    madnessLit: {
      joust: false,
      catapult: false,
      peasant: false,
      damsel: false,
      troll: false
    },
    multiballMadnessActive: false,
    multiballMadnessPlayedOnce: false,
    royalMadnessLit: false,
    royalMadnessTimer: 0,
    royalMadnessProgress: {},

    hurryUpValue: 0,
    hurryUpTimer: 0,

    bfkLit: false,
    bfkPhase: 0,
    bfkShots: {},
    bfkGateHits: 0,
    bfkSingleBallTimer: 0,
    bfkVictories: 0,

    barnyardActive: false,

    merlinLit: true, // Lit at start of game just like real Medieval Madness
    merlinStars: [false, false, false],
    extraBallLit: false,
    fireLanes: [false, false, false, false],
    fireCompletions: 0,
    videoModeReady: false,
    topLanes: [false, false, false],
    jetHits: 0,
    superJetsTimer: 0,

    skillShotActive: true,
    skillShotLane: 1,
    superSkillShotTimer: 0,

    pendingSaucer: null
  };
}

export class MedievalMadnessRuleset {
  public readonly videoMode = new MedievalVideoMode();
  private runtime!: TableRuntimeContext;
  private playerState!: PlayerTableState;
  private data!: MedievalMadnessData;
  private skillBlinkTimer = 0;

  public bindRuntime(ctx: TableRuntimeContext): void {
    this.runtime = ctx;
  }

  public setActivePlayerState(playerState: PlayerTableState): void {
    this.playerState = playerState;
    this.data = playerState.data as unknown as MedievalMadnessData;
    this.syncPhysicalHardware();
  }

  public getData(): MedievalMadnessData {
    return this.data;
  }

  public onStartBall(playerState: PlayerTableState, ballNumber: number, isExtraBall: boolean): void {
    this.setActivePlayerState(playerState);
    if (!playerState.holdBonusMultiplier) {
      playerState.bonusMultiplier = 1;
    } else {
      playerState.holdBonusMultiplier = false;
    }
    this.data.skillShotActive = true;
    this.data.superSkillShotTimer = 0;
    this.data.trollsActiveTimer = 0;
    this.data.smackATrollTimer = 0;
    this.data.hurryUpTimer = 0;
    this.data.royalMadnessTimer = 0;
    this.data.castleMbPhase = 0;
    this.data.multiballMadnessActive = false;
    this.data.barnyardActive = false;
    this.data.bfkPhase = 0;
    this.data.pendingSaucer = null;
    this.syncPhysicalHardware();

    this.runtime.setMusicTrack('main');
    const boss = this.currentBoss();
    this.runtime.showDmdBanner({
      title: isExtraBall ? 'SHOOT AGAIN!' : `BALL ${ballNumber}`,
      subtitle: `DESTROY ${boss.shortName}`,
      duration: 2.2,
      priority: 4,
      animation: 'castle'
    });
  }

  public onTilt(): void {
    this.data.trollsActiveTimer = 0;
    this.data.smackATrollTimer = 0;
    this.data.hurryUpTimer = 0;
    this.data.royalMadnessTimer = 0;
    this.data.castleMbPhase = 0;
    this.data.multiballMadnessActive = false;
    this.data.bfkPhase = 0;
    this.syncPhysicalHardware();
  }

  public onBallDrained(remainingBallsInPlay: number): void {
    if (remainingBallsInPlay <= 1) {
      if (this.data.castleMbPhase > 0) {
        this.data.castleMbPhase = 0;
        this.runtime.setMusicTrack('main');
      }
      if (this.data.multiballMadnessActive) {
        this.data.multiballMadnessActive = false;
        this.data.madnessLit = {
          joust: false,
          catapult: false,
          peasant: false,
          damsel: false,
          troll: false
        };
        this.checkRoyalMadnessQualified();
        this.runtime.setMusicTrack('main');
      }
      if (this.data.barnyardActive) {
        this.data.barnyardActive = false;
        this.runtime.setMusicTrack('main');
      }
      if (this.data.bfkPhase > 0 && remainingBallsInPlay === 1) {
        this.data.bfkSingleBallTimer = 10;
      }
    }
    this.syncPhysicalHardware();
  }

  public onUpdate(dt: number, input: FrameInput): void {
    if (!this.data) return;

    // Handle active DMD Video Mode (ball stays parked safely in Merlin's saucer)
    if (this.videoMode.active) {
      const res = this.videoMode.update(
        dt,
        input,
        () => this.runtime.playSfx('video_shoot'),
        () => this.runtime.playSfx('video_hit')
      );
      if (res && res.finished) {
        this.runtime.setDmdOverride(null);
        this.runtime.addScore(res.score);
        if (res.extraBall) {
          this.runtime.awardExtraBall();
        }
        if (this.data.pendingSaucer) {
          const p = this.data.pendingSaucer;
          this.data.pendingSaucer = null;
          this.runtime.ejectCapturedBall(p.ballId, 78, 560, 0, 392, 504);
          this.runtime.playSfx('saucer_eject');
        }
      }
      return;
    }

    // Flipper lane change for F-I-R-E and Top Rollover Lanes!
    if (this.runtime.getTiltState() === 'ok') {
      if (input.leftFlipperJustPressed) {
        this.rotateFireLanes(-1);
        this.rotateTopLanes(-1);
      }
      if (input.rightFlipperJustPressed) {
        this.rotateFireLanes(1);
        this.rotateTopLanes(1);
      }
      if (input.trollBombJustPressed) {
        this.useTrollBomb();
      }
    }

    // Skill shot blinking top lane
    if (this.data.skillShotActive) {
      this.skillBlinkTimer += dt;
      if (this.skillBlinkTimer > 0.45) {
        this.skillBlinkTimer = 0;
        this.data.skillShotLane = (this.data.skillShotLane + 1) % 3;
      }
    }
    if (this.data.superSkillShotTimer > 0) {
      this.data.superSkillShotTimer = Math.max(0, this.data.superSkillShotTimer - dt);
    }

    // Timers
    if (this.data.castleExplodeTimer > 0) {
      this.data.castleExplodeTimer = Math.max(0, this.data.castleExplodeTimer - dt);
    }

    if (this.data.hurryUpTimer > 0) {
      this.data.hurryUpTimer -= dt;
      this.data.hurryUpValue = Math.max(100_000, this.data.hurryUpValue - 32_000 * dt);
      if (this.data.hurryUpTimer <= 0) {
        this.data.hurryUpValue = 0;
        this.data.hurryUpTimer = 0;
      }
    }

    if (this.data.superJetsTimer > 0) {
      this.data.superJetsTimer = Math.max(0, this.data.superJetsTimer - dt);
    }

    if (this.data.trollsActiveTimer > 0) {
      this.data.trollsActiveTimer -= dt;
      if (this.data.trollsActiveTimer <= 0) {
        this.data.trollsActiveTimer = 0;
        this.data.leftTrollHp = 0;
        this.data.rightTrollHp = 0;
        this.syncPhysicalHardware();
      }
    }

    if (this.data.smackATrollTimer > 0) {
      this.data.smackATrollTimer -= dt;
      if (this.data.smackATrollTimer <= 0) {
        this.data.smackATrollTimer = 0;
        this.syncPhysicalHardware();
      }
    }

    if (this.data.royalMadnessTimer > 0) {
      this.data.royalMadnessTimer -= dt;
      if (this.data.royalMadnessTimer <= 0) {
        this.data.royalMadnessTimer = 0;
        this.syncPhysicalHardware();
        this.runtime.showDmdBanner({
          title: 'ROYAL MADNESS',
          subtitle: 'ENDED',
          duration: 1.5,
          priority: 4
        });
      }
    }

    if (this.data.bfkPhase > 0 && this.data.bfkSingleBallTimer > 0) {
      this.data.bfkSingleBallTimer -= dt;
      if (this.data.bfkSingleBallTimer <= 0) {
        this.data.bfkPhase = 0;
        this.runtime.setMusicTrack('main');
        this.syncPhysicalHardware();
        this.runtime.showDmdBanner({
          title: 'KING ESCAPED!',
          subtitle: 'TRY AGAIN',
          duration: 2.0,
          priority: 6
        });
      }
    }

    // Pending saucer kickout timer
    if (this.data.pendingSaucer) {
      this.data.pendingSaucer.timer -= dt;
      if (this.data.pendingSaucer.timer <= 0) {
        const task = this.data.pendingSaucer;
        this.data.pendingSaucer = null;
        task.action();
      }
    }
  }

  public onPhysicsEvent(event: PhysicsEvent): void {
    if (!this.data) return;

    switch (event.type) {
      case 'flipper_up':
        this.runtime.playSfx('flipper_up');
        break;
      case 'flipper_down':
        this.runtime.playSfx('flipper_down');
        break;
      case 'plunger_launch':
        this.runtime.playSfx('plunger_release');
        break;
      case 'slingshot':
        this.runtime.playSfx('slingshot');
        this.runtime.addScore(this.data.barnyardActive ? 150_000 : 12_500);
        if (this.data.barnyardActive) this.runtime.playSfx('cow_moo');
        break;
      case 'bumper':
        this.handleJetBumper();
        break;
      case 'drawbridge':
        this.handleDrawbridgeHit();
        break;
      case 'castle_gate':
        this.handleCastleGateHit();
        break;
      case 'troll':
        this.handleTrollHit(event.id === 'troll_left' ? 'left' : 'right');
        break;
      case 'target':
        this.handleTargetHit(event.id);
        break;
      case 'rollover':
        this.handleRollover(event.id);
        break;
      case 'orbit':
        this.handleJoustOrbit(event.id === 'orbit_left' ? 'left' : 'right');
        break;
      case 'ramp_enter':
        this.handleRampEnter(event.id, event.ballId);
        break;
      case 'ramp_complete':
        this.handleRampComplete(event.id, !!event.meta?.divertedToTower);
        break;
      case 'saucer':
        this.handleSaucer(event.id, event.ballId);
        break;
    }
  }

  private handleJetBumper(): void {
    this.runtime.playSfx(this.data.barnyardActive ? 'cow_moo' : 'bumper');
    this.data.jetHits++;
    if (this.data.jetHits % 30 === 0) {
      this.data.superJetsTimer = 25;
      this.runtime.showDmdBanner({
        title: 'SUPER JETS!',
        subtitle: '200,000 PER HIT',
        duration: 1.8,
        priority: 5,
        flash: true
      });
    }
    this.runtime.addScore(this.data.superJetsTimer > 0 ? 200_000 : 25_000);
  }

  private handleDrawbridgeHit(): void {
    this.runtime.playSfx('drawbridge');
    this.runtime.triggerScreenShake(2.2);
    this.checkHurryUpCollect();

    this.data.drawbridgeHits++;
    this.runtime.addScore(100_000);
    if (this.data.drawbridgeHits >= 2) {
      this.data.drawbridgeDown = true;
      this.syncPhysicalHardware();
      this.runtime.triggerFlasher('#ffaa22', 0.25);
      this.runtime.showDmdBanner({
        title: 'DRAWBRIDGE DOWN!',
        subtitle: 'SMASH THE GATE!',
        duration: 1.8,
        priority: 6,
        animation: 'castle'
      });
    } else {
      this.runtime.showDmdBanner({
        title: 'DRAWBRIDGE HIT!',
        subtitle: '1 MORE TO LOWER',
        duration: 1.2,
        priority: 3,
        animation: 'castle'
      });
    }
  }

  private handleCastleGateHit(): void {
    this.runtime.playSfx('castle_gate');
    this.runtime.triggerScreenShake(2.8);
    this.checkHurryUpCollect();

    // Battle for the Kingdom Phase 2!
    if (this.data.bfkPhase === 2) {
      this.data.bfkGateHits++;
      this.data.bfkSingleBallTimer = Math.max(this.data.bfkSingleBallTimer, 10);
      this.runtime.addScore(5_000_000);
      if (this.data.bfkGateHits >= 7) {
        this.data.gateDestroyed = true;
        this.syncPhysicalHardware();
        this.runtime.showDmdBanner({
          title: 'GATE SHATTERED!',
          subtitle: 'ENTER CASTLE FOR 50M!',
          duration: 2.2,
          priority: 9,
          animation: 'explosion',
          flash: true
        });
      } else {
        this.runtime.showDmdBanner({
          title: 'KING GATE HIT! 5M',
          subtitle: `${7 - this.data.bfkGateHits} HITS LEFT`,
          duration: 1.3,
          priority: 8
        });
      }
      return;
    }

    const boss = this.currentBoss();
    this.data.gateHits++;
    this.runtime.addScore(150_000);
    if (this.data.gateHits >= boss.gateHitsRequired) {
      this.data.gateDestroyed = true;
      this.syncPhysicalHardware();
      this.runtime.triggerFlasher('#ff4422', 0.3);
      this.runtime.showDmdBanner({
        title: 'GATE DESTROYED!',
        subtitle: 'SHOOT INSIDE CASTLE!',
        duration: 2.0,
        priority: 7,
        animation: 'castle',
        flash: true
      });
    } else {
      this.runtime.showDmdBanner({
        title: 'GATE DAMAGED!',
        subtitle: `${boss.gateHitsRequired - this.data.gateHits} HITS TO BREAK`,
        duration: 1.2,
        priority: 4,
        animation: 'castle'
      });
    }
  }

  private handleTargetHit(id: string): void {
    this.runtime.playSfx('target');
    if (id === 'troll_target_left' || id === 'troll_target_right') {
      this.runtime.addScore(35_000);
      this.data.trollTargetHits++;
      if (!this.data.trollsLit && this.data.trollTargetHits >= 8) {
        this.data.trollsLit = true;
        this.data.trollTargetHits = 0;
        this.runtime.showDmdBanner({
          title: 'TROLLS LIT!',
          subtitle: 'SHOOT MERLIN SAUCER',
          duration: 1.8,
          priority: 6,
          animation: 'trolls'
        });
      } else if (this.data.trollsLit && this.data.trollTargetHits >= 8) {
        this.data.trollTargetHits = 0;
        this.data.trollBombs++;
        this.runtime.showDmdBanner({
          title: 'TROLL BOMB!',
          subtitle: `BOMBS: ${this.data.trollBombs} (PRESS B)`,
          duration: 1.6,
          priority: 5,
          animation: 'trolls'
        });
      }
      return;
    }

    if (id.startsWith('merlin_star_')) {
      const idx = Number(id.slice(-1));
      this.data.merlinStars[idx] = true;
      this.runtime.addScore(40_000);
      if (this.data.merlinStars.every(Boolean)) {
        this.data.merlinStars = [false, false, false];
        this.data.merlinLit = true;
        this.runtime.addScore(150_000);
        this.runtime.showDmdBanner({
          title: "MERLIN'S MAGIC!",
          subtitle: 'SAUCER IS LIT!',
          duration: 1.7,
          priority: 5,
          animation: 'merlin'
        });
      }
    }
  }

  private handleRollover(id: string): void {
    this.runtime.playSfx('rollover');

    if (id.startsWith('top_lane_')) {
      const idx = Number(id.slice(-1));
      if (this.data.skillShotActive) {
        this.data.skillShotActive = false;
        if (idx === this.data.skillShotLane) {
          const pts = 50_000 + this.playerState.ballsPlayed * 25_000;
          this.runtime.addScore(pts);
          this.playerState.bonusMultiplier = Math.min(20, this.playerState.bonusMultiplier + 1);
          this.runtime.playSfx('jackpot');
          this.runtime.showDmdBanner({
            title: 'SKILL SHOT!',
            subtitle: `+${pts.toLocaleString()} & +1X`,
            duration: 1.9,
            priority: 7,
            flash: true
          });
        }
      }
      this.data.topLanes[idx] = true;
      this.runtime.addScore(15_000);
      if (this.data.topLanes.every(Boolean)) {
        this.data.topLanes = [false, false, false];
        this.playerState.bonusMultiplier = Math.min(20, this.playerState.bonusMultiplier + 1);
        this.runtime.addScore(100_000);
        this.runtime.showDmdBanner({
          title: `BONUS ${this.playerState.bonusMultiplier}X!`,
          subtitle: 'TOP LANES COMPLETE',
          duration: 1.4,
          priority: 4
        });
      }
      return;
    }

    const fireMap: Record<string, number> = { lane_F: 0, lane_I: 1, lane_R: 2, lane_E: 3 };
    if (id in fireMap) {
      const idx = fireMap[id];
      this.data.fireLanes[idx] = true;
      this.runtime.addScore(20_000);
      if (this.data.fireLanes.every(Boolean)) {
        this.data.fireLanes = [false, false, false, false];
        this.data.fireCompletions++;
        this.playerState.bonusMultiplier = Math.min(20, this.playerState.bonusMultiplier + 1);
        this.runtime.addScore(250_000);
        if (this.data.fireCompletions % 3 === 0) {
          this.data.videoModeReady = true;
          this.data.merlinLit = true;
          this.runtime.showDmdBanner({
            title: 'VIDEO MODE LIT!',
            subtitle: 'SHOOT MERLIN SAUCER',
            duration: 2.0,
            priority: 7,
            animation: 'merlin',
            flash: true
          });
        } else {
          this.runtime.showDmdBanner({
            title: 'F-I-R-E COMPLETE!',
            subtitle: `BONUS ${this.playerState.bonusMultiplier}X`,
            duration: 1.5,
            priority: 5
          });
        }
      }
    }
  }

  private handleJoustOrbit(side: 'left' | 'right'): void {
    this.data.skillShotActive = false;
    this.runtime.playSfx('joust');

    if (this.scoreActiveMultiballShot(`orbit_${side}`, 'JOUST')) return;

    if (this.data.royalMadnessTimer > 0) {
      this.advanceRoyalMadness('joust', 'JOUST');
      return;
    }

    this.data.joustShots++;
    const step = ((this.data.joustShots - 1) % 3) + 1;
    if (step === 1) {
      this.runtime.addScore(50_000);
      this.runtime.showDmdBanner({ title: 'JOUST CHARGE!', subtitle: '50,000', duration: 1.3, priority: 4, animation: 'joust' });
    } else if (step === 2) {
      this.runtime.addScore(75_000);
      this.runtime.showDmdBanner({ title: 'JOUST CLASH!', subtitle: '75,000', duration: 1.3, priority: 4, animation: 'joust' });
    } else {
      this.data.joustVictories++;
      this.runtime.addScore(150_000);
      this.runtime.playSfx('jackpot');
      if (this.data.madnessLit.joust) {
        this.startOrStackHurryUp();
      } else {
        this.data.madnessLit.joust = true;
      }
      this.checkBfkReady();
      this.runtime.showDmdBanner({
        title: 'JOUST VICTORY!',
        subtitle: this.data.joustVictories >= 3 ? 'JOUST CHAMPION!' : `${this.data.joustVictories}/3 FOR CHAMPION`,
        duration: 1.8,
        priority: 6,
        animation: 'joust',
        flash: true
      });
    }
  }

  private handleRampEnter(rampId: string, ballId: number): void {
    this.data.skillShotActive = false;
    this.runtime.playSfx('ramp_whoosh');
    // On the 4th Damsel shot, divert the ball into the Damsel Tower!
    if (rampId === 'damsel_ramp' && this.data.damselShots % 4 === 3) {
      this.runtime.launchBallOnRamp(ballId, 'damsel_ramp', true);
    }
  }

  private handleRampComplete(rampId: string, divertedToTower: boolean): void {
    this.runtime.playSfx('wireform_drop');
    if (rampId === 'catapult_habitrail') return;

    if (rampId === 'peasant_ramp') {
      if (this.scoreActiveMultiballShot('peasant_ramp', 'PEASANT')) return;
      if (this.data.royalMadnessTimer > 0) {
        this.advanceRoyalMadness('peasant', 'PEASANT');
        return;
      }

      this.data.peasantShots++;
      const step = ((this.data.peasantShots - 1) % 4) + 1;
      const titles = ['HUMBLE PEASANTS', 'ANGRY MOB!', 'HOLY RIOT!', 'PEASANT REVOLT!'];
      const pts = [50_000, 75_000, 100_000, 250_000][step - 1];
      this.runtime.addScore(pts);
      if (step === 4) {
        this.data.peasantRevolts++;
        this.runtime.playSfx('jackpot');
        if (this.data.madnessLit.peasant) {
          this.startOrStackHurryUp();
        } else {
          this.data.madnessLit.peasant = true;
        }
        this.checkBfkReady();
      }
      this.runtime.showDmdBanner({
        title: titles[step - 1],
        subtitle: step === 4 ? `REVOLTS: ${this.data.peasantRevolts}` : `${pts.toLocaleString()}`,
        duration: 1.6,
        priority: step === 4 ? 6 : 4,
        flash: step === 4
      });
      return;
    }

    if (rampId === 'damsel_ramp') {
      if (this.scoreActiveMultiballShot('damsel_ramp', 'DAMSEL')) return;
      if (this.data.royalMadnessTimer > 0) {
        this.advanceRoyalMadness('damsel', 'DAMSEL');
        return;
      }

      this.data.damselShots++;
      const step = ((this.data.damselShots - 1) % 4) + 1;
      const titles = ['DRAGON SNACK!', 'DRAGON DEATH!', 'CLIMB THE TOWER!', 'DAMSEL SAVED!'];
      const pts = [50_000, 75_000, 125_000, 300_000][step - 1];
      this.runtime.addScore(pts);
      if (step === 4 || divertedToTower) {
        this.data.damselsSaved++;
        this.runtime.playSfx('damsel');
        if (this.data.madnessLit.damsel) {
          this.startOrStackHurryUp();
        } else {
          this.data.madnessLit.damsel = true;
        }
        this.checkBfkReady();
      }
      this.runtime.showDmdBanner({
        title: titles[step - 1],
        subtitle: step === 4 ? `SAVED: ${this.data.damselsSaved}` : `${pts.toLocaleString()}`,
        duration: 1.7,
        priority: step === 4 ? 6 : 4,
        animation: 'dragon',
        flash: step === 4
      });
    }
  }

  private handleSaucer(saucerId: string, ballId: number): void {
    this.data.skillShotActive = false;
    this.runtime.playSfx('saucer_enter');

    if (saucerId === 'catapult_saucer') {
      this.handleCatapult(ballId);
    } else if (saucerId === 'castle_lock_saucer') {
      this.handleCastleLock(ballId);
    } else if (saucerId === 'castle_interior_scoop') {
      this.handleCastleInterior(ballId);
    } else if (saucerId === 'merlin_saucer') {
      this.handleMerlinSaucer(ballId);
    }
  }

  private handleCatapult(ballId: number): void {
    const scoredMb = this.scoreActiveMultiballShot('catapult', 'CATAPULT');
    const item = CATAPULT_ITEMS[this.data.catapultShots % CATAPULT_ITEMS.length];

    if (!scoredMb && this.data.royalMadnessTimer > 0) {
      this.advanceRoyalMadness('catapult', 'CATAPULT');
    } else if (!scoredMb) {
      this.data.catapultShots++;
      const step = ((this.data.catapultShots - 1) % 3) + 1;
      if (step === 1) {
        this.runtime.addScore(50_000);
        this.runtime.showDmdBanner({ title: 'WHAM!', subtitle: `HURLING ${item}`, duration: 1.2, priority: 4, animation: item === 'COW' ? 'cow' : 'castle' });
      } else if (step === 2) {
        this.runtime.addScore(75_000);
        this.runtime.showDmdBanner({ title: 'BAM!', subtitle: `HURLING ${item}`, duration: 1.2, priority: 4, animation: item === 'COW' ? 'cow' : 'castle' });
      } else {
        this.data.catapultSlams++;
        this.runtime.addScore(200_000);
        if (item === 'COW') this.runtime.playSfx('cow_moo');
        if (this.data.madnessLit.catapult) {
          this.startOrStackHurryUp();
        } else {
          this.data.madnessLit.catapult = true;
        }
        this.checkBfkReady();
        // Secret Barnyard Multiball on 3rd Catapult Slam!
        if (this.data.catapultSlams === 3 && !this.data.barnyardActive) {
          this.data.barnyardActive = true;
          this.runtime.playSfx('cow_moo');
          this.runtime.spawnMultiball(2, 12);
          this.runtime.setMusicTrack('multiball');
          this.runtime.showDmdBanner({
            title: 'BARNYARD MULTIBALL!',
            subtitle: 'MOO! CLUCK! OINK!',
            duration: 2.3,
            priority: 8,
            animation: 'cow',
            flash: true
          });
        } else {
          this.runtime.showDmdBanner({
            title: 'CATAPULT SLAM!',
            subtitle: `SLAMS: ${this.data.catapultSlams}`,
            duration: 1.7,
            priority: 6,
            animation: 'cow',
            flash: true
          });
        }
      }
    }

    this.data.pendingSaucer = {
      ballId,
      saucerId: 'catapult_saucer',
      timer: 0.65,
      action: () => {
        this.runtime.playSfx('catapult');
        this.runtime.launchBallOnRamp(ballId, 'catapult_habitrail', false);
      }
    };
  }

  private handleCastleLock(ballId: number): void {
    const ejectLeftOrbit = (): void => {
      this.runtime.playSfx('saucer_eject');
      this.runtime.ejectCapturedBall(ballId, -72, 480, 0, 114, 520);
    };

    // During Castle Multiball Phase 2: Super Jackpot!
    if (this.data.castleMbPhase === 2) {
      const superPts = this.data.castleMbBaseJackpot * 2;
      this.runtime.addScore(superPts);
      this.runtime.playSfx('jackpot');
      this.runtime.triggerFlasher('#ffdd33', 0.35);
      if (this.data.castleMultiballCount === 1) {
        this.data.extraBallLit = true;
      }
      this.data.castleMbPhase = 3;
      this.data.castleMbVictoryShots = {};
      this.runtime.showDmdBanner({
        title: 'SUPER JACKPOT!',
        subtitle: `${superPts.toLocaleString()} - VICTORY LAP!`,
        duration: 2.2,
        priority: 8,
        animation: 'multiball',
        flash: true
      });
      this.data.pendingSaucer = { ballId, saucerId: 'castle_lock_saucer', timer: 0.65, action: ejectLeftOrbit };
      return;
    }

    if (this.scoreActiveMultiballShot('castle_lock', 'CASTLE LOCK')) {
      this.data.pendingSaucer = { ballId, saucerId: 'castle_lock_saucer', timer: 0.55, action: ejectLeftOrbit };
      return;
    }

    // Virtual Ball Lock for Castle Multiball!
    if (this.data.locksLit > this.data.ballsLocked) {
      this.data.ballsLocked++;
      this.runtime.addScore(150_000);
      if (this.data.ballsLocked >= 3) {
        this.data.ballsLocked = 0;
        this.data.locksLit = 0; // Subsequent MBs require lighting each lock first
        this.data.castleMultiballCount++;
        this.data.castleMbPhase = 1;
        this.data.castleMbJackpots = 0;
        this.data.castleMbBaseJackpot = 750_000;
        this.runtime.playSfx('jackpot');
        this.runtime.setMusicTrack('multiball');
        this.runtime.spawnMultiball(3, 14);
        this.runtime.triggerFlasher('#ffdd33', 0.45);
        this.runtime.showDmdBanner({
          title: 'CASTLE MULTIBALL!',
          subtitle: 'SHOOT RAMPS FOR JACKPOT',
          duration: 2.4,
          priority: 9,
          animation: 'multiball',
          flash: true
        });
      } else {
        this.runtime.showDmdBanner({
          title: `BALL ${this.data.ballsLocked} LOCKED!`,
          subtitle: `${3 - this.data.ballsLocked} MORE FOR MULTIBALL`,
          duration: 1.8,
          priority: 6,
          animation: 'castle'
        });
      }
    } else {
      this.data.locksLit = Math.min(3, this.data.locksLit + 1);
      this.runtime.addScore(75_000);
      this.runtime.showDmdBanner({
        title: `LOCK ${this.data.locksLit} LIT!`,
        subtitle: 'SHOOT AGAIN TO LOCK',
        duration: 1.5,
        priority: 5
      });
    }

    this.data.pendingSaucer = { ballId, saucerId: 'castle_lock_saucer', timer: 0.65, action: ejectLeftOrbit };
  }

  private handleCastleInterior(ballId: number): void {
    const ejectSafe = (): void => {
      this.runtime.playSfx('saucer_eject');
      this.runtime.ejectCapturedBall(ballId, -55, 560, 0, 292, 444);
    };

    // Battle for the Kingdom Victory! (50,000,000!)
    if (this.data.bfkPhase === 2 && this.data.gateDestroyed) {
      this.data.bfkPhase = 0;
      this.data.bfkVictories++;
      this.data.castleExplodeTimer = 2.6;
      this.runtime.addScore(50_000_000);
      this.runtime.playSfx('castle_explode');
      this.runtime.playSfx('knocker');
      this.runtime.triggerScreenShake(7);
      this.runtime.triggerFlasher('#ffffff', 0.6);
      this.runtime.setMusicTrack('highscore');
      this.runtime.showDmdBanner({
        title: 'KING OF THE REALM!',
        subtitle: '50,000,000 VICTORY!',
        duration: 3.5,
        priority: 10,
        animation: 'crown',
        flash: true
      });
      this.resetCastleForNext();
      this.data.pendingSaucer = { ballId, saucerId: 'castle_interior_scoop', timer: 1.6, action: ejectSafe };
      return;
    }

    // Start Battle for the Kingdom if qualified!
    if (this.data.bfkLit && this.data.bfkPhase === 0 && this.runtime.getBallsInPlayCount() === 1) {
      this.startBattleForTheKingdom();
      this.data.pendingSaucer = { ballId, saucerId: 'castle_interior_scoop', timer: 1.2, action: ejectSafe };
      return;
    }

    // Destroy Current Castle!
    const boss = this.currentBoss();
    this.data.castlesDestroyed++;
    this.data.castleExplodeTimer = 2.0;
    this.runtime.addScore(boss.reward);
    this.runtime.playSfx('castle_explode');
    this.runtime.triggerScreenShake(5.5);
    this.runtime.triggerFlasher('#ffaa22', 0.45);

    if (this.data.castlesDestroyed === 2) {
      this.data.extraBallLit = true;
    }

    this.checkBfkReady();
    this.runtime.showDmdBanner({
      title: `${boss.shortName} FALLS!`,
      subtitle: `+${boss.reward.toLocaleString()}${this.data.castlesDestroyed === 2 ? ' + EB LIT!' : ''}`,
      duration: 2.5,
      priority: 9,
      animation: 'explosion',
      flash: true
    });

    this.resetCastleForNext();
    this.data.pendingSaucer = { ballId, saucerId: 'castle_interior_scoop', timer: 1.35, action: ejectSafe };
  }

  private handleMerlinSaucer(ballId: number): void {
    const ejectRight = (): void => {
      this.runtime.playSfx('saucer_eject');
      this.runtime.ejectCapturedBall(ballId, 78, 560, 0, 392, 506);
    };

    // Priority 1: Extra Ball
    if (this.data.extraBallLit) {
      this.data.extraBallLit = false;
      this.runtime.awardExtraBall();
      this.runtime.playSfx('extra_ball');
      this.runtime.showDmdBanner({
        title: 'EXTRA BALL!',
        subtitle: 'SHOOT AGAIN!',
        duration: 2.2,
        priority: 9,
        animation: 'extraball',
        flash: true
      });
      this.data.pendingSaucer = { ballId, saucerId: 'merlin_saucer', timer: 1.1, action: ejectRight };
      return;
    }

    // Priority 2: DMD Video Mode (when unlocked by FIRE x3)
    if (this.data.videoModeReady && this.runtime.getBallsInPlayCount() === 1) {
      this.data.videoModeReady = false;
      this.data.pendingSaucer = { ballId, saucerId: 'merlin_saucer', timer: 999, action: ejectRight };
      this.videoMode.start();
      this.runtime.setDmdOverride((buf, w, h) => this.videoMode.renderToDmd(buf, w, h));
      return;
    }

    // Priority 3: Royal Madness
    if (this.data.royalMadnessLit && this.runtime.getBallsInPlayCount() === 1) {
      this.data.royalMadnessLit = false;
      this.data.royalMadnessTimer = 20;
      this.data.royalMadnessProgress = {};
      this.data.leftTrollHp = 1;
      this.data.rightTrollHp = 1;
      this.syncPhysicalHardware();
      this.runtime.playSfx('jackpot');
      this.runtime.showDmdBanner({
        title: 'ROYAL MADNESS!',
        subtitle: 'SHOOT ALL LIT SHOTS! 20S',
        duration: 2.2,
        priority: 8,
        animation: 'crown',
        flash: true
      });
      this.data.pendingSaucer = { ballId, saucerId: 'merlin_saucer', timer: 0.9, action: ejectRight };
      return;
    }

    // Priority 4: Multiball Madness (if 1+ Madness qualified)
    const litCount = this.countLitMadness();
    if (litCount > 0 && !this.data.multiballMadnessActive) {
      this.data.multiballMadnessActive = true;
      this.data.multiballMadnessPlayedOnce = true;
      const targetBalls = litCount >= 5 ? 4 : litCount >= 3 ? 3 : 2;
      if (this.data.madnessLit.troll) {
        this.data.leftTrollHp = 3;
        this.data.rightTrollHp = 3;
        this.syncPhysicalHardware();
      }
      this.runtime.spawnMultiball(targetBalls, 12);
      this.runtime.setMusicTrack('multiball');
      this.runtime.playSfx('jackpot');
      this.runtime.triggerFlasher('#cc55ff', 0.4);
      this.runtime.showDmdBanner({
        title: litCount >= 5 ? 'TOTAL MADNESS!' : 'MULTIBALL MADNESS!',
        subtitle: `${targetBalls}-BALL FRENZY!`,
        duration: 2.3,
        priority: 9,
        animation: 'multiball',
        flash: true
      });
      this.data.pendingSaucer = { ballId, saucerId: 'merlin_saucer', timer: 0.85, action: ejectRight };
      return;
    }

    // Priority 5: Trolls! Mode
    if (this.data.trollsLit && this.data.trollsActiveTimer <= 0) {
      this.data.trollsLit = false;
      this.data.trollsActiveTimer = 30;
      this.data.leftTrollHp = 3;
      this.data.rightTrollHp = 3;
      this.syncPhysicalHardware();
      this.runtime.playSfx('troll_pop');
      this.runtime.showDmdBanner({
        title: 'TROLLS! TROLLS!',
        subtitle: 'BASH BOTH TROLLS! 30S',
        duration: 2.1,
        priority: 8,
        animation: 'trolls',
        flash: true
      });
      this.data.pendingSaucer = { ballId, saucerId: 'merlin_saucer', timer: 0.85, action: ejectRight };
      return;
    }

    // Priority 6: Merlin's Magic Mystery Award!
    if (this.data.merlinLit) {
      this.data.merlinLit = false;
      this.awardMerlinMystery();
    } else {
      this.runtime.addScore(50_000);
      this.runtime.showDmdBanner({ title: "MERLIN'S SAUCER", subtitle: 'HIT 3 STARS TO LIGHT', duration: 1.2, priority: 3 });
    }

    this.data.pendingSaucer = { ballId, saucerId: 'merlin_saucer', timer: 0.9, action: ejectRight };
  }

  private awardMerlinMystery(): void {
    const roll = Math.floor(Math.random() * 8);
    this.runtime.playSfx('jackpot');
    switch (roll) {
      case 0:
        this.runtime.addScore(500_000);
        this.runtime.showDmdBanner({ title: "MERLIN'S MAGIC!", subtitle: '500,000 POINTS!', duration: 1.9, priority: 7, animation: 'merlin' });
        break;
      case 1:
        this.data.trollBombs += 3;
        this.runtime.showDmdBanner({ title: "MERLIN'S MAGIC!", subtitle: '+3 TROLL BOMBS!', duration: 1.9, priority: 7, animation: 'merlin' });
        break;
      case 2:
        this.playerState.bonusMultiplier = Math.min(20, this.playerState.bonusMultiplier + 5);
        this.runtime.showDmdBanner({ title: "MERLIN'S MAGIC!", subtitle: '+5X BONUS MULTIPLIER', duration: 1.9, priority: 7, animation: 'merlin' });
        break;
      case 3:
        this.playerState.holdBonusMultiplier = true;
        this.runtime.showDmdBanner({ title: "MERLIN'S MAGIC!", subtitle: 'HOLD BONUS X!', duration: 1.9, priority: 7, animation: 'merlin' });
        break;
      case 4:
        this.data.drawbridgeDown = true;
        this.syncPhysicalHardware();
        this.runtime.showDmdBanner({ title: "MERLIN'S MAGIC!", subtitle: 'DRAWBRIDGE LOWERED!', duration: 1.9, priority: 7, animation: 'castle' });
        break;
      case 5:
        this.startOrStackHurryUp();
        break;
      case 6:
        // Smack-a-Troll 15s frenzy!
        this.data.smackATrollTimer = 15;
        this.data.smackSide = 'left';
        this.syncPhysicalHardware();
        this.runtime.playSfx('troll_pop');
        this.runtime.showDmdBanner({ title: 'SMACK-A-TROLL!', subtitle: '300K PER TROLL! 15S', duration: 2.0, priority: 8, animation: 'trolls', flash: true });
        break;
      default:
        this.data.trollsLit = true;
        this.runtime.addScore(1_000_000);
        this.runtime.showDmdBanner({ title: "MERLIN'S MAGIC!", subtitle: '1,000,000 + TROLLS LIT!', duration: 2.0, priority: 7, animation: 'merlin' });
        break;
    }
  }

  private handleTrollHit(side: 'left' | 'right'): void {
    this.runtime.playSfx('troll_hit');
    this.runtime.triggerScreenShake(2.4);

    if (this.data.smackATrollTimer > 0) {
      this.data.trollsDefeated++;
      this.data.smackATrollTimer = 15;
      this.data.smackSide = side === 'left' ? 'right' : 'left';
      this.runtime.addScore(300_000);
      this.checkBfkReady();
      this.syncPhysicalHardware();
      this.runtime.showDmdBanner({
        title: 'SMACKED TROLL!',
        subtitle: `300K (TOTAL: ${this.data.trollsDefeated})`,
        duration: 1.2,
        priority: 6,
        animation: 'trolls'
      });
      return;
    }

    if (this.data.royalMadnessTimer > 0) {
      if (side === 'left') this.data.leftTrollHp = 0;
      else this.data.rightTrollHp = 0;
      this.data.trollsDefeated++;
      this.syncPhysicalHardware();
      this.advanceRoyalMadness(`troll_${side}`, 'TROLL');
      return;
    }

    if (side === 'left' && this.data.leftTrollHp > 0) {
      this.data.leftTrollHp--;
      this.runtime.addScore(150_000);
      if (this.data.leftTrollHp === 0) {
        this.data.trollsDefeated++;
        this.runtime.addScore(350_000);
      }
    } else if (side === 'right' && this.data.rightTrollHp > 0) {
      this.data.rightTrollHp--;
      this.runtime.addScore(150_000);
      if (this.data.rightTrollHp === 0) {
        this.data.trollsDefeated++;
        this.runtime.addScore(350_000);
      }
    }

    if (this.data.trollsActiveTimer > 0 && this.data.leftTrollHp <= 0 && this.data.rightTrollHp <= 0) {
      this.data.trollsActiveTimer = 0;
      this.data.madnessLit.troll = true;
      this.runtime.playSfx('jackpot');
      this.runtime.showDmdBanner({
        title: 'TROLLS DEFEATED!',
        subtitle: 'TROLL MADNESS LIT!',
        duration: 2.0,
        priority: 7,
        animation: 'trolls',
        flash: true
      });
    }

    this.checkBfkReady();
    this.syncPhysicalHardware();
  }

  public useTrollBomb(): boolean {
    if (this.data.trollBombs <= 0) return false;
    const anyUp = this.data.leftTrollHp > 0 || this.data.rightTrollHp > 0 || this.data.smackATrollTimer > 0;
    if (!anyUp) return false;

    this.data.trollBombs--;
    this.runtime.playSfx('troll_bomb');
    this.runtime.triggerScreenShake(4.5);
    this.runtime.triggerFlasher('#33ff66', 0.3);

    if (this.data.bfkPhase === 2) {
      // Clears a raised BFK Troll permanently!
      if (this.data.leftTrollHp > 0) this.data.leftTrollHp = 0;
      else this.data.rightTrollHp = 0;
      this.syncPhysicalHardware();
      this.runtime.showDmdBanner({ title: 'TROLL BOMB!', subtitle: 'PATH TO KING CLEARED!', duration: 1.5, priority: 8, animation: 'explosion' });
      return true;
    }

    const targetSide: 'left' | 'right' =
      this.data.leftTrollHp > 0 ? 'left' : 'right';
    this.handleTrollHit(targetSide);
    return true;
  }

  private scoreActiveMultiballShot(shotKey: string, label: string): boolean {
    // Battle for the Kingdom Phase 1
    if (this.data.bfkPhase === 1) {
      this.data.bfkSingleBallTimer = Math.max(this.data.bfkSingleBallTimer, 10);
      if (!this.data.bfkShots[shotKey]) {
        this.data.bfkShots[shotKey] = true;
        this.runtime.addScore(2_500_000);
        this.runtime.playSfx('jackpot');
        const remaining = 6 - Object.keys(this.data.bfkShots).length;
        if (remaining <= 0) {
          this.data.bfkPhase = 2;
          this.data.bfkGateHits = 0;
          this.data.drawbridgeDown = true;
          this.data.gateDestroyed = false;
          this.data.leftTrollHp = 99; // Permanent during BFK Phase 2 unless bombed!
          this.data.rightTrollHp = 99;
          this.syncPhysicalHardware();
          this.runtime.showDmdBanner({
            title: 'ATTACK THE KING!',
            subtitle: 'HIT GATE 7X (5M EACH)',
            duration: 2.4,
            priority: 9,
            animation: 'castle',
            flash: true
          });
        } else {
          this.runtime.showDmdBanner({
            title: 'BATTLE JACKPOT 2.5M',
            subtitle: `${remaining} SHOTS LEFT`,
            duration: 1.5,
            priority: 8,
            animation: 'crown'
          });
        }
        return true;
      }
    }

    // Castle Multiball Phases 1 & 3
    if (this.data.castleMbPhase === 1 && (shotKey === 'peasant_ramp' || shotKey === 'damsel_ramp')) {
      this.data.castleMbJackpots++;
      this.runtime.addScore(this.data.castleMbBaseJackpot);
      this.runtime.playSfx('jackpot');
      if (this.data.castleMbJackpots >= 5) {
        this.data.castleMbPhase = 2;
        this.runtime.showDmdBanner({
          title: 'SUPER JACKPOT LIT!',
          subtitle: 'SHOOT CASTLE LOCK!',
          duration: 2.0,
          priority: 8,
          animation: 'multiball',
          flash: true
        });
      } else {
        this.runtime.showDmdBanner({
          title: `JACKPOT! ${this.data.castleMbBaseJackpot.toLocaleString()}`,
          subtitle: `${5 - this.data.castleMbJackpots} FOR SUPER`,
          duration: 1.4,
          priority: 7,
          animation: 'multiball'
        });
      }
      return true;
    }

    if (this.data.castleMbPhase === 3 && !this.data.castleMbVictoryShots[shotKey]) {
      this.data.castleMbVictoryShots[shotKey] = true;
      const pts = this.data.castleMbBaseJackpot * 2;
      this.runtime.addScore(pts);
      this.runtime.playSfx('jackpot');
      if (Object.keys(this.data.castleMbVictoryShots).length >= 6) {
        this.data.castleMbPhase = 1;
        this.data.castleMbJackpots = 0;
        this.data.castleMbBaseJackpot += 250_000;
      }
      this.runtime.showDmdBanner({
        title: `VICTORY SUPER!`,
        subtitle: `+${pts.toLocaleString()} (${label})`,
        duration: 1.5,
        priority: 8,
        animation: 'multiball'
      });
      return true;
    }

    // Multiball Madness Jackpots
    if (this.data.multiballMadnessActive) {
      const superShot =
        (shotKey.startsWith('orbit') && this.data.madnessLit.joust) ||
        (shotKey === 'catapult' && this.data.madnessLit.catapult) ||
        (shotKey === 'peasant_ramp' && this.data.madnessLit.peasant) ||
        (shotKey === 'damsel_ramp' && this.data.madnessLit.damsel);
      const pts = superShot ? 1_000_000 : 500_000;
      this.runtime.addScore(pts);
      this.runtime.playSfx('jackpot');
      this.runtime.showDmdBanner({
        title: superShot ? 'MADNESS SUPER 1M!' : 'MADNESS JACKPOT!',
        subtitle: `${label} +${pts.toLocaleString()}`,
        duration: 1.3,
        priority: 7,
        animation: 'multiball'
      });
      return true;
    }

    return false;
  }

  private advanceRoyalMadness(key: string, label: string): void {
    this.data.royalMadnessTimer = 20; // Resets timer on every shot!
    const count = (this.data.royalMadnessProgress[key] ?? 0) + 1;
    this.data.royalMadnessProgress[key] = count;
    const pts = count === 1 ? 200_000 : 1_500_000;
    this.runtime.addScore(pts);
    this.runtime.playSfx('jackpot');

    const needed = ['joust', 'catapult', 'peasant', 'damsel'];
    const allDone =
      needed.every((k) => (this.data.royalMadnessProgress[k] ?? 0) >= 2) &&
      this.data.leftTrollHp <= 0 &&
      this.data.rightTrollHp <= 0;

    if (allDone) {
      this.data.royalMadnessTimer = 0;
      this.runtime.addScore(15_000_000);
      this.runtime.awardExtraBall();
      this.runtime.showDmdBanner({
        title: 'ROYAL MADNESS WON!',
        subtitle: '15,000,000 + EXTRA BALL!',
        duration: 2.8,
        priority: 9,
        animation: 'crown',
        flash: true
      });
    } else {
      this.runtime.showDmdBanner({
        title: `ROYAL ${label}!`,
        subtitle: `+${pts.toLocaleString()} (20S RESET)`,
        duration: 1.4,
        priority: 7,
        animation: 'crown'
      });
    }
  }

  private startOrStackHurryUp(): void {
    this.data.hurryUpValue = Math.min(2_500_000, this.data.hurryUpValue + 500_000);
    this.data.hurryUpTimer = 15;
    this.runtime.showDmdBanner({
      title: 'CASTLE HURRY-UP!',
      subtitle: `SHOOT CASTLE: ${Math.floor(this.data.hurryUpValue).toLocaleString()}`,
      duration: 1.8,
      priority: 7,
      animation: 'castle',
      flash: true
    });
  }

  private checkHurryUpCollect(): void {
    if (this.data.hurryUpTimer > 0 && this.data.hurryUpValue > 0) {
      const award = Math.floor(this.data.hurryUpValue);
      this.data.hurryUpTimer = 0;
      this.data.hurryUpValue = 0;
      this.runtime.addScore(award);
      this.runtime.playSfx('jackpot');
      this.runtime.showDmdBanner({
        title: 'HURRY-UP COLLECTED!',
        subtitle: `+${award.toLocaleString()}`,
        duration: 1.9,
        priority: 8,
        flash: true
      });
    }
  }

  private startBattleForTheKingdom(): void {
    this.data.bfkLit = false;
    this.data.bfkPhase = 1;
    this.data.bfkShots = {};
    this.data.bfkGateHits = 0;
    this.data.bfkSingleBallTimer = 0;
    this.runtime.spawnMultiball(4, 20);
    this.runtime.setMusicTrack('wizard');
    this.runtime.playSfx('jackpot');
    this.runtime.triggerScreenShake(5);
    this.runtime.triggerFlasher('#ffdd33', 0.5);
    this.runtime.showDmdBanner({
      title: 'BATTLE FOR KINGDOM!',
      subtitle: '4-BALL WIZARD MODE!',
      duration: 2.8,
      priority: 10,
      animation: 'crown',
      flash: true
    });
  }

  private resetCastleForNext(): void {
    this.data.drawbridgeHits = 0;
    this.data.drawbridgeDown = false;
    this.data.gateHits = 0;
    this.data.gateDestroyed = false;
    this.syncPhysicalHardware();
  }

  private checkRoyalMadnessQualified(): void {
    const allFive =
      this.data.joustVictories >= 1 &&
      this.data.catapultSlams >= 1 &&
      this.data.peasantRevolts >= 1 &&
      this.data.damselsSaved >= 1 &&
      this.data.trollsDefeated >= 2 &&
      this.data.multiballMadnessPlayedOnce;
    if (allFive) {
      this.data.royalMadnessLit = true;
    }
  }

  private checkBfkReady(): void {
    if (this.data.bfkPhase > 0) return;
    const allSix =
      this.data.castlesDestroyed >= 6 &&
      this.data.joustVictories >= 3 &&
      this.data.catapultSlams >= 3 &&
      this.data.peasantRevolts >= 3 &&
      this.data.damselsSaved >= 3 &&
      this.data.trollsDefeated >= 10;
    if (allSix && !this.data.bfkLit) {
      this.data.bfkLit = true;
      this.data.drawbridgeDown = true;
      this.data.gateDestroyed = true;
      this.syncPhysicalHardware();
      this.runtime.showDmdBanner({
        title: 'BATTLE FOR KINGDOM!',
        subtitle: 'SHOOT CASTLE TO START!',
        duration: 2.6,
        priority: 9,
        animation: 'crown',
        flash: true
      });
    }
  }

  private countLitMadness(): number {
    const m = this.data.madnessLit;
    return (
      (m.joust ? 1 : 0) +
      (m.catapult ? 1 : 0) +
      (m.peasant ? 1 : 0) +
      (m.damsel ? 1 : 0) +
      (m.troll ? 1 : 0)
    );
  }

  private rotateFireLanes(dir: -1 | 1): void {
    const [f, i, r, e] = this.data.fireLanes;
    this.data.fireLanes = dir === 1 ? [e, f, i, r] : [i, r, e, f];
  }

  private rotateTopLanes(dir: -1 | 1): void {
    const [a, b, c] = this.data.topLanes;
    this.data.topLanes = dir === 1 ? [c, a, b] : [b, c, a];
  }

  public syncPhysicalHardware(): void {
    if (!this.runtime || !this.data) return;
    this.runtime.setWallEnabled('castle_drawbridge', !this.data.drawbridgeDown);
    this.runtime.setWallEnabled('castle_gate', this.data.drawbridgeDown && !this.data.gateDestroyed);

    const leftTrollUp =
      this.data.leftTrollHp > 0 ||
      (this.data.smackATrollTimer > 0 && this.data.smackSide === 'left');
    const rightTrollUp =
      this.data.rightTrollHp > 0 ||
      (this.data.smackATrollTimer > 0 && this.data.smackSide === 'right');

    this.runtime.setCircleEnabled('troll_left', leftTrollUp);
    this.runtime.setCircleEnabled('troll_right', rightTrollUp);
  }

  public currentBoss() {
    return CASTLE_BOSSES[Math.min(CASTLE_BOSSES.length - 1, this.data.castlesDestroyed % CASTLE_BOSSES.length)];
  }

  public getModeStatusLine(): string {
    if (!this.data) return '';
    if (this.data.bfkPhase > 0) return 'BATTLE FOR KINGDOM!';
    if (this.data.royalMadnessTimer > 0) return `ROYAL MADNESS ${Math.ceil(this.data.royalMadnessTimer)}S`;
    if (this.data.hurryUpTimer > 0) return `HURRY-UP ${Math.floor(this.data.hurryUpValue / 1000)}K`;
    if (this.data.castleMbPhase > 0) return 'CASTLE MULTIBALL!';
    if (this.data.multiballMadnessActive) return 'MULTIBALL MADNESS!';
    if (this.data.barnyardActive) return 'BARNYARD MULTIBALL!';
    if (this.data.trollsActiveTimer > 0) return `TROLLS! ${Math.ceil(this.data.trollsActiveTimer)}S`;
    if (this.data.smackATrollTimer > 0) return `SMACK-A-TROLL ${Math.ceil(this.data.smackATrollTimer)}S`;
    return `CASTLE ${this.data.castlesDestroyed + 1}: ${this.currentBoss().shortName}`;
  }

  public getLampMode(lampId: string): LampMode {
    if (!this.data) return 'off';
    const d = this.data;

    if (lampId.startsWith('top_lane_')) {
      const idx = Number(lampId.slice(-1));
      if (d.skillShotActive && idx === d.skillShotLane) return 'fast_blink';
      return d.topLanes[idx] ? 'on' : 'off';
    }
    if (lampId === 'lane_F') return d.fireLanes[0] ? 'on' : 'off';
    if (lampId === 'lane_I') return d.fireLanes[1] ? 'on' : 'off';
    if (lampId === 'lane_R') return d.fireLanes[2] ? 'on' : 'off';
    if (lampId === 'lane_E') return d.fireLanes[3] ? 'on' : 'off';

    if (lampId === 'shoot_again') return this.runtime.isBallSaveActive() ? 'fast_blink' : 'off';
    if (lampId === 'super_jets') return d.superJetsTimer > 0 ? 'fast_blink' : 'off';

    if (lampId.startsWith('castle_')) {
      const idx = Number(lampId.split('_')[1]);
      if (!Number.isNaN(idx)) {
        if (idx < d.castlesDestroyed) return 'on';
        if (idx === d.castlesDestroyed) return 'blink';
        return 'off';
      }
    }

    if (lampId === 'castle_hurry') {
      if (d.hurryUpTimer > 0 || d.gateDestroyed || d.bfkPhase === 2) return 'fast_blink';
      return d.drawbridgeDown ? 'blink' : 'off';
    }
    if (lampId === 'battle_crown') return d.bfkLit || d.bfkPhase > 0 ? 'fast_blink' : 'off';

    if (lampId === 'lock_1') return d.ballsLocked >= 1 ? 'on' : d.locksLit >= 1 || d.castleMbPhase === 2 ? 'blink' : 'off';
    if (lampId === 'lock_2') return d.ballsLocked >= 2 ? 'on' : d.locksLit >= 2 || d.castleMbPhase === 2 ? 'blink' : 'off';
    if (lampId === 'lock_3') return d.castleMbPhase > 0 ? 'fast_blink' : d.locksLit >= 3 ? 'blink' : 'off';

    if (lampId === 'merlin_lit') return d.merlinLit || d.videoModeReady || this.countLitMadness() > 0 || d.royalMadnessLit ? 'blink' : 'off';
    if (lampId === 'extra_ball_lit') return d.extraBallLit ? 'fast_blink' : 'off';
    if (lampId === 'trolls_lit') return d.trollsLit || d.trollsActiveTimer > 0 ? 'fast_blink' : 'off';

    if (lampId === 'mad_joust') return d.madnessLit.joust ? 'on' : 'off';
    if (lampId === 'mad_catapult') return d.madnessLit.catapult ? 'on' : 'off';
    if (lampId === 'mad_peasant') return d.madnessLit.peasant ? 'on' : 'off';
    if (lampId === 'mad_damsel') return d.madnessLit.damsel ? 'on' : 'off';
    if (lampId === 'mad_troll') return d.madnessLit.troll ? 'on' : 'off';
    if (lampId === 'royal_madness') return d.royalMadnessLit || d.royalMadnessTimer > 0 ? 'fast_blink' : 'off';

    if (lampId === 'ach_castle') return d.castlesDestroyed >= 6 ? 'on' : 'off';
    if (lampId === 'ach_joust') return d.joustVictories >= 3 ? 'on' : 'off';
    if (lampId === 'ach_catapult') return d.catapultSlams >= 3 ? 'on' : 'off';
    if (lampId === 'ach_peasant') return d.peasantRevolts >= 3 ? 'on' : 'off';
    if (lampId === 'ach_damsel') return d.damselsSaved >= 3 ? 'on' : 'off';
    if (lampId === 'ach_troll') return d.trollsDefeated >= 10 ? 'on' : 'off';

    if (lampId.startsWith('mstar_')) return d.merlinStars[Number(lampId.slice(-1))] ? 'on' : 'off';

    const catStep = d.catapultShots % 3;
    if (lampId === 'cat_wham') return catStep >= 1 || d.catapultSlams > 0 ? 'on' : 'off';
    if (lampId === 'cat_bam') return catStep >= 2 || d.catapultSlams > 0 ? 'on' : 'off';
    if (lampId === 'cat_slam') return d.bfkPhase === 1 || d.royalMadnessTimer > 0 ? 'fast_blink' : d.catapultSlams > 0 ? 'blink' : 'off';

    const jStep = d.joustShots % 3;
    if (lampId === 'joust_l_charge' || lampId === 'joust_r_charge') return jStep >= 1 ? 'on' : 'off';
    if (lampId === 'joust_l_clash' || lampId === 'joust_r_clash') return jStep >= 2 ? 'on' : 'off';
    if (lampId === 'joust_l_victory' || lampId === 'joust_r_victory') return d.bfkPhase === 1 || d.royalMadnessTimer > 0 ? 'fast_blink' : d.joustVictories > 0 ? 'blink' : 'off';

    const pStep = d.peasantShots % 4;
    if (lampId === 'peasant_1') return pStep >= 1 ? 'on' : 'off';
    if (lampId === 'peasant_2') return pStep >= 2 ? 'on' : 'off';
    if (lampId === 'peasant_3') return pStep >= 3 ? 'on' : 'off';
    if (lampId === 'peasant_revolt') return d.castleMbPhase === 1 || d.bfkPhase === 1 ? 'fast_blink' : d.peasantRevolts > 0 ? 'blink' : 'off';

    const dmStep = d.damselShots % 4;
    if (lampId === 'damsel_1') return dmStep >= 1 ? 'on' : 'off';
    if (lampId === 'damsel_2') return dmStep >= 2 ? 'on' : 'off';
    if (lampId === 'damsel_3') return dmStep >= 3 ? 'on' : 'off';
    if (lampId === 'damsel_save') return d.castleMbPhase === 1 || d.bfkPhase === 1 ? 'fast_blink' : d.damselsSaved > 0 ? 'blink' : 'off';

    return 'off';
  }

  public computeEndOfBallBonus(playerState: PlayerTableState): BonusBreakdown {
    const d = playerState.data as unknown as MedievalMadnessData;
    const lines = [
      { label: 'CASTLES', count: d.castlesDestroyed, each: 250_000, subtotal: d.castlesDestroyed * 250_000 },
      { label: 'JOUSTS', count: d.joustVictories, each: 75_000, subtotal: d.joustVictories * 75_000 },
      { label: 'CATAPULTS', count: d.catapultSlams, each: 75_000, subtotal: d.catapultSlams * 75_000 },
      { label: 'PEASANTS', count: d.peasantRevolts, each: 100_000, subtotal: d.peasantRevolts * 100_000 },
      { label: 'DAMSELS', count: d.damselsSaved, each: 100_000, subtotal: d.damselsSaved * 100_000 },
      { label: 'TROLLS', count: d.trollsDefeated, each: 50_000, subtotal: d.trollsDefeated * 50_000 }
    ].filter((l) => l.count > 0);

    if (lines.length === 0) {
      lines.push({ label: 'BASE BONUS', count: 1, each: 25_000, subtotal: 25_000 });
    }

    const baseTotal = lines.reduce((sum, l) => sum + l.subtotal, 0);
    return {
      lines,
      baseTotal,
      multiplier: playerState.bonusMultiplier,
      grandTotal: baseTotal * playerState.bonusMultiplier
    };
  }

  public getStatusReportPages(playerState: PlayerTableState): Array<{ title: string; subtitle: string }> {
    const d = playerState.data as unknown as MedievalMadnessData;
    return [
      { title: 'STATUS REPORT', subtitle: `CASTLES: ${d.castlesDestroyed}/6` },
      { title: 'JOUST & CATAPULT', subtitle: `J:${d.joustVictories}/3  C:${d.catapultSlams}/3` },
      { title: 'PEASANTS & DAMSELS', subtitle: `P:${d.peasantRevolts}/3  D:${d.damselsSaved}/3` },
      { title: 'TROLLS & BOMBS', subtitle: `T:${d.trollsDefeated}/10  BOMBS:${d.trollBombs}` },
      { title: 'BONUS MULTIPLIER', subtitle: `${playerState.bonusMultiplier}X  LOCKS:${d.ballsLocked}/3` }
    ];
  }

  public extractChampionCandidates(playerState: PlayerTableState): Array<{ id: string; value: number }> {
    const d = playerState.data as unknown as MedievalMadnessData;
    return [
      { id: 'castle_crusher', value: d.castlesDestroyed },
      { id: 'joust_champion', value: d.joustVictories },
      { id: 'catapult_ace', value: d.catapultSlams },
      { id: 'peasant_patron', value: d.peasantRevolts },
      { id: 'damsel_defender', value: d.damselsSaved },
      { id: 'troll_avenger', value: d.trollsDefeated },
      { id: 'king_of_realm', value: d.bfkVictories }
    ];
  }
}
