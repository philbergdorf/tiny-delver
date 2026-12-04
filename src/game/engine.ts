import { sound } from './audio';
import {
  BIOMES,
  CONSUMABLES,
  ELEVATOR_CHECKPOINTS,
  LIGHT_RADII,
  ORES,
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
  FloatingText,
  OreId,
  Particle,
  PlayerState,
  SaveData,
  Tile,
  ToastBanner,
  UpgradeKey
} from './types';
import { applyWorldDiffs, generateWorld, serializeWorldDiffs } from './world';

const GRAVITY = 15.5;
const MAX_FALL_SPEED = 14.5;
const SAFE_LAND_SPEED = 10.8;
const MOVE_SPEED = 5.4;

const HITBOX_PAD_X = 0.16;
const HITBOX_PAD_TOP = 0.12;
const HITBOX_PAD_BOT = 0.01;

export class GameEngine {
  public seed: number;
  public grid: Tile[][];
  public player: PlayerState;
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public toast: ToastBanner | null = null;
  public shakeTime = 0;
  public shakePower = 0;

  private comboCount = 0;
  private comboTimer = 0;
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
      hurtFlash: 0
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
      totalEarned: saved.totalEarned ?? 0
    };
  }

  public getMaxCargo(): number {
    const idx = Math.min(5, Math.max(0, this.player.upgrades.cargo - 1));
    return UPGRADES.cargo.values[idx];
  }

  public getDrillPower(): number {
    const idx = Math.min(5, Math.max(0, this.player.upgrades.drill - 1));
    return UPGRADES.drill.values[idx];
  }

  public getJetpackPower(): number {
    const idx = Math.min(5, Math.max(0, this.player.upgrades.jetpack - 1));
    return UPGRADES.jetpack.values[idx];
  }

  public getLightRadius(): number {
    const idx = Math.min(5, Math.max(0, this.player.upgrades.hull - 1));
    return LIGHT_RADII[idx];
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
    if (p.hurtFlash > 0) p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.clinkCooldown > 0) this.clinkCooldown -= dt;
    if (this.surfaceCooldown > 0) this.surfaceCooldown -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    if (this.toast) {
      this.toast.life -= dt;
      if (this.toast.life <= 0) this.toast = null;
    }

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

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

    // Periodic autosave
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

    // Horizontal acceleration
    const targetVx = input.moveX * MOVE_SPEED;
    const accel = p.grounded ? 36 : 24;
    if (p.vx < targetVx) {
      p.vx = Math.min(targetVx, p.vx + accel * dt);
    } else if (p.vx > targetVx) {
      p.vx = Math.max(targetVx, p.vx - accel * dt);
    }

    // Vertical thrust (Jetpack) or gravity
    if (input.jetpack && p.fuel > 0) {
      const jp = this.getJetpackPower();
      const thrust = 23.5 + (jp - 1) * 7.5;
      p.vy -= thrust * dt;
      const maxUp = -(5.8 + (jp - 1) * 2.4);
      if (p.vy < maxUp) p.vy = maxUp;

      if (!this.isOnSurface()) {
        const drainRate = 5.4 / jp;
        p.fuel = Math.max(0, p.fuel - drainRate * dt);
      }
      sound.playJetpackTick();

      if (Math.random() < 0.55) {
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
      p.vx = 0;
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
        // Snap cleanly to top of ground tile
        const feetRow = Math.floor(nextY + 1 - HITBOX_PAD_BOT);
        p.y = feetRow - 1;
        p.grounded = true;
        if (prevVy > SAFE_LAND_SPEED) {
          const dmg = Math.round((prevVy - SAFE_LAND_SPEED) * 7.5);
          this.applyDamage(dmg, 'Hard Landing!');
        }
      } else {
        // Hit ceiling
        const headRow = Math.floor(nextY + HITBOX_PAD_TOP);
        p.y = headRow + 1 - HITBOX_PAD_TOP + 0.001;
      }
      p.vy = 0;
    }

    // Clamp top sky
    if (p.y < -3.5) {
      p.y = -3.5;
      p.vy = Math.max(0, p.vy);
    }

    // Check dig trigger when grounded and pushing into a solid tile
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

    // For side digging, ensure Pip is close enough to tile face
    if (dir === 'left' && p.x - targetCol > 1.18) return;
    if (dir === 'right' && targetCol - p.x > 1.18) return;

    if (tile.kind === 'bedrock') {
      if (this.clinkCooldown <= 0) {
        this.clinkCooldown = 0.7;
        sound.playClink();
        this.addFloatingText(targetCol + 0.5, targetRow + 0.3, 'Bedrock!', '#9da5b8');
      }
      return;
    }

    const drillTier = p.upgrades.drill;
    if (tile.minDrillTier > drillTier) {
      if (this.clinkCooldown <= 0) {
        this.clinkCooldown = 0.7;
        sound.playClink();
        this.addFloatingText(
          targetCol + 0.5,
          targetRow + 0.2,
          `Need Drill Lv.${tile.minDrillTier}`,
          '#ff8787'
        );
      }
      return;
    }

    if (p.fuel <= 0 && !this.isOnSurface()) {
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
    p.digDuration = Math.max(0.11, tile.hardness / this.getDrillPower());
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

    // Gentle fuel burn per dig
    const digFuelRate = 1.65;
    p.fuel = Math.max(0, p.fuel - digFuelRate * dt);

    // Smoothly glide Pip into target tile
    const t = Math.min(1, p.digProgress);
    const ease = t * t * (3 - 2 * t);
    p.x = p.digStartX + (p.digTargetCol - p.digStartX) * ease;
    p.y = p.digStartY + (p.digTargetRow - p.digStartY) * ease;

    // Emit drill crumb particles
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
    }
  }

  private completeDig(col: number, row: number): void {
    const tile = this.grid[row][col];
    const p = this.player;
    const biomeCfg = BIOMES[tile.biome];

    // Burst debris
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: col + 0.5,
        y: row + 0.5,
        vx: (Math.random() - 0.5) * 5.2,
        vy: -1.2 - Math.random() * 3.8,
        size: i % 2 === 0 ? 4 : 3,
        color: i % 3 === 0 ? biomeCfg.tileColors.highlight : biomeCfg.tileColors.base,
        life: 0.4,
        maxLife: 0.4,
        gravity: 11
      });
    }

    this.triggerShake(0.08, 2.5);
    sound.playBlockBreak();

    // Hazards
    if (tile.kind === 'gas') {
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
      this.applyDamage(15, 'Gas Pocket!');
    } else if (tile.kind === 'lava') {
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
      this.applyDamage(28, 'Hot Magma!');
    }

    // Collect Ore
    if (tile.ore) {
      this.collectOre(tile.ore, col + 0.5, row + 0.25);
    }

    // Collect Relic
    if (tile.relic && !p.relicsFound.includes(tile.relic)) {
      const relic = RELICS[tile.relic];
      p.relicsFound.push(tile.relic);
      p.coins += relic.bonus;
      p.totalEarned += relic.bonus;
      sound.playRelic();
      this.showToast(`RELIC FOUND: ${relic.name}!`, `Museum bounty +$${relic.bonus}`, '#ffd43b', 4.0);
      this.addFloatingText(col + 0.5, row + 0.1, `+$${relic.bonus} RELIC!`, '#ffd43b');
      this.saveToStorage();
    }

    tile.kind = 'empty';
    tile.ore = undefined;
    tile.relic = undefined;
  }

  private collectOre(oreId: OreId, wx: number, wy: number): void {
    const p = this.player;
    const cfg = ORES[oreId];
    const maxCargo = this.getMaxCargo();

    if (p.cargo.length < maxCargo) {
      p.cargo.push(oreId);
      sound.playOrePickup(this.comboCount);
      this.comboCount = Math.min(7, this.comboCount + 1);
      this.comboTimer = 2.0;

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
      this.addFloatingText(wx, wy, `+$${cfg.value} ${cfg.name}`, cfg.light);
    } else {
      sound.playClink();
      this.addFloatingText(wx, wy, 'BAG FULL!', '#ffae42');
    }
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

    if (depth >= 220 && this.lastMilestoneDepth < 220) {
      sound.playRelic();
      this.showToast('CORE REACHED!', 'You reached the bottom of the world!', '#ff4fdb', 4.5);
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
    this.addFloatingText(p.x + 0.5, p.y - 0.1, `+$${value}!`, '#ffd43b');
    this.saveToStorage();
    this.onStateChange?.();
    return value;
  }

  public refuel(): boolean {
    const p = this.player;
    const missing = p.maxFuel - p.fuel;
    if (missing < 0.5) return false;

    const cost = Math.ceil(missing * 0.25);
    if (p.coins >= cost) {
      p.coins -= cost;
      p.fuel = p.maxFuel;
      sound.playRefuel();
      this.addFloatingText(p.x + 0.5, p.y - 0.1, `Refueled -$${cost}`, '#5be3a2');
    } else if (p.coins > 0) {
      const affordableFuel = Math.min(missing, p.coins * 4);
      p.fuel = Math.min(p.maxFuel, p.fuel + affordableFuel);
      this.addFloatingText(p.x + 0.5, p.y - 0.1, `Fuel +${Math.round(affordableFuel)}L`, '#5be3a2');
      p.coins = 0;
      sound.playRefuel();
    } else {
      // Friendly emergency free top-up to 65% so player can never soft-lock
      const emergencyTarget = Math.max(p.fuel, p.maxFuel * 0.65);
      if (emergencyTarget > p.fuel + 0.5) {
        p.fuel = emergencyTarget;
        sound.playRefuel();
        this.addFloatingText(p.x + 0.5, p.y - 0.1, 'Free Emergency Fuel!', '#78f5ff');
      } else {
        return false;
      }
    }

    // Small complimentary surface hull patch if injured
    if (p.hull < p.maxHull && p.hull < p.maxHull * 0.5) {
      p.hull = Math.min(p.maxHull, Math.round(p.maxHull * 0.5));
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

    if (key === 'fuel') {
      p.maxFuel = UPGRADES.fuel.values[curLv];
      p.fuel = p.maxFuel;
    } else if (key === 'hull') {
      const prevMax = p.maxHull;
      p.maxHull = UPGRADES.hull.values[curLv];
      p.hull = Math.min(p.maxHull, p.hull + (p.maxHull - prevMax));
    }

    sound.playUpgrade();
    this.showToast(`${UPGRADES[key].name} Lv.${curLv + 1}!`, UPGRADES[key].labels[curLv], '#78f5ff', 2.4);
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
    let blasted = 0;

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = cr + dr;
        const c = cc + dc;
        if (r < 0 || r >= WORLD_DEPTH - 1 || c <= 0 || c >= WORLD_WIDTH - 1) continue;
        const t = this.grid[r][c];
        if (t.kind === 'empty' || t.kind === 'bedrock') continue;

        if (t.ore) {
          this.collectOre(t.ore, c + 0.5, r + 0.25);
        }
        if (t.relic && !p.relicsFound.includes(t.relic)) {
          const relic = RELICS[t.relic];
          p.relicsFound.push(t.relic);
          p.coins += relic.bonus;
          p.totalEarned += relic.bonus;
          sound.playRelic();
          this.showToast(`RELIC FOUND: ${relic.name}!`, `+$${relic.bonus}`, '#ffd43b', 4.0);
        }
        t.kind = 'empty';
        t.ore = undefined;
        t.relic = undefined;
        blasted++;
      }
    }

    for (let i = 0; i < 20; i++) {
      this.particles.push({
        x: cc + 0.5,
        y: cr + 0.5,
        vx: (Math.random() - 0.5) * 9,
        vy: (Math.random() - 0.5) * 9,
        size: i % 2 === 0 ? 5 : 3,
        color: i % 3 === 0 ? '#ffe066' : '#ff6b4a',
        life: 0.45,
        maxLife: 0.45,
        gravity: 6
      });
    }

    this.triggerShake(0.24, 6);
    sound.playBomb();
    if (blasted === 0) {
      this.addFloatingText(cc + 0.5, cr, 'BOOM!', '#ffe066');
    }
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
    // Carve safe 2-high landing pocket
    for (let r = landRow - 1; r <= landRow; r++) {
      if (r >= 0 && r < WORLD_DEPTH - 1) {
        const t = this.grid[r][col];
        if (t.kind !== 'bedrock') {
          t.kind = 'empty';
          t.ore = undefined;
          t.relic = undefined;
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
    this.triggerShake(0.18, 4.5);
    this.addFloatingText(p.x + 0.5, p.y - 0.15, `${reason} -${amount}HP`, '#ff6b6b');
  }

  private triggerRescue(reason: string): void {
    const p = this.player;
    const lost = Math.floor(p.cargo.length * 0.3);
    if (lost > 0) {
      p.cargo.splice(p.cargo.length - lost, lost);
    }
    p.state = 'free';
    p.x = SPAWN_X;
    p.y = SPAWN_Y;
    p.vx = 0;
    p.vy = 0;
    p.grounded = true;
    p.fuel = Math.max(p.fuel, Math.round(p.maxFuel * 0.55));
    p.hull = Math.max(25, Math.round(p.maxHull * 0.75));
    this.outOfFuelTimer = 0;

    sound.playHurt();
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
    this.lastMilestoneDepth = 0;
    this.showToast('Fresh Mine Ready!', 'Dig down & discover buried relics!', '#78f5ff', 3.0);
    this.saveToStorage();
    this.onStateChange?.();
  }

  public saveToStorage(): void {
    try {
      const p = this.player;
      const data: SaveData = {
        version: 1,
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
          totalEarned: p.totalEarned
        }
      };
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }

  private loadFromStorage(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (!parsed || parsed.version !== 1 || typeof parsed.seed !== 'number') return null;
      return parsed;
    } catch {
      return null;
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
