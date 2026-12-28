/**
 * Neon Jumping Rainbow Lightning Bolt VFX Engine for Color Bomb Effects.
 * Zero external dependencies — ported faithfully from
 * the user-supplied `lightning-neon.global` script, with TypeScript types.
 */

export interface NeonLightningPoint {
  x: number;
  y: number;
}

export interface NeonElectricBoltGeometry {
  main: NeonLightningPoint[];
  branches: NeonLightningPoint[][];
}

export interface NeonLightningHeadProgress {
  t: number;
  progress: number;
  arrived: boolean;
  tipGlow: number;
}

export interface NeonLightningJumpOffset {
  dx: number;
  dy: number;
  jumpHeight: number;
  peak: number;
}

export interface NeonLightningJumpTip {
  x: number;
  y: number;
  jumpHeight: number;
  peak: number;
}

export interface NeonSlicedPolyline {
  points: NeonLightningPoint[];
  tip: NeonLightningPoint | null;
}

export interface NeonLightningBoltDotState {
  progress: number;
  alpha: number;
  radiusScale: number;
}

export interface NeonLightningArcSparkState {
  active: boolean;
  nodeIndex: number;
  alpha: number;
  ringScale: number;
  ringAlpha: number;
}

export interface NeonLightningBoltOptions {
  color?: string;
  rainbow?: boolean;
  hueOffset?: number;
  seed?: number;
  flyDuration?: number;
  duration?: number;
  flyElapsed?: number;
  life?: number;
  maxLife?: number;
  jumpArcScale?: number;
  widthScale?: number;
  onImpact?: (bolt: NeonLightningBoltState) => void;
}

export interface NeonLightningBoltState {
  points: NeonLightningPoint[];
  color: string;
  rainbow: boolean;
  hueOffset: number;
  seed: number;
  flyDuration: number;
  flyElapsed: number;
  jumpArcScale: number;
  widthScale: number;
  impacted: boolean;
  onImpact: ((bolt: NeonLightningBoltState) => void) | null;
  life: number;
  maxLife: number;
}

