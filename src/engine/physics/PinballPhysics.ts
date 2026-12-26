import type { FrameInput, TableAngle } from '../../types/game';
import { gravityForAngle } from '../../types/game';
import type {
  Ball,
  CircleCollider,
  PhysicsEvent,
  RampPath,
  SegmentWall,
  TableGeometry
} from '../../types/physics';
import { resolveBallFlipperCollision, stepFlipper } from './FlipperSolver';
import {
  clamp,
  closestPointOnSegment,
  computePolylineMetrics,
  samplePolyline,
  type PolylineMetrics
} from './GeometryMath';
import { PlungerController } from './PlungerController';

export const FIXED_PHYSICS_DT = 1 / 240;
const MAX_BALL_SPEED = 2150;
const ROLLING_DRAG = 0.99955;

export interface TiltStatus {
  energy: number;
  warnings: number;
  tilted: boolean;
  nudgeCooldown: number;
}

export class PinballPhysics {
  public readonly geometry: TableGeometry;
  public readonly plunger = new PlungerController();
  public balls: Ball[] = [];
  public gravity: number;
  public tilt: TiltStatus = {
    energy: 0,
    warnings: 0,
    tilted: false,
    nudgeCooldown: 0
  };

  private nextBallId = 1;
  private accumulator = 0;
  private rampMetrics = new Map<string, { normal: PolylineMetrics; tower?: PolylineMetrics }>();
  private sensorCooldowns = new Map<string, number>();
  private ballStuckTimers = new Map<number, { x: number; y: number; elapsed: number }>();

  constructor(geometry: TableGeometry, angle: TableAngle = 'normal') {
    this.geometry = geometry;
    this.gravity = gravityForAngle(angle);
    for (const ramp of geometry.ramps) {
      this.rampMetrics.set(ramp.id, {
        normal: computePolylineMetrics(ramp.points),
        tower: ramp.towerPoints ? computePolylineMetrics(ramp.towerPoints) : undefined
      });
    }
  }

  public setTableAngle(angle: TableAngle): void {
    this.gravity = gravityForAngle(angle);
  }

  public resetForNewBall(): void {
    this.balls = [];
    this.plunger.reset();
    this.tilt = {
      energy: 0,
      warnings: 0,
      tilted: false,
      nudgeCooldown: 0
    };
    this.sensorCooldowns.clear();
    this.ballStuckTimers.clear();
    for (const flipper of this.geometry.flippers) {
      flipper.angle = flipper.restAngle;
      flipper.angularVel = 0;
      flipper.pressed = false;
    }
    this.spawnBallInShooter();
  }

  public spawnBallInShooter(): Ball {
    const ball: Ball = {
      id: this.nextBallId++,
      x: this.geometry.shooterSpawn.x,
      y: this.geometry.shooterSpawn.y,
      vx: 0,
      vy: 0,
      omega: 0,
      radius: this.geometry.ballRadius,
      layer: 0,
      active: true,
      inShooterLane: true,
      capturedBy: null,
      captureTimer: 0,
      rampId: null,
      rampProgress: 0,
      rampSpeed: 0,
      rampDivertToTower: false,
      trail: []
    };
    this.balls.push(ball);
    return ball;
  }

  public spawnAutoLaunchedBall(): Ball {
    const ball = this.spawnBallInShooter();
    // Auto-plunge cleanly around the top arch into play (for multiball / ball-save!)
    ball.vy = -(1980 + (Math.random() - 0.5) * 60);
    ball.vx = 0;
    return ball;
  }

  public setWallEnabled(wallId: string, enabled: boolean): void {
    const w = this.geometry.walls.find((item) => item.id === wallId);
    if (w) w.enabled = enabled;
  }

  public setCircleEnabled(circleId: string, enabled: boolean): void {
    const c = this.geometry.circles.find((item) => item.id === circleId);
    if (c) c.enabled = enabled;
  }

  public ejectCapturedBall(
    ballId: number,
    vx: number,
    vy: number,
    layer: 0 | 1 = 0,
    spawnX?: number,
    spawnY?: number
  ): void {
    const ball = this.balls.find((b) => b.id === ballId);
    if (!ball) return;
    ball.capturedBy = null;
    ball.captureTimer = 0;
    ball.layer = layer;
    if (spawnX !== undefined) ball.x = spawnX;
    if (spawnY !== undefined) ball.y = spawnY;
    ball.vx = vx;
    ball.vy = vy;
    ball.rampId = null;
    this.ballStuckTimers.delete(ball.id);
  }

