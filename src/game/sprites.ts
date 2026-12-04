import { BIOMES, BIOME_ORDER, ORES, RELICS, RELIC_ORDER } from './config';
import type { BiomeId, CaveProp, OreId, RelicId } from './types';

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

// Warm espresso outline & storybook chibi palette for 24x24 Pip & Barnaby
const PIP_PALETTE: Record<string, string> = {
  K: '#2a1c28', // warm espresso outline
  Y: '#ffe875', // helmet highlight
  H: '#f7c948', // helmet mid
  h: '#d99018', // helmet shade
  G: '#8affff', // glowing cyan lamp
  g: '#3bc9db', // lamp rim
  L: '#4a5578', // lamp housing
  S: '#ffd9b8', // warm peach skin
  s: '#ebb38a', // skin shade
  B: '#ff8da6', // rosy cheek
  E: '#2a1c28', // dark eye
  W: '#ffffff', // eye catchlight & shine
  R: '#ff6b57', // cozy coral scarf
  r: '#d9483b', // scarf shade
  O: '#548cff', // denim overalls
  o: '#3765cc', // overalls shade
  D: '#ffe066', // gold overall buttons
  P: '#945839', // plump backpack / boots
  p: '#633722', // dark boots
  M: '#d8e2f2', // drill metal highlight
  m: '#8f9eb8', // drill metal shade
  F: '#ff922b', // flame orange
  f: '#ffe066'  // flame yellow
};

const PIP_IDLE_0 = [
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEWSSSSWEsK.......',
  '.....KSEESSSSEEsK.......',
  '.....KSBBSSSSBBsK.......',
  '......KKKKKKKKKK........',
  '....KKRRRRRRRRRRKK......',
  '...KPKRRRRrrRRRRK.......',
  '...KPKOOOOOOOOOOK.......',
  '...KPKODDDDDDDDOK.......',
  '...KPKOODDDDDDOOK.......',
  '...KPKOOOOOOOOOOK.......',
  '....KKooooooooooK.......',
  '.....KPPPK..KPPPK.......',
  '.....KpppK..KpppK.......',
  '......KKK....KKK........',
  '........................',
  '........................'
];

const PIP_IDLE_1 = [
  '........................',
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEWSSSSWEsK.......',
  '.....KSEESSSSEEsK.......',
  '.....KSBBSSSSBBsK.......',
  '......KKKKKKKKKK........',
  '....KKRRRRRRRRRRKK......',
  '...KPKRRRRrrRRRRK.......',
  '...KPKOOOOOOOOOOK.......',
  '...KPKODDDDDDDDOK.......',
  '...KPKOODDDDDDOOK.......',
  '...KPKOOOOOOOOOOK.......',
  '....KKooooooooooK.......',
  '.....KPPPK..KPPPK.......',
  '.....KpppK..KpppK.......',
  '......KKK....KKK........',
  '........................'
];

const PIP_WALK_0 = [
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEWSSSSWEsK.......',
  '.....KSEESSSSEEsK.......',
  '.....KSBBSSSSBBsK.......',
  '......KKKKKKKKKK........',
  '....KKRRRRRRRRRRKK......',
  '...KPKRRRRrrRRRRK.......',
  '...KPKOOOOOOOOOOK.......',
  '...KPKODDDDDDDDOK.......',
  '...KPKOODDDDDDOOK.......',
  '....KKOOOOOOOOOOK.......',
  '....KKooooooooooK.......',
  '....KPPPK....KPPPK......',
  '...KpppK......KpppK.....',
  '....KKK........KKK......',
  '........................',
  '........................'
];

const PIP_WALK_1 = [
  '........................',
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEWSSSSWEsK.......',
  '.....KSEESSSSEEsK.......',
  '.....KSBBSSSSBBsK.......',
  '......KKKKKKKKKK........',
  '....KKRRRRRRRRRRKK......',
  '...KPKRRRRrrRRRRK.......',
  '...KPKOOOOOOOOOOK.......',
  '...KPKODDDDDDDDOK.......',
  '...KPKOODDDDDDOOK.......',
  '....KKOOOOOOOOOOK.......',
  '.....KKooooooooK........',
  '......KPPPKKPPPK........',
  '......KpppKKpppK........',
  '.......KKK..KKK.........',
  '........................'
];

const PIP_FLY_0 = [
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEWSSSSWEsK.......',
  '.....KSEESSSSEEsK.......',
  '.....KSBBSSSSBBsK.......',
  '......KKKKKKKKKK........',
  '....KKRRRRRRRRRRKK......',
  '...KPKRRRRrrRRRRK.......',
  '...KPKOOOOOOOOOOK.......',
  '...KPKODDDDDDDDOK.......',
  '..KFKPOODDDDDDOOK.......',
  '..FFKKOOOOOOOOOOK.......',
  '..fFF.KooooooooK........',
  '..ffF.KPPPKKPPPK........',
  '...f..KpppKKpppK........',
  '.......KKK..KKK.........',
  '........................',
  '........................'
];

