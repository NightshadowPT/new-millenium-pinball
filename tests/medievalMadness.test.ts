import { describe, expect, it } from 'vitest';
import type { FrameInput } from '../src/types/game';
import type { TableRuntimeContext } from '../src/types/table';
import { MedievalMadnessPlugin } from '../src/tables/medieval-madness/MedievalMadnessPlugin';
import type { MedievalMadnessData } from '../src/tables/medieval-madness/mmRuleset';

function makeIdle(): FrameInput {
  return {
    leftFlipper: false,
    rightFlipper: false,
    leftFlipperJustPressed: false,
    rightFlipperJustPressed: false,
    plungerHeld: false,
    plungerJustReleased: false,
    nudgeUpJustPressed: false,
    nudgeLeftJustPressed: false,
    nudgeRightJustPressed: false,
    trollBombJustPressed: false,
    flipperHoldDuration: 0
  };
}

function createHarness() {
  const plugin = new MedievalMadnessPlugin();
  const state = plugin.createInitialPlayerState(0);
  const walls = new Map<string, boolean>();
  const circles = new Map<string, boolean>();
  let ballsInPlay = 1;
  let multiballSpawned = 0;
  let lastBanner = '';

  const ctx: TableRuntimeContext = {
    addScore: (pts) => {
      state.score += pts;
    },
    awardExtraBall: () => {
      state.extraBallsPending++;
    },
    spawnMultiball: (n) => {
      ballsInPlay = Math.max(ballsInPlay, n);
      multiballSpawned = n;
    },
    activateBallSave: () => {},
    isBallSaveActive: () => false,
    getBallsInPlayCount: () => ballsInPlay,
    getActiveBalls: () => [],
    setWallEnabled: (id, en) => walls.set(id, en),
    setCircleEnabled: (id, en) => circles.set(id, en),
    ejectCapturedBall: () => {},
    launchBallOnRamp: () => {},
    showDmdBanner: (req) => {
      lastBanner = req.title;
    },
    setDmdOverride: () => {},
    playSfx: () => {},
    setMusicTrack: () => {},
    triggerScreenShake: () => {},
    triggerFlasher: () => {},
    getTiltState: () => 'ok'
  };

  plugin.bindRuntime(ctx);
  plugin.onStartBall(state, 1, false);
  const data = state.data as unknown as MedievalMadnessData;

  return {
    plugin,
    state,
    data,
    walls,
    circles,
    getMultiballSpawned: () => multiballSpawned,
    getLastBanner: () => lastBanner,
    setBallsInPlay: (n: number) => {
      ballsInPlay = n;
    }
  };
}

