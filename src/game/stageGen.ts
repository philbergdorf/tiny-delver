import { GEM_COLORS, GRID_COLS, getBiomeForStage } from './config';
import type { BossState, Cell, GemColor, PerkId } from './types';

let nextCellId = 1;

export function makeCell(
  kind: Cell['kind'],
  hp = 1,
  color?: GemColor,
  variant = 0
): Cell {
  return {
    id: nextCellId++,
    kind,
    hp,
    maxHp: hp,
    color,
    variant,
    yOffset: 0,
    scaleX: 1,
    scaleY: 1,
    flash: 0
  };
}

export interface GeneratedStage {
  rows: number;
  grid: Cell[][];
  boss: BossState | null;
}

export function generateStage(
  stageNum: number,
  luckLevel: number,
  perks: Record<PerkId, number>
): GeneratedStage {
  const isBossStage = stageNum % 5 === 0;
  const rows = (isBossStage ? 14 : 13) + Math.min(8, Math.floor(stageNum * 0.6));
  const biome = getBiomeForStage(stageNum);
  const tier = Math.floor((stageNum - 1) / 20) + 1;
  const stoneHp = Math.min(5, 2 + Math.floor(stageNum / 5) + (tier - 1));

  const grid: Cell[][] = [];
  for (let r = 0; r < rows; r++) {
    const line: Cell[] = [];
    for (let c = 0; c < GRID_COLS; c++) {
      line.push(makeCell('empty', 0, undefined, (r + c) % 3));
    }
    grid.push(line);
  }

  // Power block rates boosted by Luck & Perks
  const luckBonus = (luckLevel - 1) * 0.008;
  const rocketBonus = (perks.rocket_mania || 0) * 0.025;
  const rainbowBonus = (perks.rainbow_luck || 0) * 0.02;

  const pickSafeGemColor = (r: number, c: number): GemColor => {
    const forbidden = new Set<GemColor>();
    // Prevent immediate horizontal or vertical 3-in-a-row on initial board
    if (
      c >= 2 &&
      grid[r][c - 1].kind === 'gem' &&
      grid[r][c - 2].kind === 'gem' &&
      grid[r][c - 1].color === grid[r][c - 2].color
    ) {
      forbidden.add(grid[r][c - 1].color!);
    }
    if (
      r >= 2 &&
      grid[r - 1][c].kind === 'gem' &&
      grid[r - 2][c].kind === 'gem' &&
      grid[r - 1][c].color === grid[r - 2][c].color
    ) {
      forbidden.add(grid[r - 1][c].color!);
    }
    // Encourage fun 2-pairs so player spots juicy cascade setups!
    if (c >= 1 && grid[r][c - 1].kind === 'gem' && Math.random() < 0.34) {
      const candidate = grid[r][c - 1].color!;
      if (!forbidden.has(candidate)) return candidate;
    }
    if (r >= 1 && grid[r - 1][c].kind === 'gem' && Math.random() < 0.34) {
      const candidate = grid[r - 1][c].color!;
      if (!forbidden.has(candidate)) return candidate;
    }

    const pool = GEM_COLORS.filter((g) => !forbidden.has(g));
    return pool[Math.floor(Math.random() * pool.length)];
  };

  // Fill playable dirt/gems/specials from row 2 down to rows - 2
  const contentEnd = isBossStage ? rows - 3 : rows - 2;
  for (let r = 2; r <= contentEnd; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const variant = Math.floor(Math.random() * 3);
      const roll = Math.random();

      if (roll < 0.024 + luckBonus + rainbowBonus) {
        grid[r][c] = makeCell('rainbow', 1, undefined, variant);
      } else if (roll < 0.056 + luckBonus * 1.5) {
        grid[r][c] = makeCell('bomb', 1, undefined, variant);
      } else if (roll < 0.086 + luckBonus + rocketBonus) {
        grid[r][c] = makeCell(Math.random() < 0.55 ? 'rocket_h' : 'rocket_v', 1, undefined, variant);
      } else if (roll < 0.115) {
        grid[r][c] = makeCell('berry', 1, undefined, variant);
      } else if (roll < 0.14) {
        grid[r][c] = makeCell('chest', 1, undefined, variant);
      } else if (roll < 0.185 && r >= 3) {
        grid[r][c] = makeCell(Math.random() < 0.6 ? 'slime' : 'beetle', 1, undefined, variant);
      } else if (roll < 0.24 && r >= 3) {
        grid[r][c] = makeCell('boulder', 2, undefined, variant);
      } else if (roll < 0.33 + Math.min(0.12, stageNum * 0.008)) {
        grid[r][c] = makeCell('stone', stoneHp, undefined, variant);
      } else if (roll < 0.72) {
        grid[r][c] = makeCell('gem', 1, pickSafeGemColor(r, c), variant);
      } else {
        grid[r][c] = makeCell('dirt', 1, undefined, variant);
      }
    }
  }

  // Starter fun setup right below Mochi: tap (3,2) then (2,3) for an instant 3-strawberry cascade!
  grid[2][3] = makeCell('dirt', 1, undefined, 0);
  grid[2][2] = makeCell('gem', 1, 'strawberry', 0);
  grid[3][2] = makeCell('dirt', 1, undefined, 1);
  grid[3][1] = makeCell('gem', 1, 'strawberry', 1);
  grid[4][1] = makeCell('gem', 1, 'strawberry', 2);
  grid[2][4] = makeCell('gem', 1, 'lemon', 0);
  grid[3][3] = makeCell('gem', 1, 'sky', 0);

  // Add a juicy early Bomb around row 4
  grid[4][Math.random() < 0.5 ? 2 : 4] = makeCell('bomb', 1, undefined, 0);

  let boss: BossState | null = null;
  if (isBossStage) {
    // Bottom 2 rows host the 3x2 Boss Arena!
    const bRow = rows - 2;
    const bCol = 2;
    const bossIndex = Math.floor((stageNum - 1) / 5);
    const maxHp = 12 + bossIndex * 7 + (tier - 1) * 10;

    for (let r = bRow; r < bRow + 2; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (c >= bCol && c < bCol + 3) {
          grid[r][c] = makeCell('boss_part', maxHp, undefined, 0);
        } else {
          grid[r][c] = makeCell(Math.random() < 0.5 ? 'gem' : 'bomb', 1, GEM_COLORS[c % GEM_COLORS.length], 0);
        }
      }
    }

    // Seed boulders right above the boss arena for strategic bonks!
    grid[bRow - 2][2] = makeCell('boulder', 2, undefined, 0);
    grid[bRow - 2][4] = makeCell('boulder', 2, undefined, 1);

    boss = {
      name: biome.bossName,
      spriteKey: biome.bossSprite,
      row: bRow,
      col: bCol,
      width: 3,
      height: 2,
      hp: maxHp,
      maxHp,
      hurtFlash: 0,
      bounce: 0
    };
  } else {
    // Regular stage bottom row: Golden Treasure Vault at center flanked by gems & chests!
    const lastRow = rows - 1;
    for (let c = 0; c < GRID_COLS; c++) {
      if (c === 3) {
        grid[lastRow][c] = makeCell('vault', 1, undefined, 0);
      } else if (c === 2 || c === 4) {
        grid[lastRow][c] = makeCell('chest', 1, undefined, 0);
      } else {
        grid[lastRow][c] = makeCell('gem', 1, pickSafeGemColor(lastRow, c), c % 3);
      }
    }
  }

  return { rows, grid, boss };
}
