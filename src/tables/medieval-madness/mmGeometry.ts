import type {
  CircleCollider,
  Flipper,
  RampPath,
  SegmentWall,
  SensorZone,
  TableGeometry,
  Vec2
} from '../../types/physics';

function seg(
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: SegmentWall['kind'] = 'wall',
  restitution = 0.48,
  extra?: Partial<SegmentWall>
): SegmentWall {
  return {
    id,
    x1,
    y1,
    x2,
    y2,
    restitution,
    kind,
    enabled: true,
    hitFlash: 0,
    ...extra
  };
}

function buildTopArch(): SegmentWall[] {
  // Smooth semicircular top dome from (10, 134) through (162, 12) to (314, 134)
  const walls: SegmentWall[] = [];
  const cx = 162;
  const cy = 136;
  const rx = 152;
  const ry = 124;
  const steps = 20;
  let prev: Vec2 | null = null;

  for (let i = 0; i <= steps; i++) {
    const t = Math.PI + (i / steps) * Math.PI; // PI -> 2*PI (top arc)
    const pt = {
      x: cx + Math.cos(t) * rx,
      y: cy + Math.sin(t) * ry
    };
    if (prev) {
      walls.push(seg(`arch_${i}`, prev.x, prev.y, pt.x, pt.y, 'wall', 0.42));
    }
    prev = pt;
  }
  return walls;
}