const PIP_FLY_1 = [
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEWSSSSWEsK.......',
  '.....KSEESSSSEEsK.......',
  '.....KSBBSSSSBBsK.......',
  '......KKKKKKKKKK........',
  '....KKRRRRRRRRRRKK......',
  '...KPKRRRRrrRRRRK.......',
  '...KPKOOOOOOOOOOK.......',
  '...KPKODDDDDDDDOK.......',
  '..KFKPOODDDDDDOOK.......',
  '..fFFKOOOOOOOOOOK.......',
  '.fFF..KooooooooK........',
  '..f...KPPPKKPPPK........',
  '..f...KpppKKpppK........',
  '.......KKK..KKK.........',
  '........................',
  '........................'
];

const PIP_DIG_DOWN_0 = [
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEWSSSSWEsK.......',
  '.....KSBBSSSSBBsK.......',
  '....KKRRRRRRRRRRKK......',
  '...KPKOOOOOOOOOOK.......',
  '...KPKODDDDDDDDOK.......',
  '....KKooooooooooK.......',
  '.....KKKKKKKKKKKK.......',
  '......KMMMMMMMMK........',
  '.......KMmmmmMK.........',
  '.......KMMMMMMK.........',
  '........KmmmmK..........',
  '........KMMMMK..........',
  '.........KmmK...........',
  '.........KMMK...........',
  '..........KK............',
  '........................'
];

const PIP_DIG_DOWN_1 = [
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEWSSSSWEsK.......',
  '.....KSBBSSSSBBsK.......',
  '....KKRRRRRRRRRRKK......',
  '...KPKOOOOOOOOOOK.......',
  '...KPKODDDDDDDDOK.......',
  '....KKooooooooooK.......',
  '.....KKKKKKKKKKKK.......',
  '......KmmmmmmmmK........',
  '.......KmMMMMmK.........',
  '.......KmmmmmmK.........',
  '........KMMMMK..........',
  '........KmmmmK..........',
  '.........KMMK...........',
  '.........KmmK...........',
  '..........KK............',
  '........................'
];

const PIP_DIG_SIDE_0 = [
  '........KKKKKK..........',
  '......KKYYYYYYKK........',
  '.....KYYHHHHHHHHK.......',
  '....KYHHHHHHHHLLKK......',
  '....KHHHHHHhhKGGGgK.....',
  '...KhhhhhhhhhKLKKK......',
  '...KKKKKKKKKKKKKK.......',
  '....KSSSSSSSSSSK........',
  '....KSEWSSSSWEsK........',
  '....KSBBSSSSBBsK........',
  '.....KKKKKKKKKK.........',
  '...KKRRRRRRRRRRKK.......',
  '..KPKOOOOOOOOOOKKK......',
  '..KPKODDDDDDDDOKMMKK....',
  '..KPKOODDDDDDOOKMMmmKK..',
  '..KPKOOOOOOOOOOKMMmmMMK.',
  '...KKooooooooooKMMmmKK..',
  '....KPPPK..KPPPKKKKK....',
  '....KpppK..KpppK........',
  '.....KKK....KKK.........',
  '........................',
  '........................',
  '........................',
  '........................'
];

const PIP_DIG_SIDE_1 = [
  '........KKKKKK..........',
  '......KKYYYYYYKK........',
  '.....KYYHHHHHHHHK.......',
  '....KYHHHHHHHHLLKK......',
  '....KHHHHHHhhKGGGgK.....',
  '...KhhhhhhhhhKLKKK......',
  '...KKKKKKKKKKKKKK.......',
  '....KSSSSSSSSSSK........',
  '....KSEWSSSSWEsK........',
  '....KSBBSSSSBBsK........',
  '.....KKKKKKKKKK.........',
  '...KKRRRRRRRRRRKK.......',
  '..KPKOOOOOOOOOOKKK......',
  '..KPKODDDDDDDDOKmMKK....',
  '..KPKOODDDDDDOOKmMMMKK..',
  '..KPKOOOOOOOOOOKmMMMmmK.',
  '...KKooooooooooKmMMMKK..',
  '....KPPPK..KPPPKKKKK....',
  '....KpppK..KpppK........',
  '.....KKK....KKK.........',
  '........................',
  '........................',
  '........................',
  '........................'
];

const PIP_HAPPY_0 = [
  '.........KKKKKK.........',
  '.......KKYYYYYYKK.......',
  '......KYYHHHHHHHHK......',
  '.....KYHHHHHHHHLLKK.....',
  '.....KHHHHHHhhKGGGgK....',
  '....KhhhhhhhhhKLKKK.....',
  '....KKKKKKKKKKKKKK......',
  '.....KSSSSSSSSSSK.......',
  '.....KSEESSSSEEsK.......',
  '.....KSBBSSSSBBsK.......',
  '......KKKKKKKKKK........',
  '..KKRRRRRRRRRRRRRRKK....',
  '.KSKRRRRRrrrrRRRRRKSK...',
  '..KK.KOOOOOOOOOOK.KK....',
  '.....KODDDDDDDDOK.......',
  '.....KOODDDDDDOOK.......',
  '.....KOOOOOOOOOOK.......',
  '......KooooooooK........',
  '.....KPPPK..KPPPK.......',
  '.....KpppK..KpppK.......',
  '......KKK....KKK........',
  '........................',
  '........................',
  '........................'
];

