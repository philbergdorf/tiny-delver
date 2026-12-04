import type { BiomeId, ConsumableKey, OreId, QuestDef, RelicId, UpgradeKey } from './types';

export const WORLD_WIDTH = 18;
export const WORLD_DEPTH = 152;
export const SPRITE_SIZE = 16;
export const SAVE_STORAGE_KEY = 'tiny_delver_save_v2';
export const MUTE_STORAGE_KEY = 'tiny_delver_muted_v1';

export const ELEVATOR_CHECKPOINTS = [18, 42, 72, 108] as const;

export const SURFACE_BUILDINGS = {
  fuelPump: { minCol: 1.5, maxCol: 4.5, centerCol: 3, label: 'FUEL' },
  oreStand: { minCol: 5.5, maxCol: 8.5, centerCol: 7, label: 'SELL' },
  workshop: { minCol: 9.5, maxCol: 12.5, centerCol: 11, label: 'SHOP' },
  elevator: { minCol: 13.5, maxCol: 16.5, centerCol: 15, label: 'LIFT' }
} as const;

export const SPAWN_X = 9;
export const SPAWN_Y = -1;

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  startRow: number;
  endRow: number;
  hardnessMult: number;
  darkness: number;
  badgeColor: string;
  tileColors: {
    base: string;
    mid: string;
    dark: string;
    highlight: string;
    accent: string;
    bgBase: string;
    bgSpeck: string;
  };
  ores: Array<{ id: OreId; weight: number }>;
}

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  topsoil: {
    id: 'topsoil',
    name: 'Sunny Meadow',
    startRow: 0,
    endRow: 18,
    hardnessMult: 0.92,
    darkness: 0.1,
    badgeColor: '#7bd968',
    tileColors: {
      base: '#9a6847',
      mid: '#845437',
      dark: '#633c26',
      highlight: '#b8825b',
      accent: '#d6a478',
      bgBase: '#452b22',
      bgSpeck: '#54352a'
    },
    ores: [
      { id: 'coal', weight: 46 },
      { id: 'copper', weight: 38 },
      { id: 'amber', weight: 16 }
    ]
  },
  clay: {
    id: 'clay',
    name: 'Terracotta Clay',
    startRow: 18,
    endRow: 42,
    hardnessMult: 1.35,
    darkness: 0.3,
    badgeColor: '#f08a5d',
    tileColors: {
      base: '#bf6c4b',
      mid: '#a65638',
      dark: '#803d25',
      highlight: '#db8763',
      accent: '#f2b185',
      bgBase: '#47251e',
      bgSpeck: '#572f26'
    },
    ores: [
      { id: 'copper', weight: 18 },
      { id: 'iron', weight: 40 },
      { id: 'silver', weight: 26 },
      { id: 'topaz', weight: 16 }
    ]
  },
  moss: {
    id: 'moss',
    name: 'Glowshroom Grotto',
    startRow: 42,
    endRow: 72,
    hardnessMult: 1.9,
    darkness: 0.5,
    badgeColor: '#56e39f',
    tileColors: {
      base: '#446d70',
      mid: '#34575b',
      dark: '#233e42',
      highlight: '#5b8c8e',
      accent: '#6ff7b2',
      bgBase: '#1b3135',
      bgSpeck: '#254247'
    },
    ores: [
      { id: 'gold', weight: 42 },
      { id: 'emerald', weight: 36 },
      { id: 'moonstone', weight: 22 }
    ]
  },
  crystal: {
    id: 'crystal',
    name: 'Amethyst Vaults',
    startRow: 72,
    endRow: 108,
    hardnessMult: 2.65,
    darkness: 0.64,
    badgeColor: '#b58cff',
    tileColors: {
      base: '#5a498a',
      mid: '#473873',
      dark: '#302454',
      highlight: '#7562ad',
      accent: '#d2adff',
      bgBase: '#21193b',
      bgSpeck: '#2d234f'
    },
    ores: [
      { id: 'ruby', weight: 40 },
      { id: 'sapphire', weight: 36 },
      { id: 'star_quartz', weight: 24 }
    ]
  },
  magma: {
    id: 'magma',
    name: 'Starlight Core',
    startRow: 108,
    endRow: WORLD_DEPTH,
    hardnessMult: 3.55,
    darkness: 0.72,
    badgeColor: '#ff7a59',
    tileColors: {
      base: '#4d3540',
      mid: '#3b2630',
      dark: '#26171e',
      highlight: '#6b4a58',
      accent: '#ff8e52',
      bgBase: '#211319',
      bgSpeck: '#2e1b23'
    },
    ores: [
      { id: 'diamond', weight: 44 },
      { id: 'sunstone', weight: 34 },
      { id: 'core_crystal', weight: 22 }
    ]
  }
};