export function createMedievalMadnessGeometry(): TableGeometry {
  const walls: SegmentWall[] = [
    ...buildTopArch(),

    // Outer left wall & shooter lane walls
    seg('left_wall', 10, 136, 10, 510, 'wall', 0.44),
    seg('right_outer_wall', 314, 136, 314, 570, 'wall', 0.42),
    seg('shooter_divider', 292, 134, 292, 570, 'wall', 0.42),
    seg('shooter_floor', 292, 570, 314, 570, 'wall', 0.25),

    // One-way gate exiting shooter lane into top arch (allows ball going UP-LEFT, blocks return)
    seg('shooter_oneway', 292, 92, 310, 134, 'gate', 0.5, {
      oneWayNormal: { x: -0.9, y: -0.44 }
    }),

    // Bottom aprons funneling drains toward center drain (x=149, y=576)
    seg('apron_left_outer', 10, 500, 118, 566, 'wall', 0.35),
    seg('apron_right_outer', 292, 500, 180, 566, 'wall', 0.35),

    // F-I-R-E lane dividers & inlane flipper feeds
    seg('lane_div_left', 29, 412, 29, 480, 'wall', 0.48),
    seg('inlane_feed_left', 29, 480, 92, 518, 'wall', 0.36),
    seg('lane_div_right', 269, 412, 269, 480, 'wall', 0.48),
    seg('inlane_feed_right', 269, 480, 206, 518, 'wall', 0.36),

    // Left Slingshot (active inner face kicks up-right!)
    seg('sling_left_active', 50, 424, 78, 478, 'slingshot', 0.85, { kickSpeed: 215 }),
    seg('sling_left_bottom', 78, 478, 47, 468, 'rubber', 0.65),
    seg('sling_left_back', 47, 468, 50, 424, 'rubber', 0.65),

    // Right Slingshot (active inner face kicks up-left!)
    seg('sling_right_active', 248, 424, 220, 478, 'slingshot', 0.85, { kickSpeed: 215 }),
    seg('sling_right_bottom', 220, 478, 251, 468, 'rubber', 0.65),
    seg('sling_right_back', 251, 468, 248, 424, 'rubber', 0.65),

    // Catapult lane dividers (far left)
    seg('catapult_outer_guard', 10, 290, 24, 286, 'wall', 0.45),
    seg('catapult_inner_div', 46, 304, 48, 356, 'rubber', 0.68),

    // Left Orbit / Peasant Ramp guide walls
    seg('left_orbit_guide_outer', 34, 152, 40, 232, 'wall', 0.45),
    seg('left_ramp_div', 68, 178, 70, 242, 'wall', 0.46),
    seg('lock_left_wall', 97, 154, 98, 212, 'wall', 0.46),

    // Castle Side Walls & Flanking Structure
    seg('castle_left_wall', 124, 108, 126, 166, 'wall', 0.5),
    seg('castle_right_wall', 176, 108, 174, 166, 'wall', 0.5),
    seg('castle_back_wall', 124, 108, 176, 108, 'wall', 0.42),

    // Castle Interactive Drawbridge & Portcullis Gate (toggled by mmRuleset)
    seg('castle_drawbridge', 128, 166, 172, 166, 'drawbridge', 0.62),
    seg('castle_gate', 128, 152, 172, 152, 'castle_gate', 0.68),

    // Flanking Troll Standup Targets (next to Castle entrance)
    seg('troll_target_left', 114, 178, 125, 192, 'target', 0.72),
    seg('troll_target_right', 186, 178, 175, 192, 'target', 0.72),

    // Right Orbit / Damsel Ramp / Merlin dividers
    seg('merlin_right_wall', 216, 190, 218, 236, 'wall', 0.46),
    seg('damsel_right_div', 246, 196, 250, 252, 'wall', 0.46),
    seg('right_orbit_wall', 278, 168, 286, 260, 'wall', 0.46),

    // Merlin's 3 Yellow Star Standup Targets (lower-right bank)
    seg('merlin_star_0', 262, 288, 267, 306, 'target', 0.72),
    seg('merlin_star_1', 268, 312, 273, 330, 'target', 0.72),
    seg('merlin_star_2', 274, 336, 279, 354, 'target', 0.72),

    // Top Rollover Lane Fin Dividers (3 lanes above Jet Bumpers)
    seg('top_fin_0', 186, 42, 186, 74, 'wall', 0.45),
    seg('top_fin_1', 205, 42, 205, 74, 'wall', 0.45),
    seg('top_fin_2', 223, 42, 223, 74, 'wall', 0.45),
    seg('top_fin_3', 242, 42, 242, 74, 'wall', 0.45)
  ];

  const circles: CircleCollider[] = [
    // 3 Jet Bumpers (Pop Bumpers in Upper-Right Castle Courtyard)
    {
      id: 'jet_bumper_0',
      x: 214,
      y: 108,
      radius: 13,
      restitution: 0.9,
      kind: 'bumper',
      kickSpeed: 265,
      enabled: true,
      hitFlash: 0
    },
    {
      id: 'jet_bumper_1',
      x: 252,
      y: 120,
      radius: 13,
      restitution: 0.9,
      kind: 'bumper',
      kickSpeed: 265,
      enabled: true,
      hitFlash: 0
    },
    {
      id: 'jet_bumper_2',
      x: 224,
      y: 152,
      radius: 13,
      restitution: 0.9,
      kind: 'bumper',
      kickSpeed: 265,
      enabled: true,
      hitFlash: 0
    },

    // Two Physical Pop-Up Trolls (disabled until raised by Trolls! / Madness / BFK!)
    {
      id: 'troll_left',
      x: 114,
      y: 242,
      radius: 11,
      restitution: 0.85,
      kind: 'troll',
      kickSpeed: 220,
      enabled: false,
      hitFlash: 0
    },
    {
      id: 'troll_right',
      x: 186,
      y: 242,
      radius: 11,
      restitution: 0.85,
      kind: 'troll',
      kickSpeed: 220,
      enabled: false,
      hitFlash: 0
    },

    // Rubber bumper posts framing slingshots, inlanes, and ramps
    { id: 'post_l_inlane', x: 29, y: 410, radius: 4, restitution: 0.74, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_r_inlane', x: 269, y: 410, radius: 4, restitution: 0.74, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_l_sling', x: 50, y: 424, radius: 4.5, restitution: 0.76, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_r_sling', x: 248, y: 424, radius: 4.5, restitution: 0.76, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_catapult', x: 46, y: 356, radius: 4.5, restitution: 0.75, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_peasant_l', x: 69, y: 242, radius: 4.5, restitution: 0.72, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_lock_l', x: 98, y: 212, radius: 4.5, restitution: 0.72, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_damsel_l', x: 218, y: 236, radius: 4.5, restitution: 0.72, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_damsel_r', x: 250, y: 252, radius: 4.5, restitution: 0.72, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 }
  ];

  const sensors: SensorZone[] = [
    // Top 3 Rollover Lanes
    { id: 'top_lane_0', x: 196, y: 58, radius: 8, kind: 'rollover', layer: 0, cooldown: 0.4 },
    { id: 'top_lane_1', x: 214, y: 58, radius: 8, kind: 'rollover', layer: 0, cooldown: 0.4 },
    { id: 'top_lane_2', x: 232, y: 58, radius: 8, kind: 'rollover', layer: 0, cooldown: 0.4 },

    // F-I-R-E Inlanes & Outlanes
    { id: 'lane_F', x: 20, y: 452, radius: 8, kind: 'rollover', layer: 0, cooldown: 0.45 },
    { id: 'lane_I', x: 39, y: 452, radius: 8, kind: 'rollover', layer: 0, cooldown: 0.45 },
    { id: 'lane_R', x: 259, y: 452, radius: 8, kind: 'rollover', layer: 0, cooldown: 0.45 },
    { id: 'lane_E', x: 278, y: 452, radius: 8, kind: 'rollover', layer: 0, cooldown: 0.45 },

    // Left & Right Joust Orbits
    { id: 'orbit_left', x: 52, y: 222, radius: 11, kind: 'orbit', layer: 0, cooldown: 0.9 },
    { id: 'orbit_right', x: 266, y: 228, radius: 11, kind: 'orbit', layer: 0, cooldown: 0.9 },

    // Ramp Entries (elevate ball to layer 1!)
    {
      id: 'ramp_peasant_entry',
      x: 84,
      y: 222,
      radius: 12,
      kind: 'ramp_entry',
      minUpwardVy: -155,
      layer: 0,
      cooldown: 0.7
    },
    {
      id: 'ramp_damsel_entry',
      x: 232,
      y: 238,
      radius: 12,
      kind: 'ramp_entry',
      minUpwardVy: -155,
      layer: 0,
      cooldown: 0.7
    },

    // Saucers & Virtual Locks
    { id: 'catapult_saucer', x: 28, y: 314, radius: 11, kind: 'saucer', layer: 0, cooldown: 1.0 },
    { id: 'castle_lock_saucer', x: 111, y: 158, radius: 10, kind: 'saucer', layer: 0, cooldown: 1.0 },
    { id: 'castle_interior_scoop', x: 150, y: 132, radius: 11, kind: 'saucer', layer: 0, cooldown: 1.4 },
    { id: 'merlin_saucer', x: 204, y: 212, radius: 10, kind: 'saucer', layer: 0, cooldown: 1.2 }
  ];

  const flippers: Flipper[] = [
    {
      id: 'left',
      pivotX: 94,
      pivotY: 520,
      length: 42,
      baseRadius: 5.2,
      tipRadius: 3.0,
      restAngle: (27 * Math.PI) / 180,
      activeAngle: (-28 * Math.PI) / 180,
      angle: (27 * Math.PI) / 180,
      angularVel: 0,
      pressed: false
    },
    {
      id: 'right',
      pivotX: 204,
      pivotY: 520,
      length: 42,
      baseRadius: 5.2,
      tipRadius: 3.0,
      restAngle: ((180 - 27) * Math.PI) / 180,
      activeAngle: ((180 + 28) * Math.PI) / 180,
      angle: ((180 - 27) * Math.PI) / 180,
      angularVel: 0,
      pressed: false
    }
  ];

  const ramps: RampPath[] = [
    {
      id: 'peasant_ramp',
      entrySensorId: 'ramp_peasant_entry',
      minEntrySpeed: 185,
      apexIndex: 2,
      points: [
        { x: 84, y: 222 },
        { x: 64, y: 144 },
        { x: 34, y: 84 },
        { x: 20, y: 138 },
        { x: 20, y: 256 },
        { x: 30, y: 368 },
        { x: 39, y: 418 }
      ],
      exitVx: 0,
      exitVy: 135
    },
    {
      id: 'damsel_ramp',
      entrySensorId: 'ramp_damsel_entry',
      minEntrySpeed: 185,
      apexIndex: 2,
      points: [
        { x: 232, y: 238 },
        { x: 258, y: 158 },
        { x: 274, y: 92 },
        { x: 282, y: 190 },
        { x: 278, y: 312 },
        { x: 259, y: 418 }
      ],
      towerPoints: [
        { x: 232, y: 238 },
        { x: 258, y: 158 },
        { x: 278, y: 66 },
        { x: 256, y: 46 },
        { x: 228, y: 74 }
      ],
      exitVx: 0,
      exitVy: 135,
      towerExitVx: -35,
      towerExitVy: 95
    },
    {
      id: 'catapult_habitrail',
      entrySensorId: '__manual_catapult__',
      minEntrySpeed: 140,
      apexIndex: 0,
      points: [
        { x: 28, y: 314 },
        { x: 18, y: 356 },
        { x: 28, y: 396 },
        { x: 39, y: 422 }
      ],
      exitVx: 0,
      exitVy: 125
    }
  ];

  return {
    width: 320,
    height: 576,
    ballRadius: 5.5,
    shooterSpawn: { x: 303, y: 540 },
    shooterLaneXMin: 292,
    drainY: 582,
    walls,
    circles,
    sensors,
    flippers,
    ramps
  };
}
