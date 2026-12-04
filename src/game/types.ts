export type BiomeId = 'topsoil' | 'clay' | 'moss' | 'crystal' | 'magma';

export type TileKind =
  | 'empty'
  | 'dirt'
  | 'stone'
  | 'boulder'
  | 'obsidian'
  | 'bedrock'
  | 'gas'
  | 'lava'
  | 'geode'
  | 'chest'
  | 'tnt'
  | 'lantern';

export type CaveProp = 'shroom' | 'vine' | 'beam' | 'crystal_tuft';

export type OreId =
  | 'coal'
  | 'copper'
  | 'amber'
  | 'iron'
  | 'silver'
  | 'topaz'
  | 'gold'
  | 'emerald'
  | 'moonstone'
  | 'ruby'
  | 'sapphire'
  | 'star_quartz'
  | 'diamond'
  | 'sunstone'
  | 'core_crystal';

export type RelicId =
  | 'ammonite'
  | 'golden_acorn'
  | 'glow_shroom'
  | 'dino_tooth'
  | 'ancient_gear'
  | 'crystal_crown'
  | 'meteor_shard'
  | 'earth_heart';

export type UpgradeKey = 'drill' | 'fuel' | 'cargo' | 'jetpack' | 'hull';
export type ConsumableKey = 'bomb' | 'warp' | 'repair';
export type CardinalDir = 'left' | 'right' | 'up' | 'down';

export type QuestGoalType =
  | 'mine_ore'
  | 'dig_blocks'
  | 'reach_depth'
  | 'crack_geode'
  | 'sell_coins'
  | 'buy_upgrade'
  | 'find_relic';

export interface QuestDef {
  id: string;
  title: string;
  type: QuestGoalType;
  target: number;
  oreId?: OreId;
  rewardCoins: number;
  rewardItem?: ConsumableKey;
}

export interface Tile {
  kind: TileKind;
  biome: BiomeId;
  ore?: OreId;
  relic?: RelicId;
  prop?: CaveProp;
  hardness: number;
  minDrillTier: number;
  variant: number;
}

export interface EmoteBubble {
  icon: 'heart' | 'sparkle' | 'sweat' | 'star' | 'boom';
  life: number;
  maxLife: number;
}

export interface FlyingOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  highlight: string;
  target: 'player' | 'hud_coins';
  life: number;
  maxLife: number;
  size: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  grounded: boolean;
  state: 'free' | 'digging';
  digStartX: number;
  digStartY: number;
  digTargetCol: number;
  digTargetRow: number;
  digProgress: number;
  digDuration: number;
  digDir: CardinalDir;
  fuel: number;
  maxFuel: number;
  hull: number;
  maxHull: number;
  cargo: OreId[];
  coins: number;
  upgrades: Record<UpgradeKey, number>;
  items: Record<ConsumableKey, number>;
  relicsFound: RelicId[];
  maxDepthReached: number;
  unlockedCheckpoints: number[];
  totalEarned: number;
  animTime: number;
  hurtFlash: number;
  scaleX: number;
  scaleY: number;
  combo: number;
  comboTimer: number;
  feverCharge: number;
  feverTimer: number;
  questIndex: number;
  questProgress: number;
  emote: EmoteBubble | null;
  totalUpgradesBought: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  vy: number;
}

export interface ToastBanner {
  title: string;
  subtitle: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TileDiff {
  col: number;
  row: number;
  kind: TileKind;
  ore?: OreId;
  relic?: RelicId;
  prop?: CaveProp;
}

export interface SaveData {
  version: number;
  seed: number;
  diffs: TileDiff[];
  player: {
    x: number;
    y: number;
    fuel: number;
    hull: number;
    cargo: OreId[];
    coins: number;
    upgrades: Record<UpgradeKey, number>;
    items: Record<ConsumableKey, number>;
    relicsFound: RelicId[];
    maxDepthReached: number;
    unlockedCheckpoints: number[];
    totalEarned: number;
    questIndex: number;
    questProgress: number;
    totalUpgradesBought: number;
    feverCharge: number;
  };
}
