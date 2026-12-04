import {
  BIOMES,
  RELICS,
  RELIC_ORDER,
  WORLD_DEPTH,
  WORLD_WIDTH,
  getBiomeForRow
} from './config';
import type { CaveProp, OreId, Tile, TileDiff } from './types';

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
    const wave = Math.round(Math.sin(row * 0.4 + seed) * 1.5);
    const biome = getBiomeForRow(Math.max(0, Math.min(WORLD_DEPTH - 1, row + (row > 3 ? wave : 0))));

    for (let col = 0; col < WORLD_WIDTH; col++) {
      const variant = Math.floor(rng() * 4);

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

      if (row === 0) {
        line.push({
          kind: 'dirt',
          biome: 'topsoil',
          hardness: 0.38,
          minDrillTier: 1,
          variant: variant % 3
        });
        continue;
      }

      const depthFactor = 1 + (row / WORLD_DEPTH) * 0.4;
      const isDeepRock = biome.id !== 'topsoil';
      const tile: Tile = {
        kind: isDeepRock ? 'stone' : 'dirt',
        biome: biome.id,
        hardness: 0.44 * biome.hardnessMult * depthFactor,
        minDrillTier: 1,
        variant
      };

      const roll = rng();
      if (biome.id === 'clay' && roll < 0.08) {
        tile.kind = 'boulder';
        tile.hardness = 1.1 * biome.hardnessMult;
        tile.minDrillTier = 2;
      } else if (biome.id === 'moss' && roll < 0.095) {
        tile.kind = 'boulder';
        tile.hardness = 1.2 * biome.hardnessMult;
        tile.minDrillTier = 2;
      } else if (biome.id === 'crystal') {
        if (roll < 0.075) {
          tile.kind = 'obsidian';
          tile.hardness = 1.55 * biome.hardnessMult;
          tile.minDrillTier = 4;
        } else if (roll < 0.135) {
          tile.kind = 'boulder';
          tile.hardness = 1.15 * biome.hardnessMult;
          tile.minDrillTier = 3;
        } else if (roll < 0.165) {
          tile.kind = 'gas';
          tile.hardness = 0.5;
          tile.minDrillTier = 1;
        }
      } else if (biome.id === 'magma') {
        if (roll < 0.1) {
          tile.kind = 'obsidian';
          tile.hardness = 1.55 * biome.hardnessMult;
          tile.minDrillTier = 4;
        } else if (roll < 0.15) {
          tile.kind = 'lava';
          tile.hardness = 1.25 * biome.hardnessMult;
          tile.minDrillTier = 4;
        } else if (roll < 0.21) {
          tile.kind = 'boulder';
          tile.hardness = 1.25 * biome.hardnessMult;
          tile.minDrillTier = 3;
        }
      }

      line.push(tile);
    }
    grid.push(line);
  }

  // Carve cozy organic cave pockets from row 14 downward with decorative cave props
  const caveCount = 22;
  for (let i = 0; i < caveCount; i++) {
    const centerRow = Math.floor(14 + rng() * (WORLD_DEPTH - 24));
    const centerCol = Math.floor(3 + rng() * (WORLD_WIDTH - 6));
    const rx = 1 + Math.floor(rng() * 2);
    const ry = 1;

    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const r = centerRow + dy;
        const c = centerCol + dx;
        if (r <= 2 || r >= WORLD_DEPTH - 2 || c <= 1 || c >= WORLD_WIDTH - 2) continue;
        if (Math.abs(dx) + Math.abs(dy) <= rx + 1) {
          const cell = grid[r][c];
          cell.kind = 'empty';
          cell.ore = undefined;
          // Decorate cave walls & floors with cozy props
          if (rng() < 0.45) {
            let prop: CaveProp = 'beam';
            if (cell.biome === 'moss') prop = dy === ry ? 'shroom' : 'vine';
            else if (cell.biome === 'crystal') prop = dy === ry ? 'crystal_tuft' : 'vine';
            else if (cell.biome === 'topsoil' || cell.biome === 'clay') prop = dy === -ry ? 'vine' : 'beam';
            else prop = 'crystal_tuft';
            cell.prop = prop;
          }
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
      const spawnChance = tile.biome === 'topsoil' ? 0.17 : 0.195;
      if (rng() < spawnChance) {
        const ore = pickWeightedOre(biomeCfg.ores, rng);
        tile.ore = ore;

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
          if ((neighbor.kind === 'dirt' || neighbor.kind === 'stone') && !neighbor.ore && rng() < 0.38) {
            neighbor.ore = ore;
          }
        }
      }
    }
  }

  // Place special discovery blocks: Geodes, Treasure Chests, Boom Barrels (TNT), Fuel Lanterns
  for (let row = 3; row < WORLD_DEPTH - 2; row++) {
    for (let col = 1; col < WORLD_WIDTH - 1; col++) {
      const tile = grid[row][col];
      if (tile.kind !== 'dirt' && tile.kind !== 'stone') continue;
      if (tile.ore) continue;

      const r = rng();
      if (r < 0.028) {
        tile.kind = 'geode';
        tile.hardness = 0.85 * BIOMES[tile.biome].hardnessMult;
        tile.minDrillTier = 1;
      } else if (row >= 5 && r < 0.044) {
        tile.kind = 'chest';
        tile.hardness = 0.72 * BIOMES[tile.biome].hardnessMult;
        tile.minDrillTier = 1;
      } else if (row >= 4 && r < 0.066) {
        tile.kind = 'tnt';
        tile.hardness = 0.42 * BIOMES[tile.biome].hardnessMult;
        tile.minDrillTier = 1;
      } else if (row >= 14 && r < 0.08) {
        tile.kind = 'lantern';
        tile.hardness = 0.45 * BIOMES[tile.biome].hardnessMult;
        tile.minDrillTier = 1;
      }
    }
  }

  // Irresistible starter discovery zone in the first 11 meters right below spawn!
  const starterOres: Array<[number, number, OreId]> = [
    [9, 2, 'coal'],
    [8, 3, 'copper'],
    [9, 3, 'copper'],
    [10, 3, 'coal'],
    [7, 5, 'amber'],
    [8, 7, 'copper'],
    [10, 7, 'copper'],
    [9, 8, 'amber']
  ];
  for (const [c, r, ore] of starterOres) {
    const t = grid[r]?.[c];
    if (t && t.kind === 'dirt') {
      t.ore = ore;
    }
  }

  // Guaranteed Geode, TNT Barrel, and Treasure Chest near top
  const setSpecial = (c: number, r: number, kind: 'geode' | 'tnt' | 'chest') => {
    const t = grid[r]?.[c];
    if (!t) return;
    t.kind = kind;
    t.ore = undefined;
    t.hardness = kind === 'tnt' ? 0.4 : 0.75;
    t.minDrillTier = 1;
  };
  setSpecial(10, 4, 'geode');
  setSpecial(9, 7, 'tnt');
  setSpecial(11, 10, 'chest');

  // Place all 8 unique Relics deterministically in their depth bands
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
          tile.hardness = 1.0;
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
    t.prop = d.prop;
  }
}

export function serializeWorldDiffs(baseSeed: number, grid: Tile[][]): TileDiff[] {
  const base = generateWorld(baseSeed);
  const diffs: TileDiff[] = [];
  for (let r = 0; r < WORLD_DEPTH; r++) {
    for (let c = 0; c < WORLD_WIDTH; c++) {
      const cur = grid[r][c];
      const orig = base[r][c];
      if (
        cur.kind !== orig.kind ||
        cur.ore !== orig.ore ||
        cur.relic !== orig.relic ||
        cur.prop !== orig.prop
      ) {
        diffs.push({
          col: c,
          row: r,
          kind: cur.kind,
          ore: cur.ore,
          relic: cur.relic,
          prop: cur.prop
        });
      }
    }
  }
  return diffs;
}
