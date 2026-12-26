import type { ChampionRecord, HighScoreEntry } from '../../types/game';
import type { LampSpec } from '../../types/table';

export interface CastleBoss {
  index: number;
  name: string;
  shortName: string;
  reward: number;
  gateHitsRequired: number;
  shieldX: number;
  shieldY: number;
}

export const MM_WIDTH = 672;
export const MM_HEIGHT = 1523;

// Exact pixel positions of all 6 Castle crests on the Reign of Payne shield in MM_PixelVersion.webp (672x1523)
export const CASTLE_BOSSES: CastleBoss[] = [
  {
    index: 0,
    name: 'EARL OF EGO',
    shortName: 'EARL EGO',
    reward: 2_000_000,
    gateHitsRequired: 3,
    shieldX: 238,
    shieldY: 1085
  },
  {
    index: 1,
    name: 'SIR PSYCHO',
    shortName: 'SIR PSYCHO',
    reward: 3_000_000,
    gateHitsRequired: 3,
    shieldX: 246,
    shieldY: 1152
  },
  {
    index: 2,
    name: 'DUKE OF BOURBON',
    shortName: 'DUKE BOURBON',
    reward: 4_000_000,
    gateHitsRequired: 4,
    shieldX: 315,
    shieldY: 1218
  },
  {
    index: 3,
    name: 'FRANCOIS DE GRIMM',
    shortName: 'DE GRIMM',
    reward: 5_000_000,
    gateHitsRequired: 4,
    shieldX: 386,
    shieldY: 1085
  },
  {
    index: 4,
    name: 'LORD HOWARD HURTZ',
    shortName: 'LORD HURTZ',
    reward: 6_000_000,
    gateHitsRequired: 5,
    shieldX: 380,
    shieldY: 1152
  },
  {
    index: 5,
    name: 'THE KING OF PAYNE',
    shortName: 'KING PAYNE',
    reward: 10_000_000,
    gateHitsRequired: 6,
    shieldX: 315,
    shieldY: 1066
  }
];

export const CATAPULT_ITEMS = ['BOULDER', 'SHEEP', 'COW', 'BARREL', 'SKULL'] as const;

