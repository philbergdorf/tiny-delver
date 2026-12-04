import { assets } from './assets';
import { GRID_COLS, getBiomeForStage } from './config';
import type { MochiEngine } from './engine';

export class MochiRenderer {
  private camY = 0;
  private camInit = false;
  private lastBoardOriginX = 0;
  private lastBoardOriginY = 0;
  private lastTilePx = 48;

  constructor(private canvas: HTMLCanvasElement) {}

  public screenToCell(clientX: number, clientY: number): [number, number] | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const col = Math.floor((x - this.lastBoardOriginX) / this.lastTilePx);
    const row = Math.floor((y - this.lastBoardOriginY) / this.lastTilePx);
    if (col < 0 || col >= GRID_COLS || row < 0) return null;
    return [col, row];
  }

  public render(engine: MochiEngine, dt: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width));
    const cssH = Math.max(420, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.canvas.width !== Math.floor(cssW * dpr) || this.canvas.height !== Math.floor(cssH * dpr)) {
      this.canvas.width = Math.floor(cssW * dpr);
      this.canvas.height = Math.floor(cssH * dpr);
    }

    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    const tilePx = Math.floor((cssW - 14) / GRID_COLS);
    const boardW = tilePx * GRID_COLS;
    const boardOriginX = Math.floor((cssW - boardW) / 2);

    // Reserve top HUD padding (~116px) so row 0 & Mochi sit comfortably below HUD!
    const topHudPad = 114;
    const viewRows = (cssH - topHudPad) / tilePx;
    const maxCamY = Math.max(0, engine.rows - viewRows + 0.8);
    // Look ahead slightly below Mochi so upcoming gems/bombs/vault are always visible
    const targetCamY = Math.max(0, Math.min(maxCamY, engine.mochiY - 2.3));

    const safeDt = Math.max(0, Math.min(dt, 0.05));
    if (!this.camInit) {
      this.camY = targetCamY;
      this.camInit = true;
    } else {
      const lerp = 1 - Math.exp(-9 * safeDt);
      this.camY += (targetCamY - this.camY) * lerp;
    }

    let shakeX = 0;
    let shakeY = 0;
    if (engine.shakeTime > 0) {
      shakeX = (Math.random() - 0.5) * 2 * engine.shakePower;
      shakeY = (Math.random() - 0.5) * 2 * engine.shakePower;
    }

    const camOriginY = Math.round(this.camY * tilePx - topHudPad + shakeY);
    const originX = Math.round(boardOriginX + shakeX);

    this.lastBoardOriginX = boardOriginX;
    this.lastBoardOriginY = -Math.round(this.camY * tilePx - topHudPad);
    this.lastTilePx = tilePx;

    const biome = getBiomeForStage(engine.stage);

    ctx.save();
    ctx.scale(dpr, dpr);

    // Backdrop behind board
    const bgGrad = ctx.createLinearGradient(0, 0, 0, cssH);
    bgGrad.addColorStop(0, biome.skyTop);
    bgGrad.addColorStop(0.25, biome.wallBg);
    bgGrad.addColorStop(1, '#241720');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle biome sky arch at top of cavern (row 0-1)
    const skyBottomY = Math.round(2 * tilePx - camOriginY);
    if (skyBottomY > 0) {
      const skyGrad = ctx.createLinearGradient(0, Math.max(0, -camOriginY), 0, skyBottomY);
      skyGrad.addColorStop(0, biome.skyTop);
      skyGrad.addColorStop(1, biome.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(originX, 0, boardW, skyBottomY);
    }

    // Draw Grid Cells
    const startRow = Math.max(0, Math.floor((camOriginY) / tilePx) - 1);
    const endRow = Math.min(engine.rows - 1, Math.ceil((cssH + camOriginY) / tilePx) + 1);
    const pulse = 0.45 + 0.35 * Math.sin(engine.animTime * 6);

    for (let r = startRow; r <= endRow; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = engine.grid[r][c];
        const sx = originX + c * tilePx;
        const sy = r * tilePx - camOriginY;

        // Recessed cave wall behind empty/item cells (below row 1)
        if (r >= 2) {
          ctx.drawImage(assets.bg[biome.id][(r + c) % 2], sx, sy, tilePx, tilePx);
        }

        if (cell.kind === 'empty') continue;
        if (cell.kind === 'boss_part') continue; // Drawn as big single boss sprite below

        const drawY = sy + cell.yOffset * tilePx;

        // Terrain background inside item/gem cells so items sit cleanly in dirt
        if (cell.kind === 'dirt') {
          ctx.drawImage(assets.dirt[biome.id][cell.variant % 3], sx, drawY, tilePx, tilePx);
        } else if (cell.kind === 'stone') {
          ctx.drawImage(assets.stone[biome.id][cell.variant % 3], sx, drawY, tilePx, tilePx);
          if (cell.hp < cell.maxHp) {
            // Crack indicator & HP pip
            ctx.strokeStyle = '#38212e';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(sx + tilePx * 0.25, drawY + tilePx * 0.25);
            ctx.lineTo(sx + tilePx * 0.5, drawY + tilePx * 0.52);
            ctx.lineTo(sx + tilePx * 0.72, drawY + tilePx * 0.4);
            ctx.stroke();
          }
          if (cell.maxHp > 1) {
            ctx.fillStyle = '#38212e';
            ctx.fillRect(sx + tilePx - 16, drawY + 4, 12, 12);
            ctx.fillStyle = '#fff6e9';
            ctx.font = `bold 9px "Fredoka", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${cell.hp}`, sx + tilePx - 10, drawY + 10.5);
          }
        } else {
          // Draw soft dirt cushion behind gems/power-ups/critters
          ctx.drawImage(assets.dirt[biome.id][cell.variant % 3], sx, drawY, tilePx, tilePx);
        }

        // Auto-outline edges bordering empty cells!
        const upEmpty = r > 0 && engine.grid[r - 1][c].kind === 'empty';
        const downEmpty = r < engine.rows - 1 && engine.grid[r + 1][c].kind === 'empty';
        const leftEmpty = c > 0 && engine.grid[r][c - 1].kind === 'empty';
        const rightEmpty = c < GRID_COLS - 1 && engine.grid[r][c + 1].kind === 'empty';
        ctx.fillStyle = '#38212e';
        if (upEmpty) ctx.fillRect(sx, drawY, tilePx, 2.5);
        if (downEmpty) ctx.fillRect(sx, drawY + tilePx - 2.5, tilePx, 2.5);
        if (leftEmpty) ctx.fillRect(sx, drawY, 2.5, tilePx);
        if (rightEmpty) ctx.fillRect(sx + tilePx - 2.5, drawY, 2.5, tilePx);

        // Foreground Sprite with squash & stretch
        ctx.save();
        ctx.translate(sx + tilePx / 2, drawY + tilePx / 2);
        ctx.scale(cell.scaleX, cell.scaleY);

        const itemSz = tilePx * 0.88;
        if (cell.kind === 'gem' && cell.color) {
          ctx.drawImage(assets.gems[cell.color], -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'boulder') {
          ctx.drawImage(assets.boulder, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'bomb' && assets.sprites.bomb) {
          ctx.drawImage(assets.sprites.bomb, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'rocket_h' && assets.sprites.rocket) {
          ctx.drawImage(assets.sprites.rocket, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'rocket_v' && assets.sprites.rocket) {
          ctx.rotate(-Math.PI / 2);
          ctx.drawImage(assets.sprites.rocket, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'rainbow' && assets.sprites.rainbow_star) {
          ctx.drawImage(assets.sprites.rainbow_star, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'berry' && assets.sprites.berry) {
          ctx.drawImage(assets.sprites.berry, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'chest' && assets.sprites.chest) {
          ctx.drawImage(assets.sprites.chest, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'slime' && assets.sprites.slime) {
          const bob = Math.sin(engine.animTime * 4 + c) * 0.05;
          ctx.scale(1 + bob, 1 - bob);
          ctx.drawImage(assets.sprites.slime, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'beetle' && assets.sprites.beetle) {
          const bob = Math.sin(engine.animTime * 5 + r) * 0.04;
          ctx.scale(1 + bob, 1 - bob);
          ctx.drawImage(assets.sprites.beetle, -itemSz / 2, -itemSz / 2, itemSz, itemSz);
        } else if (cell.kind === 'vault' && assets.sprites.vault) {
          ctx.drawImage(assets.sprites.vault, -tilePx * 0.48, -tilePx * 0.48, tilePx * 0.96, tilePx * 0.96);
        }

        if (cell.flash > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.fillRect(-tilePx * 0.4, -tilePx * 0.4, tilePx * 0.8, tilePx * 0.8);
        }
        ctx.restore();

        // Creamy pulsing highlight around reachable blocks
        if (engine.screen === 'playing' && !engine.isBusy() && engine.reachable.has(`${c},${r}`)) {
          ctx.strokeStyle = `rgba(255, 246, 204, ${pulse.toFixed(2)})`;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 2, drawY + 2, tilePx - 4, tilePx - 4);
        }
      }
    }

    // Draw World Boss (3x2 cells) if present
    if (engine.boss && engine.boss.hp > 0) {
      const b = engine.boss;
      const bSprite = assets.sprites[b.spriteKey];
      const bx = originX + b.col * tilePx;
      const by = (b.row + b.bounce) * tilePx - camOriginY;
      const bw = b.width * tilePx;
      const bh = b.height * tilePx;
      const idleSquish = Math.sin(engine.animTime * 3.5) * 0.03;

      ctx.save();
      ctx.translate(bx + bw / 2, by + bh);
      ctx.scale(1 + idleSquish, 1 - idleSquish);
      if (bSprite) {
        ctx.drawImage(bSprite, -bw / 2, -bh, bw, bh);
      }
      if (b.hurtFlash > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(-bw * 0.4, -bh * 0.9, bw * 0.8, bh * 0.85);
      }
      ctx.restore();

      // Boss HP bar overhead
      const hpPct = Math.max(0, b.hp / b.maxHp);
      ctx.fillStyle = '#38212e';
      ctx.fillRect(bx + 10, by - 14, bw - 20, 11);
      ctx.fillStyle = '#ff6e9c';
      ctx.fillRect(bx + 12, by - 12, (bw - 24) * hpPct, 7);
      ctx.fillStyle = '#fff6e9';
      ctx.font = `bold 10px "Fredoka", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${b.name} (${b.hp}/${b.maxHp})`, bx + bw / 2, by - 20);
    }

    // Draw Mochi the Red Panda!
    this.drawMochi(ctx, engine, originX, camOriginY, tilePx);

    // Draw Shockwaves, Lasers, Particles, and Floating Callouts
    for (const sw of engine.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(originX + sw.x * tilePx, sw.y * tilePx - camOriginY, sw.radius * tilePx, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const lz of engine.lasers) {
      const alpha = Math.max(0, lz.life / lz.maxLife);
      ctx.strokeStyle = lz.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = tilePx * 0.42 * alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(originX + lz.x0 * tilePx, lz.y0 * tilePx - camOriginY);
      ctx.lineTo(originX + lz.x1 * tilePx, lz.y1 * tilePx - camOriginY);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const pt of engine.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      const px = originX + pt.x * tilePx;
      const py = pt.y * tilePx - camOriginY;
      ctx.fillRect(px - pt.size / 2, py - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of engine.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      const fs = Math.round(13 * ft.scale);
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${fs}px "Fredoka", sans-serif`;
      const tx = originX + ft.x * tilePx;
      const ty = ft.y * tilePx - camOriginY;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#38212e';
      ctx.strokeText(ft.text, tx, ty);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, tx, ty);
    }
    ctx.globalAlpha = 1;

    // Subtle side wall borders
    ctx.fillStyle = '#38212e';
    ctx.fillRect(originX - 3, 0, 3, cssH);
    ctx.fillRect(originX + boardW, 0, 3, cssH);

    ctx.restore();
  }

  private drawMochi(
    ctx: CanvasRenderingContext2D,
    engine: MochiEngine,
    originX: number,
    camOriginY: number,
    tilePx: number
  ): void {
    const mSprite = assets.sprites.mochi;
    const cx = originX + (engine.mochiX + 0.5) * tilePx;
    const fy = (engine.mochiY + 0.96) * tilePx - camOriginY;
    const drawSz = tilePx * 1.15;
    const idleBob = Math.sin(engine.animTime * 4) * 1.5;

    ctx.save();
    ctx.translate(cx, fy + idleBob);
    const tilt = engine.mochiSwingTimer > 0 ? 0.18 : 0;
    ctx.scale(engine.mochiFacing * engine.mochiScaleX, engine.mochiScaleY);
    ctx.rotate(tilt);

    if (mSprite) {
      ctx.drawImage(mSprite, -drawSz / 2, -drawSz, drawSz, drawSz);
    } else {
      ctx.fillStyle = '#ff7b47';
      ctx.beginPath();
      ctx.arc(0, -drawSz * 0.45, drawSz * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