// Barnaby the Mole Merchant (24x24)
const MOLE_PALETTE: Record<string, string> = {
  K: '#2a1c28',
  M: '#6e5a68', // soft plum-brown fur
  m: '#54434f', // fur shade
  T: '#e8cbb1', // snout & belly
  N: '#ff7b89', // cute pink mole nose
  G: '#ffd43b', // tiny round gold glasses
  W: '#ffffff',
  A: '#51a86b', // sage green shopkeeper apron
  a: '#397d4d', // apron shade
  H: '#f7c948'  // cap / badge
};

const MOLE_0 = [
  '........................',
  '........................',
  '.......KKKKKKKKKK.......',
  '.....KKMMMMMMMMMMKK.....',
  '....KMMMMMMMMMMMMMMK....',
  '...KMMTTTTTMMTTTTTMMK...',
  '...KMTGGGGTTTTGGGGTMK...',
  '...KMTGKKGTTTNGKKGTMK...',
  '...KMTGGGGNNNNGGGGTMK...',
  '...KMMTTTTTTTTTTTTMMK...',
  '....KKMMMMMMMMMMMMKK....',
  '...KKKAAAAAAAAAAAAKKK...',
  '..KTTKAAHHHHHHHHAAKTTK..',
  '..KK.KAAAAAAAAAAAAK.KK..',
  '.....KAAAAaaaaAAAAK.....',
  '.....KAAAAAAAAAAAAK.....',
  '.....KaaaaAAAAaaaaK.....',
  '......KKKKKKKKKKKK......',
  '......KTTK....KTTK......',
  '......KKK......KKK......',
  '........................',
  '........................',
  '........................',
  '........................'
];

const MOLE_1 = [
  '........................',
  '........................',
  '.......KKKKKKKKKK.......',
  '.....KKMMMMMMMMMMKK.....',
  '....KMMMMMMMMMMMMMMK....',
  '...KMMTTTTTMMTTTTTMMK...',
  '...KMTGGGGTTTTGGGGTMK...',
  '...KMTGKKGTTTNGKKGTMK...',
  '...KMTGGGGNNNNGGGGTMK...',
  '...KMMTTTTTTTTTTTTMMK...',
  '....KKMMMMMMMMMMMMKK....',
  '..KKKKAAAAAAAAAAAAKK....',
  '.KTTK.AAHHHHHHHHAAKKK...',
  '..KK..AAAAAAAAAAAAKTTK..',
  '.....KAAAAaaaaAAAAK.KK..',
  '.....KAAAAAAAAAAAAK.....',
  '.....KaaaaAAAAaaaaK.....',
  '......KKKKKKKKKKKK......',
  '......KTTK....KTTK......',
  '......KKK......KKK......',
  '........................',
  '........................',
  '........................',
  '........................'
];

const CRACK_0 = [
  '................',
  '.......x........',
  '........x.......',
  '.......x........',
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

// Seamless organic biome tiles (NO repetitive border stripes!)
function createBiomeTile(biome: BiomeId, variant: number): HTMLCanvasElement {
  const c = makeCanvas(16, 16);
  const ctx = c.getContext('2d')!;
  const pal = BIOMES[biome].tileColors;

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, 16, 16);

  // Soft organic dappled soil/stone patches
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = ((x * 23 + y * 41 + variant * 67) ^ (x * 7 + y * 13)) & 31;
      if (n < 6) {
        ctx.fillStyle = pal.mid;
        ctx.fillRect(x, y, 1, 1);
      } else if (n === 9 || n === 10) {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(x, y, 1, 1);
      } else if (n === 17 && (x + y + variant) % 3 === 0) {
        ctx.fillStyle = pal.highlight;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // Cute organic biome speckles (pebbles, roots, glowing spores, crystal shards, embers)
  if (biome === 'topsoil') {
    ctx.fillStyle = pal.highlight;
    ctx.fillRect((3 + variant * 3) % 13, 3, 2, 2);
    ctx.fillStyle = pal.dark;
    ctx.fillRect((10 + variant * 2) % 13, 11, 2, 1);
  } else if (biome === 'clay') {
    ctx.fillStyle = pal.highlight;
    ctx.fillRect(2 + variant, 5, 4, 1);
    ctx.fillRect(9 - variant, 12, 3, 1);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(5 + variant, 8, 2, 1);
  } else if (biome === 'moss') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect((2 + variant * 3) % 13, 4, 2, 1);
    ctx.fillRect((9 + variant * 2) % 13, 11, 2, 1);
    ctx.fillStyle = '#c9ffe4';
    ctx.fillRect((2 + variant * 3) % 13, 4, 1, 1);
  } else if (biome === 'crystal') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect((3 + variant * 3) % 13, 5, 1, 2);
    ctx.fillRect((10 + variant * 2) % 13, 10, 2, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect((3 + variant * 3) % 13, 5, 1, 1);
  } else if (biome === 'magma') {
    ctx.fillStyle = pal.accent;
    ctx.fillRect((2 + variant * 2) % 12, 6, 3, 1);
    ctx.fillRect((8 + variant * 3) % 12, 11, 2, 1);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect((3 + variant * 2) % 12, 6, 1, 1);
  }

  return c;
}

