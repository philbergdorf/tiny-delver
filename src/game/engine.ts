import { sound } from './audio';
import {
  BIOMES,
  CONSUMABLES,
  ELEVATOR_CHECKPOINTS,
  LIGHT_RADII,
  ORES,
  QUESTS,
  RELICS,
  SAVE_STORAGE_KEY,
  SPAWN_X,
  SPAWN_Y,
  SURFACE_BUILDINGS,
  UPGRADES,
  WORLD_DEPTH,
  WORLD_WIDTH,
  getBiomeForRow
} from './config';
import type { InputSnapshot } from './input';
import type {
  CardinalDir,
  ConsumableKey,
  EmoteBubble,
  FloatingText,
  FlyingOrb,
  OreId,
  Particle,
  PlayerState,
  QuestDef,
  QuestGoalType,
  SaveData,
  Tile,
  ToastBanner,
  UpgradeKey
} from './types';
import { applyWorldDiffs, generateWorld, serializeWorldDiffs } from './world';

const GRAVITY = 15.2;
const MAX_FALL_SPEED = 14.5;
const SAFE_LAND_SPEED = 12.5;
const MOVE_SPEED = 5.6;

const HITBOX_PAD_X = 0.16;
const HITBOX_PAD_TOP = 0.12;
const HITBOX_PAD_BOT = 0.01;

export class GameEngine {
  public seed: number;
  public grid: Tile[][];
  public player: PlayerState;
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public flyingOrbs: FlyingOrb[] = [];
  public toast: ToastBanner | null = null;
  public shakeTime = 0;
  public shakePower = 0;

  private hitstopTimer = 0;
  private clinkCooldown = 0;
  private surfaceCooldown = 0;
  private outOfFuelTimer = 0;
  private autoSaveTimer = 0;
  private lastMilestoneDepth = 0;
  private onStateChange?: () => void;

  constructor(onStateChange?: () => void) {
    this.onStateChange = onStateChange;
    const loaded = this.loadFromStorage();
    if (loaded) {
      this.seed = loaded.seed;
      this.grid = generateWorld(this.seed);
      applyWorldDiffs(this.grid, loaded.diffs);
      this.player = this.hydratePlayer(loaded.player);
      this.lastMilestoneDepth = this.player.maxDepthReached;
    } else {
      this.seed = Math.floor(Date.now() % 1000000) + 1337;
      this.grid = generateWorld(this.seed);
      this.player = this.createFreshPlayer();
    }
  }

  private createFreshPlayer(): PlayerState {
    return {
      x: SPAWN_X,
      y: SPAWN_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      state: 'free',
      digStartX: SPAWN_X,
      digStartY: SPAWN_Y,
      digTargetCol: SPAWN_X,
      digTargetRow: 0,
      digProgress: 0,
      digDuration: 0.3,
      digDir: 'down',
      fuel: UPGRADES.fuel.values[0],
      maxFuel: UPGRADES.fuel.values[0],
      hull: UPGRADES.hull.values[0],
      maxHull: UPGRADES.hull.values[0],
      cargo: [],
      coins: 0,
      upgrades: { drill: 1, fuel: 1, cargo: 1, jetpack: 1, hull: 1 },
      items: { bomb: 1, warp: 0, repair: 1 },
      relicsFound: [],
      maxDepthReached: 0,
      unlockedCheckpoints: [],
      totalEarned: 0,
      animTime: 0,
      hurtFlash: 0,
      scaleX: 1,
      scaleY: 1,
      combo: 0,
      comboTimer: 0,
      feverCharge: 0,
      feverTimer: 0,
      questIndex: 0,
      questProgress: 0,
      emote: null,
      totalUpgradesBought: 0
    };
  }

  private hydratePlayer(saved: SaveData['player']): PlayerState {
    const fresh = this.createFreshPlayer();
    const upgrades = { ...fresh.upgrades, ...saved.upgrades };
    const maxFuel = UPGRADES.fuel.values[Math.min(5, Math.max(0, upgrades.fuel - 1))];
    const maxHull = UPGRADES.hull.values[Math.min(5, Math.max(0, upgrades.hull - 1))];
    return {
      ...fresh,
      x: saved.x ?? SPAWN_X,
      y: saved.y ?? SPAWN_Y,
      fuel: Math.min(maxFuel, saved.fuel ?? maxFuel),
      maxFuel,
      hull: Math.min(maxHull, saved.hull ?? maxHull),
      maxHull,
      cargo: Array.isArray(saved.cargo) ? saved.cargo : [],
      coins: saved.coins ?? 0,
      upgrades,
      items: { ...fresh.items, ...saved.items },
      relicsFound: Array.isArray(saved.relicsFound) ? saved.relicsFound : [],
      maxDepthReached: saved.maxDepthReached ?? 0,
      unlockedCheckpoints: Array.isArray(saved.unlockedCheckpoints)
        ? saved.unlockedCheckpoints
        : [],
      totalEarned: saved.totalEarned ?? 0,
      questIndex: Math.min(QUESTS.length, Math.max(0, saved.questIndex ?? 0)),
      questProgress: saved.questProgress ?? 0,
      totalUpgradesBought: saved.totalUpgradesBought ?? 0,
      feverCharge: Math.min(99, Math.max(0, saved.feverCharge ?? 0))
    };
  }

  public getActiveQuest(): QuestDef | null {
    return QUESTS[this.player.questIndex] ?? null;
  }

