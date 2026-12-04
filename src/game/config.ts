import type { BiomeId, ConsumableKey, OreId, RelicId, UpgradeKey } from './types';

export const WORLD_WIDTH = 18;
export const WORLD_DEPTH = 225;
export const SPRITE_SIZE = 16;
export const SAVE_STORAGE_KEY = 'tiny_delver_save_v1';
export const MUTE_STORAGE_KEY = 'tiny_delver_muted_v1';

export const ELEVATOR_CHECKPOINTS = [25, 60, 105, 155] as const;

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
    name: 'Topsoil',
    startRow: 0,
    endRow: 25,
    hardnessMult: 1.0,
    darkness: 0.14,
    badgeColor: '#67b35b',
    tileColors: {
      base: '#7b5239',
      mid: '#64402c',
      dark: '#4c2e1f',
      highlight: '#966849',
      accent: '#b4825c',
      bgBase: '#2d1c16',
      bgSpeck: '#39241b'
    },
    ores: [
      { id: 'coal', weight: 52 },
      { id: 'copper', weight: 34 },
      { id: 'amber', weight: 14 }
    ]
  },
  clay: {
    id: 'clay',
    name: 'Clay & Copper',
    startRow: 25,
    endRow: 60,
    hardnessMult: 1.45,
    darkness: 0.36,
    badgeColor: '#d97a4a',
    tileColors: {
      base: '#a85a3a',
      mid: '#8b462b',
      dark: '#69311d',
      highlight: '#c4714c',
      accent: '#d89268',
      bgBase: '#331d19',
      bgSpeck: '#42251f'
    },
    ores: [
      { id: 'copper', weight: 16 },
      { id: 'iron', weight: 42 },
      { id: 'silver', weight: 28 },
      { id: 'topaz', weight: 14 }
    ]
  },
  moss: {
    id: 'moss',
    name: 'Moss Caverns',
    startRow: 60,
    endRow: 105,
    hardnessMult: 2.05,
    darkness: 0.58,
    badgeColor: '#48c796',
    tileColors: {
      base: '#395a63',
      mid: '#2b444d',
      dark: '#1d3038',
      highlight: '#4c757d',
      accent: '#5be3a2',
      bgBase: '#16252b',
      bgSpeck: '#1f333a'
    },
    ores: [
      { id: 'gold', weight: 44 },
      { id: 'emerald', weight: 36 },
      { id: 'moonstone', weight: 20 }
    ]
  },
  crystal: {
    id: 'crystal',
    name: 'Crystal Vaults',
    startRow: 105,
    endRow: 155,
    hardnessMult: 2.85,
    darkness: 0.72,
    badgeColor: '#9c73ff',
    tileColors: {
      base: '#473c73',
      mid: '#352b59',
      dark: '#231c3f',
      highlight: '#635499',
      accent: '#b894ff',
      bgBase: '#17122b',
      bgSpeck: '#221a3d'
    },
    ores: [
      { id: 'ruby', weight: 42 },
      { id: 'sapphire', weight: 36 },
      { id: 'star_quartz', weight: 22 }
    ]
  },
  magma: {
    id: 'magma',
    name: 'Magma Core',
    startRow: 155,
    endRow: WORLD_DEPTH,
    hardnessMult: 3.9,
    darkness: 0.78,
    badgeColor: '#ff6947',
    tileColors: {
      base: '#3a2d36',
      mid: '#2a1f27',
      dark: '#1b1319',
      highlight: '#53414c',
      accent: '#ff7b3b',
      bgBase: '#181016',
      bgSpeck: '#24161e'
    },
    ores: [
      { id: 'diamond', weight: 46 },
      { id: 'sunstone', weight: 34 },
      { id: 'core_crystal', weight: 20 }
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
  coal: { id: 'coal', name: 'Coal', value: 8, color: '#3b404c', light: '#636c7d', dark: '#1e2128', shape: 'chunk' },
  copper: { id: 'copper', name: 'Copper', value: 15, color: '#e07a3c', light: '#ffb075', dark: '#9c4516', shape: 'nugget' },
  amber: { id: 'amber', name: 'Amber', value: 24, color: '#f5a623', light: '#ffe184', dark: '#b36606', shape: 'gem' },
  iron: { id: 'iron', name: 'Iron', value: 32, color: '#9ba9b8', light: '#dbe4ed', dark: '#5b6775', shape: 'nugget' },
  silver: { id: 'silver', name: 'Silver', value: 50, color: '#cfd9e6', light: '#ffffff', dark: '#7e8ca1', shape: 'nugget' },
  topaz: { id: 'topaz', name: 'Topaz', value: 70, color: '#f7c948', light: '#fff2a6', dark: '#b5800e', shape: 'gem' },
  gold: { id: 'gold', name: 'Gold', value: 105, color: '#ffd43b', light: '#fff8b5', dark: '#c78a0a', shape: 'nugget' },
  emerald: { id: 'emerald', name: 'Emerald', value: 145, color: '#38d98b', light: '#a3ffd0', dark: '#118a52', shape: 'gem' },
  moonstone: { id: 'moonstone', name: 'Moonstone', value: 190, color: '#8ad4ff', light: '#ebfbff', dark: '#3f8bbd', shape: 'gem' },
  ruby: { id: 'ruby', name: 'Ruby', value: 260, color: '#ff476c', light: '#ffa8b9', dark: '#a81337', shape: 'gem' },
  sapphire: { id: 'sapphire', name: 'Sapphire', value: 340, color: '#457dff', light: '#a6c5ff', dark: '#1b41ad', shape: 'gem' },
  star_quartz: { id: 'star_quartz', name: 'Star Quartz', value: 440, color: '#d78aff', light: '#f8e6ff', dark: '#8538b8', shape: 'star' },
  diamond: { id: 'diamond', name: 'Diamond', value: 620, color: '#78f5ff', light: '#ffffff', dark: '#27a3bd', shape: 'gem' },
  sunstone: { id: 'sunstone', name: 'Sunstone', value: 850, color: '#ff8a33', light: '#ffe38a', dark: '#b83c07', shape: 'star' },
  core_crystal: { id: 'core_crystal', name: 'Core Crystal', value: 1300, color: '#ff4fdb', light: '#ffd4f6', dark: '#9c147d', shape: 'star' }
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
    desc: 'A sleepy spiral shell from ancient mud.',
    bonus: 120,
    minRow: 6,
    maxRow: 21,
    primary: '#d9c49e',
    light: '#fff2d6',
    dark: '#8a7350'
  },
  golden_acorn: {
    id: 'golden_acorn',
    name: 'Golden Acorn',
    desc: 'Squirrels must have buried this centuries ago.',
    bonus: 220,
    minRow: 18,
    maxRow: 38,
    primary: '#ffd43b',
    light: '#fff5ab',
    dark: '#a86c16'
  },
  glow_shroom: {
    id: 'glow_shroom',
    name: 'Lantern Cap',
    desc: 'Hums softly in the dark like a nightlight.',
    bonus: 360,
    minRow: 42,
    maxRow: 68,
    primary: '#5be3a2',
    light: '#c9ffe4',
    dark: '#1c8a62'
  },
  dino_tooth: {
    id: 'dino_tooth',
    name: 'Chomper Fang',
    desc: 'Surprisingly shiny for a million-year-old tooth.',
    bonus: 550,
    minRow: 72,
    maxRow: 100,
    primary: '#f4efe6',
    light: '#ffffff',
    dark: '#9d9385'
  },
  ancient_gear: {
    id: 'ancient_gear',
    name: 'Clockwork Cog',
    desc: 'Left behind by an earlier tiny delver.',
    bonus: 850,
    minRow: 104,
    maxRow: 132,
    primary: '#e8984f',
    light: '#ffd59c',
    dark: '#874c1d'
  },
  crystal_crown: {
    id: 'crystal_crown',
    name: 'Prism Tiara',
    desc: 'Fit for royalty of the Crystal Vaults.',
    bonus: 1400,
    minRow: 136,
    maxRow: 164,
    primary: '#c48aff',
    light: '#f5e8ff',
    dark: '#6c34ad'
  },
  meteor_shard: {
    id: 'meteor_shard',
    name: 'Starlight Pebble',
    desc: 'Fell from the sky and sank all the way down.',
    bonus: 2400,
    minRow: 168,
    maxRow: 195,
    primary: '#6ee7ff',
    light: '#ffffff',
    dark: '#207ca3'
  },
  earth_heart: {
    id: 'earth_heart',
    name: 'Heart of the Core',
    desc: 'Warm, pulsing, and overflowing with cozy magic.',
    bonus: 5000,
    minRow: 198,
    maxRow: 221,
    primary: '#ff5291',
    light: '#ffd1e3',
    dark: '#9e134b'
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
    costs: [0, 60, 180, 480, 1200, 2800],
    values: [1.0, 1.55, 2.2, 3.1, 4.3, 6.0],
    labels: ['Tin Bit', 'Copper Bit', 'Iron Auger', 'Cobalt Core', 'Ruby Cutter', 'Star Bore']
  },
  fuel: {
    key: 'fuel',
    name: 'Fuel Tank',
    subtitle: 'Stay underground longer',
    costs: [0, 50, 150, 400, 1000, 2400],
    values: [100, 160, 240, 350, 500, 720],
    labels: ['100L', '160L', '240L', '350L', '500L', '720L']
  },
  cargo: {
    key: 'cargo',
    name: 'Ore Backpack',
    subtitle: 'Carry more gems per trip',
    costs: [0, 55, 165, 430, 1050, 2500],
    values: [6, 10, 16, 24, 36, 50],
    labels: ['6 Slots', '10 Slots', '16 Slots', '24 Slots', '36 Slots', '50 Slots']
  },
  jetpack: {
    key: 'jetpack',
    name: 'Thruster Pack',
    subtitle: 'Faster lift & fuel-sipping flight',
    costs: [0, 70, 200, 520, 1300, 3000],
    values: [1.0, 1.18, 1.36, 1.54, 1.72, 1.9],
    labels: ['Mk I', 'Mk II', 'Mk III', 'Mk IV', 'Mk V', 'Mk VI']
  },
  hull: {
    key: 'hull',
    name: 'Armor & Lamp',
    subtitle: 'More HP & brighter headlamp glow',
    costs: [0, 65, 190, 480, 1150, 2600],
    values: [100, 150, 220, 320, 450, 620],
    labels: ['100 HP', '150 HP', '220 HP', '320 HP', '450 HP', '620 HP']
  }
};

export const LIGHT_RADII = [3.4, 4.1, 4.9, 5.8, 6.8, 8.0] as const;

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
    cost: 75,
    shortcut: 'T'
  },
  repair: {
    key: 'repair',
    name: 'Patch Kit',
    desc: 'Instantly patches +60 Hull HP anywhere underground.',
    cost: 35,
    shortcut: 'R'
  }
};

export const CONSUMABLE_ORDER: ConsumableKey[] = ['bomb', 'warp', 'repair'];

export function getBiomeForRow(row: number): BiomeConfig {
  for (const id of BIOME_ORDER) {
    const b = BIOMES[id];
    if (row < b.endRow) return b;
  }
  return BIOMES.magma;
}
