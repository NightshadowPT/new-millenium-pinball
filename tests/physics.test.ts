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

describe('PinballPhysics (HD 672x1523 Plunger & Full-Field Unstuck Verification)', () => {
  it.each([0.5, 0.75, 1.0])(
    'plunger at charge=%s cleanly launches ball out of shooter lane and around top arch',
    (targetCharge) => {
      const geom = createMedievalMadnessGeometry();
      const physics = new PinballPhysics(geom, 'normal');
      physics.resetForNewBall();

      const framesToHold = Math.ceil((targetCharge / 1.38) * 60);
      for (let i = 0; i < framesToHold; i++) {
        physics.stepFrame(1 / 60, idleInput({ plungerHeld: true }));
      }
      expect(physics.plunger.charge).toBeGreaterThanOrEqual(targetCharge * 0.9);

      const launchEvents = physics.stepFrame(1 / 60, idleInput({ plungerJustReleased: true }));
      expect(launchEvents.some((e) => e.type === 'plunger_launch')).toBe(true);

      let exitedShooterToPlayfield = false;
      for (let i = 0; i < 180; i++) {
        physics.stepFrame(1 / 60, idleInput());
        const ball = physics.balls[0];
        if (!ball) break;
        expect(ball.x).toBeGreaterThanOrEqual(24);
        expect(ball.x).toBeLessThanOrEqual(660);
        expect(ball.y).toBeGreaterThanOrEqual(20);
        if (!ball.inShooterLane && ball.x < 595 && ball.y < 320) {
          exitedShooterToPlayfield = true;
        }
      }
      expect(exitedShooterToPlayfield).toBe(true);
    }
  );

  it('imparts crisp upward velocity from HD left & right flippers at (204,1290) and (426,1290)', () => {
    const geom = createMedievalMadnessGeometry();
    const physics = new PinballPhysics(geom, 'normal');
    physics.resetForNewBall();

    const ball = physics.balls[0];
    ball.inShooterLane = false;
    ball.x = 248;
    ball.y = 1300;
    ball.vx = 0;
    ball.vy = 140;

    for (let i = 0; i < 6; i++) {
      physics.stepFrame(1 / 60, idleInput({ leftFlipper: true, leftFlipperJustPressed: i === 0 }));
    }
    expect(ball.vy).toBeLessThan(-320);
  });

  it('elevates fast shots onto layer-1 Peasant & Damsel ramps and returns to layer-0 inlanes', () => {
    for (const [rampId, sx, sy] of [
      ['peasant_ramp', 182, 622],
      ['damsel_ramp', 454, 636]
    ] as const) {
      const geom = createMedievalMadnessGeometry();
      const physics = new PinballPhysics(geom, 'normal');
      physics.resetForNewBall();

      const ball = physics.balls[0];
      ball.inShooterLane = false;
      ball.x = sx;
      ball.y = sy;
      ball.vx = 0;
      ball.vy = -820;

      let entered = false;
      let completed = false;
      for (let i = 0; i < 300; i++) {
        const evs = physics.stepFrame(1 / 60, idleInput());
        if (evs.some((e) => e.type === 'ramp_enter' && e.id === rampId)) {
          entered = true;
          expect(ball.layer).toBe(1);
        }
        if (evs.some((e) => e.type === 'ramp_complete' && e.id === rampId)) {
          completed = true;
          expect(ball.layer).toBe(0);
          break;
        }
      }
      expect(entered).toBe(true);
      expect(completed).toBe(true);
    }
  });

  it('full-field unstuck stress sweep: ball dropped across entire playfield never gets stuck or re-enters shooter lane', () => {
    const testPoints: Array<[number, number]> = [];
    for (const y of [80, 155, 245, 340, 460, 590, 730, 880, 1060]) {
      for (const x of [52, 112, 178, 292, 468, 578]) {
        // Keep strictly inside top elliptical arch (cx=339, cy=290, rx=313, ry=264)
        if (y < 290) {
          const norm = ((x - 339) / 290) ** 2 + ((y - 290) / 242) ** 2;
          if (norm > 0.92) continue;
        }
        // Skip interior of solid castle box and turrets
        if (x >= 245 && x <= 340 && y >= 245 && y <= 418) continue;
        if (Math.hypot(x - 128, y - 288) < 54) continue;
        if (Math.hypot(x - 406, y - 224) < 50) continue;
        testPoints.push([x, y]);
      }
    }
    expect(testPoints.length).toBeGreaterThan(35);

    for (const [sx, sy] of testPoints) {
      const geom = createMedievalMadnessGeometry();
      const physics = new PinballPhysics(geom, 'normal');
      physics.resetForNewBall();
      const ball = physics.balls[0];
      ball.inShooterLane = false;
      ball.x = sx;
      ball.y = sy;
      ball.vx = (sx < 315 ? 1 : -1) * 40;
      ball.vy = 20;

      let drainedOrCaptured = false;
      let prevX = ball.x;
      let prevY = ball.y;
      let staticFrames = 0;

      for (let step = 0; step < 360; step++) {
        const evs = physics.stepFrame(1 / 60, idleInput());
        if (evs.some((e) => e.type === 'drain' || e.type === 'saucer')) {
          drainedOrCaptured = true;
          break;
        }
        if (physics.balls.length === 0) {
          drainedOrCaptured = true;
          break;
        }
        const b = physics.balls[0];
        expect(b.inShooterLane).toBe(false);
        expect(b.x).toBeGreaterThanOrEqual(24);
        if (b.layer === 0 && b.y > 290) {
          expect(b.x).toBeLessThanOrEqual(606);
        } else {
          expect(b.x).toBeLessThanOrEqual(645);
        }
        expect(b.y).toBeGreaterThanOrEqual(20);

        if (Math.hypot(b.x - prevX, b.y - prevY) < 0.35 && !b.rampId) {
          staticFrames++;
        } else {
          staticFrames = 0;
        }
        prevX = b.x;
        prevY = b.y;
      }

      // Ball must never freeze anywhere on the playfield!
      expect(drainedOrCaptured || staticFrames < 120).toBe(true);
    }
  });

  it('escalates rapid nudges to TILT and disables flippers when tilted', () => {
    const geom = createMedievalMadnessGeometry();
    const physics = new PinballPhysics(geom, 'normal');
    physics.resetForNewBall();
    physics.balls[0].inShooterLane = false;
    physics.balls[0].x = 315;
    physics.balls[0].y = 700;

    let sawWarn = false;
    let sawTilt = false;
    for (let n = 0; n < 4; n++) {
      const evs = physics.stepFrame(0.016, idleInput({ nudgeUpJustPressed: true }));
      if (evs.some((e) => e.type === 'tilt_warning')) sawWarn = true;
      if (evs.some((e) => e.type === 'tilt')) sawTilt = true;
      for (let k = 0; k < 12; k++) physics.stepFrame(1 / 60, idleInput());
    }
    expect(sawWarn).toBe(true);
    expect(sawTilt).toBe(true);
    expect(physics.tilt.tilted).toBe(true);
  });
});
