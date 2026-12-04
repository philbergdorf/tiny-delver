import fs from 'node:fs';
import { PNG } from 'pngjs';

function makePng(w, h) {
  return new PNG({ width: w, height: h });
}

function setPx(png, x, y, r, g, b, a = 255) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= png.width || iy < 0 || iy >= png.height) return;
  const i = (iy * png.width + ix) * 4;
  if (a === 255) {
    png.data[i] = r;
    png.data[i + 1] = g;
    png.data[i + 2] = b;
    png.data[i + 3] = 255;
  } else if (a > 0) {
    const srcA = a / 255;
    const dstA = png.data[i + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    png.data[i] = Math.round((r * srcA + png.data[i] * dstA * (1 - srcA)) / outA);
    png.data[i + 1] = Math.round((g * srcA + png.data[i + 1] * dstA * (1 - srcA)) / outA);
    png.data[i + 2] = Math.round((b * srcA + png.data[i + 2] * dstA * (1 - srcA)) / outA);
    png.data[i + 3] = Math.round(outA * 255);
  }
}

function fillCircle(png, cx, cy, rad, r, g, b, a = 255) {
  const r2 = rad * rad;
  for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++) {
    for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) {
        setPx(png, x, y, r, g, b, a);
      }
    }
  }
}

function fillRect(png, x0, y0, w, h, r, g, b, a = 255) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      setPx(png, x, y, r, g, b, a);
    }
  }
}

function addOutline(png, r = 56, g = 33, b = 46, thickness = 2) {
  const w = png.width;
  const h = png.height;
  const copy = Buffer.from(png.data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (copy[idx + 3] > 20) continue;
      let near = false;
      for (let dy = -thickness; dy <= thickness && !near; dy++) {
        for (let dx = -thickness; dx <= thickness && !near; dx++) {
          if (dx * dx + dy * dy > thickness * thickness + 1) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          if (copy[(ny * w + nx) * 4 + 3] > 180) near = true;
        }
      }
      if (near) setPx(png, x, y, r, g, b, 255);
    }
  }
}

// 1. Rainbow Star (72x72)
function makeRainbowStar() {
  const png = makePng(72, 72);
  const cx = 36;
  const cy = 37;
  const outerR = 26;
  const innerR = 13;

  const isInsideStar = (px, py) => {
    const dx = px - cx;
    const dy = py - cy;
    const ang = Math.atan2(dy, dx) + Math.PI / 2;
    const dist = Math.hypot(dx, dy);
    const sector = (Math.PI * 2) / 5;
    let a = ((ang % sector) + sector) % sector;
    if (a > sector / 2) a = sector - a;
    const t = a / (sector / 2);
    const rMax = outerR * (1 - t) + innerR * t;
    return dist <= rMax;
  };

  for (let y = 6; y < 68; y++) {
    for (let x = 6; x < 68; x++) {
      if (!isInsideStar(x, y)) continue;
      const band = ((x - 10) + (y - 10)) / 50;
      let col;
      if (band < 0.25) col = [255, 130, 175]; // strawberry
      else if (band < 0.45) col = [255, 190, 96]; // peach
      else if (band < 0.62) col = [255, 228, 102]; // lemon
      else if (band < 0.8) col = [115, 240, 185]; // mint
      else col = [135, 205, 255]; // sky
      // Inner highlight center
      const d = Math.hypot(x - cx, y - cy);
      if (d < 10) {
        col = [
          Math.min(255, col[0] + 50),
          Math.min(255, col[1] + 50),
          Math.min(255, col[2] + 50)
        ];
      }
      setPx(png, x, y, col[0], col[1], col[2]);
    }
  }

  // Cute kawaii eyes & blush
  fillCircle(png, 30, 37, 2.2, 56, 33, 46);
  fillCircle(png, 42, 37, 2.2, 56, 33, 46);
  setPx(png, 29, 36, 255, 255, 255);
  setPx(png, 41, 36, 255, 255, 255);
  fillCircle(png, 26, 40, 2, 255, 130, 165);
  fillCircle(png, 46, 40, 2, 255, 130, 165);
  // Specular shine
  fillRect(png, 33, 21, 5, 3, 255, 255, 255);
  addOutline(png, 56, 33, 46, 2);

  // Tiny floating sparkles
  const sparkles = [
    [12, 16],
    [59, 18],
    [13, 55],
    [58, 54]
  ];
  for (const [sx, sy] of sparkles) {
    fillRect(png, sx - 2, sy, 5, 1, 255, 248, 180);
    fillRect(png, sx, sy - 2, 1, 5, 255, 248, 180);
  }
  fs.writeFileSync('public/sprites/rainbow_star.png', PNG.sync.write(png));
}

