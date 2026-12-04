import {
  BIOMES,
  BIOME_ORDER,
  ORES,
  RELICS,
  RELIC_ORDER
} from './config';
import type { BiomeId, OreId, RelicId } from './types';

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawGrid(
  rows: string[],
  palette: Record<string, string>,
  w = 16,
  h = 16
): HTMLCanvasElement {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

// Pip the Miner (16x16)
const PIP_PALETTE: Record<string, string> = {
  K: '#1f1826', // dark outline
  H: '#f7c948', // yellow helmet
  h: '#d99018', // helmet shade
  G: '#7df9ff', // glowing headlamp
  L: '#3b4261', // lamp housing
  S: '#ffd1a9', // skin
  s: '#ebb084', // skin shade
  B: '#ff85a1', // cute cheek blush
  E: '#1f1826', // eye
  R: '#ff6b4a', // cozy scarf
  O: '#4d88ff', // overalls
  o: '#3361c7', // overalls shade
  Y: '#ffe066', // overall buttons
  P: '#8c5335', // boots/pack
  p: '#5e341e', // dark boots
  M: '#c9d4e8', // drill metal
  m: '#7f8da6', // drill metal dark
  F: '#ff922b', // flame orange
  f: '#ffe066'  // flame yellow
};

const PIP_IDLE_0 = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHHHHHHHLL..',
  '...KhhhhhhhhGG..',
  '...KKKKKKKKKK...',
  '....KSSSSSSK....',
  '....KSEBBESK....',
  '....KSSSSSSK....',
  '...KKRRRRRRKK...',
  '..KPKOOOOOOKPK..',
  '..KPKOYOOYOKPK..',
  '..KPKOOOOOOKPK..',
  '...KKooooooKK...',
  '....KPPKKPPK....',
  '....KppKKppK....',
  '................'
];

const PIP_IDLE_1 = [
  '................',
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHHHHHHHLL..',
  '...KhhhhhhhhGG..',
  '...KKKKKKKKKK...',
  '....KSSSSSSK....',
  '....KSEBBESK....',
  '....KSSSSSSK....',
  '...KKRRRRRRKK...',
  '..KPKOOOOOOKPK..',
  '..KPKOYOOYOKPK..',
  '..KPKOOOOOOKPK..',
  '...KKooooooKK...',
  '....KPPKKPPK....',
  '....KppKKppK....'
];

const PIP_WALK_0 = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHHHHHHHLL..',
  '...KhhhhhhhhGG..',
  '...KKKKKKKKKK...',
  '....KSSSSSSK....',
  '....KSEBBESK....',
  '....KSSSSSSK....',
  '...KKRRRRRRKK...',
  '..KPKOOOOOOKPK..',
  '..KPKOYOOYOKPK..',
  '...KKOOOOOOKK...',
  '...KKooooooKK...',
  '...KPPK..KPPK...',
  '..KppK....KppK..',
  '................'
];

const PIP_WALK_1 = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHHHHHHHLL..',
  '...KhhhhhhhhGG..',
  '...KKKKKKKKKK...',
  '....KSSSSSSK....',
  '....KSEBBESK....',
  '....KSSSSSSK....',
  '...KKRRRRRRKK...',
  '..KPKOOOOOOKPK..',
  '..KPKOYOOYOKPK..',
  '...KKOOOOOOKK...',
  '...KKooooooKK...',
  '....KPPKKPPK....',
  '.....KppKKppK...',
  '................'
];

const PIP_FLY_0 = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHHHHHHHLL..',
  '...KhhhhhhhhGG..',
  '...KKKKKKKKKK...',
  '....KSSSSSSK....',
  '....KSEBBESK....',
  '....KSSSSSSK....',
  '...KKRRRRRRKK...',
  '..KPKOOOOOOKPK..',
  '..KPKOYOOYOKPK..',
  '..KFKOOOOOOKFK..',
  '..fFFooooooFFf..',
  '..fF.KPPKKPP.Ff.',
  '.....KppKKppK...',
  '................'
];

const PIP_FLY_1 = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHHHHHHHLL..',
  '...KhhhhhhhhGG..',
  '...KKKKKKKKKK...',
  '....KSSSSSSK....',
  '....KSEBBESK....',
  '....KSSSSSSK....',
  '...KKRRRRRRKK...',
  '..KPKOOOOOOKPK..',
  '..KPKOYOOYOKPK..',
  '..KFKOOOOOOKFK..',
  '..fFFooooooFFf..',
  '...FfKPPKKPPfF..',
  '...f.KppKKpp.f..',
  '................'
];

