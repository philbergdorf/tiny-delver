import { sound } from './audio';
import {
  GEM_COLORS,
  GEM_STYLES,
  GRID_COLS,
  PERKS,
  PERK_ORDER,
  PERM_UPGRADES,
  SAVE_STORAGE_KEY,
  getBiomeForStage
} from './config';
import { generateStage, makeCell } from './stageGen';
import type {
  BossState,
  Cell,
  FloatingText,
  GemColor,
  LaserBeam,
  Particle,
  PerkId,
  SaveData,
  ScreenMode,
  Shockwave,
  UpgradeKey
} from './types';

type ResolvePhase = 'idle' | 'falling' | 'matching';

const FALL_TYPES = new Set<Cell['kind']>([
  'gem',
  'boulder',
  'bomb',
  'rocket_h',
  'rocket_v',
  'rainbow',
  'berry',
  'chest',
  'slime',
  'beetle'
]);

export class MochiEngine {
  public screen: ScreenMode = 'camp';
  public stage = 1;
  public startStageChoice = 1;
  public rows = 14;
  public grid: Cell[][] = [];
  public boss: BossState | null = null;

  public swings = 26;
  public maxSwings = 26;
  public swingsTaken = 0;
  public runCoins = 0;
  public totalCoins = 0;
  public bestStage = 1;
  public bestCombo = 1;
  public unlockedCheckpoints: number[] = [1];

  public upgrades: Record<UpgradeKey, number> = {
    pickaxe: 1,
    stamina: 1,
    luck: 1,
    greed: 1
  };
  public activePerks: Record<PerkId, number> = {} as Record<PerkId, number>;
  public perkChoices: PerkId[] = [];
  public lastStageBonus = 0;

  // Mochi visual & logical coordinates (in grid cells)
  public mochiCol = 3;
  public mochiRow = 1;
  public mochiX = 3;
  public mochiY = 1;
  public mochiFacing: -1 | 1 = 1;
  public mochiScaleX = 1;
  public mochiScaleY = 1;
  public mochiSwingTimer = 0;

  public reachable = new Set<string>();
  public combo = 0;
  public animTime = 0;
  public shakeTime = 0;
  public shakePower = 0;
  public hitstopTimer = 0;

  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public lasers: LaserBeam[] = [];
  public shockwaves: Shockwave[] = [];

  private phase: ResolvePhase = 'idle';
  private phaseTimer = 0;
  private sweetCascadeUsedThisTurn = false;
  private fallenBoulders: Array<{ row: number; col: number }> = [];
  private onUiSync?: () => void;

  constructor(onUiSync?: () => void) {
    this.onUiSync = onUiSync;
    this.resetPerksMap();
    this.loadFromStorage();
    this.prepareStage(this.startStageChoice, true);
    this.screen = 'camp';
  }

  private resetPerksMap(): void {
    const map = {} as Record<PerkId, number>;
    for (const id of PERK_ORDER) map[id] = 0;
    this.activePerks = map;
  }

  public getPickaxeDamage(): number {
    const idx = Math.min(7, Math.max(0, this.upgrades.pickaxe - 1));
    return PERM_UPGRADES.pickaxe.values[idx];
  }

  public getBaseMaxSwings(): number {
    const idx = Math.min(7, Math.max(0, this.upgrades.stamina - 1));
    return PERM_UPGRADES.stamina.values[idx] + (this.activePerks.bouncy_boots || 0) * 4;
  }

  public getGreedMult(): number {
    const idx = Math.min(7, Math.max(0, this.upgrades.greed - 1));
    const base = PERM_UPGRADES.greed.values[idx];
    return base * (1 + (this.activePerks.golden_paws || 0) * 0.4);
  }

  public startRun(startStage = this.startStageChoice): void {
    sound.unlock();
    this.resetPerksMap();
    this.runCoins = 0;
    this.bestCombo = 1;
    this.swingsTaken = 0;
    this.stage = Math.max(1, startStage);
    this.prepareStage(this.stage, true);
    this.screen = 'playing';
    this.onUiSync?.();
  }

  public returnToCamp(): void {
    this.screen = 'camp';
    this.saveToStorage();
    this.onUiSync?.();
  }

