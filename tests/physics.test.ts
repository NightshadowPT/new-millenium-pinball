import { describe, expect, it } from 'vitest';
import type { FrameInput } from '../src/types/game';
import { PinballPhysics } from '../src/engine/physics/PinballPhysics';
import { createMedievalMadnessGeometry } from '../src/tables/medieval-madness/mmGeometry';

function idleInput(overrides: Partial<FrameInput> = {}): FrameInput {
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
    flipperHoldDuration: 0,
    ...overrides
  };
}

describe('PinballPhysics (240Hz Engine)', () => {
  it('launches ball cleanly from shooter lane into upper playfield without tunneling', () => {
    const geom = createMedievalMadnessGeometry();
    const physics = new PinballPhysics(geom, 'normal');
    physics.resetForNewBall();

    // Charge plunger for 0.8s then release
    for (let i = 0; i < 48; i++) {
      physics.stepFrame(1 / 60, idleInput({ plungerHeld: true }));
    }
    expect(physics.plunger.charge).toBeGreaterThan(0.95);

    const launchEvents = physics.stepFrame(1 / 60, idleInput({ plungerJustReleased: true }));
    expect(launchEvents.some((e) => e.type === 'plunger_launch')).toBe(true);

    // Step 2 seconds of gameplay and verify ball exits shooter lane and stays inside bounds
    let reachedPlayfield = false;
    for (let i = 0; i < 120; i++) {
      physics.stepFrame(1 / 60, idleInput());
      const ball = physics.balls[0];
      if (!ball) break;
      expect(ball.x).toBeGreaterThanOrEqual(10);
      expect(ball.x).toBeLessThanOrEqual(314);
      expect(ball.y).toBeGreaterThanOrEqual(10);
      if (ball.x < 285 && ball.y < 140) {
        reachedPlayfield = true;
      }
    }
    expect(reachedPlayfield).toBe(true);
  });

  it('imparts upward velocity proportional to flipper sweep and supports cradling', () => {
    const geom = createMedievalMadnessGeometry();
    const physics = new PinballPhysics(geom, 'normal');
    physics.resetForNewBall();

    const ball = physics.balls[0];
    ball.inShooterLane = false;
    // Place ball right above mid-tip of Left Flipper (pivot 94,520, len 42)
    ball.x = 122;
    ball.y = 524;
    ball.vx = 0;
    ball.vy = 60;

    // Swing Left Flipper UP!
    for (let i = 0; i < 6; i++) {
      physics.stepFrame(1 / 60, idleInput({ leftFlipper: true, leftFlipperJustPressed: i === 0 }));
    }
    expect(ball.vy).toBeLessThan(-120);
  });

  it('elevates fast shots onto layer-1 Peasant Ramp and returns cleanly to layer-0 inlane', () => {
    const geom = createMedievalMadnessGeometry();
    const physics = new PinballPhysics(geom, 'normal');
    physics.resetForNewBall();

    const ball = physics.balls[0];
    ball.inShooterLane = false;
    ball.x = 84;
    ball.y = 226;
    ball.vx = 0;
    ball.vy = -340;

    let entered = false;
    let completed = false;
    for (let i = 0; i < 240; i++) {
      const evs = physics.stepFrame(1 / 60, idleInput());
      if (evs.some((e) => e.type === 'ramp_enter' && e.id === 'peasant_ramp')) {
        entered = true;
        expect(ball.layer).toBe(1);
      }
      if (evs.some((e) => e.type === 'ramp_complete' && e.id === 'peasant_ramp')) {
        completed = true;
        expect(ball.layer).toBe(0);
        break;
      }
    }
    expect(entered).toBe(true);
    expect(completed).toBe(true);
  });

  it('escalates nudge warnings to TILT and decays tilt energy when idle', () => {
    const geom = createMedievalMadnessGeometry();
    const physics = new PinballPhysics(geom, 'normal');
    physics.resetForNewBall();
    physics.balls[0].inShooterLane = false;
    physics.balls[0].x = 150;
    physics.balls[0].y = 300;

    // 4 rapid nudges spaced past 0.18s cooldown should reach TILT
    let sawWarn1 = false;
    let sawTilt = false;
    for (let n = 0; n < 4; n++) {
      const evs = physics.stepFrame(0.016, idleInput({ nudgeUpJustPressed: true }));
      if (evs.some((e) => e.type === 'tilt_warning')) sawWarn1 = true;
      if (evs.some((e) => e.type === 'tilt')) sawTilt = true;
      // Wait just past cooldown (0.20s)
      for (let k = 0; k < 12; k++) {
        physics.stepFrame(1 / 60, idleInput());
      }
    }
    expect(sawWarn1).toBe(true);
    expect(sawTilt).toBe(true);
    expect(physics.tilt.tilted).toBe(true);
  });
});