const PIP_DIG_DOWN_0 = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHHHHHHHLL..',
  '...KhhhhhhhhGG..',
  '...KKKKKKKKKK...',
  '....KSSSSSSK....',
  '....KSEBBESK....',
  '...KKRRRRRRKK...',
  '..KPKOOOOOOKPK..',
  '..KPKOYOOYOKPK..',
  '...KKooooooKK...',
  '....KMMMMMMK....',
  '.....KMmmMK.....',
  '......KMMK......',
  '......KmmK......',
  '.......KK.......'
];

const PIP_DIG_DOWN_1 = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHHHHHHHLL..',
  '...KhhhhhhhhGG..',
  '...KKKKKKKKKK...',
  '....KSSSSSSK....',
  '....KSEBBESK....',
  '...KKRRRRRRKK...',
  '..KPKOOOOOOKPK..',
  '..KPKOYOOYOKPK..',
  '...KKooooooKK...',
  '....KMMMMMMK....',
  '.....KmMMmK.....',
  '......KmmK......',
  '......KMMK......',
  '.......KK.......'
];

const PIP_DIG_SIDE_0 = [
  '....KKKKKK......',
  '...KHHHHHHK.....',
  '..KHHHHHHHHLL...',
  '..KhhhhhhhhGG...',
  '..KKKKKKKKKK....',
  '...KSSSSSSK.....',
  '...KSEBBESK.....',
  '..KKRRRRRRKK....',
  '.KPKOOOOOOKMMK..',
  '.KPKOYOOYOKMMmMK',
  '.KPKOOOOOOKMMmK.',
  '..KKooooooKMMK..',
  '...KPPKKPPK.....',
  '...KppKKppK.....',
  '................',
  '................'
];

const PIP_DIG_SIDE_1 = [
  '....KKKKKK......',
  '...KHHHHHHK.....',
  '..KHHHHHHHHLL...',
  '..KhhhhhhhhGG...',
  '..KKKKKKKKKK....',
  '...KSSSSSSK.....',
  '...KSEBBESK.....',
  '..KKRRRRRRKK....',
  '.KPKOOOOOOKmMK..',
  '.KPKOYOOYOKMmMMK',
  '.KPKOOOOOOKmMMK.',
  '..KKooooooKmMK..',
  '...KPPKKPPK.....',
  '...KppKKppK.....',
  '................',
  '................'
];

const CRACK_0 = [
  '................',
  '.......x........',
  '........x.......',
  '.......x........',
  '......x.........',
  '................',
  '....xx..........',
  '......x.........',
  '................',
  '..........x.....',
  '.........x......',
  '................',
  '................',
  '................',
  '................',
  '................'
];

const CRACK_1 = [
  '................',
  '......xx........',
  '.......xx.......',
  '......x..x......',
  '.....x....x.....',
  '....x...........',
  '...xx....x......',
  '.....x...xx.....',
  '......xx..x.....',
  '.......x..xx....',
  '........xx..x...',
  '.......x........',
  '......x.........',
  '................',
  '................',
  '................'
];

const CRACK_2 = [
  '..x..........x..',
  '...x..xx....x...',
  '....x..xx..x....',
  '.....xx..xx.....',
  '....x.x...x.....',
  '...x...x...xx...',
  '..xx..xx.x...x..',
  '.....x..xx..x...',
  '....x.xx..xx....',
  '...x...x..xx....',
  '.......xx..xx...',
  '......x..x...x..',
  '.....x....x.....',
  '....x......x....',
  '................',
  '................'
];