  public buyUpgrade(key: UpgradeKey): boolean {
    const lv = this.upgrades[key];
    if (lv >= 8) return false;
    const cost = PERM_UPGRADES[key].costs[lv];
    if (this.totalCoins < cost) return false;
    this.totalCoins -= cost;
    this.upgrades[key] = lv + 1;
    sound.playUpgrade();
    this.saveToStorage();
    this.onUiSync?.();
    return true;
  }

  public pickPerk(perkId: PerkId): void {
    if (this.screen !== 'perk_pick') return;
    this.activePerks[perkId] = (this.activePerks[perkId] || 0) + 1;
    sound.playPerkPick();
    this.stage += 1;
    if (this.stage > this.bestStage) {
      this.bestStage = this.stage;
    }
    this.prepareStage(this.stage, true);
    this.screen = 'playing';
    this.saveToStorage();
    this.onUiSync?.();
  }

  private prepareStage(stageNum: number, refillSwings: boolean): void {
    const gen = generateStage(stageNum, this.upgrades.luck, this.activePerks);
    this.rows = gen.rows;
    this.grid = gen.grid;
    this.boss = gen.boss;

    this.mochiCol = 3;
    this.mochiRow = 1;
    this.mochiX = 3;
    this.mochiY = 1;
    this.mochiScaleX = 1;
    this.mochiScaleY = 1;
    this.mochiSwingTimer = 0;

    this.maxSwings = this.getBaseMaxSwings();
    if (refillSwings) {
      this.swings = this.maxSwings;
    }
    this.combo = 0;
    this.phase = 'idle';
    this.phaseTimer = 0;
    this.particles = [];
    this.floatingTexts = [];
    this.lasers = [];
    this.shockwaves = [];
    this.recomputeReachable();
  }

  public isBusy(): boolean {
    return this.phase !== 'idle' || this.screen !== 'playing';
  }

