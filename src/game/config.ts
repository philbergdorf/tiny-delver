import type {
  BiomeId,
  BossSpriteKey,
  GemColor,
  PerkDef,
  PerkId,
  UpgradeKey
} from './types';

export const GRID_COLS = 7;
export const SAVE_STORAGE_KEY = 'mochi_mine_save_v1';
export const MUTE_STORAGE_KEY = 'mochi_mine_muted_v1';

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  badgeColor: string;
  skyTop: string;
  skyBottom: string;
  wallBg: string;
  wallSpeck: string;
  dirtFill: string;
  dirtLight: string;
  dirtDark: string;
  stoneFill: string;
  stoneLight: string;
  stoneDark: string;
  bossName: string;
  bossSprite: BossSpriteKey;
}

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  meadow: {
    id: 'meadow',
    name: 'Clover Meadow',
    badgeColor: '#8ae68c',
    skyTop: '#a2d8ff',
    skyBottom: '#fff1d6',
    wallBg: '#573d3d',
    wallSpeck: '#694a4a',
    dirtFill: '#b57b59',
    dirtLight: '#d19873',
    dirtDark: '#87553b',
    stoneFill: '#9a8ca3',
    stoneLight: '#bab0c4',
    stoneDark: '#6e6078',
    bossName: 'King Pudding Slime',
    bossSprite: 'boss_slime'
  },
  crystal: {
    id: 'crystal',
    name: 'Candy Crystal Caves',
    badgeColor: '#f59ed2',
    skyTop: '#c4b5ff',
    skyBottom: '#ffd6ee',
    wallBg: '#412e54',
    wallSpeck: '#523b69',
    dirtFill: '#9d6b99',
    dirtLight: '#be8bb9',
    dirtDark: '#70476d',
    stoneFill: '#7f78b3',
    stoneLight: '#a6a0d9',
    stoneDark: '#554f85',
    bossName: 'Berry Crystal Crab',
    bossSprite: 'boss_crab'
  },
  hollow: {
    id: 'hollow',
    name: 'Glowshroom Hollow',
    badgeColor: '#75f0cb',
    skyTop: '#6ec4c4',
    skyBottom: '#d4ffe8',
    wallBg: '#233b42',
    wallSpeck: '#2e4d57',
    dirtFill: '#4d807d',
    dirtLight: '#6ca6a2',
    dirtDark: '#335957',
    stoneFill: '#5d6b8a',
    stoneLight: '#8292b5',
    stoneDark: '#3d4861',
    bossName: 'Sleepy Shroom Golem',
    bossSprite: 'boss_shroom'
  },
  starlight: {
    id: 'starlight',
    name: 'Starlight Magma Palace',
    badgeColor: '#ffa878',
    skyTop: '#543561',
    skyBottom: '#ffbfa3',
    wallBg: '#36212c',
    wallSpeck: '#4a2e3c',
    dirtFill: '#9c4e5c',
    dirtLight: '#c46c7b',
    dirtDark: '#692f3b',
    stoneFill: '#614969',
    stoneLight: '#886b91',
    stoneDark: '#3e2d45',
    bossName: 'Ember Puff Dragon',
    bossSprite: 'boss_dragon'
  }
};

export const BIOME_CYCLE: BiomeId[] = ['meadow', 'crystal', 'hollow', 'starlight'];

export function getBiomeForStage(stage: number): BiomeConfig {
  const idx = Math.floor((Math.max(1, stage) - 1) / 5) % BIOME_CYCLE.length;
  return BIOMES[BIOME_CYCLE[idx]];
}

export interface GemStyle {
  id: GemColor;
  name: string;
  base: string;
  light: string;
  dark: string;
  shape: 'heart' | 'drop' | 'star' | 'diamond' | 'hex';
}

export const GEM_COLORS: GemColor[] = ['strawberry', 'sky', 'lemon', 'mint', 'grape'];

export const GEM_STYLES: Record<GemColor, GemStyle> = {
  strawberry: {
    id: 'strawberry',
    name: 'Berry',
    base: '#ff6e9c',
    light: '#ffc4d9',
    dark: '#c43b68',
    shape: 'heart'
  },
  sky: {
    id: 'sky',
    name: 'Aqua',
    base: '#5cc8ff',
    light: '#c7eeff',
    dark: '#2c8ac4',
    shape: 'drop'
  },
  lemon: {
    id: 'lemon',
    name: 'Star',
    base: '#ffd645',
    light: '#fff5b5',
    dark: '#cc9112',
    shape: 'star'
  },
  mint: {
    id: 'mint',
    name: 'Clover',
    base: '#56e39f',
    light: '#c2ffe1',
    dark: '#219e64',
    shape: 'diamond'
  },
  grape: {
    id: 'grape',
    name: 'Plum',
    base: '#b680ff',
    light: '#e6d4ff',
    dark: '#7945c4',
    shape: 'hex'
  }
};