const ORE_SHAPES: Record<'chunk' | 'nugget' | 'gem' | 'star', string[]> = {
  chunk: [
    '................',
    '................',
    '.....KKKK.......',
    '....KLLLLK......',
    '...KLMMMMMK.....',
    '...KMMMMDDK.....',
    '....KMMDDDKK....',
    '....KKKKKKKK....',
    '.........KKK....',
    '........KLLMK...',
    '.......KMDDDK...',
    '........KKKK....',
    '................',
    '................',
    '................',
    '................'
  ],
  nugget: [
    '................',
    '................',
    '....KKKKK.......',
    '...KLLLLMK......',
    '...KLMMMMDK.....',
    '....KMMDDDKK....',
    '....KKKKKLLMK...',
    '........KMDDDK..',
    '.........KKKK...',
    '...KKK..........',
    '..KLLMK.........',
    '..KMDDK.........',
    '...KKK..........',
    '................',
    '................',
    '................'
  ],
  gem: [
    '................',
    '.......KK.......',
    '......KLLK......',
    '.....KLMMMK.....',
    '....KLMMMMDK....',
    '....KMMMMDDK....',
    '.....KMMDDK.....',
    '......KDDK......',
    '.......KK.......',
    '..........KK....',
    '.........KLMK...',
    '.........KMDK...',
    '..........KK....',
    '................',
    '................',
    '................'
  ],
  star: [
    '................',
    '.......KK.......',
    '......KLLK......',
    '....KKLMMKK.....',
    '...KLLMMMMDK....',
    '..KLLMMMMDDDK...',
    '...KKMMDDKKK....',
    '.....KMDK.......',
    '....KMDDDK......',
    '....KK..KK......',
    '..KK.......KK...',
    '.KLMK.....KLMK..',
    '..KK.......KK...',
    '................',
    '................',
    '................'
  ]
};

const RELIC_GRIDS: Record<RelicId, string[]> = {
  ammonite: [
    '................',
    '.....KKKKKK.....',
    '...KKLLLLLLKK...',
    '..KLLMMMMMMMDK..',
    '..KLMKKKMMMKDK..',
    '.KLMKLLMKMMKDDK.',
    '.KLMKLMKMMKDDDK.',
    '.KLMKKKMMKDDDDK.',
    '.KLMMMMMKDDDDK..',
    '..KDDDDDDDDDK...',
    '...KKKKKKKKK....',
    '................',
    '................',
    '................',
    '................',
    '................'
  ],
  golden_acorn: [
    '.......KK.......',
    '......KDDK......',
    '....KKDDDDKK....',
    '...KDDDDDDDDK...',
    '...KDKDKDKDDK...',
    '....KKKKKKKK....',
    '....KLLMMMMK....',
    '...KLMMMMMMDK...',
    '...KLMMMMMMDK...',
    '...KMMMMMMMDK...',
    '....KMMMMDDK....',
    '.....KMDDDK.....',
    '......KDDK......',
    '.......KK.......',
    '................',
    '................'
  ],
  glow_shroom: [
    '................',
    '....KKKKKKKK....',
    '..KKLLLLMMMMKK..',
    '.KLLLMMMMMMMDMK.',
    '.KLLMMMMLLMMMDK.',
    '.KMMMMMLLLLMMDK.',
    '..KKKKKKKKKKKK..',
    '.....KLLLLK.....',
    '.....KLMMDK.....',
    '.....KLMMDK.....',
    '.....KMDDDK.....',
    '....KKDDDDKK....',
    '....KKKKKKKK....',
    '................',
    '................',
    '................'
  ],
  dino_tooth: [
    '................',
    '....KKKKKKKK....',
    '...KDDDDDDDDK...',
    '...KLLLLMMMMK...',
    '....KLLLMMMDK...',
    '....KLLMMMMDK...',
    '.....KLLMMDK....',
    '.....KLMMMDK....',
    '......KLMDK.....',
    '......KLMDK.....',
    '.......KMDK.....',
    '.......KDK......',
    '........KK......',
    '................',
    '................',
    '................'
  ],
  ancient_gear: [
    '......KKKK......',
    '......KLLK......',
    '..KK..KMMK..KK..',
    '.KLLKKMMMMKKLLK.',
    '..KLLMMMMMMMDK..',
    '...KMMKKKKMDK...',
    '.KKMMK....KMDKK.',
    '.KLMMK....KMDDK.',
    '.KKMMK....KDDKK.',
    '...KMMKKKKDDK...',
    '..KMMMMMMMMDK...',
    '.KMDKKDDDDKKDDK.',
    '..KK..KDDK..KK..',
    '......KDDK......',
    '......KKKK......',
    '................'
  ],
  crystal_crown: [
    '................',
    '..K....KK....K..',
    '.KLK..KLLK..KLK.',
    '.KMK.KLMMK..KMK.',
    '.KMK.KMMMDK.KMK.',
    '.KMMKKMMMMKKMDK.',
    '.KLLLMMMMMMMMDK.',
    '.KMMMMDDDDDDDDK.',
    '.KLLLLMMMMDDDDK.',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ],
  meteor_shard: [
    '.......KK.......',
    '......KLLK......',
    '.....KLMMK......',
    '....KLLMMDK.....',
    '...KLLMMMMDK....',
    '..KLLMMMMDDDK...',
    '..KMMMMMDDDDK...',
    '...KMMMDDDDK....',
    '....KMMDDDK.....',
    '.....KMDDK......',
    '......KDK.......',
    '.......KK.......',
    '................',
    '................',
    '................',
    '................'
  ],
  earth_heart: [
    '................',
    '...KKKK..KKKK...',
    '..KLLLLKKLLLLK..',
    '.KLLLMMLLMMMMDK.',
    '.KLLMMMMMMMMMDK.',
    '.KLLMMMMMMMMDDK.',
    '..KMMMMMMMMDDK..',
    '...KMMMMMMDDK...',
    '....KMMMMDDK....',
    '.....KMMDDK.....',
    '......KMDK......',
    '.......KK.......',
    '................',
    '................',
    '................',
    '................'
  ]
};

