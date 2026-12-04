import {
  SURFACE_BUILDINGS,
  WORLD_DEPTH,
  WORLD_WIDTH,
  getBiomeForRow
} from './config';
import type { GameEngine } from './engine';
import type { ThumbpadVisual } from './input';
import { getSpriteAtlas, type SpriteAtlas } from './sprites';

export class GameRenderer {
  private atlas: SpriteAtlas;
  private camX = 0;
  private camY = -4;
  private camInitialized = false;
  private clouds = [
    { x: 2.0, y: -4.2, w: 2.1, speed: 0.18 },
    { x: 8.5, y: -5.3, w: 2.6, speed: 0.12 },
    { x: 14.0, y: -3.6, w: 1.8, speed: 0.22 }
  ];

  constructor(private canvas: HTMLCanvasElement) {
    this.atlas = getSpriteAtlas();
  }

  public render(engine: GameEngine, thumbpad: ThumbpadVisual, dt: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width));
    const cssH = Math.max(400, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.canvas.width !== Math.floor(cssW * dpr) || this.canvas.height !== Math.floor(cssH * dpr)) {
      this.canvas.width = Math.floor(cssW * dpr);
      this.canvas.height = Math.floor(cssH * dpr);
    }

    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    const tilePx = Math.max(36, Math.floor(cssW / 8.5));
    const viewTilesW = cssW / tilePx;
    const viewTilesH = cssH / tilePx;

    const safeDt = Math.max(0, Math.min(dt, 0.05));

    // Update drifting clouds
    for (const cl of this.clouds) {
      cl.x += cl.speed * safeDt;
      if (cl.x > WORLD_WIDTH + 2) cl.x = -3;
    }

    // Smooth camera follow
    const p = engine.player;
    const targetCamX = Math.max(
      0,
      Math.min(WORLD_WIDTH - viewTilesW, p.x + 0.5 - viewTilesW * 0.5)
    );
    const targetCamY = Math.max(
      -5.4,
      Math.min(WORLD_DEPTH - viewTilesH + 1.5, p.y + 0.5 - viewTilesH * 0.44)
    );

    if (!this.camInitialized) {
      this.camX = targetCamX;
      this.camY = targetCamY;
      this.camInitialized = true;
    } else {
      const lerp = 1 - Math.exp(-9 * safeDt);
      this.camX += (targetCamX - this.camX) * lerp;
      this.camY += (targetCamY - this.camY) * lerp;
    }

    let shakeX = 0;
    let shakeY = 0;
    if (engine.shakeTime > 0) {
      shakeX = (Math.random() - 0.5) * 2 * engine.shakePower;
      shakeY = (Math.random() - 0.5) * 2 * engine.shakePower;
    }

    // Integer-snapped camera pixel origin to eliminate 1px seams
    const camOriginX = Math.round(this.camX * tilePx + shakeX);
    const camOriginY = Math.round(this.camY * tilePx + shakeY);

    // 1. Sky & Backdrop
    this.drawSkyAndSurface(ctx, cssW, cssH, tilePx, camOriginX, camOriginY, engine);

    // 2. Visible Underground Tiles
    const startCol = Math.max(0, Math.floor(this.camX) - 1);
    const endCol = Math.min(WORLD_WIDTH - 1, Math.ceil(this.camX + viewTilesW) + 1);
    const startRow = Math.max(0, Math.floor(this.camY) - 1);
    const endRow = Math.min(WORLD_DEPTH - 1, Math.ceil(this.camY + viewTilesH) + 1);

    const sparklePhase = Math.abs(Math.floor(p.animTime * 4)) % 4;

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const tile = engine.grid[row][col];
        const sx = col * tilePx - camOriginX;
        const sy = row * tilePx - camOriginY;

        if (tile.kind === 'empty') {
          ctx.drawImage(this.atlas.bgTiles[tile.biome], sx, sy, tilePx, tilePx);
          continue;
        }

        let baseSprite: HTMLCanvasElement;
        if (tile.kind === 'bedrock') {
          baseSprite = this.atlas.bedrock;
        } else if (tile.kind === 'boulder') {
          baseSprite = this.atlas.boulder;
        } else if (tile.kind === 'obsidian') {
          baseSprite = this.atlas.obsidian;
        } else if (tile.kind === 'gas') {
          ctx.drawImage(this.atlas.bgTiles[tile.biome], sx, sy, tilePx, tilePx);
          baseSprite = this.atlas.gas;
        } else if (tile.kind === 'lava') {
          baseSprite = this.atlas.lava;
        } else if (row === 0 && tile.biome === 'topsoil') {
          baseSprite = this.atlas.grassTop;
        } else {
          baseSprite = this.atlas.tiles[tile.biome][tile.variant % 3];
        }

        ctx.drawImage(baseSprite, sx, sy, tilePx, tilePx);

        // Edge highlight if tile above is open air (adds nice depth)
        if (row > 0 && engine.grid[row - 1][col].kind === 'empty' && tile.kind !== 'gas') {
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(sx, sy, tilePx, Math.max(2, Math.floor(tilePx * 0.08)));
        }

        // Ore overlay + glint
        if (tile.ore) {
          ctx.drawImage(this.atlas.ores[tile.ore], sx, sy, tilePx, tilePx);
          if ((col + row + sparklePhase) % 5 === 0) {
            const px = Math.max(2, Math.floor(tilePx / 16));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + px * 4, sy + px * 3, px * 2, px);
            ctx.fillRect(sx + px * 5, sy + px * 2, px, px * 3);
          }
        }

        // Relic overlay + cozy golden aura
        if (tile.relic) {
          const pulse = 0.25 + 0.18 * Math.sin(p.animTime * 5);
          ctx.fillStyle = `rgba(255, 224, 102, ${pulse.toFixed(2)})`;
          ctx.fillRect(sx, sy, tilePx, tilePx);
          ctx.drawImage(this.atlas.relics[tile.relic], sx, sy, tilePx, tilePx);
        }

        // Active dig crack overlay
        if (
          p.state === 'digging' &&
          p.digTargetCol === col &&
          p.digTargetRow === row
        ) {
          const crackIdx = Math.min(2, Math.floor(p.digProgress * 3));
          ctx.drawImage(this.atlas.cracks[crackIdx], sx, sy, tilePx, tilePx);
        }
      }
    }

    // 3. Pip the Miner
    this.drawPlayer(ctx, engine, tilePx, camOriginX, camOriginY);

    // 4. Particles
    for (const pt of engine.particles) {
      const sx = Math.round(pt.x * tilePx - camOriginX);
      const sy = Math.round(pt.y * tilePx - camOriginY);
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(sx - pt.size / 2, sy - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 5. Headlamp darkness vignette (deepens gently underground)
    this.drawHeadlampDarkness(ctx, cssW, cssH, tilePx, camOriginX, camOriginY, engine);

    // 6. Floating texts (drawn above darkness so always readable)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.max(11, Math.floor(tilePx * 0.28))}px "Silkscreen", monospace`;
    for (const ft of engine.floatingTexts) {
      const sx = Math.round(ft.x * tilePx - camOriginX);
      const sy = Math.round(ft.y * tilePx - camOriginY);
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#140f1d';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
    }
    ctx.globalAlpha = 1;

    // 7. Virtual Thumbpad Overlay
    if (thumbpad.active) {
      this.drawThumbpad(ctx, thumbpad);
    }

    ctx.restore();
  }

  private drawSkyAndSurface(
    ctx: CanvasRenderingContext2D,
    cssW: number,
    cssH: number,
    tilePx: number,
    camOriginX: number,
    camOriginY: number,
    engine: GameEngine
  ): void {
    const groundY = -camOriginY;

    // Underground void fill below ground
    ctx.fillStyle = '#140f1c';
    ctx.fillRect(0, 0, cssW, cssH);

    if (groundY <= 0) return;

    // Cozy dusk/morning sky gradient
    const skyH = Math.min(cssH, groundY);
    const grad = ctx.createLinearGradient(0, 0, 0, Math.max(120, groundY));
    grad.addColorStop(0, '#5a9be8');
    grad.addColorStop(0.55, '#8ec9ff');
    grad.addColorStop(1, '#ffd9b3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, skyH);

    // Pixel Sun
    const sunX = Math.round(13.5 * tilePx - camOriginX);
    const sunY = Math.round(-4.2 * tilePx - camOriginY);
    ctx.fillStyle = 'rgba(255, 240, 153, 0.35)';
    ctx.fillRect(sunX - 24, sunY - 24, 48, 48);
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(sunX - 16, sunY - 16, 32, 32);

    // Distant rolling pixel hills
    ctx.fillStyle = '#73a89a';
    for (let i = 0; i < 6; i++) {
      const hx = Math.round((i * 4 - 1) * tilePx - camOriginX * 0.4);
      const hw = Math.round(5.2 * tilePx);
      const hh = Math.round((1.1 + (i % 2) * 0.45) * tilePx);
      ctx.fillRect(hx, groundY - hh, hw, hh);
    }

    // Fluffy pixel clouds
    for (const cl of this.clouds) {
      const cx = Math.round(cl.x * tilePx - camOriginX);
      const cy = Math.round(cl.y * tilePx - camOriginY);
      const cw = Math.round(cl.w * tilePx);
      const ch = Math.round(tilePx * 0.55);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.fillRect(cx + cw * 0.18, cy - ch * 0.45, cw * 0.62, ch * 0.5);
    }

    // Surface Camp Buildings
    const activeBuilding = engine.getNearbyBuilding();
    const buildings = [
      {
        key: 'fuelPump' as const,
        sprite: this.atlas.buildings.fuelPump,
        col: SURFACE_BUILDINGS.fuelPump.centerCol,
        w: 1.5,
        h: 1.7,
        label: 'FUEL'
      },
      {
        key: 'oreStand' as const,
        sprite: this.atlas.buildings.oreStand,
        col: SURFACE_BUILDINGS.oreStand.centerCol,
        w: 1.9,
        h: 1.7,
        label: 'SELL'
      },
      {
        key: 'workshop' as const,
        sprite: this.atlas.buildings.workshop,
        col: SURFACE_BUILDINGS.workshop.centerCol,
        w: 2.0,
        h: 1.8,
        label: 'SHOP'
      },
      {
        key: 'elevator' as const,
        sprite: this.atlas.buildings.elevator,
        col: SURFACE_BUILDINGS.elevator.centerCol,
        w: 1.8,
        h: 2.1,
        label: 'LIFT'
      }
    ];

    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.max(10, Math.floor(tilePx * 0.25))}px "Silkscreen", monospace`;

    for (const b of buildings) {
      const bw = Math.round(b.w * tilePx);
      const bh = Math.round(b.h * tilePx);
      const bx = Math.round(b.col * tilePx - camOriginX - bw / 2);
      const by = groundY - bh;
      ctx.drawImage(b.sprite, bx, by, bw, bh);

      const isNear = activeBuilding === b.key;
      const labelY = by - 8;
      ctx.fillStyle = isNear ? '#ffd43b' : 'rgba(255,255,255,0.85)';
      ctx.fillText(b.label, bx + bw / 2, labelY);
    }
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    tilePx: number,
    camOriginX: number,
    camOriginY: number
  ): void {
    const p = engine.player;
    const frame = Math.abs(Math.floor(p.animTime * 8)) % 2;

    let sprite: HTMLCanvasElement;
    if (p.state === 'digging') {
      sprite =
        p.digDir === 'down'
          ? this.atlas.pip[`dig_down_${frame}`]
          : this.atlas.pip[`dig_side_${frame}`];
    } else if (!p.grounded && p.vy < -0.5) {
      sprite = this.atlas.pip[`fly_${frame}`];
    } else if (p.grounded && Math.abs(p.vx) > 0.4) {
      sprite = this.atlas.pip[`walk_${frame}`];
    } else {
      const slowFrame = Math.abs(Math.floor(p.animTime * 2.5)) % 2;
      sprite = this.atlas.pip[`idle_${slowFrame}`];
    }
    const drawSprite = sprite ?? this.atlas.pip.idle_0;

    const sx = Math.round(p.x * tilePx - camOriginX);
    const sy = Math.round(p.y * tilePx - camOriginY);

    ctx.save();
    if (p.facing === -1) {
      ctx.translate(sx + tilePx, sy);
      ctx.scale(-1, 1);
      ctx.drawImage(drawSprite, 0, 0, tilePx, tilePx);
    } else {
      ctx.drawImage(drawSprite, sx, sy, tilePx, tilePx);
    }

    if (p.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255, 80, 80, 0.45)';
      if (p.facing === -1) {
        ctx.fillRect(0, 0, tilePx, tilePx);
      } else {
        ctx.fillRect(sx, sy, tilePx, tilePx);
      }
    }
    ctx.restore();

    // Status pill above Pip's helmet when Bag Full or Low Fuel
    const bagFull = p.cargo.length >= engine.getMaxCargo();
    const lowFuel = p.fuel > 0 && p.fuel < p.maxFuel * 0.22 && !engine.isOnSurface();
    if (bagFull || lowFuel) {
      const bob = Math.sin(p.animTime * 6) * 2;
      ctx.textAlign = 'center';
      ctx.font = `bold ${Math.max(10, Math.floor(tilePx * 0.24))}px "Silkscreen", monospace`;
      const tag = lowFuel ? 'LOW FUEL!' : 'BAG FULL!';
      const color = lowFuel ? '#ff6b6b' : '#ffd43b';
      ctx.fillStyle = '#140f1d';
      ctx.fillText(tag, sx + tilePx / 2 + 1, sy - 7 + bob + 1);
      ctx.fillStyle = color;
      ctx.fillText(tag, sx + tilePx / 2, sy - 7 + bob);
    }
  }

  private drawHeadlampDarkness(
    ctx: CanvasRenderingContext2D,
    cssW: number,
    cssH: number,
    tilePx: number,
    camOriginX: number,
    camOriginY: number,
    engine: GameEngine
  ): void {
    const depth = engine.getCurrentDepth();
    if (depth <= 4) return;

    const biome = getBiomeForRow(depth);
    const ramp = Math.min(1, (depth - 4) / 22);
    const maxAlpha = biome.darkness * ramp;
    if (maxAlpha <= 0.04) return;

    const p = engine.player;
    const cx = (p.x + 0.5) * tilePx - camOriginX;
    const cy = (p.y + 0.42) * tilePx - camOriginY;
    const radius = engine.getLightRadius() * tilePx;

    const grad = ctx.createRadialGradient(cx, cy, radius * 0.28, cx, cy, radius);
    grad.addColorStop(0, 'rgba(18, 12, 28, 0)');
    grad.addColorStop(0.55, `rgba(18, 12, 28, ${(maxAlpha * 0.35).toFixed(2)})`);
    grad.addColorStop(1, `rgba(14, 10, 22, ${maxAlpha.toFixed(2)})`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  }

  private drawThumbpad(ctx: CanvasRenderingContext2D, tp: ThumbpadVisual): void {
    ctx.save();
    // Outer ring
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fillStyle = 'rgba(20, 16, 34, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tp.originX, tp.originY, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner knob
    ctx.fillStyle = 'rgba(255, 224, 102, 0.72)';
    ctx.strokeStyle = 'rgba(20, 16, 34, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tp.knobX, tp.knobY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