// Exact pixel-matched insert lamp positions over MM_PixelVersion.webp (672x1523)
export const MM_LAMPS: LampSpec[] = [
  // Top 3 rollover lanes
  { id: 'top_lane_0', x: 468, y: 152, color: '#ffbb22', radius: 11, shape: 'circle' },
  { id: 'top_lane_1', x: 508, y: 152, color: '#ffbb22', radius: 11, shape: 'circle' },
  { id: 'top_lane_2', x: 546, y: 152, color: '#ffbb22', radius: 11, shape: 'circle' },

  // Catapult ladder (left)
  { id: 'cat_wham', x: 180, y: 962, color: '#ffee44', radius: 14, shape: 'circle' },
  { id: 'cat_bam', x: 162, y: 916, color: '#ffaa22', radius: 15, shape: 'circle' },
  { id: 'cat_slam', x: 138, y: 868, color: '#ff4422', radius: 17, shape: 'star' },

  // Left Joust orbit ladder
  { id: 'joust_l_charge', x: 156, y: 768, color: '#ffee33', radius: 12, shape: 'circle' },
  { id: 'joust_l_clash', x: 138, y: 725, color: '#ff9922', radius: 14, shape: 'circle' },
  { id: 'joust_l_victory', x: 118, y: 682, color: '#ff4422', radius: 17, shape: 'star' },

  // Peasant left ramp ladder
  { id: 'peasant_1', x: 232, y: 862, color: '#ff9922', radius: 12, shape: 'rect' },
  { id: 'peasant_2', x: 222, y: 822, color: '#ff7722', radius: 12, shape: 'rect' },
  { id: 'peasant_3', x: 212, y: 782, color: '#ff4422', radius: 13, shape: 'rect' },
  { id: 'peasant_revolt', x: 202, y: 738, color: '#ffdd33', radius: 16, shape: 'arrow' },

  // Castle Lock ladder (blue/gold triangles)
  { id: 'lock_1', x: 238, y: 566, color: '#44ee66', radius: 14, shape: 'diamond' },
  { id: 'lock_2', x: 234, y: 520, color: '#ffdd33', radius: 14, shape: 'diamond' },
  { id: 'lock_3', x: 226, y: 474, color: '#ff4422', radius: 14, shape: 'diamond' },

  // Center Castle & Hurry-up & Battle for the Kingdom
  { id: 'castle_hurry', x: 294, y: 468, color: '#ff3322', radius: 18, shape: 'arrow' },
  { id: 'battle_crown', x: 314, y: 520, color: '#ffdd33', radius: 22, shape: 'crown' },

  // Merlin's Magic, Extra Ball, Trolls!
  { id: 'trolls_lit', x: 402, y: 514, color: '#33ff66', radius: 14, shape: 'circle' },
  { id: 'extra_ball_lit', x: 396, y: 558, color: '#ffaa22', radius: 15, shape: 'circle' },
  { id: 'merlin_lit', x: 392, y: 602, color: '#cc66ff', radius: 16, shape: 'star' },

  // Damsel right sword ramp ladder
  { id: 'damsel_1', x: 380, y: 918, color: '#ffaa22', radius: 12, shape: 'rect' },
  { id: 'damsel_2', x: 392, y: 870, color: '#ff7722', radius: 12, shape: 'rect' },
  { id: 'damsel_3', x: 404, y: 824, color: '#ff4422', radius: 13, shape: 'rect' },
  { id: 'damsel_save', x: 422, y: 766, color: '#ffee44', radius: 17, shape: 'arrow' },

  // Right Joust orbit ladder
  { id: 'joust_r_charge', x: 468, y: 858, color: '#ffee33', radius: 12, shape: 'circle' },
  { id: 'joust_r_clash', x: 484, y: 812, color: '#ff9922', radius: 14, shape: 'circle' },
  { id: 'joust_r_victory', x: 502, y: 756, color: '#ff4422', radius: 17, shape: 'star' },

  // 5 Multiball Madness Lights (center column)
  { id: 'mad_joust', x: 322, y: 906, color: '#ff4433', radius: 11, shape: 'circle' },
  { id: 'mad_catapult', x: 330, y: 868, color: '#ff8822', radius: 11, shape: 'circle' },
  { id: 'mad_peasant', x: 338, y: 830, color: '#ffdd33', radius: 11, shape: 'circle' },
  { id: 'mad_damsel', x: 346, y: 792, color: '#ff55bb', radius: 11, shape: 'circle' },
  { id: 'mad_troll', x: 354, y: 754, color: '#44ff66', radius: 11, shape: 'circle' },
  { id: 'royal_madness', x: 356, y: 722, color: '#ffdd44', radius: 16, shape: 'crown' },

  // 6 Blue Royal Achievements (for Battle for the Kingdom!)
  { id: 'ach_castle', x: 292, y: 816, color: '#33b5ff', radius: 14, shape: 'diamond' },
  { id: 'ach_joust', x: 284, y: 766, color: '#33b5ff', radius: 14, shape: 'diamond' },
  { id: 'ach_catapult', x: 308, y: 718, color: '#33b5ff', radius: 14, shape: 'diamond' },
  { id: 'ach_peasant', x: 314, y: 672, color: '#33b5ff', radius: 14, shape: 'diamond' },
  { id: 'ach_damsel', x: 312, y: 622, color: '#33b5ff', radius: 14, shape: 'diamond' },
  { id: 'ach_troll', x: 314, y: 576, color: '#33b5ff', radius: 14, shape: 'diamond' },

  // 6 Reign of Payne Shield Castles
  ...CASTLE_BOSSES.map((b) => ({
    id: `castle_${b.index}`,
    x: b.shieldX,
    y: b.shieldY,
    color: b.index === 5 ? '#ffdd33' : '#ff3322',
    radius: b.index === 5 ? 18 : 15,
    shape: 'rect' as const
  })),

  // F-I-R-E lanes
  { id: 'lane_F', x: 48, y: 1082, color: '#ff3322', radius: 13, shape: 'circle' },
  { id: 'lane_I', x: 100, y: 1082, color: '#ffaa22', radius: 13, shape: 'circle' },
  { id: 'lane_R', x: 530, y: 1082, color: '#ffaa22', radius: 13, shape: 'circle' },
  { id: 'lane_E', x: 578, y: 1082, color: '#ff3322', radius: 13, shape: 'circle' },

  // Merlin 3 Star Targets
  { id: 'mstar_0', x: 528, y: 845, color: '#ffee44', radius: 10, shape: 'star' },
  { id: 'mstar_1', x: 518, y: 882, color: '#ffee44', radius: 10, shape: 'star' },
  { id: 'mstar_2', x: 508, y: 918, color: '#ffee44', radius: 10, shape: 'star' },

  // Super Jets Arrow
  { id: 'super_jets', x: 618, y: 422, color: '#ff8822', radius: 15, shape: 'arrow' },

  // Shoot Again (Ball Saver)
  { id: 'shoot_again', x: 315, y: 1338, color: '#ff2222', radius: 19, shape: 'circle' }
];

export const DEFAULT_MM_HIGH_SCORES: HighScoreEntry[] = [
  { initials: 'MOO', score: 45_000_000, dateIso: '1997-06-15' },
  { initials: 'KOP', score: 30_000_000, dateIso: '1997-06-15' },
  { initials: 'MRL', score: 22_000_000, dateIso: '1997-06-15' },
  { initials: 'NMP', score: 15_000_000, dateIso: '1999-12-31' },
  { initials: 'DCE', score: 10_000_000, dateIso: '1993-02-01' }
];

export const DEFAULT_MM_CHAMPIONS: ChampionRecord[] = [
  { id: 'castle_crusher', title: 'CASTLE CRUSHER', initials: 'KOP', value: 4, unitLabel: 'CASTLES' },
  { id: 'joust_champion', title: 'JOUST CHAMPION', initials: 'SIR', value: 5, unitLabel: 'VICTORIES' },
  { id: 'catapult_ace', title: 'CATAPULT ACE', initials: 'MOO', value: 4, unitLabel: 'SLAMS' },
  { id: 'peasant_patron', title: 'PATRON OF PEASANTS', initials: 'REV', value: 4, unitLabel: 'REVOLTS' },
  { id: 'damsel_defender', title: 'DEFENDER OF DAMSELS', initials: 'LUV', value: 4, unitLabel: 'RESCUES' },
  { id: 'troll_avenger', title: 'TROLL AVENGER', initials: 'BSH', value: 8, unitLabel: 'TROLLS' },
  { id: 'king_of_realm', title: 'KING OF THE REALM', initials: 'NMP', value: 1, unitLabel: 'CROWNS' }
];