function createBiomeTile(biome: BiomeId, variant: number, grassTop = false): HTMLCanvasElement {
  const c = makeCanvas(16, 16);
  const ctx = c.getContext('2d')!;
  const pal = BIOMES[biome].tileColors;

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, 16, 16);

  // Textured pixel strata & pebbles
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = (x * 37 + y * 53 + variant * 97) % 29;
      if (h < 5) {
        ctx.fillStyle = pal.mid;
        ctx.fillRect(x, y, 1, 1);
      } else if (h === 7 || h === 8) {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(x, y, 1, 1);
      } else if (h === 13 && (x + y) % 2 === 0) {
        ctx.fillStyle = pal.highlight;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Distinct biome details
  if (biome === 'clay') {
    ctx.fillStyle = pal.mid;
    ctx.fillRect(1, 4 + variant, 5, 1);
    ctx.fillRect(9, 10 - variant, 6, 1);
  } else if (biome === 'moss') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(2 + variant * 2, 3, 2, 1);
    ctx.fillRect(10 - variant, 11, 2, 1);
    ctx.fillRect(6, 7 + variant, 1, 1);
  } else if (biome === 'crystal') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(3 + variant, 4, 1, 2);
    ctx.fillRect(11 - variant, 9, 2, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3 + variant, 4, 1, 1);
  } else if (biome === 'magma') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(2, 5 + variant, 3, 1);
    ctx.fillRect(4, 6 + variant, 2, 1);
    ctx.fillRect(10, 11 - variant, 3, 1);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(3, 5 + variant, 1, 1);
  }

  // Subtle dark rim on bottom/right for crisp block separation
  ctx.fillStyle = pal.dark;
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillStyle = pal.highlight;
  ctx.fillRect(0, 0, 16, 1);

  if (grassTop) {
    ctx.fillStyle = '#4f9e46';
    ctx.fillRect(0, 0, 16, 3);
    ctx.fillStyle = '#7bd968';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillStyle = '#a7f08b';
    ctx.fillRect(2, 0, 4, 1);
    ctx.fillRect(10, 0, 3, 1);
    ctx.fillStyle = '#4f9e46';
    ctx.fillRect(3, 3, 2, 1);
    ctx.fillRect(9, 3, 3, 1);
    ctx.fillRect(14, 3, 1, 1);
  }

  return c;
}

function createBiomeBgTile(biome: BiomeId): HTMLCanvasElement {
  const c = makeCanvas(16, 16);
  const ctx = c.getContext('2d')!;
  const pal = BIOMES[biome].tileColors;
  ctx.fillStyle = pal.bgBase;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = pal.bgSpeck;
  ctx.fillRect(2, 3, 2, 1);
  ctx.fillRect(10, 6, 3, 1);
  ctx.fillRect(5, 12, 2, 1);
  ctx.fillRect(12, 14, 2, 1);
  return c;
}

