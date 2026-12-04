export type BiomeId = 'meadow' | 'crystal' | 'hollow' | 'starlight';

export type GemColor = 'strawberry' | 'sky' | 'lemon' | 'mint' | 'grape';

export type CellKind =
  | 'empty'
  | 'dirt'
  | 'stone'
  | 'gem'
  | 'boulder'
  | 'bomb'
  | 'rocket_h'
  | 'rocket_v'
  | 'rainbow'
  | 'berry'
  | 'chest'
  | 'slime'
  | 'beetle'
  | 'vault'
  | 'boss_part';

export interface Cell {
  id: number;
  kind: CellKind;
  hp: number;
  maxHp: number;
  color?: GemColor;
  variant: number;
  yOffset: number;
  scaleX: number;
  scaleY: number;
  flash: number;
}

export type BossSpriteKey = 'boss_slime' | 'boss_crab' | 'boss_shroom' | 'boss_dragon';

export interface BossState {
  name: string;
  spriteKey: BossSpriteKey;
  row: number;
  col: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  hurtFlash: number;
  bounce: number;
}

export type PerkId =
  | 'sweet_cascades'
  | 'big_boom'
  | 'rocket_mania'
  | 'twin_strike'
  | 'slime_buster'
  | 'golden_paws'
  | 'rainbow_luck'
  | 'bouncy_boots'
  | 'chain_spark'
  | 'boss_crusher'
  | 'mega_magnet'
  | 'sugar_rush';

export interface PerkDef {
  id: PerkId;
  name: string;
  desc: string;
  badge: string;
  color: string;
}

export type UpgradeKey = 'pickaxe' | 'stamina' | 'luck' | 'greed';

export type ScreenMode = 'camp' | 'playing' | 'perk_pick' | 'run_over';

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
  scale: number;
}

export interface LaserBeam {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SaveData {
  version: number;
  totalCoins: number;
  bestStage: number;
  unlockedCheckpoints: number[];
  upgrades: Record<UpgradeKey, number>;
}