export const BIOME_ORDER: BiomeId[] = ['topsoil', 'clay', 'moss', 'crystal', 'magma'];

export interface OreConfig {
  id: OreId;
  name: string;
  value: number;
  color: string;
  light: string;
  dark: string;
  shape: 'chunk' | 'nugget' | 'gem' | 'star';
}

export const ORES: Record<OreId, OreConfig> = {
  coal: { id: 'coal', name: 'Coal', value: 10, color: '#464d5c', light: '#7b859c', dark: '#242830', shape: 'chunk' },
  copper: { id: 'copper', name: 'Copper', value: 18, color: '#e88243', light: '#ffbe85', dark: '#a14818', shape: 'nugget' },
  amber: { id: 'amber', name: 'Amber', value: 28, color: '#f7b234', light: '#ffe896', dark: '#b36b09', shape: 'gem' },
  iron: { id: 'iron', name: 'Iron', value: 38, color: '#9fb0c2', light: '#e4edf5', dark: '#5e6b7a', shape: 'nugget' },
  silver: { id: 'silver', name: 'Silver', value: 58, color: '#d5dfeb', light: '#ffffff', dark: '#8090a6', shape: 'nugget' },
  topaz: { id: 'topaz', name: 'Topaz', value: 82, color: '#ffd43b', light: '#fff6b8', dark: '#bd850d', shape: 'gem' },
  gold: { id: 'gold', name: 'Gold', value: 120, color: '#ffda47', light: '#fff9c4', dark: '#cc8c0a', shape: 'nugget' },
  emerald: { id: 'emerald', name: 'Emerald', value: 165, color: '#3ee092', light: '#b2ffd8', dark: '#138f56', shape: 'gem' },
  moonstone: { id: 'moonstone', name: 'Moonstone', value: 215, color: '#8ad8ff', light: '#f0fcff', dark: '#3e8ec2', shape: 'gem' },
  ruby: { id: 'ruby', name: 'Ruby', value: 290, color: '#ff4f76', light: '#ffb3c3', dark: '#ad153b', shape: 'gem' },
  sapphire: { id: 'sapphire', name: 'Sapphire', value: 380, color: '#4c85ff', light: '#b3ceff', dark: '#1e46b8', shape: 'gem' },
  star_quartz: { id: 'star_quartz', name: 'Star Quartz', value: 490, color: '#dc94ff', light: '#fae8ff', dark: '#883bbd', shape: 'star' },
  diamond: { id: 'diamond', name: 'Diamond', value: 680, color: '#7ef7ff', light: '#ffffff', dark: '#29a8c2', shape: 'gem' },
  sunstone: { id: 'sunstone', name: 'Sunstone', value: 920, color: '#ff903b', light: '#ffe994', dark: '#bd4009', shape: 'star' },
  core_crystal: { id: 'core_crystal', name: 'Core Crystal', value: 1400, color: '#ff59de', light: '#ffdbf8', dark: '#a11682', shape: 'star' }
};

export interface RelicConfig {
  id: RelicId;
  name: string;
  desc: string;
  bonus: number;
  minRow: number;
  maxRow: number;
  primary: string;
  light: string;
  dark: string;
}