  public getMaxCargo(): number {
    const idx = Math.min(5, Math.max(0, this.player.upgrades.cargo - 1));
    return UPGRADES.cargo.values[idx];
  }

  public getDrillPower(): number {
    const idx = Math.min(5, Math.max(0, this.player.upgrades.drill - 1));
    const base = UPGRADES.drill.values[idx];
    return this.player.feverTimer > 0 ? base * 2.2 : base;
  }

  public getJetpackPower(): number {
    const idx = Math.min(5, Math.max(0, this.player.upgrades.jetpack - 1));
    return UPGRADES.jetpack.values[idx];
  }

  public getLightRadius(): number {
    const idx = Math.min(5, Math.max(0, this.player.upgrades.hull - 1));
    return LIGHT_RADII[idx] + (this.player.feverTimer > 0 ? 1.4 : 0);
  }

  public getCargoValue(): number {
    let sum = 0;
    for (const ore of this.player.cargo) {
      sum += ORES[ore].value;
    }
    return sum;
  }

  public getCurrentDepth(): number {
    return Math.max(0, Math.floor(this.player.y + 1));
  }

  public isOnSurface(): boolean {
    return this.player.y <= -0.5;
  }

  public getNearbyBuilding(): 'fuelPump' | 'oreStand' | 'workshop' | 'elevator' | null {
    if (!this.isOnSurface()) return null;
    const cx = this.player.x + 0.5;
    if (cx >= SURFACE_BUILDINGS.fuelPump.minCol && cx <= SURFACE_BUILDINGS.fuelPump.maxCol) {
      return 'fuelPump';
    }
    if (cx >= SURFACE_BUILDINGS.oreStand.minCol && cx <= SURFACE_BUILDINGS.oreStand.maxCol) {
      return 'oreStand';
    }
    if (cx >= SURFACE_BUILDINGS.workshop.minCol && cx <= SURFACE_BUILDINGS.workshop.maxCol) {
      return 'workshop';
    }
    if (cx >= SURFACE_BUILDINGS.elevator.minCol && cx <= SURFACE_BUILDINGS.elevator.maxCol) {
      return 'elevator';
    }
    return null;
  }

  public update(rawDt: number, input: InputSnapshot): void {
    const dt = Math.max(0, Math.min(rawDt, 0.05));
    const p = this.player;
    p.animTime += dt;

    // Brief hitstop freeze-frame for punchy breaks
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      return;
    }

    // Spring squash & stretch back to (1, 1)
    const spring = 1 - Math.exp(-16 * dt);
    p.scaleX += (1 - p.scaleX) * spring;
    p.scaleY += (1 - p.scaleY) * spring;

