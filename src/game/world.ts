import {
  BIOMES,
  RELICS,
  RELIC_ORDER,
  WORLD_DEPTH,
  WORLD_WIDTH,
  getBiomeForRow
} from './config';
import type { OreId, Tile, TileDiff } from './types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeightedOre(
  weights: Array<{ id: OreId; weight: number }>,
  rng: () => number
): OreId {
  let total = 0;
  for (const w of weights) total += w.weight;
  let roll = rng() * total;
  for (const w of weights) {
    roll -= w.weight;
    if (roll <= 0) return w.id;
  }
  return weights[0].id;
}

export function generateWorld(seed: number): Tile[][] {
  const rng = mulberry32(seed);
  const grid: Tile[][] = [];

  for (let row = 0; row < WORLD_DEPTH; row++) {
    const line: Tile[] = [];
    const wave = Math.round(Math.sin(row * 0.35 + seed) * 2);
    const biome = getBiomeForRow(Math.max(0, Math.min(WORLD_DEPTH - 1, row + (row > 3 ? wave : 0))));

    for (let col = 0; col < WORLD_WIDTH; col++) {
      const variant = Math.floor(rng() * 3);

      // Bedrock borders
      if (col === 0 || col === WORLD_WIDTH - 1 || row === WORLD_DEPTH - 1) {
        line.push({
          kind: 'bedrock',
          biome: biome.id,
          hardness: 999,
          minDrillTier: 99,
          variant
        });
        continue;
      }

      // Row 0 is cozy topsoil grass
      if (row === 0) {
        line.push({
          kind: 'dirt',
          biome: 'topsoil',
          hardness: 0.42,
          minDrillTier: 1,
          variant: 0
        });
        continue;
      }

      const depthFactor = 1 + (row / WORLD_DEPTH) * 0.45;
      const isDeepRock = biome.id !== 'topsoil';
      const tile: Tile = {
        kind: isDeepRock ? 'stone' : 'dirt',
        biome: biome.id,
        hardness: 0.48 * biome.hardnessMult * depthFactor,
        minDrillTier: 1,
        variant
      };

      // Special rocks & hazards
      const roll = rng();
      if (biome.id === 'clay' && roll < 0.085) {
        tile.kind = 'boulder';
        tile.hardness = 1.15 * biome.hardnessMult;
        tile.minDrillTier = 2;
      } else if (biome.id === 'moss' && roll < 0.1) {
        tile.kind = 'boulder';
        tile.hardness = 1.25 * biome.hardnessMult;
        tile.minDrillTier = 2;
      } else if (biome.id === 'crystal') {
        if (roll < 0.08) {
          tile.kind = 'obsidian';
          tile.hardness = 1.65 * biome.hardnessMult;
          tile.minDrillTier = 4;
        } else if (roll < 0.145) {
          tile.kind = 'boulder';
          tile.hardness = 1.2 * biome.hardnessMult;
          tile.minDrillTier = 3;
        } else if (roll < 0.175) {
          tile.kind = 'gas';
          tile.hardness = 0.55;
          tile.minDrillTier = 1;
        }
      } else if (biome.id === 'magma') {
        if (roll < 0.11) {
          tile.kind = 'obsidian';
          tile.hardness = 1.65 * biome.hardnessMult;
          tile.minDrillTier = 4;
        } else if (roll < 0.16) {
          tile.kind = 'lava';
          tile.hardness = 1.35 * biome.hardnessMult;
          tile.minDrillTier = 4;
        } else if (roll < 0.22) {
          tile.kind = 'boulder';
          tile.hardness = 1.3 * biome.hardnessMult;
          tile.minDrillTier = 3;
        }
      }

      line.push(tile);
    }
    grid.push(line);
  }

  // Carve organic small cave pockets in moss, crystal, and magma biomes
  const caveCount = 26;
  for (let i = 0; i < caveCount; i++) {
    const centerRow = Math.floor(55 + rng() * (WORLD_DEPTH - 66));
    const centerCol = Math.floor(3 + rng() * (WORLD_WIDTH - 6));
    const rx = 1 + Math.floor(rng() * 2);
    const ry = 1;

    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const r = centerRow + dy;
        const c = centerCol + dx;
        if (r <= 2 || r >= WORLD_DEPTH - 2 || c <= 1 || c >= WORLD_WIDTH - 2) continue;
        if (Math.abs(dx) + Math.abs(dy) <= rx + 1) {
          grid[r][c].kind = 'empty';
          grid[r][c].ore = undefined;
        }
      }
    }
  }

  // Place ore veins (clustered 1-3 connected tiles)
  for (let row = 2; row < WORLD_DEPTH - 1; row++) {
    for (let col = 1; col < WORLD_WIDTH - 1; col++) {
      const tile = grid[row][col];
      if (tile.kind !== 'dirt' && tile.kind !== 'stone') continue;
      if (tile.ore) continue;

      const biomeCfg = BIOMES[tile.biome];
      const spawnChance = tile.biome === 'topsoil' ? 0.165 : 0.185;
      if (rng() < spawnChance) {
        const ore = pickWeightedOre(biomeCfg.ores, rng);
        tile.ore = ore;

        // Occasional 1-2 neighbor vein buddies
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1]
        ];
        for (const [dc, dr] of dirs) {
          const nc = col + dc;
          const nr = row + dr;
          if (nc <= 1 || nc >= WORLD_WIDTH - 2 || nr >= WORLD_DEPTH - 1) continue;
          const neighbor = grid[nr][nc];
          if ((neighbor.kind === 'dirt' || neighbor.kind === 'stone') && !neighbor.ore && rng() < 0.36) {
            neighbor.ore = ore;
          }
        }
      }
    }
  }

  // Guarantee a helpful starter coal & copper cluster near the top so first 30 seconds feel awesome
  const starterCoords: Array<[number, number, OreId]> = [
    [8, 2, 'coal'],
    [9, 3, 'coal'],
    [10, 4, 'copper'],
    [7, 4, 'copper'],
    [11, 6, 'amber']
  ];
  for (const [c, r, ore] of starterCoords) {
    if (grid[r]?.[c] && grid[r][c].kind === 'dirt') {
      grid[r][c].ore = ore;
    }
  }

  // Place all 8 unique Relics deterministically in their target depth ranges
  for (const relicId of RELIC_ORDER) {
    const cfg = RELICS[relicId];
    let placed = false;
    for (let attempt = 0; attempt < 80; attempt++) {
      const r = cfg.minRow + Math.floor(rng() * (cfg.maxRow - cfg.minRow + 1));
      const c = 2 + Math.floor(rng() * (WORLD_WIDTH - 4));
      const tile = grid[r]?.[c];
      if (tile && tile.kind !== 'bedrock' && tile.kind !== 'lava' && !tile.relic) {
        if (tile.kind === 'empty') {
          tile.kind = 'stone';
          tile.hardness = 1.2;
          tile.minDrillTier = 1;
        }
        tile.ore = undefined;
        tile.relic = relicId;
        placed = true;
        break;
      }
    }
    if (!placed) {
      const fallbackRow = Math.min(WORLD_DEPTH - 2, Math.floor((cfg.minRow + cfg.maxRow) / 2));
      const tile = grid[fallbackRow][Math.floor(WORLD_WIDTH / 2)];
      tile.kind = 'stone';
      tile.ore = undefined;
      tile.relic = relicId;
      tile.minDrillTier = 1;
    }
  }

  return grid;
}

export function applyWorldDiffs(grid: Tile[][], diffs: TileDiff[]): void {
  for (const d of diffs) {
    const t = grid[d.row]?.[d.col];
    if (!t) continue;
    t.kind = d.kind;
    t.ore = d.ore;
    t.relic = d.relic;
  }
}

export function serializeWorldDiffs(baseSeed: number, grid: Tile[][]): TileDiff[] {
  const base = generateWorld(baseSeed);
  const diffs: TileDiff[] = [];
  for (let r = 0; r < WORLD_DEPTH; r++) {
    for (let c = 0; c < WORLD_WIDTH; c++) {
      const cur = grid[r][c];
      const orig = base[r][c];
      if (cur.kind !== orig.kind || cur.ore !== orig.ore || cur.relic !== orig.relic) {
        diffs.push({
          col: c,
          row: r,
          kind: cur.kind,
          ore: cur.ore,
          relic: cur.relic
        });
      }
    }
  }
  return diffs;
}
