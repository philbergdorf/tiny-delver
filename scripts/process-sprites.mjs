import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

function distRgb(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function resizeRgba(srcData, srcW, srcH, dstW, dstH) {
  const out = Buffer.alloc(dstW * dstH * 4);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let y = 0; y < dstH; y++) {
    const sy0 = Math.floor(y * scaleY);
    const sy1 = Math.min(srcH, Math.max(sy0 + 1, Math.floor((y + 1) * scaleY)));
    for (let x = 0; x < dstW; x++) {
      const sx0 = Math.floor(x * scaleX);
      const sx1 = Math.min(srcW, Math.max(sx0 + 1, Math.floor((x + 1) * scaleX)));

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;

      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          const idx = (sy * srcW + sx) * 4;
          const a = srcData[idx + 3];
          rSum += srcData[idx] * a;
          gSum += srcData[idx + 1] * a;
          bSum += srcData[idx + 2] * a;
          aSum += a;
          count++;
        }
      }

      const oIdx = (y * dstW + x) * 4;
      if (count > 0 && aSum > 0) {
        out[oIdx] = Math.round(rSum / aSum);
        out[oIdx + 1] = Math.round(gSum / aSum);
        out[oIdx + 2] = Math.round(bSum / aSum);
        out[oIdx + 3] = Math.round(aSum / count);
      }
    }
  }
  return out;
}

const args = process.argv.slice(2);
if (args.length < 4) {
  console.error('Usage: node scripts/process-sprites.mjs <input> <output> <w> <h> [--keep-bg]');
  process.exit(1);
}

const inputPath = args[0];
const outputPath = args[1];
const targetW = Number(args[2]);
const targetH = Number(args[3]);
const keepBg = args.includes('--keep-bg');

const rawBuf = fs.readFileSync(inputPath);
const src = PNG.sync.read(rawBuf);
const w = src.width;
const h = src.height;
const data = Buffer.from(src.data);

if (keepBg) {
  // Center-crop to target aspect ratio and resize
  const targetRatio = targetW / targetH;
  const srcRatio = w / h;
  let cropW = w;
  let cropH = h;
  let cropX = 0;
  let cropY = 0;
  if (srcRatio > targetRatio) {
    cropW = Math.round(h * targetRatio);
    cropX = Math.floor((w - cropW) / 2);
  } else {
    cropH = Math.round(w / targetRatio);
    cropY = Math.floor((h - cropH) / 2);
  }

  const cropped = Buffer.alloc(cropW * cropH * 4);
  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      const si = ((cropY + y) * w + (cropX + x)) * 4;
      const di = (y * cropW + x) * 4;
      cropped[di] = data[si];
      cropped[di + 1] = data[si + 1];
      cropped[di + 2] = data[si + 2];
      cropped[di + 3] = 255;
    }
  }

  const resized = resizeRgba(cropped, cropW, cropH, targetW, targetH);
  const dst = new PNG({ width: targetW, height: targetH });
  dst.data = resized;
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, PNG.sync.write(dst));
  console.log(`Processed (keep-bg) -> ${outputPath}`);
  process.exit(0);
}

// Corner background sampling
const corners = [
  [0, 0],
  [w - 1, 0],
  [0, h - 1],
  [w - 1, h - 1]
];
let bgR = 0;
let bgG = 0;
let bgB = 0;
for (const [cx, cy] of corners) {
  const idx = (cy * w + cx) * 4;
  bgR += data[idx];
  bgG += data[idx + 1];
  bgB += data[idx + 2];
}
bgR = Math.round(bgR / corners.length);
bgG = Math.round(bgG / corners.length);
bgB = Math.round(bgB / corners.length);

// 4-neighbor BFS flood-fill from border
const visited = new Uint8Array(w * h);
const queue = new Int32Array(w * h);
let head = 0;
let tail = 0;

