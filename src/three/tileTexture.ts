import * as THREE from 'three';
import { ELEMENT_BY_ID } from '../data/elements';
import type { EditionPreset } from '../data/profiles';

const textureCache = new Map<string, THREE.CanvasTexture>();

export interface TileTextureOptions {
  elementId: string;
  edition: EditionPreset;
  showFaceBorder: boolean;
  showOrientationTick: boolean;
  highContrastGlow: boolean;
}

/** Deterministic pseudo-random generator for stable nebula stars/clouds per element */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/** Draw a crisp vector radiation trefoil symbol (☢) centered at (cx, cy) */
function drawRadiationTrefoil(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  glow: boolean
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer triangle warning frame (black outline, bright yellow fill matching real cube)
  const triR = radius * 1.15;
  ctx.beginPath();
  ctx.moveTo(0, -triR * 1.05);
  ctx.lineTo(triR * 1.02, triR * 0.72);
  ctx.lineTo(-triR * 1.02, triR * 0.72);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = radius * 0.14;
  ctx.strokeStyle = '#0a0c10';
  if (glow) {
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 24;
  }
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();

  // Inner subtle offset center so trefoil sits optically centered inside the triangle
  ctx.translate(0, radius * 0.14);
  const innerR = radius * 0.13;
  const outerBlade = radius * 0.48;
  const holeR = radius * 0.19;

  ctx.fillStyle = '#090b0e';
  // Three 60° wedges — top wedge points UP strictly at 0°!
  const bladeAngles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
  for (const angle of bladeAngles) {
    ctx.beginPath();
    ctx.arc(0, 0, outerBlade, angle - Math.PI / 6, angle + Math.PI / 6, false);
    ctx.arc(0, 0, holeR, angle + Math.PI / 6, angle - Math.PI / 6, true);
    ctx.closePath();
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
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

export function getTileTexture(opts: TileTextureOptions): THREE.CanvasTexture {
  const key = `${opts.elementId}|${opts.edition.id}|${opts.showFaceBorder ? 1 : 0}|${opts.showOrientationTick ? 1 : 0}|${opts.highContrastGlow ? 1 : 0}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const el = ELEMENT_BY_ID[opts.elementId];
  const palette = opts.edition.palettes[el.faceId];
  const rand = seededRandom(el.z * 7919 + el.row * 97 + el.col * 13);

  // Base fill
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, size, size);

  if (opts.edition.tileStyle === 'nebula') {
    // Rich cosmic glow radiating from solved center of the face
    const cx = (1.5 - el.col) * size * 0.55 + size * 0.5;
    const cy = (1.5 - el.row) * size * 0.55 + size * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 1.15);
    grad.addColorStop(0, palette.nebula + 'aa');
    grad.addColorStop(0.38, palette.bgInner + 'dd');
    grad.addColorStop(1, palette.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Secondary soft nebula puff
    const gx = (0.25 + rand() * 0.5) * size;
    const gy = (0.25 + rand() * 0.5) * size;
    const g2 = ctx.createRadialGradient(gx, gy, 10, gx, gy, size * 0.55);
    g2.addColorStop(0, palette.nebula + '44');
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, size, size);

    // Subtle crisp starfield specks
    for (let i = 0; i < 42; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sr = 1 + rand() * 2.4;
      const alpha = 0.2 + rand() * 0.55;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (opts.edition.tileStyle === 'solid') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, palette.bgInner);
    grad.addColorStop(1, palette.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (opts.edition.tileStyle === 'striped') {
    const stripe = palette.stripe ?? palette.nebula;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 0, size, 72);
    ctx.fillRect(0, size - 72, size, 72);
  } else if (opts.edition.tileStyle === 'black') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#181a20');
    grad.addColorStop(1, '#090a0d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Optional subtle outer glossy bevel frame / colorblind face-border assist
  if (opts.showFaceBorder) {
    drawRoundedRect(ctx, 18, 18, size - 36, size - 36, 44);
    ctx.lineWidth = opts.edition.tileStyle === 'nebula' || opts.edition.tileStyle === 'black' ? 14 : 10;
    ctx.strokeStyle = palette.border + (opts.highContrastGlow ? 'ff' : 'cc');
    ctx.stroke();
  } else {
    drawRoundedRect(ctx, 14, 14, size - 28, size - 28, 42);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();
  }

  // Subtle top orientation chevron tick (shows text UP heading!)
  if (opts.showOrientationTick) {
    ctx.save();
    ctx.fillStyle = opts.edition.tileStyle === 'striped' || opts.edition.tileStyle === 'solid'
      ? 'rgba(15, 23, 42, 0.55)'
      : 'rgba(226, 232, 240, 0.72)';
    ctx.beginPath();
    ctx.moveTo(size / 2, 34);
    ctx.lineTo(size / 2 + 16, 56);
    ctx.lineTo(size / 2, 49);
    ctx.lineTo(size / 2 - 16, 56);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (el.isRadiation) {
    // Radiation trefoil center cap (Po-U face)
    drawRadiationTrefoil(ctx, size / 2, size / 2 + 6, 152, opts.highContrastGlow);
  } else {
    const mainColor = palette.text;
    const subColor = opts.edition.tileStyle === 'nebula' ? palette.subText : palette.text;
    const engName = opts.edition.useUKSpelling ? el.nameUK : el.nameUS;
    const massStr = opts.edition.massMode === 'rounded' ? el.massRounded : el.massDecimal;

    ctx.save();
    if (opts.highContrastGlow && (opts.edition.tileStyle === 'nebula' || opts.edition.tileStyle === 'black')) {
      ctx.shadowColor = 'rgba(255,255,255,0.45)';
      ctx.shadowBlur = 10;
    }

    if (opts.edition.showAtomicNumber) {
      // AliExpress edition layout: Z top-left, Chinese mid-left, Symbol mid-right, Name + Decimal Mass below
      ctx.fillStyle = mainColor;
      ctx.font = '700 66px "Inter", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(el.z), 54, 62);

      if (opts.edition.showChinese && el.zh) {
        ctx.fillStyle = subColor;
        ctx.globalAlpha = 0.85;
        ctx.font = '600 68px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.zh, 54, 244);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = mainColor;
      ctx.font = '700 184px "Inter", sans-serif';
      ctx.textAlign = el.symbol.length === 1 ? 'center' : 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.symbol, el.symbol.length === 1 ? 286 : 454, 232);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = engName.length > 9 ? '600 44px "Inter", sans-serif' : '600 54px "Inter", sans-serif';
      ctx.fillText(engName, size / 2, 392);

      ctx.font = '600 50px "JetBrains Mono", monospace';
      ctx.fillStyle = subColor;
      ctx.fillText(massStr, size / 2, 448);
    } else {
      // TikTok @chemicube edition layout: NO Z, Rounded mass top-right, Symbol centered-left, subtle Chinese right, English name below
      ctx.fillStyle = mainColor;
      ctx.font = '700 60px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(massStr, size - 54, 62);

      ctx.fillStyle = mainColor;
      ctx.font = el.symbol.length === 1 ? '700 226px "Inter", sans-serif' : '700 202px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.symbol, size / 2 - (opts.edition.showChinese && el.zh ? 28 : 0), 236);

      if (opts.edition.showChinese && el.zh) {
        ctx.fillStyle = subColor;
        ctx.globalAlpha = 0.78;
        ctx.font = '600 64px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.zh, size - 44, 270);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = mainColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = engName.length > 9 ? '600 52px "Inter", sans-serif' : '600 60px "Inter", sans-serif';
      ctx.fillText(engName, size / 2, 424);
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/** Generate a sleek 2D dial texture for center-cap alignment rings */
export function getCenterRingTexture(offset: 0 | 1 | 2 | 3): THREE.CanvasTexture {
  const key = `ring|${offset}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const r = 104;

  const color =
    offset === 0 ? '#10b981' : offset === 2 ? '#f43f5e' : '#f59e0b';

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle glow ring
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = offset === 0 ? 'rgba(16,185,129,0.5)' : color;
  ctx.lineWidth = offset === 0 ? 5 : 9;
  if (offset !== 0) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Tick marks every 90°
  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI) / 6;
    const major = i % 3 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * (r - (major ? 14 : 7)), Math.sin(ang) * (r - (major ? 14 : 7)));
    ctx.lineTo(Math.cos(ang) * (r + 2), Math.sin(ang) * (r + 2));
    ctx.strokeStyle = major ? color : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = major ? 4 : 2;
    ctx.stroke();
  }

  // If misaligned, draw curved arrow showing shortest fix back to 0°
  if (offset !== 0) {
    ctx.beginPath();
    const startA = -Math.PI / 2;
    const delta = offset === 1 ? -Math.PI / 2 : offset === 3 ? Math.PI / 2 : Math.PI;
    ctx.arc(0, 0, r - 20, startA, startA + delta, offset === 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Small arrowhead at end
    const endA = startA + delta;
    const ax = Math.cos(endA) * (r - 20);
    const ay = Math.sin(endA) * (r - 20);
    const dir = offset === 1 ? -1 : 1;
    const tx = -Math.sin(endA) * dir;
    const ty = Math.cos(endA) * dir;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ax + tx * 10, ay + ty * 10);
    ctx.lineTo(ax - tx * 6 - Math.cos(endA) * 9, ay - ty * 6 - Math.sin(endA) * 9);
    ctx.lineTo(ax - tx * 6 + Math.cos(endA) * 9, ay - ty * 6 + Math.sin(endA) * 9);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}