// 2. Treasure Chest (72x72)
function makeChest() {
  const png = makePng(72, 72);
  // Rounded wood chest body
  for (let y = 20; y <= 58; y++) {
    for (let x = 12; x <= 59; x++) {
      const topCurve = y < 28 ? Math.abs(x - 35.5) > 22 - (28 - y) * 1.1 : false;
      const botCurve = y > 54 ? Math.abs(x - 35.5) > 23 - (y - 54) * 1.2 : false;
      if (topCurve || botCurve) continue;
      // Wood plank gradient
      let r = 196;
      let g = 123;
      let b = 72;
      if (y < 29) {
        r = 219;
        g = 148;
        b = 88;
      } else if (y > 46) {
        r = 158;
        g = 92;
        b = 52;
      }
      if (y === 35 || y === 36) {
        r = 95;
        g = 48;
        b = 42;
      }
      // Gold vertical straps
      if ((x >= 18 && x <= 23) || (x >= 48 && x <= 53) || y <= 24 || y >= 54) {
        r = 250;
        g = 204;
        b = 72;
        if (y < 26) {
          r = 255;
          g = 232;
          b = 128;
        }
      }
      setPx(png, x, y, r, g, b);
    }
  }
  // Cute pink ribbon clasp & golden lock
  fillCircle(png, 36, 36, 6, 255, 212, 59);
  fillCircle(png, 36, 36, 3.5, 255, 117, 160);
  fillRect(png, 27, 29, 7, 4, 255, 117, 160);
  fillRect(png, 38, 29, 7, 4, 255, 117, 160);
  fillRect(png, 17, 23, 8, 2, 255, 255, 255);
  addOutline(png, 56, 33, 46, 2);
  fs.writeFileSync('public/sprites/chest.png', PNG.sync.write(png));
}

// 3. Energy Berry Crate (72x72)
function makeBerry() {
  const png = makePng(72, 72);
  // Plump peach-pink berry body
  fillCircle(png, 36, 40, 20, 255, 110, 148);
  fillCircle(png, 34, 37, 16, 255, 145, 178);
  fillCircle(png, 30, 31, 6, 255, 215, 228);
  fillCircle(png, 28, 29, 2.5, 255, 255, 255);
  // Cute kawaii eyes & blush
  fillCircle(png, 30, 41, 2.2, 56, 33, 46);
  fillCircle(png, 42, 41, 2.2, 56, 33, 46);
  setPx(png, 29, 40, 255, 255, 255);
  setPx(png, 41, 40, 255, 255, 255);
  fillCircle(png, 25, 44, 2.2, 255, 92, 130);
  fillCircle(png, 47, 44, 2.2, 255, 92, 130);
  fillRect(png, 34, 43, 4, 2, 56, 33, 46);
  // Cute leafy crown
  fillCircle(png, 29, 20, 6.5, 92, 209, 122);
  fillCircle(png, 43, 20, 6.5, 92, 209, 122);
  fillCircle(png, 36, 17, 6.5, 125, 235, 148);
  addOutline(png, 56, 33, 46, 2);
  fs.writeFileSync('public/sprites/berry.png', PNG.sync.write(png));
}

