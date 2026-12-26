import type { Ball, Flipper } from '../../types/physics';
import { clamp, closestPointOnSegment } from './GeometryMath';

const FLIPPER_UP_SPEED = 29; // rad/s
const FLIPPER_DOWN_SPEED = 17; // rad/s

export interface FlipperStepOutcome {
  startedUp: boolean;
  startedDown: boolean;
}

export function stepFlipper(
  flipper: Flipper,
  wantPressed: boolean,
  dt: number
): FlipperStepOutcome {
  const prevPressed = flipper.pressed;
  flipper.pressed = wantPressed;

  const target = wantPressed ? flipper.activeAngle : flipper.restAngle;
  const diff = target - flipper.angle;
  const maxRate = wantPressed ? FLIPPER_UP_SPEED : FLIPPER_DOWN_SPEED;
  const maxDelta = maxRate * dt;

  if (Math.abs(diff) <= maxDelta) {
    flipper.angularVel = diff / dt;
    flipper.angle = target;
  } else {
    const dir = Math.sign(diff);
    flipper.angularVel = dir * maxRate;
    flipper.angle += dir * maxDelta;
  }

  return {
    startedUp: !prevPressed && wantPressed,
    startedDown: prevPressed && !wantPressed
  };
}

export function getFlipperTip(flipper: Flipper): { x: number; y: number } {
  return {
    x: flipper.pivotX + Math.cos(flipper.angle) * flipper.length,
    y: flipper.pivotY + Math.sin(flipper.angle) * flipper.length
  };
}

export function resolveBallFlipperCollision(ball: Ball, flipper: Flipper): boolean {
  const tip = getFlipperTip(flipper);
  const cp = closestPointOnSegment(
    ball.x,
    ball.y,
    flipper.pivotX,
    flipper.pivotY,
    tip.x,
    tip.y
  );

  const radiusAtT = flipper.baseRadius * (1 - cp.t) + flipper.tipRadius * cp.t;
  const minDist = ball.radius + radiusAtT;

  if (cp.dist >= minDist) {
    return false;
  }

  let nx: number;
  let ny: number;
  if (cp.dist > 1e-5) {
    nx = (ball.x - cp.px) / cp.dist;
    ny = (ball.y - cp.py) / cp.dist;
  } else {
    // Fallback outward upward normal
    const fx = Math.cos(flipper.angle);
    const fy = Math.sin(flipper.angle);
    nx = fy;
    ny = -fx;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
  }

  // Push ball completely clear of capsule
  const overlap = minDist - cp.dist + 0.08;
  ball.x += nx * overlap;
  ball.y += ny * overlap;

  // Surface velocity at contact point due to angular sweep
  const rx = cp.px - flipper.pivotX;
  const ry = cp.py - flipper.pivotY;
  const surfVx = -flipper.angularVel * ry;
  const surfVy = flipper.angularVel * rx;

  const relVx = ball.vx - surfVx;
  const relVy = ball.vy - surfVy;
  const relVn = relVx * nx + relVy * ny;

  if (relVn < 0) {
    const isSwingingUp =
      flipper.pressed && Math.abs(flipper.angularVel) > 1.5;

    // Low restitution when stationary so players can cradle & trap the ball cleanly
    const restitution = isSwingingUp ? 0.56 : 0.2;
    const j = -(1 + restitution) * relVn;
    ball.vx += nx * j;
    ball.vy += ny * j;

    // Extra crisp arcade punch near mid-to-tip on active upward swing (Pinball Fantasies feel)
    if (isSwingingUp && ny < -0.15) {
      const leverage = 0.48 + cp.t * 0.78;
      const boost = 250 * leverage;
      ball.vx += nx * boost;
      ball.vy += ny * boost;
    }

    // Tangential friction + "living ball" English spin
    const tx = -ny;
    const ty = nx;
    const relVt = relVx * tx + relVy * ty;
    ball.vx -= tx * relVt * 0.14;
    ball.vy -= ty * relVt * 0.14;
    ball.omega = clamp(ball.omega + relVt * 0.025, -26, 26);
  }

  return true;
}