export const RELICS: Record<RelicId, RelicConfig> = {
  ammonite: {
    id: 'ammonite',
    name: 'Swirl Fossil',
    desc: 'A sleepy spiral shell from ancient meadow mud.',
    bonus: 120,
    minRow: 5,
    maxRow: 15,
    primary: '#e0cbb0',
    light: '#fff4de',
    dark: '#8f7754'
  },
  golden_acorn: {
    id: 'golden_acorn',
    name: 'Golden Acorn',
    desc: 'Squirrels buried this treasure centuries ago.',
    bonus: 220,
    minRow: 16,
    maxRow: 32,
    primary: '#ffd43b',
    light: '#fff5ab',
    dark: '#a86c16'
  },
  glow_shroom: {
    id: 'glow_shroom',
    name: 'Lantern Cap',
    desc: 'Hums softly in the dark like a forest nightlight.',
    bonus: 360,
    minRow: 35,
    maxRow: 55,
    primary: '#5be3a2',
    light: '#c9ffe4',
    dark: '#1c8a62'
  },
  dino_tooth: {
    id: 'dino_tooth',
    name: 'Chomper Fang',
    desc: 'Surprisingly sparkly for a million-year-old tooth.',
    bonus: 550,
    minRow: 56,
    maxRow: 70,
    primary: '#f6f1e9',
    light: '#ffffff',
    dark: '#9d9385'
  },
  ancient_gear: {
    id: 'ancient_gear',
    name: 'Clockwork Cog',
    desc: 'Left behind by an earlier tiny delver.',
    bonus: 850,
    minRow: 74,
    maxRow: 92,
    primary: '#ed9e55',
    light: '#ffd8a3',
    dark: '#8c501f'
  },
  crystal_crown: {
    id: 'crystal_crown',
    name: 'Prism Tiara',
    desc: 'Fit for royalty of the Amethyst Vaults.',
    bonus: 1400,
    minRow: 94,
    maxRow: 108,
    primary: '#c994ff',
    light: '#f7ebff',
    dark: '#6f37b3'
  },
  meteor_shard: {
    id: 'meteor_shard',
    name: 'Starlight Pebble',
    desc: 'Fell from the sky and sank straight to the core.',
    bonus: 2400,
    minRow: 112,
    maxRow: 130,
    primary: '#75ebff',
    light: '#ffffff',
    dark: '#2282a8'
  },
  earth_heart: {
    id: 'earth_heart',
    name: 'Heart of the Core',
    desc: 'Warm, pulsing, and overflowing with cozy magic.',
    bonus: 5000,
    minRow: 134,
    maxRow: 149,
    primary: '#ff5996',
    light: '#ffd4e6',
    dark: '#a1164f'
  }
};

export const RELIC_ORDER: RelicId[] = [
  'ammonite',
  'golden_acorn',
  'glow_shroom',
  'dino_tooth',
  'ancient_gear',
  'crystal_crown',
  'meteor_shard',
  'earth_heart'
];

export interface UpgradeTrackConfig {
  key: UpgradeKey;
  name: string;
  subtitle: string;
  costs: number[];
  values: number[];
  labels: string[];
}

export const UPGRADES: Record<UpgradeKey, UpgradeTrackConfig> = {
  drill: {
    key: 'drill',
    name: 'Turbo Drill',
    subtitle: 'Dig faster & crack harder rocks',
    costs: [0, 45, 135, 360, 900, 2100],
    values: [1.15, 1.7, 2.35, 3.25, 4.45, 6.2],
    labels: ['Tin Bit', 'Copper Bit', 'Iron Auger', 'Cobalt Core', 'Ruby Cutter', 'Star Bore']
  },
  fuel: {
    key: 'fuel',
    name: 'Fuel Tank',
    subtitle: 'Stay underground longer',
    costs: [0, 40, 120, 320, 800, 1900],
    values: [110, 175, 260, 380, 540, 760],
    labels: ['110L', '175L', '260L', '380L', '540L', '760L']
  },
  cargo: {
    key: 'cargo',
    name: 'Ore Backpack',
    subtitle: 'Carry more gems per trip',
    costs: [0, 45, 130, 340, 850, 2000],
    values: [7, 12, 18, 26, 38, 52],
    labels: ['7 Slots', '12 Slots', '18 Slots', '26 Slots', '38 Slots', '52 Slots']
  },
  jetpack: {
    key: 'jetpack',
    name: 'Thruster Pack',
    subtitle: 'Snappier lift & fuel-sipping flight',
    costs: [0, 55, 160, 410, 980, 2200],
    values: [1.05, 1.22, 1.4, 1.58, 1.76, 1.95],
    labels: ['Mk I', 'Mk II', 'Mk III', 'Mk IV', 'Mk V', 'Mk VI']
  },
  hull: {
    key: 'hull',
    name: 'Armor & Lamp',
    subtitle: 'More HP & warmer headlamp glow',
    costs: [0, 50, 145, 380, 920, 2100],
    values: [100, 150, 220, 320, 450, 620],
    labels: ['100 HP', '150 HP', '220 HP', '320 HP', '450 HP', '620 HP']
  }
};

