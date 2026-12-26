export interface Vec2 {
  x: number;
  y: number;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  omega: number; // spin ("living ball" English)
  radius: number;
  layer: 0 | 1; // 0 = main playfield, 1 = elevated ramps / wireforms
  active: boolean;
  inShooterLane: boolean;
  capturedBy: string | null;
  captureTimer: number;
  rampId: string | null;
  rampProgress: number; // distance along polyline in px
  rampSpeed: number;
  rampDivertToTower: boolean;
  trail: Vec2[];
}

export interface SegmentWall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  restitution: number;
  kind: 'wall' | 'rubber' | 'slingshot' | 'target' | 'gate' | 'drawbridge' | 'castle_gate';
  kickSpeed?: number; // slingshot / target active impulse along outward normal
  oneWayNormal?: Vec2; // if set, only blocks ball moving against this normal
  enabled: boolean;
  hitFlash: number;
  tag?: string;
}

export interface CircleCollider {
  id: string;
  x: number;
  y: number;
  radius: number;
  restitution: number;
  kind: 'post' | 'bumper' | 'troll';
  kickSpeed: number;
  enabled: boolean;
  hitFlash: number;
  tag?: string;
}

export interface SensorZone {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: 'rollover' | 'saucer' | 'orbit' | 'ramp_entry' | 'drain';
  minUpwardVy?: number; // for ramp_entry: ball.vy must be <= minUpwardVy
  layer?: 0 | 1;
  cooldown: number;
  tag?: string;
}

export interface Flipper {
  id: 'left' | 'right';
  pivotX: number;
  pivotY: number;
  length: number;
  baseRadius: number;
  tipRadius: number;
  restAngle: number;   // radians
  activeAngle: number; // radians
  angle: number;
  angularVel: number;
  pressed: boolean;
}

export interface RampPath {
  id: string;
  entrySensorId: string;
  minEntrySpeed: number;
  points: Vec2[];
  towerPoints?: Vec2[]; // optional diverted path (e.g., Damsel Tower)
  exitVx: number;
  exitVy: number;
  towerExitVx?: number;
  towerExitVy?: number;
  apexIndex: number; // point index after which ball commits to wireform return
}

export interface TableGeometry {
  width: number;
  height: number;
  ballRadius: number;
  shooterSpawn: Vec2;
  shooterLaneXMin: number;
  drainY: number;
  walls: SegmentWall[];
  circles: CircleCollider[];
  sensors: SensorZone[];
  flippers: Flipper[];
  ramps: RampPath[];
}

export type PhysicsEventType =
  | 'wall'
  | 'rubber'
  | 'slingshot'
  | 'bumper'
  | 'target'
  | 'drawbridge'
  | 'castle_gate'
  | 'troll'
  | 'rollover'
  | 'saucer'
  | 'orbit'
  | 'ramp_enter'
  | 'ramp_complete'
  | 'ramp_rollback'
  | 'plunger_launch'
  | 'flipper_up'
  | 'flipper_down'
  | 'nudge'
  | 'tilt_warning'
  | 'tilt'
  | 'drain';

export interface PhysicsEvent {
  type: PhysicsEventType;
  id: string;
  ballId: number;
  x: number;
  y: number;
  speed?: number;
  meta?: Record<string, unknown>;
}
