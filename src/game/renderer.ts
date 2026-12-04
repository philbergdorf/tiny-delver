import {
  BIOMES,
  SURFACE_BUILDINGS,
  WORLD_DEPTH,
  WORLD_WIDTH,
  getBiomeForRow
} from './config';
import type { GameEngine } from './engine';
import type { ThumbpadVisual } from './input';
import { getSpriteAtlas, type SpriteAtlas } from './sprites';

interface Firefly {
  x: number;
  y: number;
  phase: number;
  speedX: number;
  speedY: number;
}

export class GameRenderer {
  private atlas: SpriteAtlas;
  private camX = 0;
  private camY = -4;
  private camInitialized = false;
  private clouds = [
    { x: 1.5, y: -4.1, w: 2.2, speed: 0.16 },
    { x: 7.5, y: -5.1, w: 2.7, speed: 0.11 },
    { x: 13.5, y: -3.5, w: 2.0, speed: 0.2 }
  ];
  private fireflies: Firefly[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.atlas = getSpriteAtlas();
    for (let i = 0; i < 24; i++) {
      this.fireflies.push({
        x: 1 + Math.random() * (WORLD_WIDTH - 2),
        y: 3 + Math.random() * (WORLD_DEPTH - 6),
        phase: Math.random() * Math.PI * 2,
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: (Math.random() - 0.5) * 0.25
      });
    }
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

    // Update drifting clouds & fireflies
    for (const cl of this.clouds) {
      cl.x += cl.speed * safeDt;
      if (cl.x > WORLD_WIDTH + 2) cl.x = -3;
    }
    for (const ff of this.fireflies) {
      ff.x += ff.speedX * safeDt;
      ff.y += ff.speedY * safeDt;
      if (ff.x < 1) ff.x = WORLD_WIDTH - 2;
      if (ff.x > WORLD_WIDTH - 2) ff.x = 1;
    }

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

    const camOriginX = Math.round(this.camX * tilePx + shakeX);
    const camOriginY = Math.round(this.camY * tilePx + shakeY);

    // 1. Storybook Sky & Surface Camp
    this.drawSkyAndSurface(ctx, cssW, cssH, tilePx, camOriginX, camOriginY, engine);

    // 2. Visible Underground Tiles + 4-side Auto-Tiling
    const startCol = Math.max(0, Math.floor(this.camX) - 1);
    const endCol = Math.min(WORLD_WIDTH - 1, Math.ceil(this.camX + viewTilesW) + 1);
    const startRow = Math.max(0, Math.floor(this.camY) - 1);
    const endRow = Math.min(WORLD_DEPTH - 1, Math.ceil(this.camY + viewTilesH) + 1);

    const sparklePhase = Math.abs(Math.floor(p.animTime * 4)) % 4;
    const outlinePx = Math.max(2, Math.floor(tilePx * 0.06));
    const highlightPx = Math.max(2, Math.floor(tilePx * 0.07));

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const tile = engine.grid[row][col];
        const sx = col * tilePx - camOriginX;
        const sy = row * tilePx - camOriginY;

        if (tile.kind === 'empty') {
          ctx.drawImage(
            this.atlas.bgTiles[tile.biome][(col + row) % 2],
            sx,
            sy,
            tilePx,
            tilePx
          );
          if (tile.prop) {
            ctx.drawImage(this.atlas.caveProps[tile.prop], sx, sy, tilePx, tilePx);
          }
          continue;
        }

        // Draw underlying cave background behind non-full blocks
        if (tile.kind === 'gas' || tile.kind === 'lantern') {
          ctx.drawImage(this.atlas.bgTiles[tile.biome][(col + row) % 2], sx, sy, tilePx, tilePx);
        }

        // Base tile sprite
        let baseSprite: HTMLCanvasElement;
        if (tile.kind === 'bedrock') {
          baseSprite = this.atlas.bedrock;
        } else if (tile.kind === 'boulder') {
          ctx.drawImage(this.atlas.tiles[tile.biome][tile.variant % 4], sx, sy, tilePx, tilePx);
          baseSprite = this.atlas.boulder;
        } else if (tile.kind === 'obsidian') {
          baseSprite = this.atlas.obsidian;
        } else if (tile.kind === 'gas') {
          baseSprite = this.atlas.gas;
        } else if (tile.kind === 'lava') {
          baseSprite = this.atlas.lava;
        } else {
          baseSprite = this.atlas.tiles[tile.biome][tile.variant % 4];
        }

        ctx.drawImage(baseSprite, sx, sy, tilePx, tilePx);

        // Exposed grass cap on row 0
        if (row === 0 && tile.kind !== 'bedrock') {
          ctx.drawImage(this.atlas.grassOverlays[(col + tile.variant) % 3], sx, sy, tilePx, tilePx);
        }

        // 4-side Smart Auto-Tiling edges against open air!
        if (tile.kind !== 'gas' && tile.kind !== 'bedrock') {
          const upEmpty = row > 0 && engine.grid[row - 1][col].kind === 'empty';
          const downEmpty = row < WORLD_DEPTH - 1 && engine.grid[row + 1][col].kind === 'empty';
          const leftEmpty = col > 0 && engine.grid[row][col - 1].kind === 'empty';
          const rightEmpty = col < WORLD_WIDTH - 1 && engine.grid[row][col + 1].kind === 'empty';

          if (upEmpty) {
            ctx.fillStyle = '#2a1c28';
            ctx.fillRect(sx, sy, tilePx, outlinePx);
            ctx.fillStyle = BIOMES[tile.biome].tileColors.highlight;
            ctx.fillRect(sx, sy + outlinePx, tilePx, highlightPx);
          }
          if (downEmpty) {
            ctx.fillStyle = '#2a1c28';
            ctx.fillRect(sx, sy + tilePx - outlinePx, tilePx, outlinePx);
          }
          if (leftEmpty) {
            ctx.fillStyle = '#2a1c28';
            ctx.fillRect(sx, sy, outlinePx, tilePx);
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            ctx.fillRect(sx + outlinePx, sy, highlightPx, tilePx);
          }
          if (rightEmpty) {
            ctx.fillStyle = '#2a1c28';
            ctx.fillRect(sx + tilePx - outlinePx, sy, outlinePx, tilePx);
          }
        }

        // Special Discovery Overlays
        if (tile.kind === 'geode') {
          ctx.drawImage(this.atlas.geode, sx, sy, tilePx, tilePx);
          if ((col + row + sparklePhase) % 3 === 0) {
            const px = Math.max(2, Math.floor(tilePx / 16));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + px * 5, sy + px * 4, px * 2, px);
          }
        } else if (tile.kind === 'chest') {
          const glow = 0.14 + 0.1 * Math.sin(p.animTime * 4);
          ctx.fillStyle = `rgba(255, 224, 102, ${glow.toFixed(2)})`;
          ctx.fillRect(sx, sy, tilePx, tilePx);
          ctx.drawImage(this.atlas.chest, sx, sy, tilePx, tilePx);
        } else if (tile.kind === 'tnt') {
          ctx.drawImage(this.atlas.tnt, sx, sy, tilePx, tilePx);
          if (Math.floor(p.animTime * 6) % 2 === 0) {
            const px = Math.max(2, Math.floor(tilePx / 16));
            ctx.fillStyle = '#fff5a6';
            ctx.fillRect(sx + px * 7, sy + px, px * 2, px * 2);
          }
        } else if (tile.kind === 'lantern') {
          const glow = 0.25 + 0.15 * Math.sin(p.animTime * 6 + col);
          ctx.fillStyle = `rgba(255, 212, 59, ${glow.toFixed(2)})`;
          ctx.fillRect(sx - tilePx * 0.25, sy - tilePx * 0.25, tilePx * 1.5, tilePx * 1.5);
          ctx.drawImage(this.atlas.lanternTile, sx, sy, tilePx, tilePx);
        }

