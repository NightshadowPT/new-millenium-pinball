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

export const CASTLE_BOSSES: CastleBoss[] = [
  {
    index: 0,
    name: 'EARL OF EGO',
    shortName: 'EARL EGO',
    reward: 2_000_000,
    gateHitsRequired: 3,
    shieldX: 124,
    shieldY: 422
  },
  {
    index: 1,
    name: 'SIR PSYCHO',
    shortName: 'SIR PSYCHO',
    reward: 3_000_000,
    gateHitsRequired: 3,
    shieldX: 124,
    shieldY: 452
  },
  {
    index: 2,
    name: 'DUKE OF BOURBON',
    shortName: 'DUKE BOURBON',
    reward: 4_000_000,
    gateHitsRequired: 4,
    shieldX: 149,
    shieldY: 472
  },
  {
    index: 3,
    name: 'FRANCOIS DE GRIMM',
    shortName: 'DE GRIMM',
    reward: 5_000_000,
    gateHitsRequired: 4,
    shieldX: 174,
    shieldY: 422
  },
  {
    index: 4,
    name: 'LORD HOWARD HURTZ',
    shortName: 'LORD HURTZ',
    reward: 6_000_000,
    gateHitsRequired: 5,
    shieldX: 174,
    shieldY: 452
  },
  {
    index: 5,
    name: 'THE KING OF PAYNE',
    shortName: 'KING PAYNE',
    reward: 10_000_000,
    gateHitsRequired: 6,
    shieldX: 149,
    shieldY: 410
  }
];

export const CATAPULT_ITEMS = ['BOULDER', 'SHEEP', 'COW', 'BARREL', 'SKULL'] as const;

export const MM_PALETTE = {
  crimsonDark: '#4a0810',
  crimsonMid: '#8a121b',
  crimsonBright: '#c92226',
  crimsonHot: '#e83d2e',
  purpleDark: '#120624',
  purpleMid: '#361466',
  purpleBright: '#7c38c8',
  lightning: '#efe2ff',
  stoneDark: '#232833',
  stoneMid: '#586274',
  stoneLight: '#9ca8ba',
  stoneHighlight: '#dce4ef',
  goldDark: '#6b4208',
  goldMid: '#cc8f1a',
  goldBright: '#ffd648',
  goldHot: '#fff6b8',
  woodDark: '#4e290f',
  woodLight: '#a6622c',
  emerald: '#1e6e42',
  parchment: '#e7d4a2'
} as const;