const BLUR_CIRCLE_CACHE = new Map<string, HTMLCanvasElement>();
const BLUR_RING_CACHE = new Map<string, HTMLCanvasElement>();
const HALO_DOT_CACHE = new Map<string, HTMLCanvasElement>();

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function createOffscreen(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

function colorWithAlpha(color: string, alpha: number): string {
  const aNum = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
  const a = aNum.toFixed(3);
  if (typeof color !== 'string') return `rgba(255, 255, 255, ${a})`;
  const c = color.trim();
  if (c.startsWith('#')) {
    const hex = c.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }
  }
  const m = c.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (m) {
    const srcA = m[4] !== undefined ? Number(m[4]) : 1;
    const outA = Math.max(0, Math.min(1, srcA * aNum)).toFixed(3);
    return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${outA})`;
  }
  const h = c.match(/hsla?\(\s*([\d.]+)\s*,\s*([\d.]+%)\s*,\s*([\d.]+%)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (h) {
    const srcA = h[4] !== undefined ? Number(h[4]) : 1;
    const outA = Math.max(0, Math.min(1, srcA * aNum)).toFixed(3);
    return `hsla(${h[1]}, ${h[2]}, ${h[3]}, ${outA})`;
  }
  return `rgba(255, 255, 255, ${a})`;
}

function drawBlurredCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  peakAlpha = 0.9,
  coreStop = 0.22,
  innerHighlight: string | null = null,
): void {
  if (!Number.isFinite(radius) || radius <= 0.05) return;
  const qAlpha = Math.round(clamp(peakAlpha, 0, 1) * 20) / 20;
  const qCore = Math.round(clamp(coreStop, 0.05, 0.5) * 20) / 20;
  const key = `${color}|${qAlpha}|${qCore}|${innerHighlight || ''}`;
  let sprite = BLUR_CIRCLE_CACHE.get(key);
  if (!sprite && typeof document !== 'undefined') {
    const dim = 128;
    const off = createOffscreen(dim, dim);
    const octx = off ? off.getContext('2d') : null;
    if (off && octx) {
      const half = dim / 2;
      const grad2 = octx.createRadialGradient(half, half, 0, half, half, half);
      if (innerHighlight) {
        grad2.addColorStop(0, colorWithAlpha(innerHighlight, qAlpha));
        grad2.addColorStop(clamp(qCore, 0.08, 0.45), colorWithAlpha(color, qAlpha * 0.72));
      } else {
        grad2.addColorStop(0, colorWithAlpha(color, qAlpha));
        grad2.addColorStop(clamp(qCore, 0.05, 0.5), colorWithAlpha(color, qAlpha * 0.72));
      }
      grad2.addColorStop(0.62, colorWithAlpha(color, qAlpha * 0.24));
      grad2.addColorStop(1, colorWithAlpha(color, 0));
      octx.fillStyle = grad2;
      octx.beginPath();
      octx.arc(half, half, half, 0, Math.PI * 2);
      octx.fill();
      if (BLUR_CIRCLE_CACHE.size > 96) BLUR_CIRCLE_CACHE.clear();
      BLUR_CIRCLE_CACHE.set(key, off);
      sprite = off;
    }
  }
  if (sprite) {
    ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
    return;
  }
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  if (innerHighlight) {
    grad.addColorStop(0, colorWithAlpha(innerHighlight, peakAlpha));
    grad.addColorStop(clamp(coreStop, 0.08, 0.45), colorWithAlpha(color, peakAlpha * 0.72));
  } else {
    grad.addColorStop(0, colorWithAlpha(color, peakAlpha));
    grad.addColorStop(clamp(coreStop, 0.05, 0.5), colorWithAlpha(color, peakAlpha * 0.72));
  }
  grad.addColorStop(0.62, colorWithAlpha(color, peakAlpha * 0.24));
  grad.addColorStop(1, colorWithAlpha(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawBlurredRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  lineWidth: number,
  blur: number,
  color: string,
): void {
  if (!Number.isFinite(radius) || radius <= 0.4 || lineWidth <= 0.2) return;
  const safeBlur = Math.max(1, blur);
  const pad = Math.ceil(safeBlur * 2.1 + lineWidth);
  const refRadius = 64;
  const scaleRatio = radius / refRadius;
  const refLine = clamp(Math.round(lineWidth / Math.max(0.2, scaleRatio)), 2, 26);
  const refBlur = clamp(Math.round(safeBlur / Math.max(0.25, scaleRatio)), 3, 38);
  const key = `${color}|${refLine}|${refBlur}`;
  let sprite = BLUR_RING_CACHE.get(key);
  if (!sprite && typeof document !== 'undefined') {
    const dim = (refRadius + refLine + refBlur * 2) * 2;
    const off = createOffscreen(dim, dim);
    const octx = off ? off.getContext('2d') : null;
    if (off && octx) {
      const cx = dim / 2;
      const innerBand = Math.max(1, refRadius - refLine * 0.5 - refBlur * 1.4);
      const outerBand = refRadius + refLine * 0.5 + refBlur * 1.4;
      const grad = octx.createRadialGradient(cx, cx, innerBand, cx, cx, outerBand);
      const midStop = clamp((refRadius - innerBand) / Math.max(1, outerBand - innerBand), 0.12, 0.88);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(clamp(midStop - 0.18, 0.04, 0.8), colorWithAlpha(color, 0.26));
      grad.addColorStop(midStop, colorWithAlpha(color, 1));
      grad.addColorStop(clamp(midStop + 0.18, 0.2, 0.96), colorWithAlpha(color, 0.26));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = grad;
      octx.beginPath();
      octx.arc(cx, cx, outerBand, 0, Math.PI * 2);
      octx.fill();
      if (BLUR_RING_CACHE.size > 96) BLUR_RING_CACHE.clear();
      BLUR_RING_CACHE.set(key, off);
      sprite = off;
    }
  }
  if (sprite) {
    const drawHalf = radius + pad;
    ctx.drawImage(sprite, x - drawHalf, y - drawHalf, drawHalf * 2, drawHalf * 2);
    return;
  }
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawHaloDot(ctx: CanvasRenderingContext2D, radius: number, color: string): void {
  if (!Number.isFinite(radius) || radius <= 0.4) return;
  const col = color || '#ffffff';
  const key = `halo|${col}`;
  let sprite = HALO_DOT_CACHE.get(key);
  if (!sprite && typeof document !== 'undefined') {
    const dim = 64;
    const off = createOffscreen(dim, dim);
    const octx = off ? off.getContext('2d') : null;
    if (off && octx) {
      const half = dim / 2;
      const g2 = octx.createRadialGradient(half, half, 0, half, half, half);
      g2.addColorStop(0, 'rgba(255, 255, 255, 1)');
      g2.addColorStop(0.18, colorWithAlpha('#ffffff', 0.96));
      g2.addColorStop(0.32, colorWithAlpha(col, 0.88));
      g2.addColorStop(0.56, colorWithAlpha(col, 0.38));
      g2.addColorStop(0.82, colorWithAlpha(col, 0.1));
      g2.addColorStop(1, colorWithAlpha(col, 0));
      octx.fillStyle = g2;
      octx.beginPath();
      octx.arc(half, half, half, 0, Math.PI * 2);
      octx.fill();
      if (HALO_DOT_CACHE.size > 64) HALO_DOT_CACHE.clear();
      HALO_DOT_CACHE.set(key, off);
      sprite = off;
    }
  }
  if (sprite) {
    ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
    return;
  }
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.18, colorWithAlpha('#ffffff', 0.96));
  g.addColorStop(0.32, colorWithAlpha(col, 0.88));
  g.addColorStop(0.56, colorWithAlpha(col, 0.38));
  g.addColorStop(0.82, colorWithAlpha(col, 0.1));
  g.addColorStop(1, colorWithAlpha(col, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
}

function boltNoiseHash(seed: number, step: number): number {
  const n = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453123;
  return (n - Math.floor(n)) * 2 - 1;
}

export function buildNeonElectricBoltPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  timeSec: number,
  radiusScale: number,
  seed: number,
  jitterScale = 1,
  forks = true,
): NeonElectricBoltGeometry {
  const sfx = Number.isFinite(fromX) ? fromX : 0;
  const sfy = Number.isFinite(fromY) ? fromY : 0;
  const stx = Number.isFinite(toX) ? toX : sfx + 8;
  const sty = Number.isFinite(toY) ? toY : sfy;
  const sTime = Number.isFinite(timeSec) ? timeSec : 0;
  const sScale = Number.isFinite(radiusScale) && radiusScale > 0 ? radiusScale : 48;
  const sSeed = Number.isFinite(seed) ? seed : 1;
  const sJitter = Number.isFinite(jitterScale) ? Math.max(0, jitterScale) : 1;
  const dx = stx - sfx;
  const dy = sty - sfy;
  const dist = Math.max(8, Math.hypot(dx, dy));
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;
  const segCount = clamp(Math.round(dist / Math.max(22, sScale * 0.54)), 6, 11);
  const maxAmp = clamp(dist * 0.112, 9, sScale * 0.66) * sJitter;
  const wavePhase = sTime * 7.2 + sSeed * 2.13;
  const baseSide = Math.sin(sSeed * 4.31) >= 0 ? 1 : -1;
  const main: NeonLightningPoint[] = [{ x: sfx, y: sfy }];
  const peakIndices: number[] = [];
  for (let i = 1; i < segCount; i++) {
    const tBase = i / segCount;
    const tDrift = Math.sin(wavePhase * 0.58 + i * 1.45) * (0.06 / segCount);
    const t = clamp(tBase + tDrift, (i - 0.3) / segCount, (i + 0.3) / segCount);
    const envelope = Math.pow(Math.sin(t * Math.PI), 0.68);
    const sign = i % 2 === 0 ? baseSide : -baseSide;
    const seedAmp = 0.72 + 0.24 * Math.abs(boltNoiseHash(sSeed * 1.37, i * 2.9));
    const breath = 0.9 + 0.12 * Math.sin(wavePhase + i * 1.75);
    const micro = Math.sin(wavePhase * 1.35 - i * 2.1 + sSeed) * 0.06;
    const perpOffset = (sign * seedAmp * breath + micro) * maxAmp * envelope;
    main.push({
      x: sfx + dx * t + px * perpOffset,
      y: sfy + dy * t + py * perpOffset,
    });
    peakIndices.push(i);
  }
  main.push({ x: stx, y: sty });
  const branches: NeonLightningPoint[][] = [];
  if (forks && peakIndices.length >= 2) {
    const anchors = [
      peakIndices[Math.max(0, Math.floor(peakIndices.length * 0.3))],
      peakIndices[Math.min(peakIndices.length - 1, Math.floor(peakIndices.length * 0.66))],
    ];
    for (let bi = 0; bi < anchors.length; bi++) {
      const anchorIdx = anchors[bi];
      const origin = main[anchorIdx];
      const kneeSign = anchorIdx % 2 === 0 ? baseSide : -baseSide;
      const sway = 0.08 * Math.sin(sTime * 5.4 + sSeed + bi * 2.3);
      const baseAngle =
        Math.atan2(dy, dx) +
        kneeSign * (0.46 + 0.18 * Math.abs(boltNoiseHash(sSeed + 1.9, bi * 4.1)) + sway);
      const bLen = clamp(dist * (0.16 + (bi === 0 ? 0.08 : 0.05)), 16, sScale * 1.5);
      const bSegs = 3;
      const bPts: NeonLightningPoint[] = [origin];
      const bdx = Math.cos(baseAngle);
      const bdy = Math.sin(baseAngle);
      const bpx = -bdy;
      const bpy = bdx;
      for (let si = 1; si <= bSegs; si++) {
        const bt = si / bSegs;
        const bSide = si % 2 === 0 ? -kneeSign : kneeSign;
        const bWave = 0.88 + 0.14 * Math.sin(wavePhase * 0.9 + bi * 2.1 + si * 1.8);
        const bAmp = bLen * (si === bSegs ? 0.1 : 0.2) * (0.78 + 0.26 * Math.abs(boltNoiseHash(sSeed + bi * 7.3, si * 3.1))) * bWave;
        bPts.push({
          x: origin.x + bdx * bLen * bt + bpx * bSide * bAmp,
          y: origin.y + bdy * bLen * bt + bpy * bSide * bAmp,
        });
      }
      branches.push(bPts);
    }
  }
  return { main, branches };
}

function sampleSmoothZigzagPolyline(
  pts: NeonLightningPoint[],
  samplesPerSeg = 6,
): NeonLightningPoint[] {
  if (!pts || pts.length < 3) return pts || [];
  const steps = Math.max(2, Math.trunc(samplesPerSeg));
  const out: NeonLightningPoint[] = [{ x: pts[0].x, y: pts[0].y }];
  let p0 = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const ctrl = pts[i];
    const p2 = {
      x: (ctrl.x + pts[i + 1].x) * 0.5,
      y: (ctrl.y + pts[i + 1].y) * 0.5,
    };
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const mt = 1 - t;
      out.push({
        x: mt * mt * p0.x + 2 * mt * t * ctrl.x + t * t * p2.x,
        y: mt * mt * p0.y + 2 * mt * t * ctrl.y + t * t * p2.y,
      });
    }
    p0 = p2;
  }
  const last = pts[pts.length - 1];
  for (let s = 1; s <= Math.max(2, Math.floor(steps * 0.5)); s++) {
    const t = s / Math.max(2, Math.floor(steps * 0.5));
    out.push({
      x: p0.x + (last.x - p0.x) * t,
      y: p0.y + (last.y - p0.y) * t,
    });
  }
  return out;
}

function traceSmoothCurve(ctx: CanvasRenderingContext2D, pts: NeonLightningPoint[]): void {
  if (!pts || pts.length < 2) return;
  if (pts.length === 2) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) * 0.5;
    const midY = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

function createNeonRainbowGradient(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  hueBaseRaw: number,
  alphaRaw = 1,
  saturation = 100,
  lightness = 64,
  hueSpan = 175,
): string | CanvasGradient {
  const hueBase = ((Number.isFinite(hueBaseRaw) ? hueBaseRaw : 0) % 360 + 360) % 360;
  const alpha = clamp(Number.isFinite(alphaRaw) ? alphaRaw : 1, 0, 1);
  const fallback = `hsla(${hueBase.toFixed(1)}, ${saturation}%, ${lightness}%, ${alpha.toFixed(3)})`;
  if (
    !ctx ||
    typeof ctx.createLinearGradient !== 'function' ||
    !Number.isFinite(x1) ||
    !Number.isFinite(y1) ||
    !Number.isFinite(x2) ||
    !Number.isFinite(y2) ||
    Math.hypot(x2 - x1, y2 - y1) < 1
  ) {
    return fallback;
  }
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  if (!grad || typeof grad.addColorStop !== 'function') {
    return fallback;
  }
  const stops = [0, 0.25, 0.5, 0.75, 1];
  for (let i = 0; i < stops.length; i++) {
    const pos = stops[i];
    const h = ((hueBase + pos * hueSpan) % 360 + 360) % 360;
    grad.addColorStop(pos, `hsla(${h.toFixed(1)}, ${saturation}%, ${lightness}%, ${alpha.toFixed(3)})`);
  }
  return grad;
}

function buildPlasmaFilament(
  mainPts: NeonLightningPoint[],
  timeSec: number,
  seed: number,
  maxOffsetRaw = 6,
): NeonLightningPoint[] {
  if (!mainPts || mainPts.length < 3) return [];
  const sTime = Number.isFinite(timeSec) ? timeSec : 0;
  const sSeed = Number.isFinite(seed) ? seed : 1;
  const maxOffset = clamp(Number.isFinite(maxOffsetRaw) ? maxOffsetRaw : 6, 1, 14);
  const lastIdx = mainPts.length - 1;
  const out: NeonLightningPoint[] = [{ x: mainPts[0].x, y: mainPts[0].y }];
  for (let i = 1; i < lastIdx; i++) {
    const prev = mainPts[i - 1];
    const curr = mainPts[i];
    const next = mainPts[i + 1];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.max(0.001, Math.hypot(tx, ty));
    const px = -ty / tLen;
    const py = tx / tLen;
    const frac = i / lastIdx;
    const envelope = Math.pow(Math.sin(frac * Math.PI), 0.75);
    const wave =
      Math.sin(frac * Math.PI * 6.5 - sTime * 11 + sSeed * 2.1) * 0.72 +
      Math.cos(frac * Math.PI * 11.5 + sTime * 14 - sSeed * 1.4) * 0.28;
    const off = wave * maxOffset * envelope;
    out.push({ x: curr.x + px * off, y: curr.y + py * off });
  }
  out.push({ x: mainPts[lastIdx].x, y: mainPts[lastIdx].y });
  return out;
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, radius: number, color: string): void {
  if (!Number.isFinite(radius) || radius <= 0.4) return;
  const inner = radius * 0.2;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const ang = (i * Math.PI) / 4;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function strokeNeonElectricBolt(
  ctx: CanvasRenderingContext2D,
  pts: NeonLightningPoint[],
  color: string | CanvasGradient,
  lightColor: string | CanvasGradient,
  timeSec: number,
  baseWidth: number,
  alpha: number,
  boltPhase = 0,
): void {
  if (!pts || pts.length < 2 || alpha <= 0.01) return;
  const sTime = Number.isFinite(timeSec) ? timeSec : 0;
  const sPhase = Number.isFinite(boltPhase) ? boltPhase : 0;
  const shimmer =
    0.9 + 0.07 * Math.sin(sTime * 26 + sPhase * 4.2) + 0.03 * Math.cos(sTime * 41 - sPhase * 2.3);
  const w = Math.max(0.55, baseWidth * shimmer);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Pass 1: wide soft atmospheric bloom
  traceSmoothCurve(ctx, pts);
  ctx.strokeStyle = color;
  ctx.globalAlpha = clamp(alpha * 0.15, 0, 1);
  ctx.lineWidth = w * 3.6;
  ctx.stroke();
  // Pass 2: saturated electric neon sheath
  traceSmoothCurve(ctx, pts);
  ctx.strokeStyle = color;
  ctx.globalAlpha = clamp(alpha * 0.46, 0, 1);
  ctx.lineWidth = w * 1.95;
  ctx.stroke();
  // Pass 3: luminous pastel corona
  traceSmoothCurve(ctx, pts);
  ctx.strokeStyle = lightColor;
  ctx.globalAlpha = clamp(alpha * 0.8, 0, 1);
  ctx.lineWidth = w * 1.05;
  ctx.stroke();
  // Pass 4: razor-sharp white-hot core
  traceSmoothCurve(ctx, pts);
  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = clamp(alpha * 0.98, 0, 1);
  ctx.lineWidth = Math.max(0.65, w * 0.42);
  ctx.stroke();
  ctx.restore();
}

export function computeNeonLightningBoltHeadProgress(
  elapsedRaw: number,
  flyDurationRaw = 0.3,
): NeonLightningHeadProgress {
  const flyDuration = Math.max(0.05, Number.isFinite(flyDurationRaw) ? flyDurationRaw : 0.3);
  const elapsed = Math.max(0, Number.isFinite(elapsedRaw) ? elapsedRaw : 0);
  const t = clamp(elapsed / flyDuration, 0, 1);
  const smoothstep = t * t * (3 - 2 * t);
  const easeOut = 1 - Math.pow(1 - t, 1.95);
  const progress = 0.32 * smoothstep + 0.68 * easeOut;
  return {
    t,
    progress,
    arrived: t >= 1,
    tipGlow: t < 1 ? 0.88 + 0.28 * Math.sin(t * Math.PI) : 0,
  };
}

export function computeNeonLightningJumpOffset(
  progressRaw: number,
  distRaw = 160,
  seed = 1,
  arcScaleRaw = 1,
): NeonLightningJumpOffset {
  const p = clamp(Number.isFinite(progressRaw) ? progressRaw : 0, 0, 1);
  const dist = Math.max(12, Number.isFinite(distRaw) ? distRaw : 160);
  const arcScale = clamp(Number.isFinite(arcScaleRaw) ? arcScaleRaw : 1, 0, 2);
  const arcH = clamp(dist * 0.34, 24, 96) * arcScale;
  const peak = Math.sin(p * Math.PI);
  const sideSign = Math.sin((seed || 1) * 3.7) >= 0 ? 1 : -1;
  const dx = peak * sideSign * Math.min(26, dist * 0.08) * arcScale;
  const dy = -peak * arcH;
  return { dx, dy, jumpHeight: arcH * peak, peak };
}

export function computeNeonLightningJumpTip(
  startPt: NeonLightningPoint,
  endPt: NeonLightningPoint,
  progressRaw: number,
  seed = 1,
  arcScaleRaw = 1,
): NeonLightningJumpTip {
  const p = clamp(Number.isFinite(progressRaw) ? progressRaw : 0, 0, 1);
  const dist = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y);
  const off = computeNeonLightningJumpOffset(p, dist, seed, arcScaleRaw);
  return {
    x: startPt.x + (endPt.x - startPt.x) * p + off.dx,
    y: startPt.y + (endPt.y - startPt.y) * p + off.dy,
    jumpHeight: off.jumpHeight,
    peak: off.peak,
  };
}

export function applyNeonJumpArcToPolyline(
  pts: NeonLightningPoint[],
  startPt: NeonLightningPoint,
  endPt: NeonLightningPoint,
  seed = 1,
  arcScaleRaw = 1,
): NeonLightningPoint[] {
  if (!pts || pts.length === 0) return [];
  const arcScale = clamp(Number.isFinite(arcScaleRaw) ? arcScaleRaw : 1, 0, 2);
  if (arcScale <= 1e-3) return pts;
  const vx = endPt.x - startPt.x;
  const vy = endPt.y - startPt.y;
  const lenSq = Math.max(1, vx * vx + vy * vy);
  const dist = Math.sqrt(lenSq);
  return pts.map((pt) => {
    const p = clamp(((pt.x - startPt.x) * vx + (pt.y - startPt.y) * vy) / lenSq, 0, 1);
    const off = computeNeonLightningJumpOffset(p, dist, seed, arcScale);
    return { x: pt.x + off.dx, y: pt.y + off.dy };
  });
}

export function sliceNeonPolylineToProgress(pts: NeonLightningPoint[], progressRaw: number): NeonSlicedPolyline {
  if (!pts || pts.length === 0) return { points: [], tip: null };
  if (pts.length === 1) return { points: [pts[0]], tip: pts[0] };
  const progress = clamp(Number.isFinite(progressRaw) ? progressRaw : 1, 0, 1);
  if (progress >= 0.999) {
    return { points: pts, tip: pts[pts.length - 1] };
  }
  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    cumLen.push(total);
  }
  if (total <= 1e-4) {
    return { points: [pts[0]], tip: pts[0] };
  }
  const targetLen = progress * total;
  let idx = 0;
  while (idx < pts.length - 2 && cumLen[idx + 1] < targetLen) {
    idx++;
  }
  const segLen = Math.max(1e-4, cumLen[idx + 1] - cumLen[idx]);
  const frac = clamp((targetLen - cumLen[idx]) / segLen, 0, 1);
  const a = pts[idx];
  const b = pts[idx + 1];
  const tip = {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
  };
  const points = pts.slice(0, idx + 1);
  points.push(tip);
  return { points, tip };
}

export function computeNeonLightningBoltDotState(uRaw: number): NeonLightningBoltDotState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  return {
    progress: clamp(u * 1.18, 0, 1),
    alpha: u < 0.12 ? u / 0.12 : Math.max(0, 1 - Math.pow((u - 0.12) / 0.88, 1.3)),
    radiusScale: 0.75 + Math.sin(u * Math.PI) * 0.55,
  };
}

export function computeNeonLightningArcSparkState(
  uRaw: number,
  targetIndexRaw: number,
  segCountRaw: number,
): NeonLightningArcSparkState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  const segCount = Math.max(4, Math.trunc(Number.isFinite(segCountRaw) ? segCountRaw : 4));
  const idxVal = Number.isFinite(targetIndexRaw) ? Math.abs(targetIndexRaw) : 0;
  const nodeIndex = Math.max(1, Math.min(segCount - 1, Math.floor(u * segCount + idxVal) % segCount));
  const sparkEnvelope = Math.sin(u * Math.PI);
  const ringExpand = Math.min(1, u / 0.55);
  return {
    active: true,
    nodeIndex,
    alpha: clamp(0.45 + sparkEnvelope * 0.55, 0, 1),
    ringScale: 0.45 + ringExpand * 0.85,
    ringAlpha: clamp((1 - ringExpand) * 0.88, 0, 1),
  };
}

export function createNeonLightningBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options: NeonLightningBoltOptions = {},
): NeonLightningBoltState {
  const flyDuration = Math.max(0.05, Number.isFinite(options.flyDuration) ? options.flyDuration! : 0.3);
  const requestedDuration = Number.isFinite(options.duration) ? options.duration! : 0.88;
  const totalDuration = Math.max(requestedDuration, flyDuration + 0.36);
  const maxLife = Number.isFinite(options.maxLife) ? Math.max(0.05, options.maxLife!) : totalDuration;
  const life = Number.isFinite(options.life) ? Math.max(0, options.life!) : maxLife;
  const flyElapsed = Number.isFinite(options.flyElapsed) ? Math.max(0, options.flyElapsed!) : 0;
  const jumpArcScale = clamp(Number.isFinite(options.jumpArcScale) ? options.jumpArcScale! : 1, 0, 2);
  const widthScale = clamp(Number.isFinite(options.widthScale) ? options.widthScale! : 1, 0.25, 2.5);
  return {
    points: [
      { x: x1, y: y1 },
      { x: x2, y: y2 },
    ],
    color: options.color || '#00f5ff',
    rainbow: Boolean(options.rainbow),
    hueOffset: Number.isFinite(options.hueOffset) ? options.hueOffset! : 0,
    seed: Number.isFinite(options.seed) ? options.seed! : Math.random() * 100,
    flyDuration,
    flyElapsed,
    jumpArcScale,
    widthScale,
    impacted: flyElapsed >= flyDuration,
    onImpact: typeof options.onImpact === 'function' ? options.onImpact : null,
    life,
    maxLife,
  };
}

export function drawNeonLightningBolt(
  ctx: CanvasRenderingContext2D,
  bolt: NeonLightningBoltState,
  now = 0,
): void {
  if (!ctx || !bolt || !bolt.points || bolt.points.length < 2) return;
  const maxLife = Math.max(1e-3, Number.isFinite(bolt.maxLife) ? bolt.maxLife : 0.6);
  const life = Math.max(0, Number.isFinite(bolt.life) ? bolt.life : 0);
  const rawAlpha = Math.max(0, life / maxLife);
  const flyDuration =
    bolt.flyDuration !== undefined
      ? Math.max(0.05, Number.isFinite(bolt.flyDuration) ? bolt.flyDuration : 0.3)
      : 0.3;
  const elapsed =
    bolt.flyElapsed !== undefined && Number.isFinite(bolt.flyElapsed)
      ? Math.max(0, bolt.flyElapsed)
      : Math.max(0, maxLife - life);
  const head = computeNeonLightningBoltHeadProgress(elapsed, flyDuration);
  const postFade = head.arrived ? Math.pow(rawAlpha, 0.62) : Math.min(1, 0.88 + head.t * 0.12);
  const fade = clamp(postFade, 0, 1);
  if (fade <= 0.01) return;
  const startPt = bolt.points[0];
  const endPt = bolt.points[bolt.points.length - 1];
  if (
    !Number.isFinite(startPt.x) ||
    !Number.isFinite(startPt.y) ||
    !Number.isFinite(endPt.x) ||
    !Number.isFinite(endPt.y)
  ) {
    return;
  }
  const safeNow = Number.isFinite(now) ? now : 0;
  const hueBase = (((safeNow * 0.44 + (bolt.hueOffset || 0)) % 360) + 360) % 360;
  const tipHue = (hueBase + 175) % 360;
  const boltColor = bolt.rainbow
    ? `hsl(${hueBase.toFixed(1)}, 100%, 64%)`
    : bolt.color || '#ffe44d';
  const tipColor = bolt.rainbow
    ? `hsl(${tipHue.toFixed(1)}, 100%, 66%)`
    : boltColor;
  const lightColor = bolt.rainbow
    ? `hsl(${((hueBase + 38) % 360).toFixed(1)}, 100%, 84%)`
    : colorWithAlpha(boltColor, 0.95);
  const tipLightColor = bolt.rainbow
    ? `hsl(${((tipHue + 24) % 360).toFixed(1)}, 100%, 84%)`
    : lightColor;
  const timeSec = safeNow * 1e-3;
  const dist = Math.max(12, Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y));
  const boltSeed = Number.isFinite(bolt.seed) && bolt.seed !== 0 ? bolt.seed : 1;
  const baseJumpScale = Number.isFinite(bolt.jumpArcScale) ? bolt.jumpArcScale : 1;
  const widthScale = clamp(Number.isFinite(bolt.widthScale) ? bolt.widthScale : 1, 0.25, 2.5);
  const haloScale = clamp(0.6 + widthScale * 0.34, 0.65, 1.12);
  const geom = buildNeonElectricBoltPath(
    startPt.x,
    startPt.y,
    endPt.x,
    endPt.y,
    timeSec,
    Math.max(24, Math.min(72, dist * 0.24)),
    boltSeed,
    head.arrived ? 1 : 0.85,
  );
  const impactU = head.arrived
    ? clamp((elapsed - flyDuration) / Math.max(0.18, maxLife - flyDuration), 0, 1)
    : 0;
  const arcScale = (head.arrived ? Math.max(0, Math.pow(1 - Math.min(1, impactU * 2.2), 1.8)) : 1) * baseJumpScale;
  const curvedMain = sampleSmoothZigzagPolyline(
    applyNeonJumpArcToPolyline(geom.main, startPt, endPt, boltSeed, arcScale),
    6,
  );
  const activeMain = head.arrived
    ? { points: curvedMain, tip: endPt }
    : sliceNeonPolylineToProgress(curvedMain, Math.max(0.015, head.progress));
  const currentTip = activeMain.tip ?? endPt;
  const jumpTip = currentTip;

  const mainStrokeCol = bolt.rainbow
    ? createNeonRainbowGradient(ctx, startPt.x, startPt.y, currentTip.x, currentTip.y, hueBase, 1, 100, 62, 175)
    : boltColor;
  const mainLightCol = bolt.rainbow
    ? createNeonRainbowGradient(ctx, startPt.x, startPt.y, currentTip.x, currentTip.y, (hueBase + 28) % 360, 1, 100, 82, 175)
    : lightColor;
  const mainWidth = Math.max(2.2, Math.min(4.6, dist * 0.022)) * widthScale;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Primary prismatic rainbow neon bolt
  strokeNeonElectricBolt(
    ctx,
    activeMain.points,
    mainStrokeCol,
    mainLightCol,
    timeSec,
    mainWidth,
    fade,
    bolt.seed || 0,
  );

  // Subtle flowing companion plasma filament hugging the smoothed zigzag trunk
  if (activeMain.points.length >= 4 && fade > 0.14) {
    const filament = buildPlasmaFilament(
      activeMain.points,
      timeSec,
      boltSeed + 5.7,
      Math.max(2.6, Math.min(5.2, dist * 0.022)) * haloScale,
    );
    if (filament.length >= 3) {
      const filCol = bolt.rainbow
        ? `hsl(${((hueBase + 118) % 360).toFixed(1)}, 100%, 66%)`
        : lightColor;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      traceSmoothCurve(ctx, filament);
      ctx.strokeStyle = filCol;
      ctx.globalAlpha = fade * (head.arrived ? 0.54 : 0.4);
      ctx.lineWidth = Math.max(0.75, mainWidth * 0.48);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = fade * (head.arrived ? 0.72 : 0.5);
      ctx.lineWidth = Math.max(0.45, mainWidth * 0.18);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Sleek rainbow side-branches with fine glowing spark tips
  const branchAnchors = [0.34, 0.64];
  for (let bi = 0; bi < geom.branches.length; bi++) {
    const anchorFrac = branchAnchors[bi] ?? 0.5;
    if (head.progress < anchorFrac) continue;
    const bProg = head.arrived ? 1 : clamp((head.progress - anchorFrac) / 0.22, 0.1, 1);
    const curvedBranch = sampleSmoothZigzagPolyline(
      applyNeonJumpArcToPolyline(geom.branches[bi], startPt, endPt, boltSeed, arcScale),
      4,
    );
    if (curvedBranch.length >= 2 && curvedMain.length >= 2) {
      const b0 = curvedBranch[0];
      let bestPt = curvedMain[0];
      let bestDistSq = Infinity;
      for (let mi = 0; mi < curvedMain.length; mi++) {
        const mp = curvedMain[mi];
        const d2 = (mp.x - b0.x) * (mp.x - b0.x) + (mp.y - b0.y) * (mp.y - b0.y);
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestPt = mp;
        }
      }
      curvedBranch[0] = { x: bestPt.x, y: bestPt.y };
    }
    const bSlice =
      bProg >= 0.99
        ? { points: curvedBranch, tip: curvedBranch[curvedBranch.length - 1] }
        : sliceNeonPolylineToProgress(curvedBranch, bProg);
    const branchHue = (hueBase + 62 + bi * 78) % 360;
    const bColor = bolt.rainbow ? `hsl(${branchHue.toFixed(1)}, 100%, 64%)` : boltColor;
    const bLight = bolt.rainbow ? `hsl(${((branchHue + 24) % 360).toFixed(1)}, 100%, 84%)` : lightColor;
    strokeNeonElectricBolt(
      ctx,
      bSlice.points,
      bColor,
      bLight,
      timeSec,
      Math.max(1.15, Math.min(2.3, dist * 0.0115)) * widthScale,
      fade * 0.72 * Math.min(1, bProg * 1.3),
      (bolt.seed || 0) + bi * 2.1,
    );
    if (bSlice.tip && bProg > 0.45) {
      ctx.save();
      ctx.translate(bSlice.tip.x, bSlice.tip.y);
      ctx.globalAlpha = fade * 0.72 * Math.min(1, bProg);
      drawHaloDot(ctx, 4.2 * haloScale, bColor);
      ctx.restore();
    }
  }

  if (!head.arrived) {
    // Trailing rainbow glow orbs hugging the zigzag flight path
    for (let gi = 3; gi >= 1; gi--) {
      const gp = Math.max(0, head.progress - gi * 0.085);
      if (gp <= 0.01) continue;
      const gSlice = sliceNeonPolylineToProgress(curvedMain, gp);
      const gPt = gSlice.tip ?? startPt;
      const gScale = (1 - gi * 0.22) * (0.85 + 0.24 * Math.sin(head.t * Math.PI)) * haloScale;
      const orbCol = bolt.rainbow
        ? `hsl(${((hueBase + (1 - gi * 0.14) * 175) % 360).toFixed(1)}, 100%, 66%)`
        : boltColor;
      ctx.save();
      ctx.globalAlpha = fade * (0.42 - gi * 0.1);
      drawBlurredCircle(ctx, gPt.x, gPt.y, 11.5 * gScale, orbCol, 0.86, 0.18, '#ffffff');
      ctx.restore();
    }
    const prevPt = sliceNeonPolylineToProgress(curvedMain, Math.max(0, head.progress - 0.05)).tip ?? startPt;
    const jumpAngle = Math.atan2(jumpTip.y - prevPt.y, jumpTip.x - prevPt.x);
    const tipScale = (0.84 + 0.34 * Math.sin(head.t * Math.PI)) * haloScale;
    ctx.save();
    ctx.translate(jumpTip.x, jumpTip.y);
    ctx.rotate(jumpAngle);
    ctx.scale(1.24, 0.84);
    ctx.globalAlpha = Math.min(1, head.tipGlow);
    drawBlurredCircle(ctx, 0, 0, 17 * tipScale, tipColor, 0.9, 0.18, '#ffffff');
    drawBlurredCircle(ctx, 0, 0, 8.5 * tipScale, '#ffffff', 0.98, 0.22, '#ffffff');
    ctx.restore();
    ctx.save();
    ctx.translate(jumpTip.x, jumpTip.y);
    ctx.globalAlpha = Math.min(1, head.tipGlow);
    drawBlurredRing(ctx, 0, 0, (7.5 + (1 - head.t) * 4.5) * tipScale, 1.8, 3.2, tipLightColor);
    drawHaloDot(ctx, 10.5 * tipScale, tipColor);
    ctx.rotate(timeSec * 5.8 + boltSeed);
    drawFourPointStar(ctx, 9.5 * tipScale, '#ffffff');
    ctx.restore();
  } else {
    // Dual staggered prismatic surge beads racing from origin to impact
    const dot = computeNeonLightningBoltDotState(impactU);
    if (dot.alpha > 0.04 && curvedMain.length > 2) {
      for (let pi = 0; pi < 2; pi++) {
        const beadProg = clamp(dot.progress - pi * 0.28, 0, 1);
        if (pi === 1 && beadProg <= 0.03) continue;
        const bPt = sliceNeonPolylineToProgress(curvedMain, beadProg).tip;
        if (!bPt) continue;
        const beadCol = bolt.rainbow
          ? `hsl(${((hueBase + beadProg * 175) % 360).toFixed(1)}, 100%, 72%)`
          : '#ffffff';
        const rad = (pi === 0 ? 12 : 8) * dot.radiusScale * haloScale;
        ctx.globalAlpha = dot.alpha * fade * (pi === 0 ? 0.88 : 0.62);
        drawBlurredCircle(ctx, bPt.x, bPt.y, rad, beadCol, 0.94, 0.2, '#ffffff');
      }
    }
    const arcSpark = computeNeonLightningArcSparkState(
      impactU,
      bolt.seed || 0,
      Math.max(4, curvedMain.length - 1),
    );
    if (arcSpark.ringAlpha > 0.04) {
      ctx.globalAlpha = arcSpark.ringAlpha * fade * 0.9;
      drawBlurredRing(ctx, endPt.x, endPt.y, 16 * arcSpark.ringScale * haloScale, 2.0, 4, tipLightColor);
      ctx.globalAlpha = arcSpark.ringAlpha * fade * 0.74;
      drawBlurredRing(ctx, endPt.x, endPt.y, 10 * arcSpark.ringScale * haloScale, 1.3, 2.5, '#ffffff');
    }
    ctx.save();
    ctx.translate(endPt.x, endPt.y);
    ctx.globalAlpha = fade * 0.96;
    drawBlurredCircle(ctx, 0, 0, 13.5 * (1.12 - impactU * 0.34) * haloScale, tipColor, 0.84, 0.2, '#ffffff');
    drawHaloDot(ctx, 10.5 * (0.76 + 0.32 * (1 - impactU)) * haloScale, tipColor);
    ctx.rotate(timeSec * 4.4 + boltSeed);
    drawFourPointStar(ctx, 8.6 * (0.72 + 0.3 * (1 - impactU)) * haloScale, '#ffffff');
    ctx.restore();
  }

  ctx.save();
  ctx.translate(startPt.x, startPt.y);
  ctx.globalAlpha = fade * 0.94;
  drawHaloDot(ctx, 8.5 * (0.78 + 0.24 * (head.arrived ? fade : 1)) * haloScale, boltColor);
  drawHaloDot(ctx, 4.8 * haloScale, '#ffffff');
  ctx.restore();
  ctx.restore();
}

export class NeonLightningBoltSystem {
  bolts: NeonLightningBoltState[] = [];

  spawn(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    options: NeonLightningBoltOptions = {},
  ): NeonLightningBoltState {
    const bolt = createNeonLightningBolt(x1, y1, x2, y2, options);
    this.bolts.push(bolt);
    return bolt;
  }

  update(dtSeconds: number): number {
    const dt = Math.max(0, Number.isFinite(dtSeconds) ? dtSeconds : 0);
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const bolt = this.bolts[i];
      bolt.life -= dt;
      bolt.flyElapsed += dt;
      if (!bolt.impacted && bolt.flyElapsed >= bolt.flyDuration) {
        bolt.impacted = true;
        if (typeof bolt.onImpact === 'function') {
          bolt.onImpact(bolt);
        }
      }
      if (bolt.life <= 0) {
        this.bolts.splice(i, 1);
      }
    }
    return this.bolts.length;
  }

  render(
    ctx: CanvasRenderingContext2D,
    nowMs: number = typeof performance !== 'undefined' ? performance.now() : Date.now(),
  ): void {
    for (let i = 0; i < this.bolts.length; i++) {
      drawNeonLightningBolt(ctx, this.bolts[i], nowMs);
    }
  }

  getActiveCount(): number {
    return this.bolts.length;
  }

  clear(): void {
    this.bolts.length = 0;
  }
}