// Lush scalloped grass & wildflower cap drawn over exposed row-0 topsoil
function createGrassOverlay(variant: number): HTMLCanvasElement {
  const c = makeCanvas(16, 16);
  const ctx = c.getContext('2d')!;
  // Soft topsoil rim
  ctx.fillStyle = '#3d6e35';
  ctx.fillRect(0, 0, 16, 4);
  ctx.fillStyle = '#5bb84f';
  ctx.fillRect(0, 0, 16, 3);
  ctx.fillStyle = '#87e86b';
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(2, 1, 4, 1);
  ctx.fillRect(9, 1, 5, 1);

  // Scalloped hanging grass tufts
  const tufts = [1, 4, 8, 12, 14];
  for (const tx of tufts) {
    ctx.fillStyle = '#5bb84f';
    ctx.fillRect(tx, 3, 2, 1 + ((tx + variant) % 2));
  }

  // Tiny flower petal pixel on some variants
  if (variant === 1) {
    ctx.fillStyle = '#ff9ebb';
    ctx.fillRect(4, 0, 2, 1);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(11, 0, 1, 1);
  } else if (variant === 2) {
    ctx.fillStyle = '#fff5a6';
    ctx.fillRect(6, 0, 2, 1);
  }
  return c;
}

function createBiomeBgTile(biome: BiomeId, variant: number): HTMLCanvasElement {
  const c = makeCanvas(16, 16);
  const ctx = c.getContext('2d')!;
  const pal = BIOMES[biome].tileColors;
  ctx.fillStyle = pal.bgBase;
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = pal.bgSpeck;
  ctx.fillRect((2 + variant * 4) % 13, 3, 3, 1);
  ctx.fillRect((8 + variant * 3) % 12, 9, 2, 2);
  ctx.fillRect((4 + variant * 5) % 13, 13, 3, 1);
  return c;
}

// Special Discovery Tiles (Geode, Chest, TNT, Lantern)
function createGeodeSprite(): HTMLCanvasElement {
  return drawGrid(
    [
      '....KKKKKKKK....',
      '..KKRRRRRRRRKK..',
      '.KRRMLLLLLLMRRK.',
      '.KRMLLPPPPPLMRK.',
      'KRMLPPWWWWPPLMRK',
      'KRMLLPAAAAPPLMRK',
      'KRMLPPAAAAPPLMRK',
      '.KRMLPAAAAPPMRK.',
      '.KRRMLLPPPLMRRK.',
      '..KRRMMMMMMRRK..',
      '...KKKKKKKKKK...',
      '................',
      '....KK....KK....',
      '...KPPK..KAAK...',
      '....KK....KK....',
      '................'
    ],
    {
      K: '#2a1c28',
      R: '#6e657a',
      M: '#9c92ad',
      P: '#c27aff',
      A: '#66f7ff',
      L: '#f2d9ff',
      W: '#ffffff'
    }
  );
}

function createChestSprite(): HTMLCanvasElement {
  return drawGrid(
    [
      '................',
      '..KKKKKKKKKKKK..',
      '.KGGGGGGGGGGGGK.',
      '.KWWWWWWWWWWWWK.',
      '.KGGWWWWWWWWGGK.',
      '.KGGKKKKKKKKGGK.',
      '.KGGKYYYYYYKGGK.',
      '.KGGKYKKKKYKGGK.',
      '.KGGKYYYYYYKGGK.',
      '.KWWKKKKKKKKWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KGGWWWWWWWWGGK.',
      '.KGGDDDDDDDDGGK.',
      '..KKKKKKKKKKKK..',
      '................',
      '................'
    ],
    {
      K: '#2a1c28',
      W: '#b56e3f',
      D: '#7d4623',
      G: '#f7c948',
      Y: '#fff3a1'
    }
  );
}

function createTntSprite(): HTMLCanvasElement {
  return drawGrid(
    [
      '.......YY.......',
      '......YFFY......',
      '.......KK.......',
      '...KKKKKKKKKK...',
      '..KRRRRRRRRRRK..',
      '..KYYYYYYYYYYK..',
      '.KRRRRRRRRRRRRK.',
      '.KRWWWRWKWRWWWK.',
      '.KRRWRWWKWWWRRK.',
      '.KRRWRWRWRWWRRK.',
      '.KRRRRRRRRRRRRK.',
      '..KYYYYYYYYYYK..',
      '..KRRRRRRRRRRK..',
      '...KKKKKKKKKK...',
      '................',
      '................'
    ],
    {
      K: '#2a1c28',
      R: '#e84a43',
      Y: '#ffd43b',
      W: '#fff8eb',
      F: '#ff922b'
    }
  );
}