describe('Medieval Madness Ruleset', () => {
  it('progresses through Drawbridge -> Gate -> Castle Destruction and lights Extra Ball at Castle 2', () => {
    const h = createHarness();
    expect(h.walls.get('castle_drawbridge')).toBe(true);
    expect(h.walls.get('castle_gate')).toBe(false);

    // 2 Drawbridge hits lower drawbridge and expose gate
    h.plugin.onPhysicsEvent({ type: 'drawbridge', id: 'castle_drawbridge', ballId: 1, x: 150, y: 166 });
    h.plugin.onPhysicsEvent({ type: 'drawbridge', id: 'castle_drawbridge', ballId: 1, x: 150, y: 166 });
    expect(h.data.drawbridgeDown).toBe(true);
    expect(h.walls.get('castle_drawbridge')).toBe(false);
    expect(h.walls.get('castle_gate')).toBe(true);

    // 3 Gate hits smash gate for Earl of Ego
    for (let i = 0; i < 3; i++) {
      h.plugin.onPhysicsEvent({ type: 'castle_gate', id: 'castle_gate', ballId: 1, x: 150, y: 152 });
    }
    expect(h.data.gateDestroyed).toBe(true);
    expect(h.walls.get('castle_gate')).toBe(false);

    // Shoot interior to destroy Castle #1 (Earl of Ego -> +2,000,000)
    h.plugin.onPhysicsEvent({ type: 'saucer', id: 'castle_interior_scoop', ballId: 1, x: 150, y: 132 });
    expect(h.data.castlesDestroyed).toBe(1);
    expect(h.state.score).toBeGreaterThanOrEqual(2_000_000);
    // Castle resets drawbridge for Boss #2
    expect(h.data.drawbridgeDown).toBe(false);

    // Destroy Castle #2 -> lights Extra Ball at Merlin's Magic!
    h.plugin.onPhysicsEvent({ type: 'drawbridge', id: 'castle_drawbridge', ballId: 1, x: 150, y: 166 });
    h.plugin.onPhysicsEvent({ type: 'drawbridge', id: 'castle_drawbridge', ballId: 1, x: 150, y: 166 });
    for (let i = 0; i < 3; i++) {
      h.plugin.onPhysicsEvent({ type: 'castle_gate', id: 'castle_gate', ballId: 1, x: 150, y: 152 });
    }
    h.plugin.onPhysicsEvent({ type: 'saucer', id: 'castle_interior_scoop', ballId: 1, x: 150, y: 132 });
    expect(h.data.castlesDestroyed).toBe(2);
    expect(h.data.extraBallLit).toBe(true);
  });

  it('rotates F-I-R-E lanes on flipper press and unlocks Video Mode after 3 completions', () => {
    const h = createHarness();
    h.plugin.onPhysicsEvent({ type: 'rollover', id: 'lane_F', ballId: 1, x: 20, y: 452 });
    expect(h.data.fireLanes).toEqual([true, false, false, false]);

    // Right flipper shifts right: F -> I
    h.plugin.onUpdate(0.016, makeIdle());
    h.plugin.onUpdate(0.016, { ...makeIdle(), rightFlipper: true, rightFlipperJustPressed: true });
    expect(h.data.fireLanes).toEqual([false, true, false, false]);

    // Complete FIRE 3 times -> Video Mode Ready!
    for (let rep = 0; rep < 3; rep++) {
      for (const id of ['lane_F', 'lane_I', 'lane_R', 'lane_E']) {
        h.plugin.onPhysicsEvent({ type: 'rollover', id, ballId: 1, x: 20, y: 452 });
      }
    }
    expect(h.data.fireCompletions).toBe(3);
    expect(h.data.videoModeReady).toBe(true);
    expect(h.state.bonusMultiplier).toBe(4);
  });

  it('starts 3-ball Castle Multiball after 3 virtual locks and raises physical Trolls with Troll Bombs', () => {
    const h = createHarness();

    // 3 shots to Castle Lock start 3-Ball Castle Multiball
    for (let i = 0; i < 3; i++) {
      h.plugin.onPhysicsEvent({ type: 'saucer', id: 'castle_lock_saucer', ballId: 1, x: 111, y: 158 });
    }
    expect(h.data.castleMbPhase).toBe(1);
    expect(h.getMultiballSpawned()).toBe(3);

    // Light Trolls via 8 flanking target hits, start at Merlin saucer, and bomb a Troll!
    for (let i = 0; i < 8; i++) {
      h.plugin.onPhysicsEvent({ type: 'target', id: 'troll_target_left', ballId: 1, x: 120, y: 185 });
    }
    expect(h.data.trollsLit).toBe(true);

    h.plugin.onPhysicsEvent({ type: 'saucer', id: 'merlin_saucer', ballId: 1, x: 204, y: 212 });
    expect(h.circles.get('troll_left')).toBe(true);
    expect(h.circles.get('troll_right')).toBe(true);

    const prevHp = h.data.leftTrollHp;
    expect(h.plugin.rules.useTrollBomb()).toBe(true);
    expect(h.data.leftTrollHp).toBe(prevHp - 1);
  });

  it('unlocks and completes Battle for the Kingdom wizard mode for 50,000,000', () => {
    const h = createHarness();
    h.data.castlesDestroyed = 6;
    h.data.joustVictories = 3;
    h.data.catapultSlams = 3;
    h.data.peasantRevolts = 3;
    h.data.damselsSaved = 3;
    h.data.trollsDefeated = 9;
    // Defeat 10th troll via Smack-a-Troll to trigger BFK check
    h.data.smackATrollTimer = 10;
    h.plugin.onPhysicsEvent({ type: 'troll', id: 'troll_left', ballId: 1, x: 114, y: 242 });
    expect(h.data.bfkLit).toBe(true);

    // Shoot Castle interior to launch 4-Ball Battle for the Kingdom!
    h.setBallsInPlay(1);
    h.plugin.onPhysicsEvent({ type: 'saucer', id: 'castle_interior_scoop', ballId: 1, x: 150, y: 132 });
    expect(h.data.bfkPhase).toBe(1);
    expect(h.getMultiballSpawned()).toBe(4);

    // Complete all 6 Phase-1 Battle Jackpot shots
    h.plugin.onPhysicsEvent({ type: 'orbit', id: 'orbit_left', ballId: 1, x: 52, y: 222 });
    h.plugin.onPhysicsEvent({ type: 'orbit', id: 'orbit_right', ballId: 1, x: 266, y: 228 });
    h.plugin.onPhysicsEvent({ type: 'ramp_complete', id: 'peasant_ramp', ballId: 1, x: 39, y: 418 });
    h.plugin.onPhysicsEvent({ type: 'ramp_complete', id: 'damsel_ramp', ballId: 1, x: 259, y: 418 });
    h.plugin.onPhysicsEvent({ type: 'saucer', id: 'catapult_saucer', ballId: 1, x: 28, y: 314 });
    h.plugin.onPhysicsEvent({ type: 'saucer', id: 'castle_lock_saucer', ballId: 1, x: 111, y: 158 });
    expect(h.data.bfkPhase).toBe(2);

    // Smash King's Gate 7 times (5M each) then shoot interior (+50,000,000!)
    for (let i = 0; i < 7; i++) {
      h.plugin.onPhysicsEvent({ type: 'castle_gate', id: 'castle_gate', ballId: 1, x: 150, y: 152 });
    }
    expect(h.data.gateDestroyed).toBe(true);

    const scoreBeforeVictory = h.state.score;
    h.plugin.onPhysicsEvent({ type: 'saucer', id: 'castle_interior_scoop', ballId: 1, x: 150, y: 132 });
    expect(h.state.score - scoreBeforeVictory).toBe(50_000_000);
    expect(h.data.bfkVictories).toBe(1);
  });
});