  public update(rawDt: number): void {
    const dt = Math.max(0, Math.min(rawDt, 0.05));
    this.animTime += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      return;
    }

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.mochiSwingTimer > 0) this.mochiSwingTimer = Math.max(0, this.mochiSwingTimer - dt);

    // Smooth Mochi visual hop & spring squash/stretch
    const hopLerp = 1 - Math.exp(-20 * dt);
    this.mochiX += (this.mochiCol - this.mochiX) * hopLerp;
    this.mochiY += (this.mochiRow - this.mochiY) * hopLerp;

    const spring = 1 - Math.exp(-16 * dt);
    this.mochiScaleX += (1 - this.mochiScaleX) * spring;
    this.mochiScaleY += (1 - this.mochiScaleY) * spring;

    if (this.boss) {
      if (this.boss.hurtFlash > 0) this.boss.hurtFlash = Math.max(0, this.boss.hurtFlash - dt);
      this.boss.bounce += (0 - this.boss.bounce) * spring;
    }

    // Animate cells (falling yOffset, landing squash, flash)
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = this.grid[r][c];
        if (cell.yOffset < 0) {
          cell.yOffset = Math.min(0, cell.yOffset + dt * 9.5);
          if (cell.yOffset === 0) {
            cell.scaleX = 1.18;
            cell.scaleY = 0.84;
          }
        }
        cell.scaleX += (1 - cell.scaleX) * spring;
        cell.scaleY += (1 - cell.scaleY) * spring;
        if (cell.flash > 0) cell.flash = Math.max(0, cell.flash - dt);
      }
    }

    this.updateEffects(dt);

    // Step-by-step cascade state machine
    if (this.phase === 'falling') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.processFallImpacts();
        if (this.checkMatchesAndPop()) {
          this.phase = 'matching';
          this.phaseTimer = 0.16;
        } else {
          this.finishTurn();
        }
      }
    } else if (this.phase === 'matching') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        if (this.applyGravityStep()) {
          this.phase = 'falling';
          this.phaseTimer = 0.14;
        } else if (this.checkMatchesAndPop()) {
          this.phase = 'matching';
          this.phaseTimer = 0.16;
        } else {
          this.finishTurn();
        }
      }
    }
  }

  public tapCell(col: number, row: number): boolean {
    if (this.screen !== 'playing' || this.phase !== 'idle') return false;
    if (row < 0 || row >= this.rows || col < 0 || col >= GRID_COLS) return false;
    sound.unlock();

    const cell = this.grid[row][col];

    // Tapping an empty reachable cell simply hops Mochi there for free!
    if (cell.kind === 'empty') {
      if (this.isEmptyReachable(col, row)) {
        if (col < this.mochiCol) this.mochiFacing = -1;
        else if (col > this.mochiCol) this.mochiFacing = 1;
        this.mochiCol = col;
        this.mochiRow = row;
        this.mochiScaleX = 1.18;
        this.mochiScaleY = 0.84;
        this.settleMochiToFloor();
        this.recomputeReachable();
        return true;
      }
      return false;
    }

    if (!this.reachable.has(`${col},${row}`)) return false;

    // Move Mochi to best adjacent empty tile facing target
    const stand = this.findBestStandCell(col, row);
    if (stand) {
      this.mochiCol = stand[0];
      this.mochiRow = stand[1];
    }
    if (col < this.mochiCol) this.mochiFacing = -1;
    else if (col > this.mochiCol) this.mochiFacing = 1;

    this.mochiSwingTimer = 0.18;
    this.mochiScaleX = 1.24;
    this.mochiScaleY = 0.78;
    this.combo = 0;
    this.sweetCascadeUsedThisTurn = false;

    // Magnet Charm makes tapping Berry or Chest free!
    const isFreeLoot =
      (this.activePerks.mega_magnet || 0) > 0 &&
      (cell.kind === 'berry' || cell.kind === 'chest');
    if (!isFreeLoot) {
      this.swings = Math.max(0, this.swings - 1);
      this.swingsTaken += 1;
    }

    this.hitCell(col, row, this.getPickaxeDamage(), true);

    // Twin Strike perk: every 4th swing also smashes an extra adjacent reachable block!
    if (
      (this.activePerks.twin_strike || 0) > 0 &&
      this.swingsTaken > 0 &&
      this.swingsTaken % 4 === 0 &&
      this.screen === 'playing'
    ) {
      const neighbors: Array<[number, number]> = [
        [col - 1, row],
        [col + 1, row],
        [col, row + 1]
      ];
      for (const [nc, nr] of neighbors) {
        const nt = this.grid[nr]?.[nc];
        if (nt && nt.kind !== 'empty' && nt.kind !== 'vault') {
          this.hitCell(nc, nr, this.getPickaxeDamage(), false);
          this.addFloatingText(nc + 0.5, nr + 0.2, 'TWIN HIT!', '#ffd43b');
          break;
        }
      }
    }

    if (this.screen === 'playing') {
      if (this.applyGravityStep()) {
        this.phase = 'falling';
        this.phaseTimer = 0.15;
      } else if (this.checkMatchesAndPop()) {
        this.phase = 'matching';
        this.phaseTimer = 0.16;
      } else {
        this.finishTurn();
      }
    }

    this.onUiSync?.();
    return true;
  }

  public moveOrDigDir(dc: number, dr: number): boolean {
    if (this.screen !== 'playing' || this.phase !== 'idle') return false;
    const tc = this.mochiCol + dc;
    const tr = this.mochiRow + dr;
    if (tc < 0 || tc >= GRID_COLS || tr < 0 || tr >= this.rows) return false;
    return this.tapCell(tc, tr);
  }

  private hitCell(col: number, row: number, dmg: number, fromDirectTap: boolean): void {
    const cell = this.grid[row]?.[col];
    if (!cell || cell.kind === 'empty') return;

    if (cell.kind === 'boss_part' && this.boss) {
      const totalDmg = dmg + (this.activePerks.boss_crusher || 0) * 2;
      this.damageBoss(totalDmg, col + 0.5, row + 0.5);
      return;
    }

    if (cell.kind === 'vault') {
      this.clearStageByVault(col, row);
      return;
    }

    cell.hp -= dmg;
    cell.flash = 0.14;
    cell.scaleX = 1.18;
    cell.scaleY = 0.84;

    if (cell.hp > 0) {
      sound.playStoneClack();
      this.spawnBurst(col + 0.5, row + 0.5, '#d8cee6', 5);
      return;
    }

    this.breakCell(col, row, fromDirectTap);
  }

  private breakCell(col: number, row: number, fromDirectTap: boolean): void {
    const cell = this.grid[row]?.[col];
    if (!cell || cell.kind === 'empty') return;

    const kind = cell.kind;
    const color = cell.color;
    this.grid[row][col] = makeCell('empty', 0, undefined, cell.variant);

    const biome = getBiomeForStage(this.stage);

    if (kind === 'dirt') {
      if (fromDirectTap) sound.playPickaxe();
      this.spawnBurst(col + 0.5, row + 0.5, biome.dirtLight, 7);
    } else if (kind === 'stone' || kind === 'boulder') {
      sound.playStoneClack();
      this.spawnBurst(col + 0.5, row + 0.5, biome.stoneLight, 9);
      this.awardCoins(4, col + 0.5, row + 0.3, false);
    } else if (kind === 'gem' && color) {
      sound.playCascade(Math.max(1, this.combo));
      const style = GEM_STYLES[color];
      this.spawnBurst(col + 0.5, row + 0.5, style.light, 9);
      this.awardCoins(8, col + 0.5, row + 0.3, true);
    } else if (kind === 'berry') {
      sound.playBerry();
      this.swings = Math.min(this.maxSwings + 10, this.swings + 3);
      this.spawnBurst(col + 0.5, row + 0.5, '#ff85b3', 10);
      this.addFloatingText(col + 0.5, row + 0.25, '+3 SWINGS!', '#ff9ebb', 1.15);
    } else if (kind === 'chest') {
      sound.playVaultClear();
      const val = Math.round((30 + this.stage * 10) * this.getGreedMult());
      this.runCoins += val;
      this.totalCoins += val;
      this.spawnBurst(col + 0.5, row + 0.5, '#ffd43b', 14);
      this.addFloatingText(col + 0.5, row + 0.2, `+$${val}!`, '#ffd43b', 1.2);
    } else if (kind === 'slime' || kind === 'beetle') {
      this.squishCritter(col, row, kind, false);
    } else if (kind === 'bomb') {
      this.detonateBomb(col, row);
    } else if (kind === 'rocket_h') {
      this.fireRocket(col, row, true);
    } else if (kind === 'rocket_v') {
      this.fireRocket(col, row, false);
    } else if (kind === 'rainbow') {
      this.triggerRainbowStar(col, row);
    } else if (kind === 'vault') {
      this.clearStageByVault(col, row);
    }
  }

  private squishCritter(col: number, row: number, kind: 'slime' | 'beetle', crushed: boolean): void {
    sound.playSquish();
    const baseVal = kind === 'beetle' ? 28 : 18;
    const mult = crushed ? 2 : 1;
    const bonusSwings = (this.activePerks.slime_buster || 0) * 2;
    if (bonusSwings > 0) {
      this.swings = Math.min(this.maxSwings + 10, this.swings + bonusSwings);
    }
    this.awardCoins(baseVal * mult, col + 0.5, row + 0.2, true);
    this.spawnBurst(col + 0.5, row + 0.5, kind === 'slime' ? '#75f0cb' : '#75c8ff', 12);
    const label = crushed ? 'SQUISH x2!' : bonusSwings > 0 ? `+${bonusSwings} SWING!` : 'BONK!';
    this.addFloatingText(col + 0.5, row + 0.1, label, '#75f0cb', 1.1);
  }

  private detonateBomb(bc: number, br: number): void {
    sound.playBomb();
    this.hitstopTimer = 0.04;
    this.triggerShake(0.24, 6);
    const big = (this.activePerks.big_boom || 0) > 0;
    const radius = big ? 2 : 1;

    this.shockwaves.push({
      x: bc + 0.5,
      y: br + 0.5,
      radius: 0.3,
      maxRadius: big ? 3.2 : 2.1,
      color: '#ff922b',
      life: 0.3,
      maxLife: 0.3
    });
    this.spawnBurst(bc + 0.5, br + 0.5, '#ffe066', 16);

    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        if (big && Math.abs(dr) + Math.abs(dc) > 3) continue;
        const r = br + dr;
        const c = bc + dc;
        const target = this.grid[r]?.[c];
        if (!target || target.kind === 'empty' || target.kind === 'vault') continue;
        if (target.kind === 'boss_part') {
          this.damageBoss(2 + (this.activePerks.boss_crusher || 0) * 2, c + 0.5, r + 0.5);
        } else {
          this.breakCell(c, r, false);
        }
      }
    }
  }

  private fireRocket(rc: number, rr: number, horizontal: boolean): void {
    sound.playRocket();
    this.hitstopTimer = 0.03;
    this.triggerShake(0.16, 4);

    if (horizontal) {
      this.lasers.push({
        x0: 0,
        y0: rr + 0.5,
        x1: GRID_COLS,
        y1: rr + 0.5,
        color: '#ff9ebb',
        life: 0.28,
        maxLife: 0.28
      });
      let hitBossThisRocket = false;
      for (let c = 0; c < GRID_COLS; c++) {
        const t = this.grid[rr]?.[c];
        if (!t || t.kind === 'empty' || t.kind === 'vault') continue;
        if (t.kind === 'boss_part') {
          if (!hitBossThisRocket) {
            hitBossThisRocket = true;
            this.damageBoss(2 + (this.activePerks.boss_crusher || 0) * 2, c + 0.5, rr + 0.5);
          }
        } else {
          this.breakCell(c, rr, false);
        }
      }
    } else {
      this.lasers.push({
        x0: rc + 0.5,
        y0: 0,
        x1: rc + 0.5,
        y1: this.rows,
        color: '#75ebff',
        life: 0.28,
        maxLife: 0.28
      });
      let hitBossThisRocket = false;
      for (let r = 0; r < this.rows; r++) {
        const t = this.grid[r]?.[rc];
        if (!t || t.kind === 'empty' || t.kind === 'vault') continue;
        if (t.kind === 'boss_part') {
          if (!hitBossThisRocket) {
            hitBossThisRocket = true;
            this.damageBoss(2 + (this.activePerks.boss_crusher || 0) * 2, rc + 0.5, r + 0.5);
          }
        } else {
          this.breakCell(rc, r, false);
        }
      }
    }
  }

  private triggerRainbowStar(sc: number, sr: number): void {
    sound.playRainbow();
    this.hitstopTimer = 0.04;
    this.triggerShake(0.18, 4.5);
    this.shockwaves.push({
      x: sc + 0.5,
      y: sr + 0.5,
      radius: 0.3,
      maxRadius: 3.4,
      color: '#ffd43b',
      life: 0.35,
      maxLife: 0.35
    });

    // Find the most abundant gem color currently on the board
    const counts = new Map<GemColor, number>();
    for (const gc of GEM_COLORS) counts.set(gc, 0);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = this.grid[r][c];
        if (cell.kind === 'gem' && cell.color) {
          counts.set(cell.color, (counts.get(cell.color) || 0) + 1);
        }
      }
    }

    let bestColor: GemColor = GEM_COLORS[0];
    let bestCount = -1;
    for (const [gc, cnt] of counts.entries()) {
      if (cnt > bestCount) {
        bestCount = cnt;
        bestColor = gc;
      }
    }

    this.combo = Math.max(1, this.combo + 1);
    let popped = 0;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = this.grid[r][c];
        if (cell.kind === 'gem' && cell.color === bestColor) {
          this.breakCell(c, r, false);
          popped++;
        }
      }
    }

    if (this.boss && popped > 0) {
      this.damageBoss(2 + (this.activePerks.boss_crusher || 0), sc + 0.5, sr + 0.5);
    }

    this.addFloatingText(sc + 0.5, sr + 0.2, `STAR BURST x${Math.max(1, popped)}!`, '#ffe066', 1.25);
  }

  private applyGravityStep(): boolean {
    let moved = false;
    this.fallenBoulders = [];

    for (let c = 0; c < GRID_COLS; c++) {
      for (let r = this.rows - 2; r >= 0; r--) {
        const cell = this.grid[r][c];
        if (!FALL_TYPES.has(cell.kind)) continue;

        let dest = r;
        while (dest + 1 < this.rows && this.grid[dest + 1][c].kind === 'empty') {
          dest++;
        }

        if (dest > r) {
          const dist = dest - r;
          cell.yOffset = -dist;
          this.grid[dest][c] = cell;
          this.grid[r][c] = makeCell('empty', 0, undefined, cell.variant);
          moved = true;
          if (cell.kind === 'boulder') {
            this.fallenBoulders.push({ row: dest, col: c });
          }
        }
      }
    }
    return moved;
  }

  private processFallImpacts(): void {
    // Check if any falling boulder landed directly on a critter or Boss!
    for (const b of this.fallenBoulders) {
      const belowRow = b.row + 1;
      const below = this.grid[belowRow]?.[b.col];
      if (!below) continue;
      if (below.kind === 'slime' || below.kind === 'beetle') {
        this.squishCritter(b.col, belowRow, below.kind, true);
        this.grid[belowRow][b.col] = makeCell('empty', 0);
      } else if (below.kind === 'boss_part' && this.boss) {
        this.damageBoss(2 + (this.activePerks.boss_crusher || 0) * 2, b.col + 0.5, belowRow + 0.3);
        this.addFloatingText(b.col + 0.5, b.row + 0.1, 'BOULDER BONK!', '#ffd43b', 1.2);
      }
    }
    this.fallenBoulders = [];
  }

  private checkMatchesAndPop(): boolean {
    const visited = Array.from({ length: this.rows }, () => new Uint8Array(GRID_COLS));
    const clusters: Array<{ color: GemColor; cells: Array<[number, number]> }> = [];

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (visited[r][c]) continue;
        const start = this.grid[r][c];
        if (start.kind !== 'gem' || !start.color) continue;

        const targetColor = start.color;
        const queue: Array<[number, number]> = [[c, r]];
        const group: Array<[number, number]> = [];
        visited[r][c] = 1;

        while (queue.length > 0) {
          const [cc, cr] = queue.shift()!;
          group.push([cc, cr]);
          const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ];
          for (const [dc, dr] of dirs) {
            const nc = cc + dc;
            const nr = cr + dr;
            if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= this.rows) continue;
            if (visited[nr][nc]) continue;
            const nt = this.grid[nr][nc];
            if (nt.kind === 'gem' && nt.color === targetColor) {
              visited[nr][nc] = 1;
              queue.push([nc, nr]);
            }
          }
        }

        if (group.length >= 3) {
          clusters.push({ color: targetColor, cells: group });
        }
      }
    }

    if (clusters.length === 0) return false;

    this.combo += 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.hitstopTimer = 0.032;
    this.triggerShake(0.12, 3.2);
    sound.playCascade(this.combo);

    let totalClusterGems = 0;
    let avgX = 0;
    let avgY = 0;

    for (const cl of clusters) {
      const style = GEM_STYLES[cl.color];
      let cxSum = 0;
      let cySum = 0;

      for (const [c, r] of cl.cells) {
        this.grid[r][c] = makeCell('empty', 0);
        this.spawnBurst(c + 0.5, r + 0.5, style.light, 7);
        cxSum += c + 0.5;
        cySum += r + 0.5;
        totalClusterGems++;

        // Pop adjacent slimes/beetles or damage adjacent Boss!
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ];
        for (const [dc, dr] of dirs) {
          const adj = this.grid[r + dr]?.[c + dc];
          if (!adj) continue;
          if (adj.kind === 'slime' || adj.kind === 'beetle') {
            this.squishCritter(c + dc, r + dr, adj.kind, false);
            this.grid[r + dr][c + dc] = makeCell('empty', 0);
          }
        }
      }

      const cx = cxSum / cl.cells.length;
      const cy = cySum / cl.cells.length;
      avgX = cx;
      avgY = cy;

      const pts = Math.round(cl.cells.length * 7 * this.combo * this.getGreedMult());
      this.runCoins += pts;
      this.totalCoins += pts;
      this.addFloatingText(
        cx,
        cy - 0.15,
        this.combo >= 2 ? `CASCADE x${this.combo}! +$${pts}` : `MATCH +$${pts}`,
        style.light,
        this.combo >= 2 ? 1.22 : 1.05
      );
    }

    // Damage boss on any cascade (or bonus if Boss Crusher active!)
    if (this.boss && this.boss.hp > 0) {
      const bossDmg = clusters.length + (this.activePerks.boss_crusher || 0);
      this.damageBoss(bossDmg, this.boss.col + 1.5, this.boss.row + 0.5);
    }

    // Sweet Cascades perk: +1 Swing once per turn
    if ((this.activePerks.sweet_cascades || 0) > 0 && !this.sweetCascadeUsedThisTurn) {
      this.sweetCascadeUsedThisTurn = true;
      const gain = this.activePerks.sweet_cascades;
      this.swings = Math.min(this.maxSwings + 10, this.swings + gain);
      this.addFloatingText(avgX, avgY + 0.4, `+${gain} SWING!`, '#ff9ebb', 1.15);
    }

    // Chain Spark perk: crack a random stone on the board
    if ((this.activePerks.chain_spark || 0) > 0) {
      const stones: Array<[number, number]> = [];
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (this.grid[r][c].kind === 'stone') stones.push([c, r]);
        }
      }
      if (stones.length > 0) {
        const [sc, sr] = stones[Math.floor(Math.random() * stones.length)];
        this.hitCell(sc, sr, 2, false);
        this.lasers.push({
          x0: avgX,
          y0: avgY,
          x1: sc + 0.5,
          y1: sr + 0.5,
          color: '#91a7ff',
          life: 0.22,
          maxLife: 0.22
        });
      }
    }

    // Sugar Rush perk: at x3+ combo, fire a free horizontal Drill Rocket!
    if ((this.activePerks.sugar_rush || 0) > 0 && this.combo === 3 && totalClusterGems > 0) {
      const rocketRow = Math.min(this.rows - 2, Math.max(2, Math.floor(avgY)));
      this.fireRocket(3, rocketRow, true);
    }

    return true;
  }

  private damageBoss(amount: number, fx: number, fy: number): void {
    if (!this.boss || this.boss.hp <= 0) return;
    this.boss.hp = Math.max(0, this.boss.hp - amount);
    this.boss.hurtFlash = 0.22;
    this.boss.bounce = -0.25;
    sound.playBossBonk();
    this.triggerShake(0.18, 4.5);
    this.spawnBurst(fx, fy, '#ff85b3', 10);
    this.addFloatingText(fx, fy - 0.3, `-${amount} HP!`, '#ff9ebb', 1.2);

    if (this.boss.hp <= 0) {
      this.defeatBoss();
    }
  }

  private defeatBoss(): void {
    if (!this.boss) return;
    const bx = this.boss.col + 1.5;
    const by = this.boss.row + 1.0;

    for (let r = this.boss.row; r < this.boss.row + this.boss.height; r++) {
      for (let c = this.boss.col; c < this.boss.col + this.boss.width; c++) {
        if (this.grid[r]?.[c]) {
          this.grid[r][c] = makeCell('empty', 0);
        }
      }
    }

    const bonus = Math.round((140 + this.stage * 40) * this.getGreedMult());
    this.runCoins += bonus;
    this.totalCoins += bonus;
    this.lastStageBonus = bonus;

    const nextCp = this.stage + 1;
    if (!this.unlockedCheckpoints.includes(nextCp)) {
      this.unlockedCheckpoints.push(nextCp);
      this.unlockedCheckpoints.sort((a, b) => a - b);
    }

    this.spawnBurst(bx, by, '#ffd43b', 28);
    this.spawnBurst(bx, by, '#ff85b3', 20);
    sound.playVaultClear();
    this.boss = null;
    this.openPerkPick();
  }

  private clearStageByVault(vc: number, vr: number): void {
    sound.playVaultClear();
    const bonus = Math.round((55 + this.stage * 22) * this.getGreedMult());
    this.runCoins += bonus;
    this.totalCoins += bonus;
    this.lastStageBonus = bonus;
    this.spawnBurst(vc + 0.5, vr + 0.5, '#ffd43b', 24);
    this.spawnBurst(vc + 0.5, vr + 0.5, '#ff85b3', 16);
    this.openPerkPick();
  }

  private openPerkPick(): void {
    this.phase = 'idle';
    if (this.stage > this.bestStage) this.bestStage = this.stage;
    const pool = [...PERK_ORDER];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.perkChoices = pool.slice(0, 3);
    this.screen = 'perk_pick';
    this.saveToStorage();
    this.onUiSync?.();
  }

  private finishTurn(): void {
    this.phase = 'idle';
    this.settleMochiToFloor();
    this.recomputeReachable();

    if (this.screen === 'playing' && this.swings <= 0) {
      this.screen = 'run_over';
      this.saveToStorage();
    }
    this.onUiSync?.();
  }

  private settleMochiToFloor(): void {
    while (
      this.mochiRow + 1 < this.rows &&
      this.grid[this.mochiRow + 1][this.mochiCol].kind === 'empty'
    ) {
      this.mochiRow += 1;
    }
  }

  private isEmptyReachable(targetCol: number, targetRow: number): boolean {
    const visited = Array.from({ length: this.rows }, () => new Uint8Array(GRID_COLS));
    const q: Array<[number, number]> = [[this.mochiCol, this.mochiRow]];
    visited[this.mochiRow][this.mochiCol] = 1;
    while (q.length > 0) {
      const [c, r] = q.shift()!;
      if (c === targetCol && r === targetRow) return true;
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= this.rows) continue;
        if (visited[nr][nc]) continue;
        if (this.grid[nr][nc].kind === 'empty') {
          visited[nr][nc] = 1;
          q.push([nc, nr]);
        }
      }
    }
    return false;
  }

  private findBestStandCell(targetCol: number, targetRow: number): [number, number] | null {
    const visited = Array.from({ length: this.rows }, () => new Uint8Array(GRID_COLS));
    const q: Array<[number, number]> = [[this.mochiCol, this.mochiRow]];
    visited[this.mochiRow][this.mochiCol] = 1;

    const candidates: Array<[number, number]> = [];
    while (q.length > 0) {
      const [c, r] = q.shift()!;
      if (Math.abs(c - targetCol) + Math.abs(r - targetRow) === 1) {
        candidates.push([c, r]);
      }
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= this.rows) continue;
        if (visited[nr][nc]) continue;
        if (this.grid[nr][nc].kind === 'empty') {
          visited[nr][nc] = 1;
          q.push([nc, nr]);
        }
      }
    }
    if (candidates.length === 0) return null;
    // Prefer standing above or beside target block
    candidates.sort((a, b) => a[1] - b[1]);
    return candidates[0];
  }

  public recomputeReachable(): void {
    this.reachable.clear();
    const visited = Array.from({ length: this.rows }, () => new Uint8Array(GRID_COLS));
    const q: Array<[number, number]> = [[this.mochiCol, this.mochiRow]];
    visited[this.mochiRow][this.mochiCol] = 1;

    while (q.length > 0) {
      const [c, r] = q.shift()!;
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= this.rows) continue;
        const cell = this.grid[nr][nc];
        if (cell.kind === 'empty') {
          if (!visited[nr][nc]) {
            visited[nr][nc] = 1;
            q.push([nc, nr]);
          }
        } else {
          this.reachable.add(`${nc},${nr}`);
        }
      }
    }
  }

  private awardCoins(base: number, x: number, y: number, floatText: boolean): void {
    const val = Math.max(1, Math.round(base * this.getGreedMult()));
    this.runCoins += val;
    this.totalCoins += val;
    if (floatText) {
      this.addFloatingText(x, y, `+$${val}`, '#ffe066', 0.95);
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 2.2 + Math.random() * 4.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: i % 2 === 0 ? 5 : 3.5,
        color,
        life: 0.42,
        maxLife: 0.42,
        gravity: 10
      });
    }
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1
  ): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.0,
      maxLife: 1.0,
      vy: -1.15,
      scale
    });
  }

  private triggerShake(duration: number, power: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakePower = Math.max(this.shakePower, power);
  }

  private updateEffects(dt: number): void {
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

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      this.lasers[i].life -= dt;
      if (this.lasers[i].life <= 0) this.lasers.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - sw.life / sw.maxLife;
      sw.radius = 0.25 + (sw.maxRadius - 0.25) * p;
    }
  }

  public getActivePerkList(): Array<{ id: PerkId; count: number; name: string; badge: string; color: string }> {
    const out: Array<{ id: PerkId; count: number; name: string; badge: string; color: string }> = [];
    for (const id of PERK_ORDER) {
      const count = this.activePerks[id] || 0;
      if (count > 0) {
        out.push({
          id,
          count,
          name: PERKS[id].name,
          badge: PERKS[id].badge,
          color: PERKS[id].color
        });
      }
    }
    return out;
  }

  public saveToStorage(): void {
    try {
      const data: SaveData = {
        version: 1,
        totalCoins: this.totalCoins,
        bestStage: this.bestStage,
        unlockedCheckpoints: this.unlockedCheckpoints,
        upgrades: this.upgrades
      };
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore
    }
  }

  private loadFromStorage(): void {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SaveData;
      if (!parsed || parsed.version !== 1) return;
      this.totalCoins = parsed.totalCoins ?? 0;
      this.bestStage = Math.max(1, parsed.bestStage ?? 1);
      this.unlockedCheckpoints = Array.isArray(parsed.unlockedCheckpoints) && parsed.unlockedCheckpoints.length > 0
        ? parsed.unlockedCheckpoints
        : [1];
      this.upgrades = { ...this.upgrades, ...parsed.upgrades };
    } catch {
      // ignore
    }
  }
}