    if (p.hurtFlash > 0) p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.clinkCooldown > 0) this.clinkCooldown -= dt;
    if (this.surfaceCooldown > 0) this.surfaceCooldown -= dt;

    if (p.comboTimer > 0) {
      p.comboTimer -= dt;
      if (p.comboTimer <= 0) p.combo = 0;
    }

    if (p.feverTimer > 0) {
      p.feverTimer = Math.max(0, p.feverTimer - dt);
      if (Math.random() < 0.4) {
        this.particles.push({
          x: p.x + 0.5 + (Math.random() - 0.5) * 0.6,
          y: p.y + 0.5 + (Math.random() - 0.5) * 0.6,
          vx: (Math.random() - 0.5) * 1.8,
          vy: -1 - Math.random() * 1.5,
          size: 3,
          color: Math.random() < 0.5 ? '#ffe066' : '#ff85c0',
          life: 0.35,
          maxLife: 0.35,
          gravity: 1
        });
      }
    }

    if (p.emote) {
      p.emote.life -= dt;
      if (p.emote.life <= 0) p.emote = null;
    }

    if (this.toast) {
      this.toast.life -= dt;
      if (this.toast.life <= 0) this.toast = null;
    }

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateFlyingOrbs(dt);

    if (p.state === 'digging') {
      this.updateDigging(dt);
    } else {
      this.updateFreeMovement(dt, input);
    }

    // Track max depth, biomes, and checkpoints
    const depth = this.getCurrentDepth();
    if (depth > p.maxDepthReached) {
      p.maxDepthReached = depth;
      this.checkMilestones(depth);
      this.advanceQuestAbsolute('reach_depth', depth);
    }

    // Surface interactions
    if (this.isOnSurface()) {
      this.outOfFuelTimer = 0;
      this.handleSurfaceProximity();
    } else if (p.fuel <= 0) {
      this.outOfFuelTimer += dt;
      if (this.outOfFuelTimer > 1.6) {
        this.triggerRescue('Out of Fuel!');
      }
    } else {
      this.outOfFuelTimer = 0;
    }

    if (p.hull <= 0) {
      this.triggerRescue('Hull Cracked!');
    }

    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 12) {
      this.autoSaveTimer = 0;
      this.saveToStorage();
    }
  }

  private updateFreeMovement(dt: number, input: InputSnapshot): void {
    const p = this.player;

    if (input.moveX < -0.1) p.facing = -1;
    if (input.moveX > 0.1) p.facing = 1;

    const targetVx = input.moveX * MOVE_SPEED;
    const accel = p.grounded ? 38 : 26;
    if (p.vx < targetVx) {
      p.vx = Math.min(targetVx, p.vx + accel * dt);
    } else if (p.vx > targetVx) {
      p.vx = Math.max(targetVx, p.vx - accel * dt);
    }

    if (input.jetpack && (p.fuel > 0 || p.feverTimer > 0)) {
      const jp = this.getJetpackPower();
      const thrust = 24.5 + (jp - 1) * 7.5;
      p.vy -= thrust * dt;
      const maxUp = -(6.2 + (jp - 1) * 2.4);
      if (p.vy < maxUp) p.vy = maxUp;

      if (!this.isOnSurface() && p.feverTimer <= 0) {
        const drainRate = 5.0 / jp;
        p.fuel = Math.max(0, p.fuel - drainRate * dt);
      }
      sound.playJetpackTick();

      if (p.grounded) {
        p.scaleX = 0.86;
        p.scaleY = 1.16;
      }

      if (Math.random() < 0.6) {
        this.particles.push({
          x: p.x + 0.5 + (Math.random() - 0.5) * 0.25,
          y: p.y + 0.88,
          vx: (Math.random() - 0.5) * 1.4,
          vy: 2.0 + Math.random() * 1.8,
          size: 3,
          color: Math.random() < 0.5 ? '#ff922b' : '#ffe066',
          life: 0.24,
          maxLife: 0.24,
          gravity: 1
        });
      }
    } else {
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);
    }

    // Move horizontally & collide
    const nextX = p.x + p.vx * dt;
    if (!this.collidesAt(nextX, p.y)) {
      p.x = nextX;
    } else {
      // Auto-ledge-hop assist when jetpacking near the top lip of a shaft!
      if (
        input.jetpack &&
        p.y > -1.0 &&
        p.y < 0.45 &&
        !this.collidesAt(nextX, -1.0)
      ) {
        p.y = -1.0;
        p.x = nextX;
        p.vy = Math.min(0, p.vy);
        p.grounded = true;
      } else {
        p.vx = 0;
      }
    }
    p.x = Math.max(1, Math.min(WORLD_WIDTH - 2, p.x));

    // Move vertically & collide
    const prevVy = p.vy;
    const nextY = p.y + p.vy * dt;
    if (!this.collidesAt(p.x, nextY)) {
      p.y = nextY;
      p.grounded = false;
    } else {
      if (p.vy > 0) {
        const feetRow = Math.floor(nextY + 1 - HITBOX_PAD_BOT);
        p.y = feetRow - 1;
        if (!p.grounded && prevVy > 3.5) {
          p.scaleX = 1.24;
          p.scaleY = 0.78;
        }
        p.grounded = true;
        if (prevVy > SAFE_LAND_SPEED) {
          const dmg = Math.round((prevVy - SAFE_LAND_SPEED) * 5.0);
          this.applyDamage(dmg, 'Ouch!');
        }
      } else {
        const headRow = Math.floor(nextY + HITBOX_PAD_TOP);
        p.y = headRow + 1 - HITBOX_PAD_TOP + 0.001;
      }
      p.vy = 0;
    }

    if (p.y < -3.5) {
      p.y = -3.5;
      p.vy = Math.max(0, p.vy);
    }

    if (p.grounded && input.digDir && input.digDir !== 'up') {
      this.tryStartDig(input.digDir);
    }
  }

  private isSolid(col: number, row: number): boolean {
    if (col < 0 || col >= WORLD_WIDTH) return true;
    if (row < 0) return false;
    if (row >= WORLD_DEPTH) return true;
    return this.grid[row][col].kind !== 'empty';
  }

  private collidesAt(x: number, y: number): boolean {
    const left = x + HITBOX_PAD_X;
    const right = x + 1 - HITBOX_PAD_X;
    const top = y + HITBOX_PAD_TOP;
    const bottom = y + 1 - HITBOX_PAD_BOT;

    const c0 = Math.floor(left);
    const c1 = Math.floor(right - 0.0001);
    const r0 = Math.floor(top);
    const r1 = Math.floor(bottom - 0.0001);

    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (this.isSolid(c, r)) return true;
      }
    }
    return false;
  }

  private tryStartDig(dir: CardinalDir): void {
    const p = this.player;
    const centerCol = Math.floor(p.x + 0.5);
    const centerRow = Math.floor(p.y + 0.5);

    let targetCol = centerCol;
    let targetRow = centerRow;
    if (dir === 'down') targetRow += 1;
    if (dir === 'left') {
      targetCol -= 1;
      p.facing = -1;
    }
    if (dir === 'right') {
      targetCol += 1;
      p.facing = 1;
    }

    if (targetCol <= 0 || targetCol >= WORLD_WIDTH - 1 || targetRow < 0 || targetRow >= WORLD_DEPTH) {
      return;
    }

    const tile = this.grid[targetRow]?.[targetCol];
    if (!tile || tile.kind === 'empty') return;

    if (dir === 'left' && p.x - targetCol > 1.18) return;
    if (dir === 'right' && targetCol - p.x > 1.18) return;

    if (tile.kind === 'bedrock') {
      if (this.clinkCooldown <= 0) {
        this.clinkCooldown = 0.7;
        sound.playClink();
        this.addFloatingText(targetCol + 0.5, targetRow + 0.3, 'Bedrock!', '#b8afc7');
      }
      return;
    }

    const drillTier = p.upgrades.drill;
    if (tile.minDrillTier > drillTier) {
      if (this.clinkCooldown <= 0) {
        this.clinkCooldown = 0.7;
        sound.playClink();
        this.setEmote('sweat', 1.2);
        this.addFloatingText(
          targetCol + 0.5,
          targetRow + 0.2,
          `Need Drill Lv.${tile.minDrillTier}`,
          '#ff9292'
        );
      }
      return;
    }

    if (p.fuel <= 0 && !this.isOnSurface() && p.feverTimer <= 0) {
      return;
    }

    p.state = 'digging';
    p.digStartX = p.x;
    p.digStartY = p.y;
    p.digTargetCol = targetCol;
    p.digTargetRow = targetRow;
    p.digProgress = 0;
    p.digDir = dir;
    p.vx = 0;
    p.vy = 0;
    p.digDuration = Math.max(0.09, tile.hardness / this.getDrillPower());
  }

  private updateDigging(dt: number): void {
    const p = this.player;
    const tile = this.grid[p.digTargetRow]?.[p.digTargetCol];
    if (!tile || tile.kind === 'empty') {
      p.state = 'free';
      return;
    }

    p.digProgress += dt / p.digDuration;
    sound.playDigTick(Math.min(1, p.digProgress));

    if (p.feverTimer <= 0) {
      p.fuel = Math.max(0, p.fuel - 1.45 * dt);
    }

    const t = Math.min(1, p.digProgress);
    const ease = t * t * (3 - 2 * t);
    p.x = p.digStartX + (p.digTargetCol - p.digStartX) * ease;
    p.y = p.digStartY + (p.digTargetRow - p.digStartY) * ease;

    // Bouncy squash/stretch pulse while drilling
    const pulse = Math.sin(p.animTime * 28) * 0.08;
    p.scaleX = p.digDir === 'down' ? 1 + pulse : 1 - pulse;
    p.scaleY = p.digDir === 'down' ? 1 - pulse : 1 + pulse;

    if (Math.random() < 0.48) {
      const col = BIOMES[tile.biome].tileColors.accent;
      this.particles.push({
        x: p.digTargetCol + 0.5 + (Math.random() - 0.5) * 0.4,
        y: p.digTargetRow + 0.5 + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -1.5 - Math.random() * 2.5,
        size: 3,
        color: col,
        life: 0.28,
        maxLife: 0.28,
        gravity: 9
      });
    }

    if (p.digProgress >= 1) {
      this.completeDig(p.digTargetCol, p.digTargetRow);
      p.x = p.digTargetCol;
      p.y = p.digTargetRow;
      p.state = 'free';
      p.grounded = false;
      p.scaleX = 1.15;
      p.scaleY = 0.88;
    }
  }

  private completeDig(col: number, row: number): void {
    const tile = this.grid[row][col];
    const p = this.player;
    const biomeCfg = BIOMES[tile.biome];

    // Snapshot & clear first (prevents infinite recursion if TNT blasts neighbors)
    const kind = tile.kind;
    const ore = tile.ore;
    const relic = tile.relic;
    const biome = tile.biome;

    tile.kind = 'empty';
    tile.ore = undefined;
    tile.relic = undefined;
    tile.prop = undefined;

    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: col + 0.5,
        y: row + 0.5,
        vx: (Math.random() - 0.5) * 5.2,
        vy: -1.2 - Math.random() * 3.8,
        size: i % 2 === 0 ? 4 : 3,
        color: i % 3 === 0 ? biomeCfg.tileColors.highlight : biomeCfg.tileColors.base,
        life: 0.38,
        maxLife: 0.38,
        gravity: 11
      });
    }

    this.triggerShake(0.08, 2.2);
    sound.playBlockBreak();
    this.advanceQuest('dig_blocks', 1);

    if (kind === 'gas') {
      for (let i = 0; i < 12; i++) {
        this.particles.push({
          x: col + 0.5,
          y: row + 0.5,
          vx: (Math.random() - 0.5) * 4.5,
          vy: (Math.random() - 0.5) * 4.5,
          size: 5,
          color: '#5be38c',
          life: 0.55,
          maxLife: 0.55,
          gravity: -1.5
        });
      }
      this.applyDamage(14, 'Gas Puff!');
    } else if (kind === 'lava') {
      for (let i = 0; i < 12; i++) {
        this.particles.push({
          x: col + 0.5,
          y: row + 0.5,
          vx: (Math.random() - 0.5) * 5,
          vy: -1 - Math.random() * 4,
          size: 4,
          color: i % 2 === 0 ? '#ff7b29' : '#ffe066',
          life: 0.45,
          maxLife: 0.45,
          gravity: 8
        });
      }
      this.applyDamage(24, 'Hot Magma!');
    } else if (kind === 'geode') {
      this.openGeode(col, row, biome);
    } else if (kind === 'chest') {
      this.openChest(col, row, biome);
    } else if (kind === 'tnt') {
      this.detonateTntAt(col, row);
    } else if (kind === 'lantern') {
      p.fuel = Math.min(p.maxFuel, p.fuel + p.maxFuel * 0.35);
      p.hull = Math.min(p.maxHull, p.hull + p.maxHull * 0.2);
      this.addFeverCharge(35);
      sound.playRefuel();
      this.setEmote('heart', 1.4);
      this.addFloatingText(col + 0.5, row + 0.1, '+Fuel & Warmth!', '#ffe066');
      for (let i = 0; i < 12; i++) {
        this.particles.push({
          x: col + 0.5,
          y: row + 0.5,
          vx: (Math.random() - 0.5) * 4.5,
          vy: -1.5 - Math.random() * 3,
          size: 4,
          color: '#ffe066',
          life: 0.5,
          maxLife: 0.5,
          gravity: 4
        });
      }
    }

    if (ore) {
      this.collectOre(ore, col + 0.5, row + 0.25);
    }

    if (relic && !p.relicsFound.includes(relic)) {
      this.collectRelic(relic, col, row);
    }
  }

  private openGeode(col: number, row: number, biome: Tile['biome']): void {
    const p = this.player;
    this.hitstopTimer = 0.04;
    this.triggerShake(0.18, 4.5);
    sound.playGeodeCrack();
    this.setEmote('sparkle', 1.6);

    const biomeCfg = BIOMES[biome];
    const dustBonus = Math.round(25 * biomeCfg.hardnessMult);
    p.coins += dustBonus;
    p.totalEarned += dustBonus;
    this.addFeverCharge(35);
    this.bumpCombo();

    // Award 2 random biome ores
    const maxCargo = this.getMaxCargo();
    const rewardCount = 2;
    for (let i = 0; i < rewardCount; i++) {
      const pick = biomeCfg.ores[Math.floor(Math.random() * biomeCfg.ores.length)].id;
      const cfg = ORES[pick];
      if (p.cargo.length < maxCargo) {
        p.cargo.push(pick);
        this.advanceQuest('mine_ore', 1, pick);
      } else {
        p.coins += Math.round(cfg.value * 0.6);
        p.totalEarned += Math.round(cfg.value * 0.6);
      }
      this.spawnOrb(col + 0.5, row + 0.5, cfg.color, cfg.light, 'player');
    }

    for (let i = 0; i < 16; i++) {
      this.particles.push({
        x: col + 0.5,
        y: row + 0.5,
        vx: (Math.random() - 0.5) * 6.5,
        vy: -2 - Math.random() * 4,
        size: 4,
        color: i % 2 === 0 ? '#c77dff' : '#72efdd',
        life: 0.5,
        maxLife: 0.5,
        gravity: 9
      });
    }

    this.addFloatingText(col + 0.5, row, `GEODE! +$${dustBonus} +2 Gems`, '#e0aaff');
    this.advanceQuest('crack_geode', 1);
  }

  private openChest(col: number, row: number, biome: Tile['biome']): void {
    const p = this.player;
    this.hitstopTimer = 0.045;
    this.triggerShake(0.2, 5.0);
    sound.playChestOpen();
    this.setEmote('heart', 1.7);

    const mult = BIOMES[biome].hardnessMult;
    const coinReward = Math.round(65 * mult * mult);
    p.coins += coinReward;
    p.totalEarned += coinReward;
    this.addFeverCharge(40);
    this.bumpCombo();

    let itemMsg = '';
    if (Math.random() < 0.45) {
      const gift: ConsumableKey = Math.random() < 0.6 ? 'bomb' : 'repair';
      p.items[gift] += 1;
      itemMsg = ` +1 ${CONSUMABLES[gift].name}!`;
    }

    for (let i = 0; i < 8; i++) {
      this.spawnOrb(col + 0.5, row + 0.4, '#ffd43b', '#ffffff', 'hud_coins');
    }

    this.addFloatingText(col + 0.5, row - 0.1, `TREASURE +$${coinReward}${itemMsg}`, '#ffd43b');
  }

  private detonateTntAt(cc: number, cr: number): void {
    const p = this.player;
    this.hitstopTimer = 0.045;
    this.triggerShake(0.26, 6.5);
    sound.playBomb();
    this.setEmote('boom', 1.5);

    const queue: Array<[number, number]> = [[cc, cr]];
    const visited = new Set<string>([`${cc},${cr}`]);

    while (queue.length > 0) {
      const [bx, by] = queue.shift()!;
      for (let i = 0; i < 14; i++) {
        this.particles.push({
          x: bx + 0.5,
          y: by + 0.5,
          vx: (Math.random() - 0.5) * 9,
          vy: (Math.random() - 0.5) * 9,
          size: i % 2 === 0 ? 5 : 3,
          color: i % 3 === 0 ? '#ffe066' : '#ff6b4a',
          life: 0.46,
          maxLife: 0.46,
          gravity: 6
        });
      }

      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const r = by + dr;
          const c = bx + dc;
          if (r < 0 || r >= WORLD_DEPTH - 1 || c <= 0 || c >= WORLD_WIDTH - 1) continue;
          const key = `${c},${r}`;
          const t = this.grid[r][c];
          if (t.kind === 'empty' || t.kind === 'bedrock') continue;

          const wasTnt = t.kind === 'tnt';
          const wasGeode = t.kind === 'geode';
          const wasChest = t.kind === 'chest';
          const tBiome = t.biome;
          const tOre = t.ore;
          const tRelic = t.relic;

          t.kind = 'empty';
          t.ore = undefined;
          t.relic = undefined;
          t.prop = undefined;
          this.advanceQuest('dig_blocks', 1);

          if (wasTnt && !visited.has(key)) {
            visited.add(key);
            queue.push([c, r]);
          } else if (wasGeode) {
            this.openGeode(c, r, tBiome);
          } else if (wasChest) {
            this.openChest(c, r, tBiome);
          }
          if (tOre) {
            this.collectOre(tOre, c + 0.5, r + 0.25);
          }
          if (tRelic && !p.relicsFound.includes(tRelic)) {
            this.collectRelic(tRelic, c, r);
          }
        }
      }
    }

    this.addFloatingText(cc + 0.5, cr - 0.1, 'BOOM!', '#ffe066');
  }

  private collectRelic(relic: keyof typeof RELICS, col: number, row: number): void {
    const p = this.player;
    const cfg = RELICS[relic];
    p.relicsFound.push(relic);
    p.coins += cfg.bonus;
    p.totalEarned += cfg.bonus;
    sound.playRelic();
    this.setEmote('star', 2.0);
    this.showToast(`RELIC FOUND: ${cfg.name}!`, `Museum bounty +$${cfg.bonus}`, '#ffd43b', 4.0);
    this.addFloatingText(col + 0.5, row + 0.1, `+$${cfg.bonus} RELIC!`, '#ffd43b');
    this.advanceQuest('find_relic', 1);
    this.saveToStorage();
  }

  private collectOre(oreId: OreId, wx: number, wy: number): void {
    const p = this.player;
    const cfg = ORES[oreId];
    const maxCargo = this.getMaxCargo();

    this.bumpCombo();
    this.addFeverCharge(18);
    this.advanceQuest('mine_ore', 1, oreId);

    if (p.cargo.length < maxCargo) {
      p.cargo.push(oreId);
      sound.playOrePickup(p.combo);
      this.spawnOrb(wx, wy + 0.25, cfg.color, cfg.light, 'player');

      // Fever bonus coins right away!
      let label = `+$${cfg.value} ${cfg.name}`;
      if (p.feverTimer > 0) {
        const bonus = Math.round(cfg.value * 0.5);
        p.coins += bonus;
        p.totalEarned += bonus;
        label = `+$${cfg.value} (+$${bonus} FEVER!)`;
      } else if (p.combo >= 3) {
        label = `${cfg.name} x${p.combo}!`;
      }

      for (let i = 0; i < 6; i++) {
        this.particles.push({
          x: wx,
          y: wy + 0.25,
          vx: (Math.random() - 0.5) * 4,
          vy: -1.5 - Math.random() * 2.5,
          size: 3,
          color: cfg.light,
          life: 0.42,
          maxLife: 0.42,
          gravity: 6
        });
      }
      this.addFloatingText(wx, wy, label, cfg.light);
    } else {
      sound.playClink();
      this.setEmote('sweat', 1.2);
      this.addFloatingText(wx, wy, 'BAG FULL!', '#ffae42');
    }
  }

  private bumpCombo(): void {
    this.player.combo = Math.min(5, this.player.combo + 1);
    this.player.comboTimer = 3.2;
  }

  private addFeverCharge(amount: number): void {
    const p = this.player;
    if (p.feverTimer > 0) return;
    p.feverCharge = Math.min(100, p.feverCharge + amount);
    if (p.feverCharge >= 100) {
      p.feverCharge = 0;
      p.feverTimer = 8.0;
      sound.playFeverStart();
      this.setEmote('star', 2.0);
      this.showToast('FEVER DRILL!', '2.2x Speed · Free Fuel · +50% Bonus!', '#ffe066', 3.0);
    }
  }

  private advanceQuest(type: QuestGoalType, amount: number, oreId?: OreId): void {
    const q = this.getActiveQuest();
    if (!q || q.type !== type) return;
    if (type === 'mine_ore' && q.oreId && q.oreId !== oreId) return;

    this.player.questProgress += amount;
    if (this.player.questProgress >= q.target) {
      this.completeActiveQuest(q);
    }
  }

  private advanceQuestAbsolute(type: QuestGoalType, value: number): void {
    const q = this.getActiveQuest();
    if (!q || q.type !== type) return;
    if (value > this.player.questProgress) {
      this.player.questProgress = value;
    }
    if (this.player.questProgress >= q.target) {
      this.completeActiveQuest(q);
    }
  }

  private completeActiveQuest(q: QuestDef): void {
    const p = this.player;
    p.coins += q.rewardCoins;
    p.totalEarned += q.rewardCoins;
    let bonusLabel = `Reward +$${q.rewardCoins}`;
    if (q.rewardItem) {
      p.items[q.rewardItem] += 1;
      bonusLabel += ` & +1 ${CONSUMABLES[q.rewardItem].name}!`;
    }

    p.questIndex += 1;
    p.questProgress = 0;

    // Auto-check depth if the next quest is already a depth target below maxDepthReached
    const nextQ = this.getActiveQuest();
    if (nextQ && nextQ.type === 'reach_depth' && p.maxDepthReached > 0) {
      p.questProgress = Math.min(nextQ.target - 1, p.maxDepthReached);
    }

    sound.playQuestDone();
    this.setEmote('heart', 1.8);
    this.showToast(`QUEST COMPLETE!`, `${q.title} · ${bonusLabel}`, '#5be3a2', 3.4);
    this.saveToStorage();
    this.onStateChange?.();
  }

  private checkMilestones(depth: number): void {
    const p = this.player;
    for (const cp of ELEVATOR_CHECKPOINTS) {
      if (depth >= cp && !p.unlockedCheckpoints.includes(cp)) {
        p.unlockedCheckpoints.push(cp);
        p.unlockedCheckpoints.sort((a, b) => a - b);
        const biome = getBiomeForRow(cp);
        sound.playMilestone();
        this.showToast(
          `ELEVATOR ${cp}m UNLOCKED!`,
          `Welcome to ${biome.name}`,
          biome.badgeColor,
          3.6
        );
        this.saveToStorage();
      }
    }

    if (depth >= 145 && this.lastMilestoneDepth < 145) {
      sound.playRelic();
      this.showToast('STARLIGHT CORE REACHED!', 'You reached the heart of the earth!', '#ff7a59', 4.5);
    }
    this.lastMilestoneDepth = Math.max(this.lastMilestoneDepth, depth);
  }

  private handleSurfaceProximity(): void {
    if (this.surfaceCooldown > 0) return;
    const building = this.getNearbyBuilding();
    if (!building) return;

    if (building === 'oreStand' && this.player.cargo.length > 0) {
      this.sellCargo();
      this.surfaceCooldown = 0.5;
    } else if (building === 'fuelPump' && this.player.fuel < this.player.maxFuel - 1) {
      this.refuel();
      this.surfaceCooldown = 0.6;
    }
  }

  public sellCargo(): number {
    const p = this.player;
    if (p.cargo.length === 0) return 0;

    const count = p.cargo.length;
    const value = this.getCargoValue();
    p.cargo = [];
    p.coins += value;
    p.totalEarned += value;
    sound.playSellCoins(count);
    this.setEmote('heart', 1.5);
    for (let i = 0; i < Math.min(10, count + 2); i++) {
      this.spawnOrb(p.x + 0.5, p.y + 0.3, '#ffd43b', '#ffffff', 'hud_coins');
    }
    this.addFloatingText(p.x + 0.5, p.y - 0.1, `+$${value}!`, '#ffd43b');
    this.advanceQuest('sell_coins', value);
    this.saveToStorage();
    this.onStateChange?.();
    return value;
  }

  public refuel(): boolean {
    const p = this.player;
    const missing = p.maxFuel - p.fuel;
    if (missing < 0.5) return false;

    const cost = Math.ceil(missing * 0.2);
    if (p.coins >= cost) {
      p.coins -= cost;
      p.fuel = p.maxFuel;
      sound.playRefuel();
      this.addFloatingText(p.x + 0.5, p.y - 0.1, `Refueled -$${cost}`, '#5be3a2');
    } else if (p.coins > 0) {
      const affordableFuel = Math.min(missing, p.coins * 5);
      p.fuel = Math.min(p.maxFuel, p.fuel + affordableFuel);
      this.addFloatingText(p.x + 0.5, p.y - 0.1, `Fuel +${Math.round(affordableFuel)}L`, '#5be3a2');
      p.coins = 0;
      sound.playRefuel();
    } else {
      const emergencyTarget = Math.max(p.fuel, p.maxFuel * 0.65);
      if (emergencyTarget > p.fuel + 0.5) {
        p.fuel = emergencyTarget;
        sound.playRefuel();
        this.addFloatingText(p.x + 0.5, p.y - 0.1, 'Free Emergency Fuel!', '#78f5ff');
      } else {
        return false;
      }
    }

    if (p.hull < p.maxHull * 0.6) {
      p.hull = Math.min(p.maxHull, Math.round(p.maxHull * 0.6));
    }

    this.saveToStorage();
    this.onStateChange?.();
    return true;
  }

  public buyUpgrade(key: UpgradeKey): boolean {
    const p = this.player;
    const curLv = p.upgrades[key];
    if (curLv >= 6) return false;
    const cost = UPGRADES[key].costs[curLv];
    if (p.coins < cost) return false;

    p.coins -= cost;
    p.upgrades[key] = curLv + 1;
    p.totalUpgradesBought += 1;

    if (key === 'fuel') {
      p.maxFuel = UPGRADES.fuel.values[curLv];
      p.fuel = p.maxFuel;
    } else if (key === 'hull') {
      const prevMax = p.maxHull;
      p.maxHull = UPGRADES.hull.values[curLv];
      p.hull = Math.min(p.maxHull, p.hull + (p.maxHull - prevMax));
    }

    sound.playUpgrade();
    this.setEmote('sparkle', 1.6);
    this.showToast(`${UPGRADES[key].name} Lv.${curLv + 1}!`, UPGRADES[key].labels[curLv], '#78f5ff', 2.4);
    this.advanceQuest('buy_upgrade', 1);
    this.saveToStorage();
    this.onStateChange?.();
    return true;
  }

  public buyConsumable(key: ConsumableKey): boolean {
    const p = this.player;
    const cfg = CONSUMABLES[key];
    if (p.coins < cfg.cost) return false;
    p.coins -= cfg.cost;
    p.items[key] += 1;
    sound.playUpgrade();
    this.saveToStorage();
    this.onStateChange?.();
    return true;
  }

  public useBomb(): boolean {
    const p = this.player;
    if (p.items.bomb <= 0) return false;
    p.items.bomb -= 1;

    const cc = Math.floor(p.x + 0.5);
    const cr = Math.floor(p.y + 0.5);
    this.detonateTntAt(cc, cr);
    this.saveToStorage();
    this.onStateChange?.();
    return true;
  }

  public useWarp(): boolean {
    const p = this.player;
    if (p.items.warp <= 0 || this.isOnSurface()) return false;
    p.items.warp -= 1;
    p.state = 'free';
    p.x = SPAWN_X;
    p.y = SPAWN_Y;
    p.vx = 0;
    p.vy = 0;
    p.grounded = true;
    sound.playMilestone();
    this.setEmote('sparkle', 1.4);
    this.addFloatingText(SPAWN_X + 0.5, SPAWN_Y - 0.2, 'Warped Home!', '#78f5ff');
    this.saveToStorage();
    this.onStateChange?.();
    return true;
  }

  public useRepair(): boolean {
    const p = this.player;
    if (p.items.repair <= 0 || p.hull >= p.maxHull) return false;
    p.items.repair -= 1;
    p.hull = Math.min(p.maxHull, p.hull + 60);
    sound.playRefuel();
    this.setEmote('heart', 1.3);
    this.addFloatingText(p.x + 0.5, p.y - 0.1, '+60 Hull HP', '#5be3a2');
    this.saveToStorage();
    this.onStateChange?.();
    return true;
  }

  public useElevator(targetDepth: number): boolean {
    const p = this.player;
    if (!p.unlockedCheckpoints.includes(targetDepth)) return false;

    const col = 15;
    const landRow = Math.min(WORLD_DEPTH - 2, Math.max(1, targetDepth - 1));
    for (let r = landRow - 1; r <= landRow; r++) {
      if (r >= 0 && r < WORLD_DEPTH - 1) {
        const t = this.grid[r][col];
        if (t.kind !== 'bedrock') {
          t.kind = 'empty';
          t.ore = undefined;
          t.relic = undefined;
          t.prop = undefined;
        }
      }
    }

    p.state = 'free';
    p.x = col;
    p.y = landRow;
    p.vx = 0;
    p.vy = 0;
    p.grounded = false;
    sound.playMilestone();
    this.addFloatingText(col + 0.5, landRow - 0.2, `Arrived ${targetDepth}m!`, '#78f5ff');
    this.saveToStorage();
    this.onStateChange?.();
    return true;
  }

  private applyDamage(amount: number, reason: string): void {
    const p = this.player;
    p.hull = Math.max(0, p.hull - amount);
    p.hurtFlash = 0.28;
    sound.playHurt();
    this.setEmote('sweat', 1.2);
    this.triggerShake(0.18, 4.2);
    this.addFloatingText(p.x + 0.5, p.y - 0.15, `${reason} -${amount}HP`, '#ff6b6b');
  }

  private triggerRescue(reason: string): void {
    const p = this.player;
    const lost = Math.floor(p.cargo.length * 0.25);
    if (lost > 0) {
      p.cargo.splice(p.cargo.length - lost, lost);
    }
    p.state = 'free';
    p.x = SPAWN_X;
    p.y = SPAWN_Y;
    p.vx = 0;
    p.vy = 0;
    p.grounded = true;
    p.fuel = Math.max(p.fuel, Math.round(p.maxFuel * 0.6));
    p.hull = Math.max(30, Math.round(p.maxHull * 0.8));
    this.outOfFuelTimer = 0;

    sound.playHurt();
    this.setEmote('sweat', 1.6);
    this.showToast(
      `Rescue Drone Lifted You!`,
      lost > 0 ? `${reason} Dropped ${lost} ore on the way up.` : `${reason} Safe back at camp.`,
      '#ff8787',
      3.8
    );
    this.saveToStorage();
    this.onStateChange?.();
  }

  public resetWorld(): void {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore
    }
    this.seed = Math.floor(Date.now() % 1000000) + 2026;
    this.grid = generateWorld(this.seed);
    this.player = this.createFreshPlayer();
    this.particles = [];
    this.floatingTexts = [];
    this.flyingOrbs = [];
    this.lastMilestoneDepth = 0;
    this.showToast('Fresh Mine Ready!', 'Crack geodes, find relics & dig deep!', '#78f5ff', 3.0);
    this.saveToStorage();
    this.onStateChange?.();
  }

  public saveToStorage(): void {
    try {
      const p = this.player;
      const data: SaveData = {
        version: 2,
        seed: this.seed,
        diffs: serializeWorldDiffs(this.seed, this.grid),
        player: {
          x: Math.round(p.x * 100) / 100,
          y: Math.round(p.y * 100) / 100,
          fuel: Math.round(p.fuel * 10) / 10,
          hull: Math.round(p.hull),
          cargo: p.cargo,
          coins: p.coins,
          upgrades: p.upgrades,
          items: p.items,
          relicsFound: p.relicsFound,
          maxDepthReached: p.maxDepthReached,
          unlockedCheckpoints: p.unlockedCheckpoints,
          totalEarned: p.totalEarned,
          questIndex: p.questIndex,
          questProgress: p.questProgress,
          totalUpgradesBought: p.totalUpgradesBought,
          feverCharge: Math.round(p.feverCharge)
        }
      };
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore
    }
  }

  private loadFromStorage(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (!parsed || parsed.version !== 2 || typeof parsed.seed !== 'number') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  private setEmote(icon: EmoteBubble['icon'], duration = 1.4): void {
    this.player.emote = { icon, life: duration, maxLife: duration };
  }

  private spawnOrb(
    x: number,
    y: number,
    color: string,
    highlight: string,
    target: FlyingOrb['target']
  ): void {
    this.flyingOrbs.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 4.5,
      vy: -2.5 - Math.random() * 2.5,
      color,
      highlight,
      target,
      life: 0.45,
      maxLife: 0.45,
      size: target === 'hud_coins' ? 6 : 5
    });
  }

  private updateFlyingOrbs(dt: number): void {
    const p = this.player;
    for (let i = this.flyingOrbs.length - 1; i >= 0; i--) {
      const orb = this.flyingOrbs[i];
      orb.life -= dt;
      if (orb.life <= 0) {
        this.flyingOrbs.splice(i, 1);
        continue;
      }
      if (orb.target === 'player') {
        const tx = p.x + 0.5;
        const ty = p.y + 0.4;
        orb.vx += (tx - orb.x) * 28 * dt;
        orb.vy += (ty - orb.y) * 28 * dt;
      } else {
        orb.vy -= 14 * dt;
      }
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
    }
  }

  private triggerShake(duration: number, power: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakePower = Math.max(this.shakePower, power);
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
      vy: -1.1
    });
  }

  public showToast(title: string, subtitle: string, color: string, duration = 3.0): void {
    this.toast = { title, subtitle, color, life: duration, maxLife: duration };
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }
}
