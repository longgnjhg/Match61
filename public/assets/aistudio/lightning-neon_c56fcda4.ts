/**
 * Smooth neon lightning bolts for Canvas 2D. No dependencies.
 */

export const LIGHTNING_BOLT_START_SCALE = 0.7;
export const LIGHTNING_BOLT_THICKNESS_SCALE = 0.6;
export const COLOR_BOMB_LIGHTNING_THICKNESS_SCALE = 0.5;

export interface LightningPoint {
  x: number;
  y: number;
}

export interface ElectricBoltGeometry {
  main: LightningPoint[];
  branches: LightningPoint[][];
}

export interface LightningHeadProgress {
  t: number;
  progress: number;
  arrived: boolean;
  tipGlow: number;
}

export interface LightningJumpOffset {
  dx: number;
  dy: number;
  jumpHeight: number;
  peak: number;
}

export interface LightningJumpTip {
  x: number;
  y: number;
  jumpHeight: number;
  peak: number;
}

export interface SlicedPolyline {
  points: LightningPoint[];
  tip: LightningPoint | null;
}

export interface ElectricNeedleSegment {
  p0: LightningPoint;
  p1: LightningPoint;
  p2: LightningPoint;
}

export interface ElectricFlickerState {
  intensity: number;
  widthBoost: number;
  flashAlpha: number;
}

export interface LightningArcSparkState {
  active: boolean;
  nodeIndex: number;
  alpha: number;
  ringScale: number;
  ringAlpha: number;
}

export interface LightningBoltOptions {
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
  onImpact?: (bolt: LightningBoltState) => void;
}

