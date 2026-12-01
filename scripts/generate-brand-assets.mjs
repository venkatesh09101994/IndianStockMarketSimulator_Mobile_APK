/**
 * Generates the Android launcher icon, adaptive-icon foreground and splash
 * glyph from plain geometry. No external image service or native toolchain is
 * needed: `pngjs` ships with the project already.
 *
 * Run with: node scripts/generate-brand-assets.mjs
 *
 * Palette matches src/constants/theme.ts:
 *   background #08090C  /  accent #10B981
 */

import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PNG } from 'pngjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets', 'images');

const SIZE = 1024;
const SS = 3; // supersampling factor for smooth edges

const BG = [8, 9, 12];
const BG_LIGHT = [15, 18, 24];
const GREEN = [16, 185, 129];
const GREEN_BRIGHT = [52, 211, 153];

/** Source-over blend of one pixel. */
function blend(buf, w, x, y, color, alpha = 1) {
  if (x < 0 || y < 0 || x >= w || y >= w) return;
  const i = (y * w + x) * 4;
  const a = Math.max(0, Math.min(1, alpha));
  if (a >= 1) {
    buf[i] = color[0];
    buf[i + 1] = color[1];
    buf[i + 2] = color[2];
    buf[i + 3] = 255;
    return;
  }
  const dstA = buf[i + 3] / 255;
  const outA = a + dstA * (1 - a);
  if (outA <= 0) return;
  for (let c = 0; c < 3; c++) {
    buf[i + c] = Math.round((color[c] * a + buf[i + c] * dstA * (1 - a)) / outA);
  }
  buf[i + 3] = Math.round(outA * 255);
}

function fillRect(buf, w, x0, y0, x1, y1, color, alpha = 1) {
  const ax = Math.max(0, Math.round(Math.min(x0, x1)));
  const ay = Math.max(0, Math.round(Math.min(y0, y1)));
  const bx = Math.min(w - 1, Math.round(Math.max(x0, x1)));
  const by = Math.min(w - 1, Math.round(Math.max(y0, y1)));
  for (let y = ay; y <= by; y++) {
    for (let x = ax; x <= bx; x++) blend(buf, w, x, y, color, alpha);
  }
}

/** Thick anti-aliased line, drawn as overlapping discs. */
function drawLine(buf, w, x0, y0, x1, y1, thickness, color, alpha = 1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)) * 2);
  const r = thickness / 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = x0 + dx * t;
    const cy = y0 + dy * t;
    fillRect(buf, w, cx - r, cy - r, cx + r, cy + r, color, alpha);
  }
}

/**
 * Candlestick glyph, defined in a 1000x1000 local space and scaled/centered.
 * Bodies rise left to right; a trend line arcs above them.
 */
function drawGlyph(buf, w, cx, cy, size, { line = GREEN_BRIGHT, candle = GREEN } = {}) {
  const s = (size / 1000) * SS;
  const X = (v) => Math.round(cx + v * s);
  const Y = (v) => Math.round(cy + v * s);
  const T = (v) => v * s;

  const candles = [
    { x: -285, top: 120, bottom: 260 },
    { x: -145, top: 35, bottom: 185 },
    { x: -5, top: -50, bottom: 105 },
    { x: 135, top: -140, bottom: 15 },
    { x: 275, top: -230, bottom: -75 },
  ];

  const wickWidth = T(18);
  const bodyWidth = T(88);

  for (const c of candles) {
    // Wick through the body, extending above and below.
    fillRect(buf, w, X(c.x) - wickWidth / 2, Y(c.top - 100), X(c.x) + wickWidth / 2, Y(c.bottom + 85), candle);
    // Body.
    fillRect(buf, w, X(c.x) - bodyWidth / 2, Y(c.top), X(c.x) + bodyWidth / 2, Y(c.bottom), candle);
  }

  // Rising trend line over the candles, drawn in segments for a gentle arc.
  const points = [
    [-430, 235],
    [-285, 150],
    [-145, 60],
    [-5, -35],
    [135, -135],
    [275, -245],
    [430, -315],
  ];
  for (let i = 1; i < points.length; i++) {
    drawLine(
      buf,
      w,
      X(points[i - 1][0]),
      Y(points[i - 1][1]),
      X(points[i][0]),
      Y(points[i][1]),
      T(20),
      line,
    );
  }
}

function makeBuffer() {
  return Buffer.alloc(SIZE * SS * SIZE * SS * 4);
}

/** Downsample the supersampled buffer into a 1024x1024 PNG. */
function writePng(name, buf) {
  const png = new PNG({ width: SIZE, height: SIZE });
  const sw = SIZE * SS;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const i = ((y * SS + sy) * sw + x * SS + sx) * 4;
          const sA = buf[i + 3] / 255;
          r += buf[i] * sA;
          g += buf[i + 1] * sA;
          b += buf[i + 2] * sA;
          a += buf[i + 3];
        }
      }
      const n = SS * SS;
      const outA = a / n / 255;
      const o = (y * SIZE + x) * 4;
      if (outA > 0) {
        png.data[o] = Math.round(r / (a / 255) || 0);
        png.data[o + 1] = Math.round(g / (a / 255) || 0);
        png.data[o + 2] = Math.round(b / (a / 255) || 0);
      }
      png.data[o + 3] = Math.round(outA * 255);
    }
  }
  const file = path.join(OUT, name);
  fs.writeFileSync(file, PNG.sync.write(png));
  console.log(`wrote ${path.relative(ROOT, file)}`);
}

function makeLauncherIcon() {
  const sw = SIZE * SS;
  const buf = makeBuffer();
  // Subtle vertical charcoal gradient on matte black.
  for (let y = 0; y < sw; y++) {
    const t = y / sw;
    const color = [
      Math.round(BG[0] + (BG_LIGHT[0] - BG[0]) * t),
      Math.round(BG[1] + (BG_LIGHT[1] - BG[1]) * t),
      Math.round(BG[2] + (BG_LIGHT[2] - BG[2]) * t),
    ];
    fillRect(buf, sw, 0, y, sw - 1, y, color);
  }
  drawGlyph(buf, sw, sw / 2, sw / 2, sw * 0.72);
  writePng('app-icon.png', buf);
}

function makeForeground() {
  const sw = SIZE * SS;
  const buf = makeBuffer(); // fully transparent
  // Adaptive icons mask to a circle covering the center ~66% of the canvas.
  drawGlyph(buf, sw, sw / 2, sw / 2, sw * 0.56);
  writePng('android-icon-foreground.png', buf);
}

function makeSplashIcon() {
  const sw = SIZE * SS;
  const buf = makeBuffer(); // fully transparent
  drawGlyph(buf, sw, sw / 2, sw / 2, sw * 0.66);
  writePng('splash-icon.png', buf);
}

fs.mkdirSync(OUT, { recursive: true });
makeLauncherIcon();
makeForeground();
makeSplashIcon();