// 4. Pastel Cozy Camp Banner (480x240)
function makeCampBanner() {
  const w = 480;
  const h = 240;
  const png = makePng(w, h);

  // Pastel sky gradient
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const r = Math.round(138 + t * 115);
    const g = Math.round(202 + t * 44);
    const b = Math.round(255 - t * 28);
    fillRect(png, 0, y, w, 1, r, g, b);
  }

  // Warm sun & fluffy pastel clouds
  fillCircle(png, 385, 52, 26, 255, 244, 184);
  fillCircle(png, 385, 52, 18, 255, 252, 224);

  const drawCloud = (cx, cy, s) => {
    fillCircle(png, cx, cy, 16 * s, 255, 252, 248);
    fillCircle(png, cx - 14 * s, cy + 4 * s, 12 * s, 255, 252, 248);
    fillCircle(png, cx + 15 * s, cy + 4 * s, 13 * s, 255, 252, 248);
    fillRect(png, Math.round(cx - 24 * s), Math.round(cy + 4 * s), Math.round(48 * s), Math.round(11 * s), 255, 252, 248);
  };
  drawCloud(88, 52, 1.2);
  drawCloud(225, 38, 0.95);
  drawCloud(315, 72, 0.85);

  // Distant lavender-mint mountains
  for (let x = 0; x < w; x++) {
    const m1 = 135 - Math.abs(((x + 40) % 180) - 90) * 0.72;
    const m2 = 148 - Math.abs(((x + 120) % 150) - 75) * 0.58;
    for (let y = Math.floor(m1); y < 185; y++) {
      setPx(png, x, y, 146, 178, 209);
    }
    for (let y = Math.floor(m2); y < 185; y++) {
      setPx(png, x, y, 118, 179, 164);
    }
  }

  // Rolling clover meadow foreground
  for (let x = 0; x < w; x++) {
    const hill = Math.round(166 + Math.sin(x * 0.018) * 10);
    for (let y = hill; y < h; y++) {
      if (y < hill + 8) setPx(png, x, y, 138, 224, 112);
      else if (y < 206) setPx(png, x, y, 99, 194, 93);
      else setPx(png, x, y, 138, 92, 65);
    }
  }

  // Pixel Pine Trees
  const drawPine = (cx, baseY, s) => {
    fillRect(png, Math.round(cx - 5 * s), Math.round(baseY - 16 * s), Math.round(10 * s), Math.round(16 * s), 125, 76, 52);
    for (let tier = 0; tier < 3; tier++) {
      const tw = (34 - tier * 8) * s;
      const ty = baseY - (14 + tier * 15) * s;
      for (let dy = 0; dy < 18 * s; dy++) {
        const span = Math.round((tw * (18 * s - dy)) / (18 * s));
        fillRect(png, Math.round(cx - span / 2), Math.round(ty - dy), span, 1, 74, 168, 110);
      }
    }
  };
  drawPine(48, 178, 1.25);
  drawPine(95, 174, 0.9);
  drawPine(408, 176, 1.2);
  drawPine(446, 182, 0.95);

  // Cozy Mine Entrance Arch (Right-center)
  fillRect(png, 298, 126, 76, 56, 56, 33, 46);
  fillRect(png, 300, 128, 72, 54, 118, 86, 98);
  fillCircle(png, 336, 155, 22, 42, 26, 34);
  fillRect(png, 314, 155, 44, 27, 42, 26, 34);
  fillRect(png, 302, 122, 68, 11, 56, 33, 46);
  fillRect(png, 304, 124, 64, 8, 168, 104, 68);
  fillCircle(png, 336, 133, 6, 255, 224, 102);

  // Cozy Scalloped Trading Tent (Left-center)
  fillRect(png, 136, 134, 80, 48, 56, 33, 46);
  fillRect(png, 138, 136, 76, 46, 184, 118, 78);
  fillRect(png, 142, 138, 68, 16, 66, 42, 50);
  fillRect(png, 138, 156, 76, 4, 214, 148, 96);
  fillRect(png, 150, 148, 8, 8, 110, 240, 185);
  fillRect(png, 168, 147, 8, 9, 255, 212, 59);
  fillRect(png, 186, 148, 8, 8, 255, 130, 175);
  fillRect(png, 132, 120, 84, 18, 56, 33, 46);
  for (let i = 0; i < 8; i++) {
    const col = i % 2 === 0 ? [255, 110, 96] : [255, 246, 232];
    fillRect(png, 134 + i * 10, 122, 10, 14, col[0], col[1], col[2]);
  }
  // Tiny pastel flowers on meadow
  for (let i = 0; i < 16; i++) {
    const fx = 24 + i * 29;
    const fy = 186 + (i % 3) * 6;
    const fc = i % 2 === 0 ? [255, 165, 195] : [255, 236, 130];
    fillRect(png, fx, fy, 4, 4, fc[0], fc[1], fc[2]);
  }

  // Composite Mochi right in the middle of camp!
  if (fs.existsSync('public/sprites/mochi.png')) {
    const mochi = PNG.sync.read(fs.readFileSync('public/sprites/mochi.png'));
    const destX = 216;
    const destY = 104;
    for (let y = 0; y < mochi.height; y++) {
      for (let x = 0; x < mochi.width; x++) {
        const si = (y * mochi.width + x) * 4;
        const a = mochi.data[si + 3];
        if (a > 20) {
          setPx(png, destX + x, destY + y, mochi.data[si], mochi.data[si + 1], mochi.data[si + 2], a);
        }
      }
    }
  }

  fs.writeFileSync('public/sprites/camp_banner.png', PNG.sync.write(png));
}

makeRainbowStar();
makeChest();
makeBerry();
makeCampBanner();
console.log('Generated rainbow_star.png, chest.png, berry.png, camp_banner.png');
