import { BIOMES, BIOME_CYCLE, GEM_COLORS, GEM_STYLES } from './config';
import type { BiomeId, GemColor } from './types';

export type SpriteKey =
  | 'mochi'
  | 'slime'
  | 'beetle'
  | 'boss_slime'
  | 'boss_crab'
  | 'boss_shroom'
  | 'boss_dragon'
  | 'vault'
  | 'bomb'
  | 'rocket'
  | 'rainbow_star'
  | 'chest'
  | 'berry';

const SPRITE_KEYS: SpriteKey[] = [
  'mochi',
  'slime',
  'beetle',
  'boss_slime',
  'boss_crab',
  'boss_shroom',
  'boss_dragon',
  'vault',
  'bomb',
  'rocket',
  'rainbow_star',
  'chest',
  'berry'
];

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createCandyGemCanvas(color: GemColor): HTMLCanvasElement {
  const style = GEM_STYLES[color];
  const c = makeCanvas(32, 32);
  const ctx = c.getContext('2d')!;
  const outline = '#38212e';

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawShape = () => {
    ctx.beginPath();
    if (style.shape === 'heart') {
      ctx.moveTo(16, 26);
      ctx.bezierCurveTo(6, 20, 4, 11, 10, 7);
      ctx.bezierCurveTo(13, 5, 16, 8, 16, 10);
      ctx.bezierCurveTo(16, 8, 19, 5, 22, 7);
      ctx.bezierCurveTo(28, 11, 26, 20, 16, 26);
    } else if (style.shape === 'drop') {
      ctx.moveTo(16, 4);
      ctx.bezierCurveTo(24, 13, 26, 19, 24, 24);
      ctx.bezierCurveTo(21, 28, 11, 28, 8, 24);
      ctx.bezierCurveTo(6, 19, 8, 13, 16, 4);
    } else if (style.shape === 'star') {
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 12.5 : 6.2;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = 16 + Math.cos(a) * rad;
        const py = 16.5 + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (style.shape === 'diamond') {
      ctx.moveTo(16, 4);
      ctx.lineTo(27, 16);
      ctx.lineTo(16, 28);
      ctx.lineTo(5, 16);
      ctx.closePath();
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = 16 + Math.cos(a) * 11.5;
        const py = 16 + Math.sin(a) * 11.5;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  };

  // Warm outline
  drawShape();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Candy gradient body
  const grad = ctx.createLinearGradient(8, 5, 24, 27);
  grad.addColorStop(0, style.light);
  grad.addColorStop(0.45, style.base);
  grad.addColorStop(1, style.dark);
  ctx.fillStyle = grad;
  ctx.fill();

  // Inner facet shimmer & glossy white catchlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(12.5, 11.5, 4.2, 2.3, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(11.5, 10.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function createDirtTile(biome: BiomeId, variant: number): HTMLCanvasElement {
  const b = BIOMES[biome];
  const c = makeCanvas(32, 32);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = b.dirtFill;
  ctx.fillRect(0, 0, 32, 32);

  // Soft organic dappled spots (seamless!)
  for (let i = 0; i < 9; i++) {
    const x = ((i * 11 + variant * 7) % 26) + 2;
    const y = ((i * 17 + variant * 5) % 26) + 2;
    ctx.fillStyle = i % 2 === 0 ? b.dirtLight : b.dirtDark;
    ctx.globalAlpha = 0.45;
    drawRoundedRect(ctx, x, y, 4 + (i % 2) * 2, 3, 1.5);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return c;
}

function createStoneTile(biome: BiomeId, variant: number): HTMLCanvasElement {
  const b = BIOMES[biome];
  const c = makeCanvas(32, 32);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = b.stoneDark;
  ctx.fillRect(0, 0, 32, 32);

  // Plump rounded stone block face
  ctx.fillStyle = b.stoneFill;
  drawRoundedRect(ctx, 2, 2, 28, 28, 5);
  ctx.fill();

  ctx.fillStyle = b.stoneLight;
  drawRoundedRect(ctx, 4, 3, 24, 9, 4);
  ctx.fill();

  ctx.fillStyle = b.stoneDark;
  ctx.fillRect(8 + variant * 3, 18, 5, 3);
  ctx.fillRect(19 - variant * 2, 23, 4, 2);

  // Espresso inner bevel
  ctx.strokeStyle = '#38212e';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 1, 1, 30, 30, 5);
  ctx.stroke();

  return c;
}

function createBoulderTile(): HTMLCanvasElement {
  const c = makeCanvas(32, 32);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#38212e';
  ctx.beginPath();
  ctx.arc(16, 17, 13.5, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(12, 11, 2, 16, 16, 12);
  grad.addColorStop(0, '#d2d7e6');
  grad.addColorStop(0.6, '#8e96b0');
  grad.addColorStop(1, '#585f78');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(16, 16.5, 11.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(12, 10.5, 4, 2, -0.4, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function createBgTile(biome: BiomeId, variant: number): HTMLCanvasElement {
  const b = BIOMES[biome];
  const c = makeCanvas(32, 32);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = b.wallBg;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = b.wallSpeck;
  ctx.fillRect(4 + variant * 6, 7, 6, 3);
  ctx.fillRect(18 - variant * 4, 21, 7, 3);
  return c;
}

export class AssetStore {
  public sprites: Partial<Record<SpriteKey, HTMLImageElement>> = {};
  public gems = {} as Record<GemColor, HTMLCanvasElement>;
  public dirt = {} as Record<BiomeId, HTMLCanvasElement[]>;
  public stone = {} as Record<BiomeId, HTMLCanvasElement[]>;
  public bg = {} as Record<BiomeId, HTMLCanvasElement[]>;
  public boulder: HTMLCanvasElement;
  private loaded = false;

  constructor() {
    for (const color of GEM_COLORS) {
      this.gems[color] = createCandyGemCanvas(color);
    }
    for (const b of BIOME_CYCLE) {
      this.dirt[b] = [0, 1, 2].map((v) => createDirtTile(b, v));
      this.stone[b] = [0, 1, 2].map((v) => createStoneTile(b, v));
      this.bg[b] = [0, 1].map((v) => createBgTile(b, v));
    }
    this.boulder = createBoulderTile();
  }

  public loadAll(onDone?: () => void): Promise<void> {
    if (this.loaded) {
      onDone?.();
      return Promise.resolve();
    }
    const tasks = SPRITE_KEYS.map(
      (key) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            this.sprites[key] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = `./sprites/${key}.png`;
        })
    );
    return Promise.all(tasks).then(() => {
      this.loaded = true;
      onDone?.();
    });
  }
}

export const assets = new AssetStore();