  public launchBallOnRamp(ballId: number, rampId: string, divertToTower = false): void {
    const ball = this.balls.find((b) => b.id === ballId);
    const ramp = this.geometry.ramps.find((r) => r.id === rampId);
    if (!ball || !ramp) return;
    ball.capturedBy = null;
    ball.layer = 1;
    ball.rampId = ramp.id;
    ball.rampProgress = 4;
    ball.rampSpeed = Math.max(620, ramp.minEntrySpeed + 220);
    ball.rampDivertToTower = divertToTower && !!ramp.towerPoints;
    const pts = ball.rampDivertToTower && ramp.towerPoints ? ramp.towerPoints : ramp.points;
    ball.x = pts[0].x;
    ball.y = pts[0].y;
    ball.vx = 0;
    ball.vy = 0;
    this.ballStuckTimers.delete(ball.id);
  }

  public applyNudge(dirX: number, dirY: number): PhysicsEvent[] {
    const events: PhysicsEvent[] = [];
    if (this.tilt.tilted || this.tilt.nudgeCooldown > 0) {
      return events;
    }

    this.tilt.nudgeCooldown = 0.18;
    this.tilt.energy += 1.05;

    for (const ball of this.balls) {
      if (!ball.active || ball.capturedBy || ball.inShooterLane) continue;
      ball.vx += dirX * 235 + (Math.random() - 0.5) * 32;
      ball.vy += dirY * 260;
      ball.omega = clamp(ball.omega + dirX * 5, -26, 26);
    }

    events.push({
      type: 'nudge',
      id: 'nudge',
      ballId: 0,
      x: dirX,
      y: dirY
    });

    if (this.tilt.energy >= 3.35) {
      this.tilt.tilted = true;
      this.tilt.warnings = 3;
      events.push({ type: 'tilt', id: 'tilt', ballId: 0, x: 0, y: 0 });
    } else if (this.tilt.energy >= 2.55 && this.tilt.warnings < 2) {
      this.tilt.warnings = 2;
      events.push({
        type: 'tilt_warning',
        id: 'tilt_warn_2',
        ballId: 0,
        x: 0,
        y: 0,
        meta: { level: 2 }
      });
    } else if (this.tilt.energy >= 1.75 && this.tilt.warnings < 1) {
      this.tilt.warnings = 1;
      events.push({
        type: 'tilt_warning',
        id: 'tilt_warn_1',
        ballId: 0,
        x: 0,
        y: 0,
        meta: { level: 1 }
      });
    }

    return events;
  }

  public stepFrame(frameDt: number, input: FrameInput): PhysicsEvent[] {
    const clampedDt = Math.min(frameDt, 0.05);
    const events: PhysicsEvent[] = [];

    // Update tilt cooldown & decay
    if (this.tilt.nudgeCooldown > 0) {
      this.tilt.nudgeCooldown = Math.max(0, this.tilt.nudgeCooldown - clampedDt);
    }
    if (!this.tilt.tilted && this.tilt.energy > 0) {
      this.tilt.energy = Math.max(0, this.tilt.energy - clampedDt * 0.44);
      if (this.tilt.energy < 0.8) {
        this.tilt.warnings = 0;
      }
    }

    // Handle nudges once per visual frame
    if (input.nudgeLeftJustPressed) {
      events.push(...this.applyNudge(-1, -0.25));
    } else if (input.nudgeRightJustPressed) {
      events.push(...this.applyNudge(1, -0.25));
    } else if (input.nudgeUpJustPressed) {
      events.push(...this.applyNudge(0, -1));
    }

    // Plunger interaction (only for balls resting in shooter lane)
    const shooterBall = this.balls.find(
      (b) => b.active && b.inShooterLane && b.y > this.geometry.shooterSpawn.y - 70
    );
    const plungerResult = this.plunger.update(
      input.plungerHeld,
      input.plungerJustReleased,
      clampedDt,
      !!shooterBall
    );
    if (plungerResult.launchSpeed !== null && shooterBall) {
      shooterBall.vy = -plungerResult.launchSpeed;
      shooterBall.vx = 0;
      events.push({
        type: 'plunger_launch',
        id: 'plunger',
        ballId: shooterBall.id,
        x: shooterBall.x,
        y: shooterBall.y,
        speed: plungerResult.launchSpeed
      });
    }

    // Decay visual hit flashes & sensor cooldowns
    for (const w of this.geometry.walls) {
      if (w.hitFlash > 0) w.hitFlash = Math.max(0, w.hitFlash - clampedDt * 5);
    }
    for (const c of this.geometry.circles) {
      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - clampedDt * 5);
    }
    for (const [k, v] of this.sensorCooldowns.entries()) {
      if (v <= clampedDt) {
        this.sensorCooldowns.delete(k);
      } else {
        this.sensorCooldowns.set(k, v - clampedDt);
      }
    }

