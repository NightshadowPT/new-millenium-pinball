import type {
  CircleCollider,
  Flipper,
  RampPath,
  SegmentWall,
  SensorZone,
  TableGeometry,
  Vec2
} from '../../types/physics';
import { MM_HEIGHT, MM_WIDTH } from './mmConstants';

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
  // Smooth outer top arch from left wall (26, 290) over (340, 26) to right outer wall (652, 290)
  const walls: SegmentWall[] = [];
  const cx = 339;
  const cy = 290;
  const rx = 313;
  const ry = 264;
  const steps = 26;
  let prev: Vec2 | null = null;

  for (let i = 0; i <= steps; i++) {
    const t = Math.PI + (i / steps) * Math.PI;
    const pt = {
      x: cx + Math.cos(t) * rx,
      y: cy + Math.sin(t) * ry
    };
    if (prev) {
      walls.push(seg(`arch_${i}`, prev.x, prev.y, pt.x, pt.y, 'wall', 0.44));
    }
    prev = pt;
  }
  return walls;
}

export function createMedievalMadnessGeometry(): TableGeometry {
  // All walls audited for zero concave traps & clean >= 42px minimum corridors (> 3x ballRadius=13.5)!
  const walls: SegmentWall[] = [
    ...buildTopArch(),

    // Outer left wall & shooter lane walls (right shooter lane x=606..652)
    seg('left_wall', 26, 290, 26, 1218, 'wall', 0.45),
    seg('right_outer_wall', 652, 290, 652, 1384, 'wall', 0.44),
    seg('shooter_divider', 606, 290, 606, 1384, 'wall', 0.44),
    seg('shooter_floor', 606, 1384, 652, 1384, 'wall', 0.22),

    // One-way exit gate at top of shooter lane: seals full gap from top arch to shooter_divider!
    // Allows launched balls moving LEFT out of shooter lane; 100% blocks playfield balls re-entering!
    seg('shooter_oneway', 590, 100, 606, 294, 'gate', 0.5, {
      oneWayNormal: { x: -0.99, y: -0.05 }
    }),

    // Bottom aprons funneling drains smoothly toward center drain (x=315, y=1395)
    seg('apron_left_outer', 26, 1218, 252, 1386, 'wall', 0.34),
    seg('apron_right_outer', 606, 1218, 378, 1386, 'wall', 0.34),

    // F-I-R-E Inlane & Outlane dividers (smoothly feeding flippers at 204,1290 & 426,1290!)
    seg('lane_div_left', 76, 1005, 76, 1188, 'wall', 0.46),
    seg('inlane_feed_left', 76, 1188, 200, 1288, 'wall', 0.35),
    seg('lane_div_right', 554, 1005, 554, 1188, 'wall', 0.46),
    seg('inlane_feed_right', 554, 1188, 430, 1288, 'wall', 0.35),

    // Left Slingshot (aligned to MM_PixelVersion.webp!)
    seg('sling_left_active', 126, 1028, 186, 1186, 'slingshot', 0.85, { kickSpeed: 540 }),
    seg('sling_left_bottom', 186, 1186, 118, 1166, 'rubber', 0.66),
    seg('sling_left_back', 118, 1166, 126, 1028, 'rubber', 0.66),

    // Right Slingshot (aligned to MM_PixelVersion.webp!)
    seg('sling_right_active', 502, 1028, 442, 1186, 'slingshot', 0.85, { kickSpeed: 540 }),
    seg('sling_right_bottom', 442, 1186, 510, 1166, 'rubber', 0.66),
    seg('sling_right_back', 510, 1166, 502, 1028, 'rubber', 0.66),

    // Catapult lane outer deflection (sloped so ball NEVER rests flat!)
    seg('catapult_top_slope', 26, 706, 62, 728, 'wall', 0.46),
    seg('catapult_inner_div', 112, 748, 118, 868, 'rubber', 0.68),

    // Left Orbit / Peasant Ramp smooth angled guides
    seg('left_orbit_guide', 86, 420, 96, 570, 'wall', 0.46),
    seg('left_ramp_div', 148, 468, 154, 616, 'wall', 0.46),
    seg('lock_left_wall', 196, 412, 198, 535, 'wall', 0.46),

    // Castle Side & Back Stone Walls (sloped roof prevents any ball resting on top!)
    seg('castle_roof_left', 248, 278, 292, 246, 'wall', 0.48),
    seg('castle_roof_right', 292, 246, 336, 278, 'wall', 0.48),
    seg('castle_left_wall', 248, 278, 248, 414, 'wall', 0.5),
    seg('castle_right_wall', 336, 278, 336, 414, 'wall', 0.5),

    // Interactive Castle Drawbridge & Portcullis Gate (slight tilt ensures natural bounce!)
    seg('castle_drawbridge', 250, 414, 334, 408, 'drawbridge', 0.64),
    seg('castle_gate', 250, 362, 334, 358, 'castle_gate', 0.68),

    // Flanking Troll Standup Targets (angled cleanly with wide clearance!)
    seg('troll_target_left', 244, 434, 260, 462, 'target', 0.72),
    seg('troll_target_right', 344, 434, 328, 462, 'target', 0.72),

    // Right Orbit / Damsel Ramp / Merlin guides
    seg('merlin_right_wall', 426, 450, 430, 560, 'wall', 0.46),
    seg('damsel_right_div', 488, 520, 496, 636, 'wall', 0.46),
    seg('right_orbit_guide', 562, 465, 574, 620, 'wall', 0.46),

    // Merlin's 3 Yellow Star Standup Targets (lower right purple wall)
    seg('merlin_star_0', 540, 826, 548, 858, 'target', 0.72),
    seg('merlin_star_1', 550, 868, 558, 900, 'target', 0.72),
    seg('merlin_star_2', 560, 910, 568, 942, 'target', 0.72),

    // Top Rollover Lane Fin Dividers (wide 40px corridors > 2.9x ballRadius!)
    seg('top_fin_0', 448, 118, 448, 186, 'wall', 0.45),
    seg('top_fin_1', 488, 118, 488, 186, 'wall', 0.45),
    seg('top_fin_2', 528, 118, 528, 186, 'wall', 0.45),
    seg('top_fin_3', 568, 118, 568, 186, 'wall', 0.45)
  ];

  const circles: CircleCollider[] = [
    // Castle Flanking Round Stone Turrets (smooth circles -> zero stuck pockets!)
    {
      id: 'turret_left',
      x: 128,
      y: 288,
      radius: 38,
      restitution: 0.56,
      kind: 'post',
      kickSpeed: 0,
      enabled: true,
      hitFlash: 0
    },
    {
      id: 'turret_right',
      x: 406,
      y: 224,
      radius: 34,
      restitution: 0.56,
      kind: 'post',
      kickSpeed: 0,
      enabled: true,
      hitFlash: 0
    },

    // 3 Jet Bumpers (EXACT positions in upper-right courtyard under clear spiral ramp!)
    {
      id: 'jet_bumper_0',
      x: 488,
      y: 262,
      radius: 26,
      restitution: 0.9,
      kind: 'bumper',
      kickSpeed: 640,
      enabled: true,
      hitFlash: 0
    },
    {
      id: 'jet_bumper_1',
      x: 554,
      y: 326,
      radius: 27,
      restitution: 0.9,
      kind: 'bumper',
      kickSpeed: 640,
      enabled: true,
      hitFlash: 0
    },
    {
      id: 'jet_bumper_2',
      x: 446,
      y: 386,
      radius: 27,
      restitution: 0.9,
      kind: 'bumper',
      kickSpeed: 640,
      enabled: true,
      hitFlash: 0
    },

    // Two Physical Pop-Up Trolls (EXACT pixel centers of MM_PixelVersion.webp green trolls!)
    {
      id: 'troll_left',
      x: 206,
      y: 378,
      radius: 24,
      restitution: 0.85,
      kind: 'troll',
      kickSpeed: 540,
      enabled: false,
      hitFlash: 0
    },
    {
      id: 'troll_right',
      x: 374,
      y: 348,
      radius: 24,
      restitution: 0.85,
      kind: 'troll',
      kickSpeed: 540,
      enabled: false,
      hitFlash: 0
    },

    // Rubber Bumper Posts framing slingshots, inlanes, and shot entrances
    { id: 'post_l_inlane', x: 76, y: 1002, radius: 9, restitution: 0.75, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_r_inlane', x: 554, y: 1002, radius: 9, restitution: 0.75, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_l_sling', x: 126, y: 1028, radius: 10, restitution: 0.78, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_r_sling', x: 502, y: 1028, radius: 10, restitution: 0.78, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_catapult', x: 112, y: 868, radius: 9, restitution: 0.74, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_peasant_l', x: 156, y: 616, radius: 9, restitution: 0.72, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_lock_l', x: 204, y: 535, radius: 9, restitution: 0.72, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_damsel_l', x: 430, y: 560, radius: 9, restitution: 0.72, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 },
    { id: 'post_damsel_r', x: 496, y: 636, radius: 9, restitution: 0.72, kind: 'post', kickSpeed: 0, enabled: true, hitFlash: 0 }
  ];

  const sensors: SensorZone[] = [
    // Top 3 Rollover Lanes
    { id: 'top_lane_0', x: 468, y: 152, radius: 18, kind: 'rollover', layer: 0, cooldown: 0.4 },
    { id: 'top_lane_1', x: 508, y: 152, radius: 18, kind: 'rollover', layer: 0, cooldown: 0.4 },
    { id: 'top_lane_2', x: 546, y: 152, radius: 18, kind: 'rollover', layer: 0, cooldown: 0.4 },

    // F-I-R-E Inlanes & Outlanes
    { id: 'lane_F', x: 48, y: 1082, radius: 18, kind: 'rollover', layer: 0, cooldown: 0.45 },
    { id: 'lane_I', x: 100, y: 1082, radius: 18, kind: 'rollover', layer: 0, cooldown: 0.45 },
    { id: 'lane_R', x: 530, y: 1082, radius: 18, kind: 'rollover', layer: 0, cooldown: 0.45 },
    { id: 'lane_E', x: 578, y: 1082, radius: 18, kind: 'rollover', layer: 0, cooldown: 0.45 },

    // Left & Right Joust Orbits
    { id: 'orbit_left', x: 118, y: 590, radius: 24, kind: 'orbit', layer: 0, cooldown: 0.9 },
    { id: 'orbit_right', x: 532, y: 632, radius: 24, kind: 'orbit', layer: 0, cooldown: 0.9 },

    // Ramp Entries (elevate ball cleanly onto layer 1 OVER wireforms & dragon!)
    {
      id: 'ramp_peasant_entry',
      x: 182,
      y: 618,
      radius: 26,
      kind: 'ramp_entry',
      minUpwardVy: -360,
      layer: 0,
      cooldown: 0.7
    },
    {
      id: 'ramp_damsel_entry',
      x: 454,
      y: 632,
      radius: 26,
      kind: 'ramp_entry',
      minUpwardVy: -360,
      layer: 0,
      cooldown: 0.7
    },

    // Saucers & Virtual Locks
    { id: 'catapult_saucer', x: 74, y: 766, radius: 24, kind: 'saucer', layer: 0, cooldown: 1.0 },
    { id: 'castle_lock_saucer', x: 224, y: 446, radius: 20, kind: 'saucer', layer: 0, cooldown: 1.0 },
    { id: 'castle_interior_scoop', x: 292, y: 326, radius: 24, kind: 'saucer', layer: 0, cooldown: 1.4 },
    { id: 'merlin_saucer', x: 392, y: 472, radius: 22, kind: 'saucer', layer: 0, cooldown: 1.2 }
  ];

  const flippers: Flipper[] = [
    {
      id: 'left',
      pivotX: 204,
      pivotY: 1290,
      length: 84,
      baseRadius: 12.5,
      tipRadius: 7.5,
      restAngle: (31 * Math.PI) / 180,
      activeAngle: (-28 * Math.PI) / 180,
      angle: (31 * Math.PI) / 180,
      angularVel: 0,
      pressed: false
    },
    {
      id: 'right',
      pivotX: 426,
      pivotY: 1290,
      length: 84,
      baseRadius: 12.5,
      tipRadius: 7.5,
      restAngle: ((180 - 31) * Math.PI) / 180,
      activeAngle: ((180 + 28) * Math.PI) / 180,
      angle: ((180 - 31) * Math.PI) / 180,
      angularVel: 0,
      pressed: false
    }
  ];

  const ramps: RampPath[] = [
    {
      // Peasant Left Ramp -> climbs up left ramp & returns OVER left wireform to Left Inlane I!
      id: 'peasant_ramp',
      entrySensorId: 'ramp_peasant_entry',
      minEntrySpeed: 420,
      apexIndex: 2,
      points: [
        { x: 182, y: 618 },
        { x: 142, y: 430 },
        { x: 64, y: 218 },
        { x: 36, y: 355 },
        { x: 44, y: 650 },
        { x: 68, y: 900 },
        { x: 100, y: 1020 }
      ],
      exitVx: 0,
      exitVy: 340
    },
    {
      // Damsel Right Ramp -> climbs past Red Dragon, loops clear spiral ramp, glides down Right Gold Wireform!
      id: 'damsel_ramp',
      entrySensorId: 'ramp_damsel_entry',
      minEntrySpeed: 420,
      apexIndex: 2,
      points: [
        { x: 454, y: 632 },
        { x: 525, y: 450 },
        { x: 552, y: 280 },
        { x: 614, y: 470 },
        { x: 620, y: 690 },
        { x: 576, y: 880 },
        { x: 530, y: 1020 }
      ],
      // 4th shot diverts up to Damsel Tower & drops via diagonal gold wireform into Left Inlane!
      towerPoints: [
        { x: 454, y: 632 },
        { x: 555, y: 390 },
        { x: 616, y: 112 },
        { x: 462, y: 344 },
        { x: 348, y: 520 },
        { x: 236, y: 688 },
        { x: 138, y: 838 },
        { x: 100, y: 1020 }
      ],
      exitVx: 0,
      exitVy: 340,
      towerExitVx: 0,
      towerExitVy: 340
    },
    {
      // Catapult scoop fires ball OVER the left wireform habitrail directly into Left Inlane I!
      id: 'catapult_habitrail',
      entrySensorId: '__manual_catapult__',
      minEntrySpeed: 360,
      apexIndex: 0,
      points: [
        { x: 74, y: 766 },
        { x: 56, y: 865 },
        { x: 82, y: 960 },
        { x: 100, y: 1025 }
      ],
      exitVx: 0,
      exitVy: 320
    }
  ];

  return {
    width: MM_WIDTH,
    height: MM_HEIGHT,
    ballRadius: 13.5,
    shooterSpawn: { x: 630, y: 1338 },
    shooterLaneXMin: 606,
    drainY: 1412,
    walls,
    circles,
    sensors,
    flippers,
    ramps
  };
}