function createLanternTileSprite(): HTMLCanvasElement {
  return drawGrid(
    [
      '.......KK.......',
      '......KBBK......',
      '.....KBBBBK.....',
      '....KBBBBBBK....',
      '....KBYYYYBK....',
      '....KYWWWWYK....',
      '....KYWWWWYK....',
      '....KYGGGGYK....',
      '....KBYYYYBK....',
      '....KBBBBBBK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
      '................'
    ],
    {
      K: '#2a1c28',
      B: '#a6763c',
      G: '#ffae42',
      Y: '#ffe066',
      W: '#fffce0'
    }
  );
}

function createBoulderTile(): HTMLCanvasElement {
  return drawGrid(
    [
      '..KKKKKKKKKKKK..',
      '.KLLLLLLLLLLMMK.',
      'KLMMMMMMMMMMMMDK',
      'KLMLLMMMMMMDDDDK',
      'KLMMLDDDDDDDDMDK',
      'KLMMMLLLLLLLLMDK',
      'KMMMMDDDDDDDDMDK',
      'KMLLLLLLMMMMMMDK',
      'KMLMMMMMMMMMMDDK',
      'KMLMMMLLMMMMDDDK',
      'KMMMMDDDDDDDDDDK',
      'KMLLLLLLMMMMDDDK',
      '.KMMMMMMMMMDDDK.',
      '.KDDDDDDDDDDDDK.',
      '..KKKKKKKKKKKK..',
      '................'
    ],
    {
      K: '#2a1c28',
      D: '#58627a',
      M: '#8692ab',
      L: '#b8c4db'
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
      K: '#1a1126',
      D: '#2e1f4a',
      P: '#7850c7',
      L: '#c7abff'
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
      K: '#15101d',
      D: '#261f33',
      M: '#3b324d'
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

// Cave Props (16x16)
function createCaveProps(): Record<CaveProp, HTMLCanvasElement> {
  return {
    shroom: drawGrid(
      [
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '...KKKKK........',
        '..KLLLLLK.......',
        '.KLLWLLWLK..KKK.',
        '.KMMMMMMMK.KLLLK',
        '..KKKKKKK..KMMMK',
        '....KWK.....KKK.',
        '....KWK......K..',
        '...KWWWK....KWK.',
        '................'
      ],
      { K: '#2a1c28', M: '#45d19e', L: '#8effd2', W: '#fff8eb' }
    ),
    vine: drawGrid(
      [
        '..K...K....K....',
        '..G...G....G....',
        '..G..LG....G....',
        '..GL..G...LG....',
        '...G..G....G....',
        '...L..GL...G....',
        '......G....L....',
        '......L.........',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................'
      ],
      { K: '#2a1c28', G: '#49a667', L: '#8be89c' }
    ),
    beam: drawGrid(
      [
        'KKKKKKKKKKKKKKKK',
        'WWWWWWWWWWWWWWWW',
        'DDDDDDDDDDDDDDDD',
        'KWWK........KWWK',
        'KWDK........KWDK',
        'KWWK........KWWK',
        'KWDK........KWDK',
        'KWWK........KWWK',
        'KWDK........KWDK',
        'KWWK........KWWK',
        'KWDK........KWDK',
        'KWWK........KWWK',
        'KWDK........KWDK',
        'KWWK........KWWK',
        'KWDK........KWDK',
        'KKKK........KKKK'
      ],
      { K: '#2a1c28', W: '#9c623b', D: '#693e22' }
    ),
    crystal_tuft: drawGrid(
      [
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '.......K........',
        '......KLK.......',
        '....K.KMK.K.....',
        '...KLKMMMKMK....',
        '...KMMPPPPMK....',
        '..KPPPMMMMPPK...',
        '..KKKKKKKKKKK...',
        '................',
        '................'
      ],
      { K: '#2a1c28', P: '#9c6bff', M: '#c9a6ff', L: '#ffffff' }
    )
  };
}

// Cozy Storybook Surface Buildings & Props
function createFuelPumpSprite(): HTMLCanvasElement {
  const c = makeCanvas(36, 40);
  const ctx = c.getContext('2d')!;
  const K = '#2a1c28';
  // Outline & base
  ctx.fillStyle = K;
  ctx.fillRect(4, 34, 28, 6);
  ctx.fillStyle = '#585c75';
  ctx.fillRect(5, 35, 26, 4);
  // Pump body
  ctx.fillStyle = K;
  ctx.fillRect(8, 10, 20, 25);
  ctx.fillStyle = '#e8534a';
  ctx.fillRect(9, 11, 18, 23);
  ctx.fillStyle = '#ff857a';
  ctx.fillRect(10, 12, 16, 4);
  // Rounded golden top lantern
  ctx.fillStyle = K;
  ctx.fillRect(11, 4, 14, 7);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(12, 5, 12, 5);
  ctx.fillStyle = '#ff6b6b';
  ctx.fillRect(16, 6, 4, 3);
  // Gauge window
  ctx.fillStyle = K;
  ctx.fillRect(12, 16, 12, 8);
  ctx.fillStyle = '#fff8eb';
  ctx.fillRect(13, 17, 10, 6);
  ctx.fillStyle = '#5be3a2';
  ctx.fillRect(14, 19, 6, 3);
  // Hose
  ctx.fillStyle = K;
  ctx.fillRect(4, 17, 4, 13);
  ctx.fillRect(3, 15, 5, 3);
  ctx.fillRect(6, 28, 3, 2);
  return c;
}

function createOreStandSprite(): HTMLCanvasElement {
  const c = makeCanvas(44, 40);
  const ctx = c.getContext('2d')!;
  const K = '#2a1c28';
  // Posts
  ctx.fillStyle = K;
  ctx.fillRect(4, 14, 4, 26);
  ctx.fillRect(36, 14, 4, 26);
  ctx.fillStyle = '#8f5532';
  ctx.fillRect(5, 15, 2, 24);
  ctx.fillRect(37, 15, 2, 24);
  // Counter
  ctx.fillStyle = K;
  ctx.fillRect(2, 25, 40, 15);
  ctx.fillStyle = '#a8673e';
  ctx.fillRect(3, 26, 38, 13);
  ctx.fillStyle = '#d18e5c';
  ctx.fillRect(3, 26, 38, 3);
  // Cute scalloped awning
  ctx.fillStyle = K;
  ctx.fillRect(0, 5, 44, 12);
  for (let x = 1; x < 43; x += 6) {
    const even = Math.floor((x - 1) / 6) % 2 === 0;
    ctx.fillStyle = even ? '#ff6b57' : '#fff8eb';
    ctx.fillRect(x, 6, 6, 10);
    ctx.fillStyle = even ? '#d9483b' : '#e6d8c3';
    ctx.fillRect(x, 14, 6, 2);
  }
  // Sparkling gems on counter
  ctx.fillStyle = K;
  ctx.fillRect(10, 20, 6, 6);
  ctx.fillRect(19, 19, 6, 7);
  ctx.fillRect(28, 20, 6, 6);
  ctx.fillStyle = '#5be3a2';
  ctx.fillRect(11, 21, 4, 4);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(20, 20, 4, 5);
  ctx.fillStyle = '#78f5ff';
  ctx.fillRect(29, 21, 4, 4);
  return c;
}

function createWorkshopSprite(): HTMLCanvasElement {
  const c = makeCanvas(46, 42);
  const ctx = c.getContext('2d')!;
  const K = '#2a1c28';
  // Chimney
  ctx.fillStyle = K;
  ctx.fillRect(31, 2, 7, 12);
  ctx.fillStyle = '#874c36';
  ctx.fillRect(32, 3, 5, 10);
  // Cabin body
  ctx.fillStyle = K;
  ctx.fillRect(4, 15, 38, 27);
  ctx.fillStyle = '#6879a6';
  ctx.fillRect(5, 16, 36, 25);
  ctx.fillStyle = '#8497c9';
  ctx.fillRect(6, 17, 34, 4);
  // Cozy pitched timber roof
  ctx.fillStyle = K;
  ctx.fillRect(1, 10, 44, 7);
  ctx.fillRect(5, 6, 36, 5);
  ctx.fillStyle = '#e88b3a';
  ctx.fillRect(2, 11, 42, 5);
  ctx.fillStyle = '#ffb866';
  ctx.fillRect(6, 7, 34, 4);
  // Warm arched doorway
  ctx.fillStyle = K;
  ctx.fillRect(16, 24, 14, 18);
  ctx.fillStyle = '#2d1c23';
  ctx.fillRect(17, 25, 12, 17);
  // Glowing window
  ctx.fillStyle = K;
  ctx.fillRect(7, 23, 7, 7);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(8, 24, 5, 5);
  // Golden gear sign
  ctx.fillStyle = K;
  ctx.fillRect(19, 13, 8, 8);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(20, 14, 6, 6);
  ctx.fillStyle = K;
  ctx.fillRect(22, 16, 2, 2);
  // Anvil
  ctx.fillStyle = K;
  ctx.fillRect(32, 34, 10, 8);
  ctx.fillStyle = '#9aa6bd';
  ctx.fillRect(33, 35, 8, 3);
  ctx.fillRect(35, 38, 4, 3);
  return c;
}

function createElevatorSprite(): HTMLCanvasElement {
  const c = makeCanvas(40, 46);
  const ctx = c.getContext('2d')!;
  const K = '#2a1c28';
  // Frame
  ctx.fillStyle = K;
  ctx.fillRect(5, 10, 6, 36);
  ctx.fillRect(29, 10, 6, 36);
  ctx.fillRect(5, 10, 30, 6);
  ctx.fillStyle = '#a8673e';
  ctx.fillRect(6, 11, 4, 34);
  ctx.fillRect(30, 11, 4, 34);
  ctx.fillRect(6, 11, 28, 4);
  // Pulley
  ctx.fillStyle = K;
  ctx.fillRect(14, 2, 12, 10);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(15, 3, 10, 8);
  ctx.fillStyle = '#5c667d';
  ctx.fillRect(18, 5, 4, 4);
  // Cable & cage
  ctx.fillStyle = '#cfd8e8';
  ctx.fillRect(19, 12, 2, 13);
  ctx.fillStyle = K;
  ctx.fillRect(11, 24, 18, 18);
  ctx.fillStyle = '#548cff';
  ctx.fillRect(12, 25, 16, 16);
  ctx.fillStyle = '#8ce8ff';
  ctx.fillRect(14, 27, 12, 8);
  return c;
}

function createPineTreeSprite(): HTMLCanvasElement {
  const c = makeCanvas(28, 38);
  const ctx = c.getContext('2d')!;
  const K = '#2a1c28';
  // Trunk
  ctx.fillStyle = K;
  ctx.fillRect(11, 29, 6, 9);
  ctx.fillStyle = '#854c2e';
  ctx.fillRect(12, 30, 4, 8);
  // Layered evergreen tiers
  const tiers = [
    { y: 20, w: 22 },
    { y: 12, w: 18 },
    { y: 4, w: 12 }
  ];
  for (const t of tiers) {
    const x = Math.floor((28 - t.w) / 2);
    ctx.fillStyle = K;
    ctx.fillRect(x - 1, t.y - 1, t.w + 2, 11);
    ctx.fillStyle = '#367d54';
    ctx.fillRect(x, t.y, t.w, 9);
    ctx.fillStyle = '#56b576';
    ctx.fillRect(x + 2, t.y + 1, t.w - 4, 5);
    ctx.fillStyle = '#8be89c';
    ctx.fillRect(x + 4, t.y + 1, Math.max(2, t.w - 10), 2);
  }
  return c;
}

function createCampfireSprite(frame: number): HTMLCanvasElement {
  const c = makeCanvas(16, 16);
  const ctx = c.getContext('2d')!;
  // Logs
  ctx.fillStyle = '#2a1c28';
  ctx.fillRect(2, 12, 12, 4);
  ctx.fillStyle = '#854c2e';
  ctx.fillRect(3, 13, 10, 2);
  // Flame
  ctx.fillStyle = '#ff6b4a';
  ctx.fillRect(4, 7 + frame, 8, 6 - frame);
  ctx.fillStyle = '#ff922b';
  ctx.fillRect(5, 5 + (1 - frame), 6, 7);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(6, 7, 4, 5);
  return c;
}

function createLanternPostSprite(): HTMLCanvasElement {
  const c = makeCanvas(12, 24);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2a1c28';
  ctx.fillRect(4, 6, 4, 18);
  ctx.fillRect(4, 4, 7, 4);
  ctx.fillRect(7, 8, 5, 6);
  ctx.fillStyle = '#754629';
  ctx.fillRect(5, 7, 2, 16);
  ctx.fillRect(5, 5, 5, 2);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(8, 9, 3, 4);
  return c;
}

function createEmoteIcon(icon: 'heart' | 'sparkle' | 'sweat' | 'star' | 'boom'): HTMLCanvasElement {
  const palettes: Record<string, Record<string, string>> = {
    heart: { K: '#2a1c28', R: '#ff5277', L: '#ffa6b9' },
    sparkle: { K: '#2a1c28', Y: '#ffd43b', W: '#ffffff' },
    sweat: { K: '#2a1c28', B: '#54b7ff', W: '#d9f2ff' },
    star: { K: '#2a1c28', Y: '#ffd43b', W: '#fff8c4' },
    boom: { K: '#2a1c28', R: '#ff5238', Y: '#ffe066' }
  };

  const grids: Record<string, string[]> = {
    heart: [
      '................',
      '..KKKK....KKKK..',
      '.KRLLRK..KRRRRK.',
      'KRLRRRRKKRRRRRRK',
      'KRRRRRRRRRRRRRRK',
      '.KRRRRRRRRRRRRK.',
      '..KRRRRRRRRRRK..',
      '...KRRRRRRRRK...',
      '....KRRRRRRK....',
      '.....KRRRRK.....',
      '......KRRK......',
      '.......KK.......'
    ],
    sparkle: [
      '......KK........',
      '.....KWWK.......',
      '.....KYYK.......',
      '..KK.KYYK.KK....',
      '.KYYKKYYKKYYK...',
      'KWWWWYYYYYYYYK..',
      '.KYYKKYYKKYYK...',
      '..KK.KYYK.KK....',
      '.....KYYK.......',
      '.....KYYK.......',
      '......KK........',
      '................'
    ],
    sweat: [
      '......KK........',
      '.....KBBK.......',
      '....KBBBBK......',
      '...KBWBBBBK.....',
      '..KBWWBBBBBK....',
      '..KBWBBBBBBK....',
      '..KBBBBBBBBK....',
      '...KBBBBBBK.....',
      '....KKKKKK......',
      '................',
      '................',
      '................'
    ],
    star: [
      '......KK........',
      '.....KWWK.......',
      '....KYYYYK......',
      '.KKKKYYYYKKKK...',
      'KWWWWYYYYYYYYK..',
      '.KYYYYYYYYYYK...',
      '..KYYYYYYYYK....',
      '..KYYKKKKYYK....',
      '.KYYK....KYYK...',
      '..KK......KK....',
      '................',
      '................'
    ],
    boom: [
      '..K...KK...K....',
      '.KYK.KYYK.KYK...',
      '..KRRRRRRRRK....',
      '.KRRYYYYYYRRK...',
      'KRRYYWWWWYYRRK..',
      '.KRRYYYYYYRRK...',
      '..KRRRRRRRRK....',
      '.KYK.KYYK.KYK...',
      '..K...KK...K....',
      '................',
      '................',
      '................'
    ]
  };

  return drawGrid(grids[icon], palettes[icon], 16, 12);
}

export interface SpriteAtlas {
  pip: Record<string, HTMLCanvasElement>;
  mole: HTMLCanvasElement[];
  tiles: Record<BiomeId, HTMLCanvasElement[]>;
  grassOverlays: HTMLCanvasElement[];
  bgTiles: Record<BiomeId, HTMLCanvasElement[]>;
  caveProps: Record<CaveProp, HTMLCanvasElement>;
  geode: HTMLCanvasElement;
  chest: HTMLCanvasElement;
  tnt: HTMLCanvasElement;
  lanternTile: HTMLCanvasElement;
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
  props: {
    pineTree: HTMLCanvasElement;
    campfire: HTMLCanvasElement[];
    lanternPost: HTMLCanvasElement;
  };
  emotes: Record<'heart' | 'sparkle' | 'sweat' | 'star' | 'boom', HTMLCanvasElement>;
}

let cachedAtlas: SpriteAtlas | null = null;

export function getSpriteAtlas(): SpriteAtlas {
  if (cachedAtlas) return cachedAtlas;

  const pip: Record<string, HTMLCanvasElement> = {
    idle_0: drawGrid(PIP_IDLE_0, PIP_PALETTE, 24, 24),
    idle_1: drawGrid(PIP_IDLE_1, PIP_PALETTE, 24, 24),
    walk_0: drawGrid(PIP_WALK_0, PIP_PALETTE, 24, 24),
    walk_1: drawGrid(PIP_WALK_1, PIP_PALETTE, 24, 24),
    fly_0: drawGrid(PIP_FLY_0, PIP_PALETTE, 24, 24),
    fly_1: drawGrid(PIP_FLY_1, PIP_PALETTE, 24, 24),
    dig_down_0: drawGrid(PIP_DIG_DOWN_0, PIP_PALETTE, 24, 24),
    dig_down_1: drawGrid(PIP_DIG_DOWN_1, PIP_PALETTE, 24, 24),
    dig_side_0: drawGrid(PIP_DIG_SIDE_0, PIP_PALETTE, 24, 24),
    dig_side_1: drawGrid(PIP_DIG_SIDE_1, PIP_PALETTE, 24, 24),
    happy_0: drawGrid(PIP_HAPPY_0, PIP_PALETTE, 24, 24)
  };

  const mole = [
    drawGrid(MOLE_0, MOLE_PALETTE, 24, 24),
    drawGrid(MOLE_1, MOLE_PALETTE, 24, 24)
  ];

  const tiles = {} as Record<BiomeId, HTMLCanvasElement[]>;
  const bgTiles = {} as Record<BiomeId, HTMLCanvasElement[]>;
  for (const b of BIOME_ORDER) {
    tiles[b] = [0, 1, 2, 3].map((v) => createBiomeTile(b, v));
    bgTiles[b] = [0, 1].map((v) => createBiomeBgTile(b, v));
  }

  const grassOverlays = [0, 1, 2].map((v) => createGrassOverlay(v));

  const cracks = [
    drawGrid(CRACK_0, { x: '#2a1c28' }),
    drawGrid(CRACK_1, { x: '#2a1c28' }),
    drawGrid(CRACK_2, { x: '#1e131d' })
  ];

  const ores = {} as Record<OreId, HTMLCanvasElement>;
  for (const key of Object.keys(ORES) as OreId[]) {
    const cfg = ORES[key];
    ores[key] = drawGrid(ORE_SHAPES[cfg.shape], {
      K: '#2a1c28',
      M: cfg.color,
      L: cfg.light,
      D: cfg.dark
    });
  }

  const relics = {} as Record<RelicId, HTMLCanvasElement>;
  for (const id of RELIC_ORDER) {
    const cfg = RELICS[id];
    relics[id] = drawGrid(RELIC_GRIDS[id], {
      K: '#2a1c28',
      M: cfg.primary,
      L: cfg.light,
      D: cfg.dark
    });
  }

  cachedAtlas = {
    pip,
    mole,
    tiles,
    grassOverlays,
    bgTiles,
    caveProps: createCaveProps(),
    geode: createGeodeSprite(),
    chest: createChestSprite(),
    tnt: createTntSprite(),
    lanternTile: createLanternTileSprite(),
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
    },
    props: {
      pineTree: createPineTreeSprite(),
      campfire: [createCampfireSprite(0), createCampfireSprite(1)],
      lanternPost: createLanternPostSprite()
    },
    emotes: {
      heart: createEmoteIcon('heart'),
      sparkle: createEmoteIcon('sparkle'),
      sweat: createEmoteIcon('sweat'),
      star: createEmoteIcon('star'),
      boom: createEmoteIcon('boom')
    }
  };

  return cachedAtlas;
}