    // Fixed 240Hz sub-stepping
    this.accumulator += clampedDt;
    let substeps = 0;
    while (this.accumulator >= FIXED_PHYSICS_DT && substeps < 12) {
      this.stepSubstep(FIXED_PHYSICS_DT, input, events);
      this.accumulator -= FIXED_PHYSICS_DT;
      substeps++;
    }

    // Ball-Search Unstuck Safety Watchdog (Williams WPC authentic safeguard!)
    // Guarantees a ball can NEVER remain wedged anywhere on the playfield!
    for (const ball of this.balls) {
      if (!ball.active || ball.inShooterLane || ball.capturedBy || ball.rampId) {
        this.ballStuckTimers.delete(ball.id);
        continue;
      }
      // Allow intentional cradling when a flipper is actively held up near the flippers
      const nearHeldFlipper =
        ball.y > 1180 && (input.leftFlipper || input.rightFlipper);
      if (nearHeldFlipper) {
        this.ballStuckTimers.delete(ball.id);
        continue;
      }

      const rec = this.ballStuckTimers.get(ball.id);
      if (!rec) {
        this.ballStuckTimers.set(ball.id, { x: ball.x, y: ball.y, elapsed: 0 });
      } else {
        const moved = Math.hypot(ball.x - rec.x, ball.y - rec.y);
        if (moved > 9) {
          rec.x = ball.x;
          rec.y = ball.y;
          rec.elapsed = 0;
        } else {
          rec.elapsed += clampedDt;
          if (rec.elapsed >= 1.6) {
            // Kick ball cleanly free toward center-down playfield!
            const toCenterX = ball.x < 315 ? 1 : -1;
            ball.vx = toCenterX * (260 + Math.random() * 140);
            ball.vy = 280;
            ball.y += 6;
            rec.elapsed = 0;
            rec.x = ball.x;
            rec.y = ball.y;
          }
        }
      }
    }

    // Record crisp short motion trails per ball
    for (const ball of this.balls) {
      if (!ball.active) continue;
      ball.trail.unshift({ x: ball.x, y: ball.y });
      if (ball.trail.length > 5) ball.trail.pop();
    }

    // Remove drained balls after emitting events
    this.balls = this.balls.filter((b) => b.active);