export const PERKS: Record<PerkId, PerkDef> = {
  sweet_cascades: {
    id: 'sweet_cascades',
    name: 'Sweet Cascades',
    desc: 'Gain +1 Swing once per turn whenever a gem cascade pops!',
    badge: '+1 SWING',
    color: '#ff85b3'
  },
  big_boom: {
    id: 'big_boom',
    name: 'Mega Bomb Blast',
    desc: 'Bomb Crates detonate in a big 5x5 star burst!',
    badge: '5x5 BOOM',
    color: '#ff7066'
  },
  rocket_mania: {
    id: 'rocket_mania',
    name: 'Rocket Mania',
    desc: 'More Drill Rockets spawn in every stage!',
    badge: 'ROCKETS+',
    color: '#ffa066'
  },
  twin_strike: {
    id: 'twin_strike',
    name: 'Twin Pickaxe',
    desc: 'Every 4th swing also smashes an extra adjacent block!',
    badge: '2x HIT',
    color: '#ffd43b'
  },
  slime_buster: {
    id: 'slime_buster',
    name: 'Critter Cuddles',
    desc: 'Squishing Slimes or Beetles grants +2 Swings & extra coins!',
    badge: '+2 SWING',
    color: '#63e6be'
  },
  golden_paws: {
    id: 'golden_paws',
    name: 'Golden Paws',
    desc: '+40% bonus coins from all gems, chests, and vaults!',
    badge: '+40% $',
    color: '#ffe066'
  },
  rainbow_luck: {
    id: 'rainbow_luck',
    name: 'Rainbow Luck',
    desc: 'More Rainbow Star Gems appear on every floor!',
    badge: 'STARS+',
    color: '#b197fc'
  },
  bouncy_boots: {
    id: 'bouncy_boots',
    name: 'Bouncy Boots',
    desc: '+4 Max Swings immediately and at the start of every stage!',
    badge: '+4 MAX',
    color: '#74c0fc'
  },
  chain_spark: {
    id: 'chain_spark',
    name: 'Chain Spark',
    desc: 'Every gem match zaps and cracks a random nearby stone!',
    badge: 'ZAP!',
    color: '#91a7ff'
  },
  boss_crusher: {
    id: 'boss_crusher',
    name: 'Boss Crusher',
    desc: 'Deal +2 bonus damage to World Bosses from any hit or cascade!',
    badge: 'BOSS +2',
    color: '#ff8787'
  },
  mega_magnet: {
    id: 'mega_magnet',
    name: 'Magnet Charm',
    desc: 'Tapping Berry Crates & Treasure Chests costs 0 Swings!',
    badge: 'FREE LOOT',
    color: '#66d9e8'
  },
  sugar_rush: {
    id: 'sugar_rush',
    name: 'Sugar Rush',
    desc: 'Reaching a x3 cascade fires a free Row Drill across the board!',
    badge: 'x3 DRILL',
    color: '#faa2c1'
  }
};

export const PERK_ORDER: PerkId[] = Object.keys(PERKS) as PerkId[];

export interface UpgradeConfig {
  key: UpgradeKey;
  name: string;
  desc: string;
  costs: number[];
  values: number[];
  labels: string[];
  accent: string;
}

export const PERM_UPGRADES: Record<UpgradeKey, UpgradeConfig> = {
  pickaxe: {
    key: 'pickaxe',
    name: 'Pickaxe Power',
    desc: 'Break thick stones in fewer swings',
    costs: [0, 55, 140, 290, 520, 880, 1400, 2200],
    values: [1, 2, 3, 4, 5, 6, 8, 10],
    labels: ['1 DMG', '2 DMG', '3 DMG', '4 DMG', '5 DMG', '6 DMG', '8 DMG', '10 DMG'],
    accent: '#ffd43b'
  },
  stamina: {
    key: 'stamina',
    name: 'Stamina Snacks',
    desc: 'More swings per stage',
    costs: [0, 50, 125, 260, 480, 820, 1300, 2000],
    values: [26, 29, 32, 35, 38, 42, 46, 50],
    labels: ['26 Swings', '29 Swings', '32 Swings', '35 Swings', '38 Swings', '42 Swings', '46 Swings', '50 Swings'],
    accent: '#ff85b3'
  },
  luck: {
    key: 'luck',
    name: 'Lucky Sparkles',
    desc: 'More Bombs, Rockets & Rainbow Stars',
    costs: [0, 60, 150, 310, 560, 940, 1500, 2400],
    values: [1, 2, 3, 4, 5, 6, 7, 8],
    labels: ['Lv.1', 'Lv.2', 'Lv.3', 'Lv.4', 'Lv.5', 'Lv.6', 'Lv.7', 'Lv.8'],
    accent: '#75ebff'
  },
  greed: {
    key: 'greed',
    name: 'Vault Greed',
    desc: 'Boost all coin payouts',
    costs: [0, 65, 160, 330, 600, 1000, 1600, 2500],
    values: [1.0, 1.25, 1.5, 1.8, 2.15, 2.55, 3.0, 3.6],
    labels: ['1.0x $', '1.25x $', '1.5x $', '1.8x $', '2.15x $', '2.55x $', '3.0x $', '3.6x $'],
    accent: '#63e6be'
  }
};

export const UPGRADE_ORDER: UpgradeKey[] = ['pickaxe', 'stamina', 'luck', 'greed'];