export const LIGHT_RADII = [3.8, 4.5, 5.3, 6.2, 7.2, 8.4] as const;

export const UPGRADE_ORDER: UpgradeKey[] = ['drill', 'fuel', 'cargo', 'jetpack', 'hull'];

export interface ConsumableConfig {
  key: ConsumableKey;
  name: string;
  desc: string;
  cost: number;
  shortcut: string;
}

export const CONSUMABLES: Record<ConsumableKey, ConsumableConfig> = {
  bomb: {
    key: 'bomb',
    name: 'Mega Bomb',
    desc: 'Blasts a 3x3 pocket around Pip and grabs all ores inside.',
    cost: 40,
    shortcut: 'B'
  },
  warp: {
    key: 'warp',
    name: 'Warp Whistle',
    desc: 'Teleports you safely straight back to the surface camp.',
    cost: 70,
    shortcut: 'T'
  },
  repair: {
    key: 'repair',
    name: 'Patch Kit',
    desc: 'Instantly patches +60 Hull HP anywhere underground.',
    cost: 30,
    shortcut: 'R'
  }
};

export const CONSUMABLE_ORDER: ConsumableKey[] = ['bomb', 'warp', 'repair'];

export const QUESTS: QuestDef[] = [
  { id: 'q1', title: 'Dig 6 blocks underground', type: 'dig_blocks', target: 6, rewardCoins: 35 },
  { id: 'q2', title: 'Mine 2 Copper nuggets', type: 'mine_ore', oreId: 'copper', target: 2, rewardCoins: 55 },
  { id: 'q3', title: 'Crack 1 Shimmering Geode', type: 'crack_geode', target: 1, rewardCoins: 80, rewardItem: 'bomb' },
  { id: 'q4', title: 'Buy 1 Camp Upgrade', type: 'buy_upgrade', target: 1, rewardCoins: 65 },
  { id: 'q5', title: 'Reach 18m (Terracotta Clay)', type: 'reach_depth', target: 18, rewardCoins: 110 },
  { id: 'q6', title: 'Sell $250 worth of ore', type: 'sell_coins', target: 250, rewardCoins: 130 },
  { id: 'q7', title: 'Mine 3 Iron nuggets', type: 'mine_ore', oreId: 'iron', target: 3, rewardCoins: 160 },
  { id: 'q8', title: 'Discover a Buried Relic', type: 'find_relic', target: 1, rewardCoins: 200, rewardItem: 'warp' },
  { id: 'q9', title: 'Reach 42m (Glowshroom Grotto)', type: 'reach_depth', target: 42, rewardCoins: 260 },
  { id: 'q10', title: 'Mine 3 Gold nuggets', type: 'mine_ore', oreId: 'gold', target: 3, rewardCoins: 320 },
  { id: 'q11', title: 'Crack 2 Shimmering Geodes', type: 'crack_geode', target: 2, rewardCoins: 400, rewardItem: 'bomb' },
  { id: 'q12', title: 'Reach 72m (Amethyst Vaults)', type: 'reach_depth', target: 72, rewardCoins: 550 },
  { id: 'q13', title: 'Mine 3 Ruby gems', type: 'mine_ore', oreId: 'ruby', target: 3, rewardCoins: 750 },
  { id: 'q14', title: 'Reach 108m (Starlight Core)', type: 'reach_depth', target: 108, rewardCoins: 1200 }
];

export function getBiomeForRow(row: number): BiomeConfig {
  for (const id of BIOME_ORDER) {
    const b = BIOMES[id];
    if (row < b.endRow) return b;
  }
  return BIOMES.magma;
}