export const MM_LAMPS: LampSpec[] = [
  // Top rollover lanes
  { id: 'top_lane_0', x: 196, y: 58, color: '#ffaa22', radius: 4, shape: 'circle' },
  { id: 'top_lane_1', x: 214, y: 58, color: '#ffaa22', radius: 4, shape: 'circle' },
  { id: 'top_lane_2', x: 232, y: 58, color: '#ffaa22', radius: 4, shape: 'circle' },

  // Catapult ladder (left)
  { id: 'cat_wham', x: 74, y: 372, color: '#ffdd33', radius: 5, shape: 'circle' },
  { id: 'cat_bam', x: 64, y: 354, color: '#ffaa22', radius: 5, shape: 'circle' },
  { id: 'cat_slam', x: 56, y: 334, color: '#ff4422', radius: 6, shape: 'star' },

  // Left Joust orbit ladder
  { id: 'joust_l_charge', x: 68, y: 306, color: '#ffdd33', radius: 4, shape: 'circle' },
  { id: 'joust_l_clash', x: 62, y: 286, color: '#ff8822', radius: 5, shape: 'circle' },
  { id: 'joust_l_victory', x: 56, y: 264, color: '#ff3322', radius: 6, shape: 'star' },

  // Peasant left ramp ladder
  { id: 'peasant_1', x: 102, y: 332, color: '#ff8822', radius: 4, shape: 'rect' },
  { id: 'peasant_2', x: 96, y: 312, color: '#ff6622', radius: 4, shape: 'rect' },
  { id: 'peasant_3', x: 91, y: 292, color: '#ff3322', radius: 5, shape: 'rect' },
  { id: 'peasant_revolt', x: 86, y: 268, color: '#ffdd33', radius: 6, shape: 'arrow' },

  // Castle Lock ladder
  { id: 'lock_1', x: 114, y: 214, color: '#44dd55', radius: 5, shape: 'diamond' },
  { id: 'lock_2', x: 112, y: 196, color: '#ffdd33', radius: 5, shape: 'diamond' },
  { id: 'lock_3', x: 110, y: 178, color: '#ff3322', radius: 5, shape: 'diamond' },

  // Center Castle & Hurry-up arrows
  { id: 'castle_hurry', x: 150, y: 186, color: '#ff3322', radius: 6, shape: 'arrow' },
  { id: 'battle_crown', x: 150, y: 214, color: '#ffdd33', radius: 7, shape: 'crown' },

  // Merlin's Magic & Extra Ball
  { id: 'merlin_lit', x: 204, y: 230, color: '#cc55ff', radius: 6, shape: 'star' },
  { id: 'extra_ball_lit', x: 204, y: 212, color: '#ffaa22', radius: 5, shape: 'circle' },
  { id: 'trolls_lit', x: 188, y: 214, color: '#33ff66', radius: 5, shape: 'circle' },

  // Damsel right ramp ladder
  { id: 'damsel_1', x: 192, y: 342, color: '#ffaa22', radius: 4, shape: 'rect' },
  { id: 'damsel_2', x: 199, y: 320, color: '#ff6622', radius: 4, shape: 'rect' },
  { id: 'damsel_3', x: 206, y: 298, color: '#ff3322', radius: 5, shape: 'rect' },
  { id: 'damsel_save', x: 215, y: 274, color: '#ffee44', radius: 6, shape: 'arrow' },

  // Right Joust orbit ladder
  { id: 'joust_r_charge', x: 226, y: 320, color: '#ffdd33', radius: 4, shape: 'circle' },
  { id: 'joust_r_clash', x: 236, y: 296, color: '#ff8822', radius: 5, shape: 'circle' },
  { id: 'joust_r_victory', x: 248, y: 272, color: '#ff3322', radius: 6, shape: 'star' },

  // 5 Multiball Madness Lights (center column)
  { id: 'mad_joust', x: 150, y: 356, color: '#ff4433', radius: 4, shape: 'circle' },
  { id: 'mad_catapult', x: 150, y: 342, color: '#ff8822', radius: 4, shape: 'circle' },
  { id: 'mad_peasant', x: 150, y: 328, color: '#ffdd33', radius: 4, shape: 'circle' },
  { id: 'mad_damsel', x: 150, y: 314, color: '#ff55bb', radius: 4, shape: 'circle' },
  { id: 'mad_troll', x: 150, y: 300, color: '#44ff66', radius: 4, shape: 'circle' },
  { id: 'royal_madness', x: 150, y: 282, color: '#ffdd44', radius: 6, shape: 'crown' },

  // 6 Blue Royal Achievements (for Battle for the Kingdom!)
  { id: 'ach_castle', x: 126, y: 328, color: '#33b5ff', radius: 5, shape: 'diamond' },
  { id: 'ach_joust', x: 126, y: 308, color: '#33b5ff', radius: 5, shape: 'diamond' },
  { id: 'ach_catapult', x: 126, y: 288, color: '#33b5ff', radius: 5, shape: 'diamond' },
  { id: 'ach_peasant', x: 174, y: 328, color: '#33b5ff', radius: 5, shape: 'diamond' },
  { id: 'ach_damsel', x: 174, y: 308, color: '#33b5ff', radius: 5, shape: 'diamond' },
  { id: 'ach_troll', x: 174, y: 288, color: '#33b5ff', radius: 5, shape: 'diamond' },

  // 6 Reign of Payne Shield Castles
  ...CASTLE_BOSSES.map((b) => ({
    id: `castle_${b.index}`,
    x: b.shieldX,
    y: b.shieldY,
    color: b.index === 5 ? '#ffdd33' : '#ff3322',
    radius: b.index === 5 ? 6 : 5,
    shape: 'rect' as const
  })),

  // F-I-R-E lanes
  { id: 'lane_F', x: 20, y: 452, color: '#ff3322', radius: 4, shape: 'circle', label: 'F' },
  { id: 'lane_I', x: 39, y: 452, color: '#ffaa22', radius: 4, shape: 'circle', label: 'I' },
  { id: 'lane_R', x: 259, y: 452, color: '#ffaa22', radius: 4, shape: 'circle', label: 'R' },
  { id: 'lane_E', x: 278, y: 452, color: '#ff3322', radius: 4, shape: 'circle', label: 'E' },

  // Merlin 3 Star Targets
  { id: 'mstar_0', x: 255, y: 298, color: '#ffee44', radius: 3, shape: 'star' },
  { id: 'mstar_1', x: 261, y: 322, color: '#ffee44', radius: 3, shape: 'star' },
  { id: 'mstar_2', x: 267, y: 346, color: '#ffee44', radius: 3, shape: 'star' },

  // Shoot Again (Ball Saver)
  { id: 'shoot_again', x: 149, y: 548, color: '#ff2222', radius: 6, shape: 'circle' }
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