function createBoulderTile(): HTMLCanvasElement {
  return drawGrid(
    [
      'DDDDDDDDDDDDDDDD',
      'DMMMMMMMMMMMMMMD',
      'DMLLLLLLLLLLLLMD',
      'DMLMMMLLLMMMMMMD',
      'DMLMDDDDDDDDMMMD',
      'DMLMLLLLLLLLMMMD',
      'DMLLLMMMMMLLMMMD',
      'DMMMDDDDDDDMLLMD',
      'DMMLLLLLLLLLLMMD',
      'DMLMMMMMMMMMMDDK',
      'DMLMMMLLLMMMMDDK',
      'DMMMMDDDDDDDDMDK',
      'DMMLLLLLLMMMMMDK',
      'DMMMMMMMMMMMMDDK',
      'DDDDDDDDDDDDDDDK',
      'KKKKKKKKKKKKKKKK'
    ],
    {
      K: '#272c38',
      D: '#4e586e',
      M: '#7a879e',
      L: '#abb8cf'
    }
  );
}

function createObsidianTile(): HTMLCanvasElement {
  return drawGrid(
    [
      'KKKKKKKKKKKKKKKK',
      'KDDDDDDDDDDDDDDK',
      'KDLPPDDDDDDDDDDK',
      'KDLPDDDDPPDDDDDK',
      'KDDDDDDLPPDDDDDK',
      'KDDDDDDLPDDDDDDK',
      'KDDPDDDDDDDDDDDK',
      'KDDLPDDDDDDPPDDK',
      'KDDDDDDDDDDLPPDK',
      'KDDDDPPDDDDDLPDK',
      'KDDDDLPDDDDDDDDK',
      'KDDDDDDDDPPDDDDK',
      'KDDPDDDDDLPPDDDK',
      'KDDDDDDDDDDDDDDK',
      'KKKKKKKKKKKKKKKK',
      'KKKKKKKKKKKKKKKK'
    ],
    {
      K: '#120d1d',
      D: '#251a3d',
      P: '#6b47b8',
      L: '#b99cff'
    }
  );
}

function createBedrockTile(): HTMLCanvasElement {
  return drawGrid(
    [
      'KKKKKKKKKKKKKKKK',
      'KDDDDDKKDDDDDDDK',
      'KDMDDDKDKDMDDDDK',
      'KDDDDKDDDKDDDDDK',
      'KKKKKDDDDDKKKKKK',
      'KDDDDKDDDDKDDDDK',
      'KDMDDDKDDKDDMDDK',
      'KDDDDDDKKDDDDDDK',
      'KKKKKDDDDDDKKKKK',
      'KDDDDKDDDDKDDDDK',
      'KDDMDDKDDKDDMDDK',
      'KDDDDDDKKDDDDDDK',
      'KKKKDDDDDDDDKKKK',
      'KDDDDKDDDDKDDDDK',
      'KDDDDDDDDDDDDDDK',
      'KKKKKKKKKKKKKKKK'
    ],
    {
      K: '#0d0b12',
      D: '#1e1b26',
      M: '#342f42'
    }
  );
}

function createGasTile(): HTMLCanvasElement {
  return drawGrid(
    [
      '................',
      '..GGGG..........',
      '.GLLLLG....GGG..',
      '.GLMMMG...GLLLG.',
      '..GGGG....GMLLG.',
      '...........GGG..',
      '.....GGGG.......',
      '....GLLLLG......',
      '....GLMMMG......',
      '.....GGGG..GGG..',
      '..GGG.....GLLLG.',
      '.GLLLG....GMMMG.',
      '.GMMMG.....GGG..',
      '..GGG...........',
      '................',
      '................'
    ],
    {
      G: '#288f59',
      M: '#5be38c',
      L: '#baffcf'
    }
  );
}

function createLavaTile(): HTMLCanvasElement {
  return drawGrid(
    [
      'RRRRRRRRRRRRRRRR',
      'ROOYYOOOOOYYOOOR',
      'ROYYYYOOYYYYYOOR',
      'ROOYYOOOOOYYOOOR',
      'RRRRROORRRRRROOR',
      'ROOOOOOYYOOOOOOR',
      'ROOYYOYYYYOOYYOR',
      'ROYYYYOYYOYYYYOR',
      'ROOYYOOOOOOYYOOR',
      'RRRRROOORRRRRROR',
      'ROOOYYOOOOYYOOOR',
      'ROOYYYYOOYYYYOOR',
      'ROOOYYOOOOYYOOOR',
      'RRRRRRRRRRRRRRRR',
      'DDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDD'
    ],
    {
      D: '#8a1a12',
      R: '#d9381e',
      O: '#ff7b29',
      Y: '#ffe066'
    }
  );
}