const pushIfBg = (x, y) => {
  if (x < 0 || x >= w || y < 0 || y >= h) return;
  const p = y * w + x;
  if (visited[p]) return;
  const idx = p * 4;
  if (distRgb(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB) < 48) {
    visited[p] = 1;
    queue[tail++] = p;
  }
};

for (let x = 0; x < w; x++) {
  pushIfBg(x, 0);
  pushIfBg(x, h - 1);
}
for (let y = 0; y < h; y++) {
  pushIfBg(0, y);
  pushIfBg(w - 1, y);
}

while (head < tail) {
  const p = queue[head++];
  const x = p % w;
  const y = (p - x) / w;
  data[p * 4 + 3] = 0;
  pushIfBg(x + 1, y);
  pushIfBg(x - 1, y);
  pushIfBg(x, y + 1);
  pushIfBg(x, y - 1);
}

// 1-pass soft fringe cleanup on near-white halo pixels touching transparency
const fringeCopy = Buffer.from(data);
for (let y = 1; y < h - 1; y++) {
  for (let x = 1; x < w - 1; x++) {
    const p = y * w + x;
    const idx = p * 4;
    if (fringeCopy[idx + 3] === 0) continue;
    const touchesTrans =
      fringeCopy[((y - 1) * w + x) * 4 + 3] === 0 ||
      fringeCopy[((y + 1) * w + x) * 4 + 3] === 0 ||
      fringeCopy[(y * w + x - 1) * 4 + 3] === 0 ||
      fringeCopy[(y * w + x + 1) * 4 + 3] === 0;
    if (touchesTrans) {
      const d = distRgb(fringeCopy[idx], fringeCopy[idx + 1], fringeCopy[idx + 2], bgR, bgG, bgB);
      if (d < 85) {
        data[idx + 3] = 0;
      }
    }
  }
}

// Find bounding box of opaque pixels
let minX = w;
let minY = h;
let maxX = -1;
let maxY = -1;
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] > 20) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
}

if (maxX < minX || maxY < minY) {
  minX = 0;
  minY = 0;
  maxX = w - 1;
  maxY = h - 1;
}

const cropW = maxX - minX + 1;
const cropH = maxY - minY + 1;
const cropped = Buffer.alloc(cropW * cropH * 4);
for (let y = 0; y < cropH; y++) {
  for (let x = 0; x < cropW; x++) {
    const si = ((minY + y) * w + (minX + x)) * 4;
    const di = (y * cropW + x) * 4;
    cropped[di] = data[si];
    cropped[di + 1] = data[si + 1];
    cropped[di + 2] = data[si + 2];
    cropped[di + 3] = data[si + 3];
  }
}

// Fit inside (targetW - 4) x (targetH - 4) preserving aspect ratio
const pad = 2;
const availW = Math.max(8, targetW - pad * 2);
const availH = Math.max(8, targetH - pad * 2);
const scale = Math.min(availW / cropW, availH / cropH);
const fitW = Math.max(1, Math.round(cropW * scale));
const fitH = Math.max(1, Math.round(cropH * scale));
const fitted = resizeRgba(cropped, cropW, cropH, fitW, fitH);

const dst = new PNG({ width: targetW, height: targetH });
const offX = Math.floor((targetW - fitW) / 2);
const offY = Math.floor((targetH - fitH) / 2);

for (let y = 0; y < fitH; y++) {
  for (let x = 0; x < fitW; x++) {
    const si = (y * fitW + x) * 4;
    const di = ((offY + y) * targetW + (offX + x)) * 4;
    dst.data[di] = fitted[si];
    dst.data[di + 1] = fitted[si + 1];
    dst.data[di + 2] = fitted[si + 2];
    dst.data[di + 3] = fitted[si + 3];
  }
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, PNG.sync.write(dst));
console.log(`Processed sprite ${cropW}x${cropH} -> ${targetW}x${targetH}: ${outputPath}`);