    return events;
  }

  private stepSubstep(dt: number, input: FrameInput, events: PhysicsEvent[]): void {
    // 1. Step flippers (disabled when tilted)
    for (const flipper of this.geometry.flippers) {
      const want =
        !this.tilt.tilted &&
        (flipper.id === 'left' ? input.leftFlipper : input.rightFlipper);
      const outcome = stepFlipper(flipper, want, dt);
      if (outcome.startedUp) {
        events.push({
          type: 'flipper_up',
          id: flipper.id,
          ballId: 0,
          x: flipper.pivotX,
          y: flipper.pivotY
        });
      } else if (outcome.startedDown) {
        events.push({
          type: 'flipper_down',
          id: flipper.id,
          ballId: 0,
          x: flipper.pivotX,
          y: flipper.pivotY
        });
      }
    }

    // 2. Integrate each ball
    for (const ball of this.balls) {
      if (!ball.active) continue;
      if (ball.capturedBy) continue;

      if (ball.rampId) {
        this.stepBallOnRamp(ball, dt, events);
        continue;
      }

      // Apply gravity + subtle "living ball" Magnus/English curl
      ball.vy += this.gravity * dt;
      ball.vx += ball.omega * 0.85 * dt;
      ball.vx *= ROLLING_DRAG;
      ball.vy *= ROLLING_DRAG;
      ball.omega *= 0.9985;

      // Clamp max velocity
      const spd = Math.hypot(ball.vx, ball.vy);
      if (spd > MAX_BALL_SPEED) {
        const scale = MAX_BALL_SPEED / spd;
        ball.vx *= scale;
        ball.vy *= scale;
      }

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      // Track whether ball is still in shooter lane (strictly layer 0 below shooter_divider top)
      ball.inShooterLane =
        ball.layer === 0 &&
        ball.x >= this.geometry.shooterLaneXMin + 2 &&
        ball.y > 292;

      // Keep resting ball above plunger tip
      if (ball.inShooterLane) {
        const plungerRestY = this.geometry.shooterSpawn.y + this.plunger.charge * 58;
        if (ball.y > plungerRestY) {
          ball.y = plungerRestY;
          if (ball.vy > 0) ball.vy = 0;
          ball.vx *= 0.78;
        }
      }

      // Layer 0 collisions (playfield walls, circles, flippers)
      if (ball.layer === 0) {
        for (const wall of this.geometry.walls) {
          if (!wall.enabled) continue;
          this.resolveBallWall(ball, wall, events);
        }
        for (const circle of this.geometry.circles) {
          if (!circle.enabled) continue;
          this.resolveBallCircle(ball, circle, events);
        }
        for (const flipper of this.geometry.flippers) {
          resolveBallFlipperCollision(ball, flipper);
        }
      }

      // Hard outer playfield safety box (guarantees zero escape)
      if (ball.x < 24 + ball.radius) {
        ball.x = 24 + ball.radius;
        if (ball.vx < 0) ball.vx = -ball.vx * 0.5;
      } else if (ball.x > this.geometry.width - 14 - ball.radius) {
        ball.x = this.geometry.width - 14 - ball.radius;
        if (ball.vx > 0) ball.vx = -ball.vx * 0.5;
      }
      if (ball.y < 22 + ball.radius) {
        ball.y = 22 + ball.radius;
        if (ball.vy < 0) ball.vy = -ball.vy * 0.5;
      }

      // Sensors (rollovers, orbits, saucers, ramp entries)
      this.checkSensors(ball, events);

      // Drain check
      if (!ball.inShooterLane && ball.y > this.geometry.drainY) {
        ball.active = false;
        this.ballStuckTimers.delete(ball.id);
        events.push({
          type: 'drain',
          id: 'drain',
          ballId: ball.id,
          x: ball.x,
          y: ball.y
        });
      }
    }

    // 3. Ball-to-ball elastic collisions (Multiball)
    for (let i = 0; i < this.balls.length; i++) {
      const a = this.balls[i];
      if (!a.active || a.capturedBy || a.rampId) continue;
      for (let j = i + 1; j < this.balls.length; j++) {
        const b = this.balls[j];
        if (!b.active || b.capturedBy || b.rampId || a.layer !== b.layer) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5 + 0.08;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const relVn = rvx * nx + rvy * ny;
          if (relVn < 0) {
            const impulse = -(1 + 0.88) * relVn * 0.5;
            a.vx -= nx * impulse;
            a.vy -= ny * impulse;
            b.vx += nx * impulse;
            b.vy += ny * impulse;
          }
        }
      }
    }
  }

  private resolveBallWall(ball: Ball, wall: SegmentWall, events: PhysicsEvent[]): void {
    const cp = closestPointOnSegment(ball.x, ball.y, wall.x1, wall.y1, wall.x2, wall.y2);
    if (cp.dist >= ball.radius) return;

    let nx: number;
    let ny: number;
    if (cp.dist > 1e-5) {
      nx = (ball.x - cp.px) / cp.dist;
      ny = (ball.y - cp.py) / cp.dist;
    } else {
      const dx = wall.x2 - wall.x1;
      const dy = wall.y2 - wall.y1;
      const len = Math.max(1e-5, Math.hypot(dx, dy));
      nx = -dy / len;
      ny = dx / len;
    }

    // One-way gate: allow ball through if moving with the permitted normal; otherwise push back along it!
    if (wall.oneWayNormal) {
      const flow = ball.vx * wall.oneWayNormal.x + ball.vy * wall.oneWayNormal.y;
      if (flow > 0) {
        return;
      }
      nx = wall.oneWayNormal.x;
      ny = wall.oneWayNormal.y;
    }

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn >= 0) return;

    const overlap = ball.radius - cp.dist + 0.1;
    ball.x += nx * overlap;
    ball.y += ny * overlap;

    const restitution = this.tilt.tilted && wall.kind === 'slingshot' ? 0.5 : wall.restitution;
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;

    const tx = -ny;
    const ty = nx;
    const vt = ball.vx * tx + ball.vy * ty;
    ball.omega = clamp(ball.omega + vt * 0.005, -24, 24);

    // Active kick (slingshots) when not tilted
    const impactSpeed = -vn;
    if (!this.tilt.tilted && wall.kickSpeed && wall.kind === 'slingshot' && impactSpeed > 65) {
      ball.vx += nx * wall.kickSpeed;
      ball.vy += ny * wall.kickSpeed;
      wall.hitFlash = 1;
      events.push({
        type: 'slingshot',
        id: wall.id,
        ballId: ball.id,
        x: cp.px,
        y: cp.py,
        speed: impactSpeed
      });
      return;
    }

    if (
      !this.tilt.tilted &&
      (wall.kind === 'target' || wall.kind === 'drawbridge' || wall.kind === 'castle_gate') &&
      impactSpeed > 55
    ) {
      wall.hitFlash = 1;
      const cooldownKey = `wall:${wall.id}:${ball.id}`;
      if (!this.sensorCooldowns.has(cooldownKey)) {
        this.sensorCooldowns.set(cooldownKey, 0.16);
        events.push({
          type: wall.kind,
          id: wall.id,
          ballId: ball.id,
          x: cp.px,
          y: cp.py,
          speed: impactSpeed
        });
      }
    } else if (wall.kind === 'rubber' && impactSpeed > 90) {
      wall.hitFlash = 0.6;
    }
  }

  private resolveBallCircle(ball: Ball, circle: CircleCollider, events: PhysicsEvent[]): void {
    const dx = ball.x - circle.x;
    const dy = ball.y - circle.y;
    const minDist = ball.radius + circle.radius;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist) return;

    const dist = Math.max(1e-4, Math.sqrt(distSq));
    const nx = dx / dist;
    const ny = dy / dist;

    ball.x = circle.x + nx * (minDist + 0.12);
    ball.y = circle.y + ny * (minDist + 0.12);

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= (1 + circle.restitution) * vn * nx;
      ball.vy -= (1 + circle.restitution) * vn * ny;
    }

    if (!this.tilt.tilted && circle.kickSpeed > 0 && (circle.kind === 'bumper' || circle.kind === 'troll')) {
      const kick = circle.kickSpeed;
      ball.vx = nx * kick + (Math.random() - 0.5) * 85;
      ball.vy = ny * kick + (Math.random() - 0.5) * 85;
      circle.hitFlash = 1;
      const cooldownKey = `circle:${circle.id}:${ball.id}`;
      if (!this.sensorCooldowns.has(cooldownKey)) {
        this.sensorCooldowns.set(cooldownKey, 0.09);
        events.push({
          type: circle.kind === 'troll' ? 'troll' : 'bumper',
          id: circle.id,
          ballId: ball.id,
          x: circle.x,
          y: circle.y,
          speed: -vn
        });
      }
    }
  }

  private checkSensors(ball: Ball, events: PhysicsEvent[]): void {
    for (const sensor of this.geometry.sensors) {
      if (sensor.layer !== undefined && sensor.layer !== ball.layer) continue;
      const dx = ball.x - sensor.x;
      const dy = ball.y - sensor.y;
      if (dx * dx + dy * dy > sensor.radius * sensor.radius) continue;

      const key = `sensor:${sensor.id}:${ball.id}`;
      if (this.sensorCooldowns.has(key)) continue;

      if (sensor.kind === 'ramp_entry') {
        const ramp = this.geometry.ramps.find((r) => r.entrySensorId === sensor.id);
        if (!ramp) continue;
        const upwardSpeed = -ball.vy;
        if (sensor.minUpwardVy !== undefined && ball.vy > sensor.minUpwardVy) {
          continue;
        }
        if (upwardSpeed < ramp.minEntrySpeed * 0.55) {
          continue;
        }
        this.sensorCooldowns.set(key, 0.65);
        ball.layer = 1;
        ball.rampId = ramp.id;
        ball.rampProgress = 4;
        ball.rampSpeed = Math.max(upwardSpeed, ramp.minEntrySpeed * 0.8);
        ball.rampDivertToTower = false;
        events.push({
          type: 'ramp_enter',
          id: ramp.id,
          ballId: ball.id,
          x: sensor.x,
          y: sensor.y,
          speed: upwardSpeed
        });
        return;
      }

      if (sensor.kind === 'saucer') {
        if (this.tilt.tilted) continue;
        this.sensorCooldowns.set(key, Math.max(0.85, sensor.cooldown));
        ball.capturedBy = sensor.id;
        ball.x = sensor.x;
        ball.y = sensor.y;
        ball.vx = 0;
        ball.vy = 0;
        events.push({
          type: 'saucer',
          id: sensor.id,
          ballId: ball.id,
          x: sensor.x,
          y: sensor.y
        });
        return;
      }

      if (!this.tilt.tilted) {
        this.sensorCooldowns.set(key, Math.max(0.28, sensor.cooldown));
        events.push({
          type: sensor.kind === 'orbit' ? 'orbit' : 'rollover',
          id: sensor.id,
          ballId: ball.id,
          x: sensor.x,
          y: sensor.y,
          speed: Math.hypot(ball.vx, ball.vy)
        });
      }
    }
  }

  private stepBallOnRamp(ball: Ball, dt: number, events: PhysicsEvent[]): void {
    const ramp: RampPath | undefined = this.geometry.ramps.find((r) => r.id === ball.rampId);
    const metricPair = ball.rampId ? this.rampMetrics.get(ball.rampId) : undefined;
    if (!ramp || !metricPair) {
      ball.rampId = null;
      ball.layer = 0;
      return;
    }

    const useTower = ball.rampDivertToTower && !!ramp.towerPoints && !!metricPair.tower;
    const pts = useTower ? ramp.towerPoints! : ramp.points;
    const metrics = useTower ? metricPair.tower! : metricPair.normal;

    const currentSample = samplePolyline(pts, metrics, ball.rampProgress);
    const pastApex = currentSample.segmentIndex >= ramp.apexIndex;

    if (!pastApex) {
      const slopeGravity = this.gravity * 0.44;
      ball.rampSpeed -= slopeGravity * dt;
      if (ball.rampSpeed < -20) {
        ball.rampProgress += ball.rampSpeed * dt;
        if (ball.rampProgress <= 0) {
          ball.rampId = null;
          ball.layer = 0;
          ball.vx = -currentSample.tx * 160;
          ball.vy = 280;
          events.push({
            type: 'ramp_rollback',
            id: ramp.id,
            ballId: ball.id,
            x: ball.x,
            y: ball.y
          });
          return;
        }
      } else {
        ball.rampProgress += ball.rampSpeed * dt;
      }
    } else {
      const targetWireSpeed = 590;
      ball.rampSpeed += (targetWireSpeed - ball.rampSpeed) * Math.min(1, dt * 6);
      ball.rampProgress += Math.max(380, ball.rampSpeed) * dt;
    }

    const nextSample = samplePolyline(pts, metrics, ball.rampProgress);
    ball.x = nextSample.x;
    ball.y = nextSample.y;
    ball.vx = nextSample.tx * ball.rampSpeed;
    ball.vy = nextSample.ty * ball.rampSpeed;

    if (ball.rampProgress >= metrics.totalLength - 1) {
      ball.rampId = null;
      ball.layer = 0;
      ball.vx = useTower && ramp.towerExitVx !== undefined ? ramp.towerExitVx : ramp.exitVx;
      ball.vy = useTower && ramp.towerExitVy !== undefined ? ramp.towerExitVy : ramp.exitVy;
      events.push({
        type: 'ramp_complete',
        id: ramp.id,
        ballId: ball.id,
        x: ball.x,
        y: ball.y,
        meta: { divertedToTower: useTower }
      });
    }
  }
}