// Surface buildings (drawn crisp at pixel scale)
function createFuelPumpSprite(): HTMLCanvasElement {
  const c = makeCanvas(32, 36);
  const ctx = c.getContext('2d')!;
  // Base pad
  ctx.fillStyle = '#3b3e4f';
  ctx.fillRect(4, 32, 24, 4);
  // Pump body
  ctx.fillStyle = '#d9413b';
  ctx.fillRect(8, 10, 16, 22);
  ctx.fillStyle = '#ff6b5e';
  ctx.fillRect(9, 11, 14, 3);
  // Rounded top cap
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(10, 5, 12, 5);
  ctx.fillStyle = '#241e2e';
  ctx.fillRect(14, 6, 4, 3);
  // Meter window
  ctx.fillStyle = '#fff5d6';
  ctx.fillRect(11, 16, 10, 6);
  ctx.fillStyle = '#2d3247';
  ctx.fillRect(12, 17, 8, 4);
  ctx.fillStyle = '#5be3a2';
  ctx.fillRect(13, 18, 5, 2);
  // Hose
  ctx.fillStyle = '#241e2e';
  ctx.fillRect(5, 16, 3, 12);
  ctx.fillRect(4, 14, 4, 3);
  ctx.fillRect(7, 26, 2, 2);
  return c;
}

function createOreStandSprite(): HTMLCanvasElement {
  const c = makeCanvas(40, 36);
  const ctx = c.getContext('2d')!;
  // Wooden posts
  ctx.fillStyle = '#6e4228';
  ctx.fillRect(4, 14, 3, 22);
  ctx.fillRect(33, 14, 3, 22);
  // Counter
  ctx.fillStyle = '#9c623b';
  ctx.fillRect(2, 24, 36, 12);
  ctx.fillStyle = '#c48352';
  ctx.fillRect(2, 24, 36, 3);
  // Striped awning
  for (let x = 0; x < 40; x += 4) {
    ctx.fillStyle = (x / 4) % 2 === 0 ? '#ff6b4a' : '#fff5e1';
    ctx.fillRect(x, 6, 4, 9);
  }
  ctx.fillStyle = '#d4482c';
  ctx.fillRect(0, 14, 40, 2);
  // Sparkling gems on counter
  ctx.fillStyle = '#38d98b';
  ctx.fillRect(10, 20, 4, 4);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(18, 19, 5, 5);
  ctx.fillStyle = '#78f5ff';
  ctx.fillRect(26, 20, 4, 4);
  return c;
}

function createWorkshopSprite(): HTMLCanvasElement {
  const c = makeCanvas(42, 38);
  const ctx = c.getContext('2d')!;
  // Cozy tent / shack
  ctx.fillStyle = '#47557a';
  ctx.fillRect(4, 14, 34, 24);
  ctx.fillStyle = '#62739e';
  ctx.fillRect(6, 16, 30, 18);
  // Roof
  ctx.fillStyle = '#e08b36';
  ctx.fillRect(2, 10, 38, 6);
  ctx.fillStyle = '#ffb55e';
  ctx.fillRect(5, 6, 32, 4);
  // Doorway
  ctx.fillStyle = '#1f1826';
  ctx.fillRect(15, 22, 12, 16);
  // Glowing sign / gear
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(18, 13, 6, 6);
  ctx.fillStyle = '#2c2238';
  ctx.fillRect(20, 15, 2, 2);
  // Small anvil outside
  ctx.fillStyle = '#8d99ae';
  ctx.fillRect(30, 32, 8, 3);
  ctx.fillRect(32, 35, 4, 3);
  return c;
}

function createElevatorSprite(): HTMLCanvasElement {
  const c = makeCanvas(38, 44);
  const ctx = c.getContext('2d')!;
  // Steel/wood A-frame headframe
  ctx.fillStyle = '#6e4228';
  ctx.fillRect(5, 10, 4, 34);
  ctx.fillRect(29, 10, 4, 34);
  ctx.fillRect(5, 10, 28, 4);
  ctx.fillStyle = '#9c623b';
  ctx.fillRect(6, 11, 2, 32);
  ctx.fillRect(30, 11, 2, 32);
  // Pulley wheel
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(15, 3, 8, 8);
  ctx.fillStyle = '#495057';
  ctx.fillRect(17, 5, 4, 4);
  // Cable & cage
  ctx.fillStyle = '#adb5bd';
  ctx.fillRect(18, 11, 2, 13);
  ctx.fillStyle = '#4d88ff';
  ctx.fillRect(11, 24, 16, 16);
  ctx.fillStyle = '#78f5ff';
  ctx.fillRect(13, 26, 12, 8);
  ctx.fillStyle = '#241e2e';
  ctx.fillRect(14, 28, 10, 6);
  return c;
}