export interface LightningBoltState {
  points: LightningPoint[];
  color: string;
  rainbow: boolean;
  hueOffset: number;
  seed: number;
  flyDuration: number;
  flyElapsed: number;
  jumpArcScale: number;
  widthScale: number;
  impacted: boolean;
  onImpact: ((bolt: LightningBoltState) => void) | null;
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

/**
 * Parse hex (#rgb / #rrggbb), rgb()/rgba(), or hsl()/hsla() into rgba/hsla with scaled alpha.
 */
export function colorWithAlpha(color: string, alpha: number): string {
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
      const grad = octx.createRadialGradient(half, half, 0, half, half, half);
      if (innerHighlight) {
        grad.addColorStop(0, colorWithAlpha(innerHighlight, qAlpha));
        grad.addColorStop(clamp(qCore, 0.08, 0.45), colorWithAlpha(color, qAlpha * 0.72));
      } else {
        grad.addColorStop(0, colorWithAlpha(color, qAlpha));
        grad.addColorStop(clamp(qCore, 0.05, 0.5), colorWithAlpha(color, qAlpha * 0.72));
      }
      grad.addColorStop(0.62, colorWithAlpha(color, qAlpha * 0.24));
      grad.addColorStop(1, colorWithAlpha(color, 0));
      octx.fillStyle = grad;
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
      const g = octx.createRadialGradient(half, half, 0, half, half, half);
      g.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
      g.addColorStop(0.18, colorWithAlpha('#ffffff', 0.96));
      g.addColorStop(0.32, colorWithAlpha(col, 0.88));
      g.addColorStop(0.56, colorWithAlpha(col, 0.38));
      g.addColorStop(0.82, colorWithAlpha(col, 0.1));
      g.addColorStop(1.0, colorWithAlpha(col, 0));
      octx.fillStyle = g;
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
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.18, colorWithAlpha('#ffffff', 0.96));
  g.addColorStop(0.32, colorWithAlpha(col, 0.88));
  g.addColorStop(0.56, colorWithAlpha(col, 0.38));
  g.addColorStop(0.82, colorWithAlpha(col, 0.1));
  g.addColorStop(1.0, colorWithAlpha(col, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function boltNoiseHash(seed: number, step: number): number {
  const n = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453123;
  return (n - Math.floor(n)) * 2 - 1;
}

/**
 * Pick a random starting hue across the full 0–360° rainbow spectrum.
 */
export function pickRandomRainbowHue(): number {
  return Math.random() * 360;
}

/**
 * Create a smooth prismatic rainbow gradient along a segment (used by striped beams / chain links).
 * Falls back cleanly to a saturated HSL string if CanvasGradient is unavailable.
 */
export function createRainbowBoltGradient(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  hueBaseRaw: number,
  alphaRaw = 1,
  saturation = 96,
  lightness = 68,
  hueSpan = 246,
): string | CanvasGradient {
  const hueBase = ((Number.isFinite(hueBaseRaw) ? hueBaseRaw : 0) % 360 + 360) % 360;
  const alpha = clamp(Number.isFinite(alphaRaw) ? alphaRaw : 1, 0, 1);
  const span = Number.isFinite(hueSpan) ? hueSpan : 246;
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
  const positions = [0.0, 0.25, 0.5, 0.75, 1.0];
  for (const pos of positions) {
    const h = ((hueBase + span * pos) % 360 + 360) % 360;
    grad.addColorStop(pos, `hsla(${h.toFixed(1)}, ${saturation}%, ${lightness}%, ${alpha.toFixed(3)})`);
  }
  return grad;
}

/**
 * Generate a Chaikin-smoothed fractal electric plasma bolt + 2 tapered fork branches.
 */
export function buildElectricBoltPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  timeSec: number,
  radiusScale: number,
  seed: number,
  jitterScale = 1,
  forks = true,
): ElectricBoltGeometry {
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
  const segCount = clamp(Math.round(dist / Math.max(24, sScale * 0.52)), 7, 16);
  const maxAmp = clamp(dist * 0.062, 5, sScale * 0.42) * sJitter;
  const phase = sSeed * 2.37 + sTime * 10.5;
  const coarse: LightningPoint[] = [{ x: sfx, y: sfy }];
  for (let i = 1; i < segCount; i++) {
    const t = i / segCount;
    const envelope = Math.sin(t * Math.PI);
    const wave1 = Math.sin(t * Math.PI * 2.5 + phase) * 0.68;
    const wave2 = Math.sin(t * Math.PI * 5.0 - phase * 0.72 + sSeed * 1.3) * 0.24;
    const micro = boltNoiseHash(sSeed * 1.3, i * 2.1 + Math.floor(sTime * 10) * 0.15) * 0.08;
    const perpOffset = (wave1 + wave2 + micro) * maxAmp * envelope;
    coarse.push({
      x: sfx + dx * t + px * perpOffset,
      y: sfy + dy * t + py * perpOffset,
    });
  }
  coarse.push({ x: stx, y: sty });

  const smoothOnce = (pts: LightningPoint[]): LightningPoint[] => {
    const out: LightningPoint[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (i > 0) out.push({ x: a.x * 0.72 + b.x * 0.28, y: a.y * 0.72 + b.y * 0.28 });
      if (i < pts.length - 2) out.push({ x: a.x * 0.28 + b.x * 0.72, y: a.y * 0.28 + b.y * 0.72 });
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  const main = smoothOnce(smoothOnce(coarse));

  const branches: LightningPoint[][] = [];
  if (forks && coarse.length >= 6) {
    const anchors = [
      Math.max(2, Math.floor(coarse.length * 0.34)),
      Math.max(3, Math.floor(coarse.length * 0.64)),
    ];
    for (let bi = 0; bi < anchors.length; bi++) {
      const origin = coarse[anchors[bi]];
      const side = bi === 0 ? 1 : -1;
      const baseAngle = Math.atan2(dy, dx) + side * (0.34 + 0.16 * Math.abs(Math.sin(sSeed + bi * 2.4)));
      const bLen = dist * (0.14 + (bi === 0 ? 0.07 : 0.04));
      const curl = Math.sin(phase * 0.65 + bi * 1.9) * bLen * 0.14;
      branches.push([
        origin,
        {
          x: origin.x + Math.cos(baseAngle) * bLen * 0.38 - Math.sin(baseAngle) * curl * 0.5,
          y: origin.y + Math.sin(baseAngle) * bLen * 0.38 + Math.cos(baseAngle) * curl * 0.5,
        },
        {
          x: origin.x + Math.cos(baseAngle + side * 0.1) * bLen * 0.72 - Math.sin(baseAngle) * curl,
          y: origin.y + Math.sin(baseAngle + side * 0.1) * bLen * 0.72 + Math.cos(baseAngle) * curl,
        },
        {
          x: origin.x + Math.cos(baseAngle + side * 0.18) * bLen,
          y: origin.y + Math.sin(baseAngle + side * 0.18) * bLen,
        },
      ]);
    }
  }
  return { main, branches };
}

export function traceSmoothCurve(ctx: CanvasRenderingContext2D, pts: LightningPoint[]): void {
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

/**
 * Trace crisp angular polyline segments.
 */
export function traceJaggedPolyline(ctx: CanvasRenderingContext2D, pts: LightningPoint[]): void {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
}

/**
 * 3-layer additive neon bolt stroke (wide outer aura, luminous mid tube, razor white core).
 */
export function strokeElectricBolt(
  ctx: CanvasRenderingContext2D,
  pts: LightningPoint[],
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
  const shimmer = 0.9 + 0.1 * Math.sin(sTime * 24 + sPhase * 4.2);
  const w = baseWidth * shimmer;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  traceSmoothCurve(ctx, pts);
  ctx.strokeStyle = color;
  ctx.globalAlpha = clamp(alpha * 0.34, 0, 1);
  ctx.lineWidth = w * 3.1;
  ctx.stroke();
  traceSmoothCurve(ctx, pts);
  ctx.strokeStyle = lightColor;
  ctx.globalAlpha = clamp(alpha * 0.72, 0, 1);
  ctx.lineWidth = w * 1.48;
  ctx.stroke();
  traceSmoothCurve(ctx, pts);
  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = clamp(alpha * 0.96, 0, 1);
  ctx.lineWidth = Math.max(1.2, w * 0.56);
  ctx.stroke();
  ctx.restore();
}

export function computeLightningBoltHeadProgress(elapsedRaw: number, flyDurationRaw = 0.3): LightningHeadProgress {
  const flyDuration = Math.max(0.05, Number.isFinite(flyDurationRaw) ? flyDurationRaw : 0.3);
  const elapsed = Math.max(0, Number.isFinite(elapsedRaw) ? elapsedRaw : 0);
  const t = clamp(elapsed / flyDuration, 0, 1);
  const progress = 1 - Math.pow(1 - t, 1.85);
  return {
    t,
    progress,
    arrived: t >= 1,
    tipGlow: t < 1 ? 0.88 + 0.28 * Math.sin(t * Math.PI) : 0,
  };
}

export function computeLightningJumpOffset(
  progressRaw: number,
  distRaw = 160,
  seed = 1,
  arcScaleRaw = 1,
): LightningJumpOffset {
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

export function computeLightningJumpTip(
  startPt: LightningPoint,
  endPt: LightningPoint,
  progressRaw: number,
  seed = 1,
  arcScaleRaw = 1,
): LightningJumpTip {
  const p = clamp(Number.isFinite(progressRaw) ? progressRaw : 0, 0, 1);
  const dist = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y);
  const off = computeLightningJumpOffset(p, dist, seed, arcScaleRaw);
  return {
    x: startPt.x + (endPt.x - startPt.x) * p + off.dx,
    y: startPt.y + (endPt.y - startPt.y) * p + off.dy,
    jumpHeight: off.jumpHeight,
    peak: off.peak,
  };
}

export function applyJumpArcToPolyline(
  pts: LightningPoint[],
  startPt: LightningPoint,
  endPt: LightningPoint,
  seed = 1,
  arcScaleRaw = 1,
): LightningPoint[] {
  if (!pts || pts.length === 0) return [];
  const arcScale = clamp(Number.isFinite(arcScaleRaw) ? arcScaleRaw : 1, 0, 2);
  if (arcScale <= 0.001) return pts;
  const vx = endPt.x - startPt.x;
  const vy = endPt.y - startPt.y;
  const lenSq = Math.max(1, vx * vx + vy * vy);
  const dist = Math.sqrt(lenSq);
  return pts.map((pt) => {
    const p = clamp(((pt.x - startPt.x) * vx + (pt.y - startPt.y) * vy) / lenSq, 0, 1);
    const off = computeLightningJumpOffset(p, dist, seed, arcScale);
    return { x: pt.x + off.dx, y: pt.y + off.dy };
  });
}

export function slicePolylineToProgress(pts: LightningPoint[], progressRaw: number): SlicedPolyline {
  if (!pts || pts.length === 0) return { points: [], tip: null };
  if (pts.length === 1) return { points: [pts[0]], tip: pts[0] };
  const progress = clamp(Number.isFinite(progressRaw) ? progressRaw : 1, 0, 1);
  if (progress >= 0.999) {
    return { points: pts, tip: pts[pts.length - 1] };
  }
  const exact = progress * (pts.length - 1);
  const idx = Math.min(pts.length - 2, Math.floor(exact));
  const frac = exact - idx;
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

function computeLightningBoltDotState(uRaw: number) {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  return {
    progress: clamp(u * 1.18, 0, 1),
    alpha: u < 0.12 ? u / 0.12 : Math.max(0, 1 - Math.pow((u - 0.12) / 0.88, 1.3)),
    radiusScale: 0.75 + Math.sin(u * Math.PI) * 0.55,
  };
}

export function computeLightningArcSparkState(
  uRaw: number,
  targetIndexRaw: number,
  segCountRaw: number,
): LightningArcSparkState {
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

/**
 * Companion plasma filament helper (preserved for royalEffects.ts Striped beams).
 */
export function buildTightCoronaArc(
  mainPts: LightningPoint[],
  timeSec: number,
  seed: number,
  maxOffsetRaw = 7,
): LightningPoint[] {
  if (!mainPts || mainPts.length < 2) return [];
  const sTime = Number.isFinite(timeSec) ? timeSec : 0;
  const sSeed = Number.isFinite(seed) ? seed : 1;
  const maxOffset = clamp(Number.isFinite(maxOffsetRaw) ? maxOffsetRaw : 7, 1, 18);
  const out: LightningPoint[] = [{ x: mainPts[0].x, y: mainPts[0].y }];
  const lastIdx = mainPts.length - 1;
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
    const envelope = Math.sin(frac * Math.PI);
    const wave = Math.sin(frac * Math.PI * 3.4 + sTime * 7.2 + sSeed * 2.1);
    const secondaryWave = Math.cos(frac * Math.PI * 6.2 - sTime * 9.6 + sSeed * 1.3) * 0.25;
    const offset = clamp((wave * 0.78 + secondaryWave) * maxOffset * envelope, -maxOffset, maxOffset);
    out.push({
      x: curr.x + px * offset,
      y: curr.y + py * offset,
    });
  }
  out.push({ x: mainPts[lastIdx].x, y: mainPts[lastIdx].y });
  return out;
}

/**
 * Generates a crisp secondary electric snap filament hugging the main trunk (preserved for compatibility).
 */
export function computeCrispElectricArc(
  mainPts: LightningPoint[],
  timeSecRaw: number,
  seedRaw: number,
  maxOffsetRaw = 8,
): LightningPoint[] {
  if (!mainPts || mainPts.length < 2) return [];
  const sTime = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;
  const sSeed = Number.isFinite(seedRaw) ? seedRaw : 1;
  const maxOffset = clamp(Number.isFinite(maxOffsetRaw) ? maxOffsetRaw : 8, 1.5, 22);
  const bucket = Math.floor(sTime * 18);
  const lastIdx = mainPts.length - 1;
  const out: LightningPoint[] = [{ x: mainPts[0].x, y: mainPts[0].y }];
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
    const envelope = Math.pow(Math.sin(frac * Math.PI), 0.72);
    const snap = boltNoiseHash(sSeed * 3.17 + bucket * 0.43, i * 7.13);
    const zigzagSign = i % 2 === 0 ? 1 : -1;
    const mag = (0.45 + 0.55 * Math.abs(snap)) * maxOffset * envelope;
    const offset = clamp((snap >= 0 ? mag : -mag) * 0.65 + zigzagSign * mag * 0.35, -maxOffset, maxOffset);
    out.push({
      x: curr.x + px * offset,
      y: curr.y + py * offset,
    });
  }
  out.push({ x: mainPts[lastIdx].x, y: mainPts[lastIdx].y });
  return out;
}

/**
 * Compute short delicate 3-point curved electric discharge wisps radiating from a point (preserved for royalEffects.ts).
 */
export function computeElectricDischargeNeedles(
  originX: number,
  originY: number,
  radiusRaw: number,
  countRaw = 6,
  timeSec = 0,
  seed = 1,
): ElectricNeedleSegment[] {
  const ox = Number.isFinite(originX) ? originX : 0;
  const oy = Number.isFinite(originY) ? originY : 0;
  const radius = clamp(Number.isFinite(radiusRaw) ? radiusRaw : 24, 4, 140);
  const count = Math.max(1, Math.min(12, Math.trunc(Number.isFinite(countRaw) ? countRaw : 6)));
  const sTime = Number.isFinite(timeSec) ? timeSec : 0;
  const sSeed = Number.isFinite(seed) ? seed : 1;
  const frameBucket = Math.floor(sTime * 10);
  const needles: ElectricNeedleSegment[] = [];
  for (let i = 0; i < count; i++) {
    const jitterAng = boltNoiseHash(sSeed + frameBucket * 0.13, i * 5.3) * 0.24;
    const ang = (Math.PI * 2 * i) / count + sSeed * 0.7 + jitterAng;
    const rOuter = radius * (0.72 + 0.34 * Math.abs(boltNoiseHash(sSeed * 2.1, i * 3.1 + frameBucket * 0.17)));
    const rInner = rOuter * 0.2;
    const rMid = rOuter * 0.56;
    const kink = boltNoiseHash(sSeed * 1.7 + i * 2.9, frameBucket * 0.29) * rOuter * 0.22;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    needles.push({
      p0: { x: ox + ca * rInner, y: oy + sa * rInner },
      p1: { x: ox + ca * rMid - sa * kink, y: oy + sa * rMid + ca * kink },
      p2: { x: ox + ca * rOuter, y: oy + sa * rOuter },
    });
  }
  return needles;
}

/**
 * Computes luminous plasma shimmer state (preserved for compatibility).
 */
export function computeElectricFlickerIntensity(
  uRaw: number,
  timeSecRaw = 0,
  seedRaw = 1,
): ElectricFlickerState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  const sTime = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;
  const sSeed = Number.isFinite(seedRaw) ? seedRaw : 1;
  const initialFlash = u < 0.14 ? Math.sin((1 - u / 0.14) * Math.PI * 0.5) : 0;
  const restrikeDist = Math.abs(u - 0.36);
  const restrikePulse = restrikeDist < 0.1 ? Math.cos((restrikeDist / 0.1) * Math.PI * 0.5) : 0;
  const crackle = 0.9 + 0.1 * Math.sin(sTime * 20 + sSeed * 3.1);
  return {
    intensity: clamp(crackle + initialFlash * 0.26 + restrikePulse * 0.16, 0.55, 1.38),
    widthBoost: clamp(1 + initialFlash * 0.24 + restrikePulse * 0.14, 0.85, 1.35),
    flashAlpha: clamp(initialFlash * 0.72 + restrikePulse * 0.34, 0, 1),
  };
}

/**
 * Computes delicate curved 3-point plasma micro-wisps peeling softly off interior vertices along a tendril.
 */
export function computeTrunkArcSparks(
  mainPts: LightningPoint[],
  timeSecRaw = 0,
  seedRaw = 1,
  reachRaw = 16,
  countRaw = 3,
): ElectricNeedleSegment[] {
  if (!mainPts || mainPts.length < 4) return [];
  const sTime = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;
  const sSeed = Number.isFinite(seedRaw) ? seedRaw : 1;
  const reach = clamp(Number.isFinite(reachRaw) ? reachRaw : 16, 5, 48);
  const count = Math.max(1, Math.min(6, Math.trunc(Number.isFinite(countRaw) ? countRaw : 3)));
  const bucket = Math.floor(sTime * 9);
  const sparks: ElectricNeedleSegment[] = [];
  const usable = mainPts.length - 2;
  for (let i = 0; i < count; i++) {
    const frac = (i + 0.55) / (count + 0.1);
    const idx = clamp(1 + Math.floor(frac * usable), 1, mainPts.length - 2);
    const prev = mainPts[idx - 1];
    const curr = mainPts[idx];
    const next = mainPts[idx + 1];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.max(0.001, Math.hypot(tx, ty));
    const baseAngle = Math.atan2(ty / tLen, tx / tLen);
    const side = boltNoiseHash(sSeed * 1.9 + bucket * 0.17, i * 4.7) >= 0 ? 1 : -1;
    const outAngle = baseAngle + side * (0.58 + 0.28 * Math.abs(boltNoiseHash(sSeed * 2.3, i * 6.1 + bucket * 0.13)));
    const len = reach * (0.64 + 0.4 * Math.abs(boltNoiseHash(sSeed * 3.3, i * 2.9 + bucket * 0.21)));
    const curveAngle = outAngle + side * (0.28 + 0.18 * boltNoiseHash(sSeed * 1.5 + i * 3.7, bucket * 0.19));
    const p1 = {
      x: curr.x + Math.cos(outAngle) * len * 0.52,
      y: curr.y + Math.sin(outAngle) * len * 0.52,
    };
    const p2 = {
      x: p1.x + Math.cos(curveAngle) * len * 0.52,
      y: p1.y + Math.sin(curveAngle) * len * 0.52,
    };
    sparks.push({ p0: { x: curr.x, y: curr.y }, p1, p2 });
  }
  return sparks;
}

/**
 * Create a single lightning bolt state object ready for update + drawLightningBolt().
 */
export function createLightningBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options: LightningBoltOptions = {},
): LightningBoltState {
  const flyDuration = Math.max(0.05, Number.isFinite(options.flyDuration) ? options.flyDuration! : 0.3);
  const requestedDuration = Number.isFinite(options.duration) ? options.duration! : 0.88;
  const totalDuration = Math.max(requestedDuration, flyDuration + 0.36);
  const maxLife = Number.isFinite(options.maxLife) ? Math.max(0.05, options.maxLife!) : totalDuration;
  const life = Number.isFinite(options.life) ? Math.max(0, options.life!) : maxLife;
  const flyElapsed = Number.isFinite(options.flyElapsed) ? Math.max(0, options.flyElapsed!) : 0;
  const jumpArcScale = clamp(Number.isFinite(options.jumpArcScale) ? options.jumpArcScale! : 1, 0, 2);
  const widthScale = clamp(Number.isFinite(options.widthScale) ? options.widthScale! : 1, 0.4, 2.5);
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

/**
 * Render one jumping branched neon lightning bolt onto any Canvas 2D context.
 */
export function drawLightningBolt(ctx: CanvasRenderingContext2D, bolt: LightningBoltState, now = 0): void {
  if (!ctx || !bolt || !bolt.points || bolt.points.length < 2) return;
  const maxLife = Math.max(0.001, Number.isFinite(bolt.maxLife) ? bolt.maxLife : 0.6);
  const life = Math.max(0, Number.isFinite(bolt.life) ? bolt.life : 0);
  const rawAlpha = Math.max(0, life / maxLife);
  const flyDuration =
    bolt.flyDuration !== undefined ? Math.max(0.05, Number.isFinite(bolt.flyDuration) ? bolt.flyDuration : 0.3) : 0.3;
  const elapsed =
    bolt.flyElapsed !== undefined && Number.isFinite(bolt.flyElapsed)
      ? Math.max(0, bolt.flyElapsed)
      : Math.max(0, maxLife - life);
  const head = computeLightningBoltHeadProgress(elapsed, flyDuration);
  const postFade = head.arrived
    ? Math.pow(rawAlpha, 0.62)
    : Math.min(1, 0.86 + head.t * 0.14);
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
  const boltColor = bolt.rainbow
    ? `hsl(${(((safeNow * 0.45 + (bolt.hueOffset || 0)) % 360) + 360) % 360}, 100%, 66%)`
    : bolt.color || '#ffe44d';
  const lightColor = bolt.rainbow
    ? `hsl(${(((safeNow * 0.45 + (bolt.hueOffset || 0) + 25) % 360) + 360) % 360}, 100%, 82%)`
    : colorWithAlpha(boltColor, 0.95);
  const timeSec = safeNow * 0.001;
  const dist = Math.max(12, Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y));
  const boltSeed = Number.isFinite(bolt.seed) && bolt.seed !== 0 ? bolt.seed : 1;
  const baseJumpScale = Number.isFinite(bolt.jumpArcScale) ? bolt.jumpArcScale : 1;
  const widthScale = Number.isFinite(bolt.widthScale) ? bolt.widthScale : 1;

  const geom = buildElectricBoltPath(
    startPt.x,
    startPt.y,
    endPt.x,
    endPt.y,
    timeSec,
    Math.max(24, Math.min(72, dist * 0.24)),
    boltSeed,
    head.arrived ? 1.0 : 0.85,
  );
  const impactU = head.arrived
    ? clamp((elapsed - flyDuration) / Math.max(0.18, maxLife - flyDuration), 0, 1)
    : 0;
  const arcScale = (head.arrived ? Math.max(0, Math.pow(1 - Math.min(1, impactU * 2.2), 1.8)) : 1) * baseJumpScale;
  const curvedMain = applyJumpArcToPolyline(geom.main, startPt, endPt, boltSeed, arcScale);
  const activeMain = head.arrived
    ? { points: curvedMain, tip: endPt }
    : slicePolylineToProgress(curvedMain, Math.max(0.02, head.progress));
  const jumpTip = head.arrived
    ? endPt
    : computeLightningJumpTip(startPt, endPt, head.progress, boltSeed, baseJumpScale);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  strokeElectricBolt(
    ctx,
    activeMain.points,
    boltColor,
    lightColor,
    timeSec,
    Math.max(2.8, Math.min(5.6, dist * 0.027)) * widthScale,
    fade,
    bolt.seed || 0,
  );

  const branchAnchors = [0.34, 0.64];
  for (let bi = 0; bi < geom.branches.length; bi++) {
    const anchorFrac = branchAnchors[bi] ?? 0.5;
    if (head.progress < anchorFrac) continue;
    const bProg = head.arrived ? 1 : clamp((head.progress - anchorFrac) / 0.22, 0.1, 1);
    const curvedBranch = applyJumpArcToPolyline(geom.branches[bi], startPt, endPt, boltSeed, arcScale);
    const bSlice = bProg >= 0.99 ? { points: curvedBranch } : slicePolylineToProgress(curvedBranch, bProg);
    strokeElectricBolt(
      ctx,
      bSlice.points,
      boltColor,
      lightColor,
      timeSec,
      Math.max(1.5, Math.min(3.2, dist * 0.016)) * widthScale,
      fade * 0.74 * Math.min(1, bProg * 1.3),
      (bolt.seed || 0) + bi * 2.1,
    );
  }

  if (!head.arrived) {
    for (let gi = 3; gi >= 1; gi--) {
      const gp = Math.max(0, head.progress - gi * 0.09);
      if (gp <= 0.01) continue;
      const gPt = computeLightningJumpTip(startPt, endPt, gp, boltSeed, baseJumpScale);
      const gScale = (1 - gi * 0.22) * (0.85 + 0.3 * Math.sin(head.t * Math.PI));
      ctx.save();
      ctx.globalAlpha = fade * (0.48 - gi * 0.11);
      drawBlurredCircle(ctx, gPt.x, gPt.y, 13 * gScale, boltColor, 0.88, 0.18, '#ffffff');
      ctx.restore();
    }
    const prevPt = computeLightningJumpTip(startPt, endPt, Math.max(0, head.progress - 0.04), boltSeed, baseJumpScale);
    const jumpAngle = Math.atan2(jumpTip.y - prevPt.y, jumpTip.x - prevPt.x);
    const tipScale = 0.9 + 0.42 * Math.sin(head.t * Math.PI);
    ctx.save();
    ctx.translate(jumpTip.x, jumpTip.y);
    ctx.rotate(jumpAngle);
    ctx.scale(1.28, 0.88);
    ctx.globalAlpha = Math.min(1, head.tipGlow);
    drawBlurredCircle(ctx, 0, 0, 22 * tipScale, boltColor, 0.94, 0.18, '#ffffff');
    drawBlurredCircle(ctx, 0, 0, 11 * tipScale, '#ffffff', 0.99, 0.22, '#ffffff');
    ctx.restore();

    ctx.save();
    ctx.translate(jumpTip.x, jumpTip.y);
    ctx.globalAlpha = Math.min(1, head.tipGlow);
    drawBlurredRing(ctx, 0, 0, (10 + (1 - head.t) * 6) * tipScale, 2.2, 4, lightColor);
    drawHaloDot(ctx, 14 * tipScale, boltColor);
    drawHaloDot(ctx, 8 * tipScale, '#ffffff');
    ctx.restore();
  } else {
    const dot = computeLightningBoltDotState(impactU);
    if (dot.alpha > 0.04 && curvedMain.length > 2) {
      const exactIdx = dot.progress * (curvedMain.length - 1);
      const idx0 = Math.min(curvedMain.length - 2, Math.floor(exactIdx));
      const frac = exactIdx - idx0;
      const p0 = curvedMain[idx0];
      const p1 = curvedMain[idx0 + 1];
      const dx = p0.x + (p1.x - p0.x) * frac;
      const dy = p0.y + (p1.y - p0.y) * frac;
      ctx.globalAlpha = dot.alpha * fade * 0.92;
      drawBlurredCircle(ctx, dx, dy, 16 * dot.radiusScale, '#ffffff', 0.95, 0.2, '#ffffff');
    }

    const arcSpark = computeLightningArcSparkState(impactU, bolt.seed || 0, Math.max(4, curvedMain.length - 1));
    if (arcSpark.ringAlpha > 0.04) {
      ctx.globalAlpha = arcSpark.ringAlpha * fade * 0.92;
      drawBlurredRing(ctx, endPt.x, endPt.y, 18 * arcSpark.ringScale, 2.6, 5, lightColor);
      ctx.globalAlpha = arcSpark.ringAlpha * fade * 0.72;
      drawBlurredRing(ctx, endPt.x, endPt.y, 12 * arcSpark.ringScale, 1.5, 3, '#ffffff');
    }

    ctx.save();
    ctx.translate(endPt.x, endPt.y);
    ctx.globalAlpha = fade * 0.98;
    drawBlurredCircle(ctx, 0, 0, 16 * (1.15 - impactU * 0.35), boltColor, 0.86, 0.2, '#ffffff');
    drawHaloDot(ctx, 13 * (0.78 + 0.34 * (1 - impactU)), boltColor);
    drawHaloDot(ctx, 7.5 * (0.75 + 0.25 * (1 - impactU)), '#ffffff');
    ctx.restore();
  }

  ctx.save();
  ctx.translate(startPt.x, startPt.y);
  ctx.globalAlpha = fade * 0.95;
  drawHaloDot(ctx, 11 * (0.78 + 0.28 * (head.arrived ? fade : 1)), boltColor);
  drawHaloDot(ctx, 6, '#ffffff');
  ctx.restore();
  ctx.restore();
}

/**
 * Drop-in manager for spawning, updating, and rendering multiple jumping lightning bolts.
 */
export class LightningBoltSystem {
  bolts: LightningBoltState[];

  constructor() {
    this.bolts = [];
  }

  spawn(x1: number, y1: number, x2: number, y2: number, options: LightningBoltOptions = {}): LightningBoltState {
    const bolt = createLightningBolt(x1, y1, x2, y2, options);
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
      drawLightningBolt(ctx, this.bolts[i], nowMs);
    }
  }

  getActiveCount(): number {
    return this.bolts.length;
  }

  clear(): void {
    this.bolts.length = 0;
  }
}