        // Ore overlay + sparkle
        if (tile.ore) {
          ctx.drawImage(this.atlas.ores[tile.ore], sx, sy, tilePx, tilePx);
          if ((col + row + sparklePhase) % 5 === 0) {
            const px = Math.max(2, Math.floor(tilePx / 16));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + px * 4, sy + px * 3, px * 2, px);
            ctx.fillRect(sx + px * 5, sy + px * 2, px, px * 3);
          }
        }

        // Relic overlay + cozy aura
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

    // 3. Pip the Miner (24x24 chibi sprite with squash & stretch)
    this.drawPlayer(ctx, engine, tilePx, camOriginX, camOriginY);

    // 4. Particles & Flying Loot Orbs
    for (const pt of engine.particles) {
      const sx = Math.round(pt.x * tilePx - camOriginX);
      const sy = Math.round(pt.y * tilePx - camOriginY);
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(sx - pt.size / 2, sy - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    for (const orb of engine.flyingOrbs) {
      const sx = Math.round(orb.x * tilePx - camOriginX);
      const sy = Math.round(orb.y * tilePx - camOriginY);
      ctx.fillStyle = '#2a1c28';
      ctx.fillRect(sx - orb.size / 2 - 1, sy - orb.size / 2 - 1, orb.size + 2, orb.size + 2);
      ctx.fillStyle = orb.color;
      ctx.fillRect(sx - orb.size / 2, sy - orb.size / 2, orb.size, orb.size);
      ctx.fillStyle = orb.highlight;
      ctx.fillRect(sx - orb.size / 2, sy - orb.size / 2, Math.max(2, orb.size / 2), Math.max(2, orb.size / 2));
    }

    // Ambient underground fireflies
    for (const ff of this.fireflies) {
      if (ff.y < this.camY || ff.y > this.camY + viewTilesH) continue;
      const sx = Math.round(ff.x * tilePx - camOriginX);
      const sy = Math.round((ff.y + Math.sin(p.animTime * 2 + ff.phase) * 0.25) * tilePx - camOriginY);
      const alpha = 0.25 + 0.25 * Math.sin(p.animTime * 3 + ff.phase);
      ctx.fillStyle = `rgba(255, 240, 153, ${alpha.toFixed(2)})`;
      ctx.fillRect(sx, sy, 3, 3);
    }

    // 5. Warm Headlamp Darkness Vignette
    this.drawHeadlampDarkness(ctx, cssW, cssH, tilePx, camOriginX, camOriginY, engine);

    // 6. Floating texts (drawn above darkness)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.max(11, Math.floor(tilePx * 0.28))}px "Silkscreen", monospace`;
    for (const ft of engine.floatingTexts) {
      const sx = Math.round(ft.x * tilePx - camOriginX);
      const sy = Math.round(ft.y * tilePx - camOriginY);
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#2a1c28';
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

    ctx.fillStyle = '#1b1321';
    ctx.fillRect(0, 0, cssW, cssH);

    if (groundY <= 0) return;

    // Warm storybook sky gradient
    const skyH = Math.min(cssH, groundY);
    const grad = ctx.createLinearGradient(0, 0, 0, Math.max(120, groundY));
    grad.addColorStop(0, '#62a4e8');
    grad.addColorStop(0.55, '#a1d8ff');
    grad.addColorStop(1, '#ffe5c4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, skyH);

    // Soft Sun with warm halo
    const sunX = Math.round(13.8 * tilePx - camOriginX);
    const sunY = Math.round(-4.0 * tilePx - camOriginY);
    ctx.fillStyle = 'rgba(255, 244, 173, 0.32)';
    ctx.fillRect(sunX - 26, sunY - 26, 52, 52);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(sunX - 16, sunY - 16, 32, 32);

    // Distant blue-green mountain silhouettes with cozy snow caps
    const peaks = [1.5, 5.5, 10.0, 14.5, 18.5];
    for (let i = 0; i < peaks.length; i++) {
      const px = Math.round(peaks[i] * tilePx - camOriginX * 0.35);
      const pw = Math.round(4.8 * tilePx);
      const ph = Math.round((2.1 + (i % 2) * 0.6) * tilePx);
      ctx.fillStyle = '#73a69e';
      ctx.fillRect(px - pw / 2, groundY - ph * 0.65, pw, ph * 0.65);
      ctx.fillRect(px - pw * 0.32, groundY - ph * 0.85, pw * 0.64, ph * 0.25);
      ctx.fillStyle = '#f5f9ff';
      ctx.fillRect(px - pw * 0.16, groundY - ph * 0.95, pw * 0.32, ph * 0.14);
    }

    // Soft foreground meadow hills
    ctx.fillStyle = '#6db875';
    for (let i = 0; i < 6; i++) {
      const hx = Math.round((i * 4.2 - 1) * tilePx - camOriginX * 0.6);
      const hw = Math.round(5.4 * tilePx);
      const hh = Math.round((0.95 + (i % 2) * 0.35) * tilePx);
      ctx.fillRect(hx, groundY - hh, hw, hh);
    }

    // Fluffy pixel clouds
    for (const cl of this.clouds) {
      const cx = Math.round(cl.x * tilePx - camOriginX);
      const cy = Math.round(cl.y * tilePx - camOriginY);
      const cw = Math.round(cl.w * tilePx);
      const ch = Math.round(tilePx * 0.5);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.fillRect(cx + cw * 0.16, cy - ch * 0.48, cw * 0.64, ch * 0.52);
      ctx.fillRect(cx + cw * 0.32, cy - ch * 0.72, cw * 0.32, ch * 0.3);
    }

    // Pine trees along camp backdrop
    const treeCols = [1.4, 5.1, 13.0, 16.6];
    for (const tc of treeCols) {
      const tw = Math.round(1.35 * tilePx);
      const th = Math.round(1.85 * tilePx);
      const tx = Math.round(tc * tilePx - camOriginX - tw / 2);
      ctx.drawImage(this.atlas.props.pineTree, tx, groundY - th, tw, th);
    }

    // Cozy wooden fence behind spawn
    const fenceX0 = Math.round(8.2 * tilePx - camOriginX);
    const fenceW = Math.round(1.6 * tilePx);
    const fenceH = Math.round(0.42 * tilePx);
    ctx.fillStyle = '#754629';
    ctx.fillRect(fenceX0, groundY - fenceH, fenceW, 4);
    ctx.fillRect(fenceX0 + 4, groundY - fenceH - 3, 4, fenceH + 3);
    ctx.fillRect(fenceX0 + fenceW - 8, groundY - fenceH - 3, 4, fenceH + 3);

    // Progressive Camp Upgrades!
    const upgradesBought = engine.player.totalUpgradesBought;
    if (upgradesBought >= 1) {
      const postCols = [4.9, 9.2];
      for (const pc of postCols) {
        const pw = Math.round(0.55 * tilePx);
        const ph = Math.round(1.1 * tilePx);
        const px = Math.round(pc * tilePx - camOriginX - pw / 2);
        ctx.drawImage(this.atlas.props.lanternPost, px, groundY - ph, pw, ph);
        ctx.fillStyle = 'rgba(255, 224, 102, 0.22)';
        ctx.fillRect(px - 4, groundY - ph, pw + 10, pw + 10);
      }
    }

    // Festive colorful bunting banner unlocked after 3 upgrades
    if (upgradesBought >= 3) {
      const bx0 = Math.round(SURFACE_BUILDINGS.oreStand.centerCol * tilePx - camOriginX);
      const bx1 = Math.round(SURFACE_BUILDINGS.workshop.centerCol * tilePx - camOriginX);
      const by = groundY - Math.round(1.55 * tilePx);
      ctx.strokeStyle = '#2a1c28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx0, by);
      ctx.quadraticCurveTo((bx0 + bx1) / 2, by + 12, bx1, by);
      ctx.stroke();

      const pennantColors = ['#ff6b57', '#ffd43b', '#5be3a2', '#548cff', '#c994ff'];
      const count = 8;
      for (let i = 1; i < count; i++) {
        const t = i / count;
        const fx = bx0 + (bx1 - bx0) * t;
        const fy = by + Math.sin(t * Math.PI) * 9;
        ctx.fillStyle = pennantColors[i % pennantColors.length];
        ctx.fillRect(Math.round(fx - 3), Math.round(fy), 6, 6);
      }
    }

    // Surface Camp Buildings
    const activeBuilding = engine.getNearbyBuilding();
    const buildings = [
      {
        key: 'fuelPump' as const,
        sprite: this.atlas.buildings.fuelPump,
        col: SURFACE_BUILDINGS.fuelPump.centerCol,
        w: 1.55,
        h: 1.75,
        label: 'FUEL'
      },
      {
        key: 'oreStand' as const,
        sprite: this.atlas.buildings.oreStand,
        col: SURFACE_BUILDINGS.oreStand.centerCol,
        w: 1.95,
        h: 1.75,
        label: 'SELL'
      },
      {
        key: 'workshop' as const,
        sprite: this.atlas.buildings.workshop,
        col: SURFACE_BUILDINGS.workshop.centerCol,
        w: 2.05,
        h: 1.85,
        label: 'SHOP'
      },
      {
        key: 'elevator' as const,
        sprite: this.atlas.buildings.elevator,
        col: SURFACE_BUILDINGS.elevator.centerCol,
        w: 1.85,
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
      const labelY = by - 7;
      ctx.fillStyle = '#2a1c28';
      ctx.fillText(b.label, bx + bw / 2 + 1, labelY + 1);
      ctx.fillStyle = isNear ? '#ffd43b' : '#fff8eb';
      ctx.fillText(b.label, bx + bw / 2, labelY);
    }

    // Barnaby the Mole waving beside the Trading Post!
    const moleFrame = Math.floor(engine.player.animTime * 2.5) % 2;
    const moleSize = Math.round(tilePx * 1.15);
    const moleX = Math.round(5.65 * tilePx - camOriginX - moleSize / 2);
    const moleY = groundY - moleSize + Math.round(tilePx * 0.14);
    ctx.drawImage(this.atlas.mole[moleFrame], moleX, moleY, moleSize, moleSize);

    // Crackling cozy campfire near Workshop
    const fireFrame = Math.floor(engine.player.animTime * 7) % 2;
    const fireSize = Math.round(tilePx * 0.72);
    const fireX = Math.round(9.7 * tilePx - camOriginX - fireSize / 2);
    ctx.drawImage(this.atlas.props.campfire[fireFrame], fireX, groundY - fireSize, fireSize, fireSize);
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
    } else if (p.emote && (p.emote.icon === 'heart' || p.emote.icon === 'star')) {
      sprite = this.atlas.pip.happy_0;
    } else {
      const slowFrame = Math.abs(Math.floor(p.animTime * 2.5)) % 2;
      sprite = this.atlas.pip[`idle_${slowFrame}`];
    }
    const drawSprite = sprite ?? this.atlas.pip.idle_0;

    // 24x24 chibi Pip slightly larger than 1 tile so face & hat shine!
    const drawSize = Math.round(tilePx * 1.28);
    const footX = Math.round((p.x + 0.5) * tilePx - camOriginX);
    const footY = Math.round((p.y + 1.05) * tilePx - camOriginY);

    // Fever Drill golden aura
    if (p.feverTimer > 0) {
      const pulse = 0.32 + 0.14 * Math.sin(p.animTime * 12);
      ctx.fillStyle = `rgba(255, 224, 102, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(footX, footY - drawSize * 0.48, drawSize * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(p.facing * p.scaleX, p.scaleY);
    ctx.drawImage(drawSprite, -drawSize / 2, -drawSize, drawSize, drawSize);

    if (p.hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255, 80, 80, 0.45)';
      ctx.fillRect(-drawSize * 0.4, -drawSize * 0.9, drawSize * 0.8, drawSize * 0.85);
    }
    ctx.restore();

    // Cute Emote Speech Bubble above Pip!
    if (p.emote) {
      const bob = Math.sin(p.animTime * 8) * 2;
      const bw = Math.round(tilePx * 0.68);
      const bh = Math.round(tilePx * 0.54);
      const bx = Math.round(footX - bw / 2);
      const by = Math.round(footY - drawSize - bh - 4 + bob);

      ctx.fillStyle = '#2a1c28';
      ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      ctx.fillStyle = '#fff8eb';
      ctx.fillRect(bx, by, bw, bh);
      ctx.drawImage(this.atlas.emotes[p.emote.icon], bx + 2, by + 2, bw - 4, bh - 4);
    }

    // Status tag above Pip when Bag Full or Low Fuel
    const bagFull = p.cargo.length >= engine.getMaxCargo();
    const lowFuel = p.fuel > 0 && p.fuel < p.maxFuel * 0.22 && !engine.isOnSurface();
    if (bagFull || lowFuel) {
      const bob = Math.sin(p.animTime * 6) * 2;
      ctx.textAlign = 'center';
      ctx.font = `bold ${Math.max(10, Math.floor(tilePx * 0.24))}px "Silkscreen", monospace`;
      const tag = lowFuel ? 'LOW FUEL!' : 'BAG FULL!';
      const color = lowFuel ? '#ff6b6b' : '#ffd43b';
      const ty = footY - drawSize - (p.emote ? 28 : 8) + bob;
      ctx.fillStyle = '#2a1c28';
      ctx.fillText(tag, footX + 1, ty + 1);
      ctx.fillStyle = color;
      ctx.fillText(tag, footX, ty);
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
    const ramp = Math.min(1, (depth - 4) / 18);
    const maxAlpha = biome.darkness * ramp;
    if (maxAlpha <= 0.04) return;

    const p = engine.player;
    const cx = (p.x + 0.5) * tilePx - camOriginX;
    const cy = (p.y + 0.42) * tilePx - camOriginY;
    const radius = engine.getLightRadius() * tilePx;

    // Warm golden headlamp tint + soft darkness vignette
    const warmGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 0.72);
    warmGlow.addColorStop(0, 'rgba(255, 232, 163, 0.14)');
    warmGlow.addColorStop(1, 'rgba(255, 232, 163, 0)');
    ctx.fillStyle = warmGlow;
    ctx.fillRect(0, 0, cssW, cssH);

    const grad = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius);
    grad.addColorStop(0, 'rgba(24, 14, 28, 0)');
    grad.addColorStop(0.55, `rgba(24, 14, 28, ${(maxAlpha * 0.32).toFixed(2)})`);
    grad.addColorStop(1, `rgba(18, 10, 22, ${maxAlpha.toFixed(2)})`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);
  }

  private drawThumbpad(ctx: CanvasRenderingContext2D, tp: ThumbpadVisual): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 235, 0.42)';
    ctx.fillStyle = 'rgba(42, 28, 40, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tp.originX, tp.originY, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 212, 59, 0.8)';
    ctx.strokeStyle = '#2a1c28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tp.knobX, tp.knobY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