export interface SpriteAtlas {
  pip: Record<string, HTMLCanvasElement>;
  tiles: Record<BiomeId, HTMLCanvasElement[]>;
  grassTop: HTMLCanvasElement;
  bgTiles: Record<BiomeId, HTMLCanvasElement>;
  boulder: HTMLCanvasElement;
  obsidian: HTMLCanvasElement;
  bedrock: HTMLCanvasElement;
  gas: HTMLCanvasElement;
  lava: HTMLCanvasElement;
  cracks: HTMLCanvasElement[];
  ores: Record<OreId, HTMLCanvasElement>;
  relics: Record<RelicId, HTMLCanvasElement>;
  buildings: {
    fuelPump: HTMLCanvasElement;
    oreStand: HTMLCanvasElement;
    workshop: HTMLCanvasElement;
    elevator: HTMLCanvasElement;
  };
}

let cachedAtlas: SpriteAtlas | null = null;

export function getSpriteAtlas(): SpriteAtlas {
  if (cachedAtlas) return cachedAtlas;

  const pip: Record<string, HTMLCanvasElement> = {
    idle_0: drawGrid(PIP_IDLE_0, PIP_PALETTE),
    idle_1: drawGrid(PIP_IDLE_1, PIP_PALETTE),
    walk_0: drawGrid(PIP_WALK_0, PIP_PALETTE),
    walk_1: drawGrid(PIP_WALK_1, PIP_PALETTE),
    fly_0: drawGrid(PIP_FLY_0, PIP_PALETTE),
    fly_1: drawGrid(PIP_FLY_1, PIP_PALETTE),
    dig_down_0: drawGrid(PIP_DIG_DOWN_0, PIP_PALETTE),
    dig_down_1: drawGrid(PIP_DIG_DOWN_1, PIP_PALETTE),
    dig_side_0: drawGrid(PIP_DIG_SIDE_0, PIP_PALETTE),
    dig_side_1: drawGrid(PIP_DIG_SIDE_1, PIP_PALETTE)
  };

  const tiles = {} as Record<BiomeId, HTMLCanvasElement[]>;
  const bgTiles = {} as Record<BiomeId, HTMLCanvasElement>;
  for (const b of BIOME_ORDER) {
    tiles[b] = [0, 1, 2].map((v) => createBiomeTile(b, v, false));
    bgTiles[b] = createBiomeBgTile(b);
  }

  const cracks = [
    drawGrid(CRACK_0, { x: '#1c1522' }),
    drawGrid(CRACK_1, { x: '#1c1522' }),
    drawGrid(CRACK_2, { x: '#150f1a' })
  ];

  const ores = {} as Record<OreId, HTMLCanvasElement>;
  for (const key of Object.keys(ORES) as OreId[]) {
    const cfg = ORES[key];
    ores[key] = drawGrid(ORE_SHAPES[cfg.shape], {
      K: '#1a1421',
      M: cfg.color,
      L: cfg.light,
      D: cfg.dark
    });
  }

  const relics = {} as Record<RelicId, HTMLCanvasElement>;
  for (const id of RELIC_ORDER) {
    const cfg = RELICS[id];
    relics[id] = drawGrid(RELIC_GRIDS[id], {
      K: '#1a1421',
      M: cfg.primary,
      L: cfg.light,
      D: cfg.dark
    });
  }

  cachedAtlas = {
    pip,
    tiles,
    grassTop: createBiomeTile('topsoil', 0, true),
    bgTiles,
    boulder: createBoulderTile(),
    obsidian: createObsidianTile(),
    bedrock: createBedrockTile(),
    gas: createGasTile(),
    lava: createLavaTile(),
    cracks,
    ores,
    relics,
    buildings: {
      fuelPump: createFuelPumpSprite(),
      oreStand: createOreStandSprite(),
      workshop: createWorkshopSprite(),
      elevator: createElevatorSprite()
    }
  };

  return cachedAtlas;
}
