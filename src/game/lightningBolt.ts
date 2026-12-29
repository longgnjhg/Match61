/**
 * Jagged Multi-Layer Neon Lightning Bolt VFX Engine — ported from the
 * user-supplied `lightning-bolt3.js` (`lightning-bolt3_abcc0d6a.js`).
 *
 * Features derived HSL palettes (`deriveBoltPalette`), jagged midpoint-noise
 * fractal trunks (`jaggedNoise`) with 2–3 kinked tapered forks & secondary twigs,
 * 6-layer atmospheric neon strokes (`5x / 3.6x / 2.4x / 1.6x / 0.95x / 0.5x`),
 * multi-phase return-stroke surge & dissolution (`computeLightningAnimationState`),
 * secondary echo arc, live trunk arc sparks, crackling forward leader tendrils,
 * dual racing energy dots, dual impact shockwave rings, scatter embers, electric
 * 4-point star bursts, and dynamic anchor syncing (`syncLightningBoltAnchors`).
 */

export const LIGHTNING_BOLT_START_SCALE = 0.7;
export const LIGHTNING_BOLT_THICKNESS_SCALE = 0.6;
export const COLOR_BOMB_LIGHTNING_THICKNESS_SCALE = 1.0;

/** Size of every bolt on the board, its glow and its bends, next to the full-size design. */
export const BOARD_BOLT_SIZE = 0.55;

/** Rainbow bolts step through this many hues so glow sprites stay cacheable. */
export const RAINBOW_STEPS = 30;

export const LIGHTNING_SHAKE_SCALE = 1.6;

export const NEEDLE_COLORS = ['#f43f5e', '#fb923c', '#facc15', '#22c55e', '#38bdf8', '#a855f7'] as const;

export interface LightningPoint {
  x: number;
  y: number;
}

export interface BoltPalette {
  outer: string;
  mid: string;
  light: string;
  hot: string;
  needles: ReadonlyArray<string>;
}

export interface ElectricBoltGeometry {
  main: LightningPoint[];
  branches: LightningPoint[][];
  forkAt: number[];
}

export interface ElectricNeedleSegment {
  p0: LightningPoint;
  p1: LightningPoint;
  p2: LightningPoint;
}

export interface BoltEmber {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

export interface LightningHeadProgress {
  t: number;
  progress: number;
  arrived: boolean;
  tipGlow: number;
}

export interface LightningAnimationState {
  left: number;
  fade: number;
  arrived: boolean;
  flightT: number;
  flightProgress: number;
  tipGlow: number;
  sinceContact: number;
  postU: number;
  returnStroke: number;
  muzzleFlash: number;
  dissolutionScale: number;
  trunkWidthMult: number;
  branchFade: number;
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

export interface LightningBoltDotState {
  progress: number;
  alpha: number;
  radiusScale: number;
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
  widthScale?: number;
  delay?: number;
  swell?: boolean;
  index?: number;
  needles?: number;
  shakeScale?: number;
  density?: number;
  getStart?: (() => LightningPoint | null) | null;
  getEnd?: (() => LightningPoint | null) | null;
  onImpact?: ((bolt: LightningBoltState) => void) | null;
}

export interface LightningStrikeOptions {
  tileSize?: number;
  flight?: number;
  hold?: number;
  hue?: number;
  seed?: number;
  onHit?: (target: LightningPoint, index: number) => void;
}

export interface LightningBoltSystemOptions {
  still?: boolean;
}

export interface LightningBoltState {
  points: LightningPoint[];
  color: string;
  rainbow: boolean;
  hueOffset: number;
  seed: number;
  flyDuration: number;
  flyElapsed: number;
  widthScale: number;
  impacted: boolean;
  delay: number;
  swell: boolean;
  index: number;
  needles: number;
  shakeScale: number;
  density?: number;
  getStart: (() => LightningPoint | null) | null;
  getEnd: (() => LightningPoint | null) | null;
  onImpact: ((bolt: LightningBoltState) => void) | null;
  life: number;
  maxLife: number;
}

const BLUR_CIRCLE_CACHE = new Map<string, HTMLCanvasElement>();
const GLOW_SPRITE_CACHE = new Map<string, HTMLCanvasElement>();
const FORK_AT = [0.26, 0.5, 0.72] as const;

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

function parseRgb(color: string): [number, number, number] | null {
  const c = (color || '').trim();
  if (c.startsWith('#')) {
    const hex = c.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length >= 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  const m = c.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

function rgbToHsl(rRaw: number, gRaw: number, bRaw: number): [number, number, number] {
  const r = clamp(rRaw / 255, 0, 1);
  const g = clamp(gRaw / 255, 0, 1);
  const b = clamp(bRaw / 255, 0, 1);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

export function deriveBoltPalette(
  bolt: Pick<LightningBoltState, 'rainbow' | 'color' | 'hueOffset'>,
  clockMs: number,
): BoltPalette {
  const hueStep = 360 / RAINBOW_STEPS;
  if (bolt.rainbow) {
    const rawHue = Math.round(((Number.isFinite(clockMs) ? clockMs : 0) * 0.45 + (bolt.hueOffset || 0)) / hueStep) * hueStep;
    const hue = ((rawHue % 360) + 360) % 360;
    return {
      outer: `hsl(${(hue + 340) % 360}, 100%, 54%)`,
      mid: `hsl(${hue}, 100%, 66%)`,
      light: `hsl(${(hue + 22) % 360}, 100%, 82%)`,
      hot: `hsl(${(hue + 36) % 360}, 100%, 93%)`,
      needles: NEEDLE_COLORS,
    };
  }
  const base = bolt.color || '#00f5ff';
  const rgb = parseRgb(base);
  if (!rgb) {
    return {
      outer: base,
      mid: base,
      light: colorWithAlpha(base, 0.95),
      hot: '#ffffff',
      needles: [base, '#ffffff'],
    };
  }
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  const outerH = (((h - 14) % 360) + 360) % 360;
  const lightH = (h + 10) % 360;
  const outerS = clamp(s + 10, 65, 100);
  const outerL = clamp(l - 12, 38, 60);
  const lightL = clamp(l + 18, 72, 90);
  const hotL = clamp(l + 30, 88, 97);
  const outer = `hsl(${outerH.toFixed(0)}, ${outerS.toFixed(0)}%, ${outerL.toFixed(0)}%)`;
  const mid = base;
  const light = `hsl(${lightH.toFixed(0)}, ${clamp(s, 60, 100).toFixed(0)}%, ${lightL.toFixed(0)}%)`;
  const hot = `hsl(${lightH.toFixed(0)}, ${clamp(s * 0.75, 40, 100).toFixed(0)}%, ${hotL.toFixed(0)}%)`;
  return {
    outer,
    mid,
    light,
    hot,
    needles: [outer, mid, light, '#ffffff'],
  };
}

function drawLightningBlurredCircle(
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

function drawGlowSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  kind: 'halo' | 'ring',
  color: string,
): void {
  if (!Number.isFinite(radius) || radius <= 0.4) return;
  const stops: ReadonlyArray<readonly [number, string]> =
    kind === 'halo'
      ? [
          [0, '#ffffff'],
          [0.18, colorWithAlpha('#ffffff', 0.96)],
          [0.32, colorWithAlpha(color, 0.88)],
          [0.56, colorWithAlpha(color, 0.38)],
          [0.82, colorWithAlpha(color, 0.1)],
          [1, colorWithAlpha(color, 0)],
        ]
      : [
          [0.3, colorWithAlpha(color, 0)],
          [0.52, colorWithAlpha(color, 0.26)],
          [0.65, color],
          [0.78, colorWithAlpha(color, 0.26)],
          [1, colorWithAlpha(color, 0)],
        ];
  const paint = (c: CanvasRenderingContext2D, cx: number, cy: number, r: number): void => {
    const glow = c.createRadialGradient(cx, cy, 0, cx, cy, r);
    for (const [at, tone] of stops) glow.addColorStop(at, tone);
    c.fillStyle = glow;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
  };
  const key = `${kind}|${color}`;
  let sprite = GLOW_SPRITE_CACHE.get(key);
  if (!sprite) {
    const off = createOffscreen(64, 64);
    const octx = off?.getContext('2d');
    if (!off || !octx) {
      paint(ctx, x, y, radius);
      return;
    }
    paint(octx, 32, 32, 32);
    if (GLOW_SPRITE_CACHE.size > 96) GLOW_SPRITE_CACHE.clear();
    GLOW_SPRITE_CACHE.set(key, off);
    sprite = off;
  }
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
}

export function boltNoiseHash(seed: number, step: number): number {
  const n = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453123;
  return (n - Math.floor(n)) * 2 - 1;
}

export function pickRandomRainbowHue(): number {
  return Math.random() * 360;
}

function jaggedNoise(seed: number, cells: number, t: number): number {
  const at = clamp(t, 0, 1) * cells;
  const i = Math.min(cells - 1, Math.floor(at));
  const a = i === 0 ? 0 : boltNoiseHash(seed, i);
  const b = i === cells - 1 ? 0 : boltNoiseHash(seed, i + 1);
  return a + (b - a) * (at - i);
}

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
  const px = -dy / dist;
  const py = dx / dist;
  const segCount = clamp(Math.round(dist / 19), 6, 32);
  const maxAmp = clamp(dist * 0.1, 5, sScale * 0.5) * sJitter;
  const freqScale = clamp(sJitter, 0.3, 3);
  const drift = sTime * 5 * freqScale + sSeed;
  const driftStep = Math.floor(drift);
  const driftMix = drift - driftStep;
  const shapeA = sSeed * 1.31 + driftStep * 0.617;
  const shapeB = sSeed * 1.31 + (driftStep + 1) * 0.617;
  const strikeSeed = sSeed * 2.17 + Math.floor(sTime * 9 * freqScale) * 0.379;
  const bigCells = clamp(Math.round(dist / 90), 3, 6);
  const midCells = bigCells * 2 + 1;
  const main: LightningPoint[] = [{ x: sfx, y: sfy }];
  for (let i = 1; i < segCount; i++) {
    const t = (i + boltNoiseHash(sSeed * 0.77, i) * 0.28) / segCount;
    const big = jaggedNoise(shapeA, bigCells, t) * (1 - driftMix) + jaggedNoise(shapeB, bigCells, t) * driftMix;
    const mid = jaggedNoise(strikeSeed, midCells, t);
    const fine = boltNoiseHash(strikeSeed + 5.3, i) * Math.min(1, t * 5, (1 - t) * 5);
    const offset = (big * 0.6 + mid * 0.25 + fine * 0.15) * maxAmp;
    main.push({ x: sfx + dx * t + px * offset, y: sfy + dy * t + py * offset });
  }
  main.push({ x: stx, y: sty });
  const branches: LightningPoint[][] = [];
  const forkAt: number[] = [];
  if (forks) {
    const heading = Math.atan2(dy, dx);
    const firstSide = boltNoiseHash(sSeed, 41.3) >= 0 ? 1 : -1;
    const count = dist > 160 ? 3 : 2;
    for (let bi = 0; bi < count; bi++) {
      const node = clamp(Math.round(FORK_AT[bi] * segCount), 1, segCount - 1);
      const side = bi % 2 === 0 ? firstSide : -firstSide;
      const length = dist * (0.17 + 0.05 * boltNoiseHash(sSeed * 1.9, bi + 11));
      const steps = dist > 160 ? 5 : 3;
      let angle = heading + side * (0.62 + 0.14 * boltNoiseHash(sSeed * 2.3, bi + 5));
      let { x, y } = main[node];
      const fork: LightningPoint[] = [{ x, y }];
      for (let k = 0; k < steps; k++) {
        const kink = boltNoiseHash(strikeSeed + bi * 3.7, k + 17) * 0.24 * freqScale;
        x += (Math.cos(angle + kink) * length) / steps;
        y += (Math.sin(angle + kink) * length) / steps;
        fork.push({ x, y });
        angle -= side * 0.09;
      }
      branches.push(fork);
      forkAt.push(node / segCount);
    }
  }
  return { main, branches, forkAt };
}

function tracePolyline(ctx: CanvasRenderingContext2D, pts: LightningPoint[]): void {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
}

/**
 * 6-layer atmospheric neon bolt stroke (or 4 layers when `simple || baseWidth < 1.6`).
 */
export function strokeElectricBolt(
  ctx: CanvasRenderingContext2D,
  pts: LightningPoint[],
  color: string | CanvasGradient,
  baseWidth: number,
  alpha: number,
): void;
export function strokeElectricBolt(
  ctx: CanvasRenderingContext2D,
  pts: LightningPoint[],
  color: string | CanvasGradient,
  lightColor: string | CanvasGradient,
  timeSec: number,
  baseWidth: number,
  alpha: number,
  boltPhase?: number,
  shakeScale?: number,
  outerColor?: string | CanvasGradient,
  hotColor?: string | CanvasGradient,
  simple?: boolean,
): void;
export function strokeElectricBolt(
  ctx: CanvasRenderingContext2D,
  pts: LightningPoint[],
  color: string | CanvasGradient,
  lightColorOrBaseWidth: string | CanvasGradient | number,
  timeSecOrAlpha: number,
  baseWidthArg?: number,
  alphaArg?: number,
  boltPhase = 0,
  shakeScale = LIGHTNING_SHAKE_SCALE,
  outerColor?: string | CanvasGradient,
  hotColor: string | CanvasGradient = '#ffffff',
  simple = false,
): void {
  let lightColor: string | CanvasGradient;
  let timeSec: number;
  let baseWidth: number;
  let alpha: number;
  let phase: number;

  if (typeof lightColorOrBaseWidth === 'number') {
    lightColor = typeof color === 'string' ? colorWithAlpha(color, 0.95) : color;
    timeSec = 0;
    baseWidth = lightColorOrBaseWidth;
    alpha = timeSecOrAlpha;
    phase = 0;
  } else {
    lightColor = lightColorOrBaseWidth;
    timeSec = timeSecOrAlpha;
    baseWidth = baseWidthArg ?? 3;
    alpha = alphaArg ?? 1;
    phase = boltPhase;
  }

  if (!pts || pts.length < 2 || alpha <= 0.01) return;
  const freqScale = clamp(Number.isFinite(shakeScale) ? shakeScale : 1, 0.3, 3);
  const shimmerDepth = clamp(0.1 * freqScale, 0.03, 0.2);
  const shimmer = 1 - shimmerDepth + shimmerDepth * Math.sin((Number.isFinite(timeSec) ? timeSec : 0) * 24 * freqScale + (Number.isFinite(phase) ? phase : 0) * 4.2);
  const w = baseWidth * shimmer;
  const layers: ReadonlyArray<readonly [string | CanvasGradient, number, number]> = [
    [outerColor ?? color, 0.07, w * 5],
    [outerColor ?? color, 0.13, w * 3.6],
    [color, 0.24, w * 2.4],
    [color, 0.5, w * 1.6],
    [lightColor, 0.85, w * 0.95],
    [hotColor, 1, Math.max(1.1, w * 0.5)],
  ];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePolyline(ctx, pts);
  for (const [tone, opacity, width] of simple || baseWidth < 1.6 ? layers.slice(2) : layers) {
    ctx.strokeStyle = tone;
    ctx.globalAlpha = clamp(alpha * opacity, 0, 1);
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.restore();
}

export function computeLightningBoltHeadProgress(
  elapsedRaw: number,
  flyDurationRaw = 0.5,
): LightningHeadProgress {
  const flyDuration = Math.max(0.05, Number.isFinite(flyDurationRaw) ? flyDurationRaw : 0.5);
  const elapsed = Math.max(0, Number.isFinite(elapsedRaw) ? elapsedRaw : 0);
  const t = clamp(elapsed / flyDuration, 0, 1);
  const progress = 1 - Math.pow(1 - t, 2.05);
  return {
    t,
    progress,
    arrived: t >= 1,
    tipGlow: t < 1 ? 0.88 + 0.32 * Math.sin(t * Math.PI) : 0,
  };
}

export function computeLightningAnimationState(bolt: LightningBoltState): LightningAnimationState {
  const maxLife = Math.max(1e-3, Number.isFinite(bolt.maxLife) ? bolt.maxLife : 0.6);
  const life = Math.max(0, Number.isFinite(bolt.life) ? bolt.life : 0);
  const left = clamp(life / maxLife, 0, 1);
  const fade = Math.pow(left, 0.56);
  const flyDuration = Number.isFinite(bolt.flyDuration) ? Math.max(0, bolt.flyDuration) : 0;
  const flyElapsed = Number.isFinite(bolt.flyElapsed) ? Math.max(0, bolt.flyElapsed) : flyDuration;
  const arrived = Boolean(bolt.impacted) || flyDuration <= 1e-3 || flyElapsed >= flyDuration;
  const head = arrived
    ? { t: 1, progress: 1, arrived: true, tipGlow: 0 }
    : computeLightningBoltHeadProgress(flyElapsed, flyDuration);
  const sinceContact = arrived ? Math.max(0, flyElapsed - flyDuration) : -1;
  const postU = arrived ? clamp(sinceContact / Math.max(1e-3, maxLife - flyDuration), 0, 1) : 0;
  const returnStroke = arrived ? Math.exp(-sinceContact / 0.075) : 0;
  const muzzleFlash = !arrived ? Math.pow(clamp(1 - head.t / 0.55, 0, 1), 1.4) : returnStroke * 0.42;
  const dissolutionScale = left < 0.38 ? 0.36 + 0.64 * (left / 0.38) : 1;
  const trunkWidthMult = dissolutionScale * (arrived ? 1 + returnStroke * 0.48 : 0.74 + 0.26 * head.progress);
  const branchFade = clamp(Math.pow(left, 0.86), 0, 1);
  return {
    left,
    fade,
    arrived,
    flightT: head.t,
    flightProgress: head.progress,
    tipGlow: head.tipGlow,
    sinceContact,
    postU,
    returnStroke,
    muzzleFlash,
    dissolutionScale,
    trunkWidthMult,
    branchFade,
  };
}

export function slicePolylineToProgress(
  pts: LightningPoint[],
  progressRaw: number,
): { points: LightningPoint[]; tip: LightningPoint | null } {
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

function drawElectricStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  color: string,
  alpha: number,
): void {
  if (!Number.isFinite(radius) || radius <= 0.5 || alpha <= 0.02) return;
  const inner = radius * 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function strokeTaperedBranch(
  ctx: CanvasRenderingContext2D,
  pts: LightningPoint[],
  color: string,
  lightColor: string,
  timeSec: number,
  baseWidth: number,
  alpha: number,
  boltPhase: number,
  shakeScale: number,
  outerColor: string,
  drawTwig = false,
): void {
  if (!pts || pts.length < 2 || alpha <= 0.01) return;
  const freqScale = clamp(Number.isFinite(shakeScale) ? shakeScale : 1, 0.3, 3);
  const shimmerDepth = clamp(0.1 * freqScale, 0.03, 0.2);
  const shimmer = 1 - shimmerDepth + shimmerDepth * Math.sin(timeSec * 24 * freqScale + boltPhase * 4.2);
  const segs = pts.length - 1;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  tracePolyline(ctx, pts.length > 3 ? pts.slice(0, -1) : pts);
  ctx.strokeStyle = outerColor ?? color;
  ctx.globalAlpha = clamp(alpha * 0.12, 0, 1);
  ctx.lineWidth = baseWidth * shimmer * 3;
  ctx.stroke();
  for (let i = 0; i < segs; i++) {
    const t = segs > 1 ? i / (segs - 1) : 0;
    const taper = 1.15 - t * 0.85;
    const segAlpha = alpha * (1 - t * 0.35);
    const w = baseWidth * shimmer * taper;
    ctx.beginPath();
    ctx.moveTo(pts[i].x, pts[i].y);
    ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
    ctx.strokeStyle = color;
    ctx.globalAlpha = clamp(segAlpha * 0.6, 0, 1);
    ctx.lineWidth = Math.max(1.1, w * 1.7);
    ctx.stroke();
    ctx.strokeStyle = lightColor;
    ctx.globalAlpha = clamp(segAlpha * 0.95, 0, 1);
    ctx.lineWidth = Math.max(0.6, w * 0.7);
    ctx.stroke();
  }
  if (drawTwig && pts.length >= 3) {
    const a = pts[1];
    const b = pts[2];
    const baseAng = Math.atan2(b.y - a.y, b.x - a.x);
    const side = boltNoiseHash(boltPhase, 3.7) >= 0 ? 1 : -1;
    const twigAng = baseAng + side * (0.56 + 0.22 * Math.sin(timeSec * 12 + boltPhase));
    const twigLen = Math.hypot(b.x - a.x, b.y - a.y) * 0.78;
    const kinkAng = twigAng - side * (0.34 + 0.26 * Math.abs(boltNoiseHash(boltPhase + timeSec * 1.3, 9.1)));
    const twMid = {
      x: a.x + Math.cos(twigAng) * twigLen * 0.52,
      y: a.y + Math.sin(twigAng) * twigLen * 0.52,
    };
    const twEnd = {
      x: twMid.x + Math.cos(kinkAng) * twigLen * 0.54,
      y: twMid.y + Math.sin(kinkAng) * twigLen * 0.54,
    };
    const twW = Math.max(0.65, baseWidth * 0.56 * shimmer);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(twMid.x, twMid.y);
    ctx.strokeStyle = color;
    ctx.globalAlpha = clamp(alpha * 0.48, 0, 1);
    ctx.lineWidth = twW * 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = clamp(alpha * 0.9, 0, 1);
    ctx.lineWidth = Math.max(0.55, twW * 0.62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(twMid.x, twMid.y);
    ctx.lineTo(twEnd.x, twEnd.y);
    ctx.strokeStyle = lightColor;
    ctx.globalAlpha = clamp(alpha * 0.36, 0, 1);
    ctx.lineWidth = twW * 1.5;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = clamp(alpha * 0.72, 0, 1);
    ctx.lineWidth = Math.max(0.42, twW * 0.38);
    ctx.stroke();
  }
  ctx.restore();
}

export function computeTrunkArcSparks(
  mainPts: LightningPoint[],
  timeSec = 0,
  seed = 1,
  reachRaw = 16,
  countRaw = 4,
): ElectricNeedleSegment[] {
  if (!mainPts || mainPts.length < 4) return [];
  const sTime = Number.isFinite(timeSec) ? timeSec : 0;
  const sSeed = Number.isFinite(seed) ? seed : 1;
  const reach = clamp(Number.isFinite(reachRaw) ? reachRaw : 16, 6, 44);
  const count = Math.max(1, Math.min(8, Math.trunc(Number.isFinite(countRaw) ? countRaw : 4)));
  const bucket = Math.floor(sTime * 14);
  const usable = mainPts.length - 2;
  const sparks: ElectricNeedleSegment[] = [];
  for (let i = 0; i < count; i++) {
    const jitter = boltNoiseHash(sSeed * 2.7 + bucket * 0.19, i * 3.1) * 0.08;
    const frac = clamp((i + 0.5) / count + jitter, 0.12, 0.9);
    const idx = clamp(1 + Math.floor(frac * usable), 1, mainPts.length - 2);
    const prev = mainPts[idx - 1];
    const curr = mainPts[idx];
    const next = mainPts[idx + 1];
    const baseAng = Math.atan2(next.y - prev.y, next.x - prev.x);
    const side = boltNoiseHash(sSeed * 1.9 + bucket * 0.23, i * 4.7) >= 0 ? 1 : -1;
    const outAng = baseAng + side * (0.62 + 0.36 * Math.abs(boltNoiseHash(sSeed * 2.3, i * 6.1 + bucket * 0.17)));
    const len = reach * (0.62 + 0.48 * Math.abs(boltNoiseHash(sSeed * 3.3, i * 2.9 + bucket * 0.21)));
    const bendAng = outAng + side * (0.35 + 0.25 * boltNoiseHash(sSeed * 1.5 + i * 3.7, bucket * 0.29));
    const p1 = { x: curr.x + Math.cos(outAng) * len * 0.52, y: curr.y + Math.sin(outAng) * len * 0.52 };
    const p2 = { x: p1.x + Math.cos(bendAng) * len * 0.52, y: p1.y + Math.sin(bendAng) * len * 0.52 };
    sparks.push({ p0: { x: curr.x, y: curr.y }, p1, p2 });
  }
  return sparks;
}

export function computeBoltEmbers(
  originX: number,
  originY: number,
  progressRaw: number,
  seed = 1,
  countRaw = 6,
  spreadRaw = 28,
): BoltEmber[] {
  const p = clamp(Number.isFinite(progressRaw) ? progressRaw : 0, 0, 1);
  if (p >= 0.99) return [];
  const count = Math.max(1, Math.min(12, Math.trunc(Number.isFinite(countRaw) ? countRaw : 6)));
  const spread = clamp(Number.isFinite(spreadRaw) ? spreadRaw : 28, 8, 72);
  const eased = 1 - Math.pow(1 - p, 2);
  const embers: BoltEmber[] = [];
  for (let i = 0; i < count; i++) {
    const ang = boltNoiseHash(seed * 3.1, i * 5.7) * Math.PI;
    const dist = spread * (0.45 + 0.65 * Math.abs(boltNoiseHash(seed * 1.7, i * 2.3))) * eased;
    const size = (1.6 + Math.abs(boltNoiseHash(seed * 4.3, i * 1.9)) * 2.2) * (1 - p * 0.65);
    embers.push({
      x: originX + Math.cos(ang) * dist,
      y: originY + Math.sin(ang) * dist,
      radius: size,
      alpha: Math.pow(1 - p, 1.3),
    });
  }
  return embers;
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

export function computeElectricDischargeNeedles(
  originX: number,
  originY: number,
  radiusRaw: number,
  countRaw = 6,
  timeSec = 0,
  seed = 1,
  shakeScale = LIGHTNING_SHAKE_SCALE,
): ElectricNeedleSegment[] {
  const ox = Number.isFinite(originX) ? originX : 0;
  const oy = Number.isFinite(originY) ? originY : 0;
  const radius = clamp(Number.isFinite(radiusRaw) ? radiusRaw : 24, 4, 140);
  const count = Math.max(1, Math.min(12, Math.trunc(Number.isFinite(countRaw) ? countRaw : 6)));
  const sTime = Number.isFinite(timeSec) ? timeSec : 0;
  const sSeed = Number.isFinite(seed) ? seed : 1;
  const freqScale = clamp(Number.isFinite(shakeScale) ? shakeScale : 1, 0.3, 3);
  const frameBucket = Math.floor(sTime * 10 * freqScale);
  const needles: ElectricNeedleSegment[] = [];
  for (let i = 0; i < count; i++) {
    const jitterAng = boltNoiseHash(sSeed + frameBucket * 0.13, i * 5.3) * clamp(0.24 * freqScale, 0.072, 0.55);
    const ang = (Math.PI * 2 * i) / count + sSeed * 0.7 + jitterAng;
    const rOuter = radius * (0.72 + 0.34 * Math.abs(boltNoiseHash(sSeed * 2.1, i * 3.1 + frameBucket * 0.17)));
    const rInner = rOuter * 0.2;
    const rMid = rOuter * 0.56;
    const kink = boltNoiseHash(sSeed * 1.7 + i * 2.9, frameBucket * 0.29) * rOuter * clamp(0.22 * freqScale, 0.066, 0.52);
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

export function syncLightningBoltAnchors(bolt: LightningBoltState | null | undefined): void {
  if (!bolt || !bolt.points || bolt.points.length < 2) return;
  if (typeof bolt.getStart === 'function') {
    const start = bolt.getStart();
    if (start && Number.isFinite(start.x) && Number.isFinite(start.y)) {
      bolt.points[0] = { x: start.x, y: start.y };
    }
  }
  if (typeof bolt.getEnd === 'function') {
    const end = bolt.getEnd();
    if (end && Number.isFinite(end.x) && Number.isFinite(end.y)) {
      bolt.points[bolt.points.length - 1] = { x: end.x, y: end.y };
    }
  }
}

export function createLightningBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options: LightningBoltOptions = {},
): LightningBoltState {
  const flyDuration = Math.max(
    0.05,
    options.flyDuration !== undefined && Number.isFinite(options.flyDuration) ? options.flyDuration : 0.5,
  );
  const requestedDuration =
    options.duration !== undefined && Number.isFinite(options.duration) ? options.duration : 1.08;
  const totalDuration = Math.max(requestedDuration, flyDuration + 0.36);
  const maxLife =
    options.maxLife !== undefined && Number.isFinite(options.maxLife)
      ? Math.max(0.05, options.maxLife, flyDuration + 0.16)
      : totalDuration;
  const life =
    options.life !== undefined && Number.isFinite(options.life) ? Math.max(0, options.life) : maxLife;
  const flyElapsed =
    options.flyElapsed !== undefined && Number.isFinite(options.flyElapsed)
      ? Math.max(0, options.flyElapsed)
      : 0;
  const widthScale = clamp(
    options.widthScale !== undefined && Number.isFinite(options.widthScale) ? options.widthScale : 1,
    0.4,
    2.5,
  );
  const bolt: LightningBoltState = {
    points: [
      { x: x1, y: y1 },
      { x: x2, y: y2 },
    ],
    color: options.color || '#00f5ff',
    rainbow: options.rainbow !== undefined ? Boolean(options.rainbow) : !options.color,
    hueOffset: options.hueOffset !== undefined && Number.isFinite(options.hueOffset) ? options.hueOffset : 0,
    seed: options.seed !== undefined && Number.isFinite(options.seed) ? options.seed : Math.random() * 100,
    flyDuration,
    flyElapsed,
    widthScale,
    impacted: flyElapsed >= flyDuration,
    delay: options.delay !== undefined && Number.isFinite(options.delay) ? Math.max(0, options.delay) : 0,
    swell: Boolean(options.swell),
    index: options.index !== undefined && Number.isFinite(options.index) ? Math.trunc(options.index) : 0,
    needles: options.needles !== undefined && Number.isFinite(options.needles) ? Math.max(0, options.needles) : 0,
    shakeScale:
      options.shakeScale !== undefined && Number.isFinite(options.shakeScale)
        ? Math.max(0, options.shakeScale)
        : LIGHTNING_SHAKE_SCALE,
    density: options.density,
    getStart: typeof options.getStart === 'function' ? options.getStart : null,
    getEnd: typeof options.getEnd === 'function' ? options.getEnd : null,
    onImpact: typeof options.onImpact === 'function' ? options.onImpact : null,
    life,
    maxLife,
  };
  syncLightningBoltAnchors(bolt);
  return bolt;
}

export function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  bolt: LightningBoltState,
  now = 0,
  simple = false,
): void {
  if (!ctx || !bolt || !bolt.points || bolt.points.length < 2 || !(bolt.life > 0)) return;
  const start = bolt.points[0];
  const end = bolt.points[bolt.points.length - 1];
  if (![start.x, start.y, end.x, end.y].every(Number.isFinite)) return;
  const anim = computeLightningAnimationState(bolt);
  if (!(anim.fade > 0.01)) return;
  const clock = Number.isFinite(now) ? now : 0;
  const timeSec = clock * 1e-3;
  const seed = Number.isFinite(bolt.seed) ? bolt.seed : 1;
  const scale = Number.isFinite(bolt.widthScale) ? clamp(bolt.widthScale, 0.25, 3) : 1;
  const palette = deriveBoltPalette(bolt, clock);
  const color = palette.mid;
  const lightColor = palette.light;
  const dist = Math.max(12, Math.hypot(end.x - start.x, end.y - start.y));
  const shake = Number.isFinite(bolt.shakeScale) ? Math.max(0, bolt.shakeScale) : LIGHTNING_SHAKE_SCALE;
  const { main, branches, forkAt } = buildElectricBoltPath(
    start.x,
    start.y,
    end.x,
    end.y,
    timeSec,
    clamp(dist * 0.24, 24, 72),
    seed,
    shake,
  );
  const sliced = anim.arrived
    ? { points: main, tip: end }
    : slicePolylineToProgress(main, Math.max(0.06, anim.flightProgress));
  const activeMain = sliced.points.length >= 2 ? sliced.points : main;
  const activeTip = sliced.tip ?? end;
  const width = clamp(dist * 0.025, 2.6, 5.2) * scale * anim.trunkWidthMult;

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  strokeElectricBolt(
    ctx,
    activeMain,
    color,
    lightColor,
    timeSec,
    width,
    anim.fade,
    seed,
    shake,
    palette.outer,
    palette.hot,
    simple,
  );
  if (!simple && anim.arrived && (anim.returnStroke > 0.08 || anim.fade > 0.42) && dist > 36) {
    const echo = buildElectricBoltPath(
      start.x,
      start.y,
      end.x,
      end.y,
      timeSec * 1.18,
      clamp(dist * 0.22, 22, 64),
      seed + 19.3,
      shake * 0.75,
      false,
    );
    strokeElectricBolt(
      ctx,
      echo.main,
      palette.outer,
      lightColor,
      timeSec,
      Math.max(0.8, width * 0.3),
      anim.fade * (0.28 + anim.returnStroke * 0.48),
      seed + 11.7,
      shake,
      palette.outer,
      '#ffffff',
    );
  }
  branches.forEach((fork, bi) => {
    const grow = anim.arrived ? 1 : clamp((anim.flightProgress - forkAt[bi]) / 0.16, 0, 1);
    if (grow <= 0.02) return;
    const forkSlice =
      grow >= 0.999 ? { points: fork, tip: fork[fork.length - 1] } : slicePolylineToProgress(fork, grow);
    strokeTaperedBranch(
      ctx,
      forkSlice.points,
      color,
      lightColor,
      timeSec,
      clamp(dist * 0.017, 1.7, 3.5) * scale * anim.trunkWidthMult,
      anim.branchFade * 0.84,
      seed + bi * 2.1,
      shake,
      palette.outer,
      !simple && grow >= 0.85,
    );
    if (!anim.arrived && grow < 0.96 && forkSlice.tip) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = anim.fade * 0.78;
      drawLightningBlurredCircle(ctx, forkSlice.tip.x, forkSlice.tip.y, 7.5 * scale, color, 0.92, 0.24, '#ffffff');
      ctx.restore();
    }
  });
  if (!simple && activeMain.length >= 5 && anim.fade > 0.22 && dist > 60) {
    const sparkCount = dist > 200 ? 4 : 3;
    const sparkReach = clamp(dist * 0.06, 10, 22) * scale * (1 + anim.returnStroke * 0.45);
    const trunkSparks = computeTrunkArcSparks(activeMain, timeSec, seed + 7.1, sparkReach, sparkCount);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let si = 0; si < trunkSparks.length; si++) {
      const sp = trunkSparks[si];
      ctx.beginPath();
      ctx.moveTo(sp.p0.x, sp.p0.y);
      ctx.lineTo(sp.p1.x, sp.p1.y);
      ctx.lineTo(sp.p2.x, sp.p2.y);
      ctx.strokeStyle = si % 2 === 0 ? palette.outer : color;
      ctx.globalAlpha = clamp(anim.fade * (0.58 + anim.returnStroke * 0.28), 0, 1);
      ctx.lineWidth = Math.max(1.2, width * 0.48);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = clamp(anim.fade * 0.85, 0, 1);
      ctx.lineWidth = Math.max(0.55, width * 0.18);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (!simple) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tracePolyline(ctx, activeMain);
    ctx.strokeStyle = color;
    ctx.globalAlpha = clamp(anim.fade * (0.24 + anim.returnStroke * 0.32), 0, 1);
    ctx.lineWidth = width * (1.8 + anim.returnStroke * 0.7);
    ctx.stroke();
    if (anim.returnStroke > 0.08) {
      tracePolyline(ctx, activeMain);
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = clamp(anim.fade * anim.returnStroke * 0.74, 0, 1);
      ctx.lineWidth = Math.max(1.2, width * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = anim.fade * (0.85 + anim.muzzleFlash * 0.15);
  drawGlowSprite(ctx, start.x, start.y, 11 * (0.75 + 0.25 * anim.fade + anim.muzzleFlash * 0.5) * scale, 'halo', color);
  if (anim.muzzleFlash > 0.06) {
    const launchRingProgress = clamp(1 - anim.muzzleFlash, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(anim.fade * anim.muzzleFlash * 0.65, 0, 1);
    drawGlowSprite(ctx, start.x, start.y, (12 + launchRingProgress * 18) * scale, 'ring', palette.outer);
    ctx.restore();
    drawElectricStar(
      ctx,
      start.x,
      start.y,
      12.5 * (0.65 + anim.muzzleFlash * 0.6) * scale,
      timeSec * 7.2 + seed,
      '#ffffff',
      anim.fade * anim.muzzleFlash * 0.9,
    );
  }
  if (!anim.arrived) {
    if (activeMain.length >= 3 && anim.flightProgress > 0.16) {
      const feedPos = clamp((anim.flightT * 1.5) % 1, 0.08, 0.92) * (activeMain.length - 1);
      const fi = Math.min(activeMain.length - 2, Math.floor(feedPos));
      const fx = activeMain[fi].x + (activeMain[fi + 1].x - activeMain[fi].x) * (feedPos - fi);
      const fy = activeMain[fi].y + (activeMain[fi + 1].y - activeMain[fi].y) * (feedPos - fi);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = anim.fade * 0.78;
      drawLightningBlurredCircle(ctx, fx, fy, 11 * scale, color, 0.95, 0.24, '#ffffff');
      ctx.restore();
    }
    const tipBoost = 0.9 + 0.34 * anim.tipGlow;
    const prevPt = activeMain[Math.max(0, activeMain.length - 2)];
    const heading = Math.atan2(activeTip.y - prevPt.y, activeTip.x - prevPt.x);
    const tendrilLen = (12 + 6 * anim.tipGlow) * scale;
    ctx.save();
    ctx.lineCap = 'round';
    for (let ti = 0; ti < 3; ti++) {
      const spread = (ti - 1) * 0.52 + boltNoiseHash(seed + ti * 3.1, Math.floor(timeSec * 22)) * 0.22;
      const ang = heading + spread;
      const midX = activeTip.x + Math.cos(ang) * tendrilLen * 0.55;
      const midY = activeTip.y + Math.sin(ang) * tendrilLen * 0.55;
      const kink = boltNoiseHash(seed * 2.1 + ti, Math.floor(timeSec * 24)) * tendrilLen * 0.24;
      const tipX = activeTip.x + Math.cos(ang) * tendrilLen - Math.sin(ang) * kink;
      const tipY = activeTip.y + Math.sin(ang) * tendrilLen + Math.cos(ang) * kink;
      ctx.beginPath();
      ctx.moveTo(activeTip.x, activeTip.y);
      ctx.quadraticCurveTo(midX - Math.sin(ang) * kink * 0.5, midY + Math.cos(ang) * kink * 0.5, tipX, tipY);
      ctx.strokeStyle = palette.outer;
      ctx.globalAlpha = clamp(anim.fade * 0.5, 0, 1);
      ctx.lineWidth = Math.max(2, 3.6 * scale);
      ctx.stroke();
      ctx.strokeStyle = lightColor;
      ctx.globalAlpha = clamp(anim.fade * 0.8, 0, 1);
      ctx.lineWidth = Math.max(1.2, 2 * scale);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = clamp(anim.fade * 0.96, 0, 1);
      ctx.lineWidth = Math.max(0.65, 0.95 * scale);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = clamp(anim.fade * 0.98, 0, 1);
    drawLightningBlurredCircle(ctx, activeTip.x, activeTip.y, 18 * tipBoost * scale, palette.outer, 0.85, 0.22, '#ffffff');
    drawGlowSprite(ctx, activeTip.x, activeTip.y, 12.5 * tipBoost * scale, 'halo', color);
    drawElectricStar(ctx, activeTip.x, activeTip.y, 12 * tipBoost * scale, timeSec * 8.5 + seed, '#ffffff', anim.fade * 0.95);
  } else {
    const dotAlpha = anim.postU < 0.14 ? anim.postU / 0.14 : 1 - Math.pow((anim.postU - 0.14) / 0.86, 1.25);
    if (dotAlpha > 0.04) {
      for (let bi = 0; bi < 2; bi++) {
        const bp = anim.postU * 1.26 - bi * 0.34;
        if (bp <= 0 || bp >= 1.02) continue;
        const at = Math.min(1, bp) * (main.length - 1);
        const i = Math.min(main.length - 2, Math.floor(at));
        const dotX = main[i].x + (main[i + 1].x - main[i].x) * (at - i);
        const dotY = main[i].y + (main[i + 1].y - main[i].y) * (at - i);
        const rad = (bi === 0 ? 17 : 11.5) * (0.75 + Math.sin(clamp(bp, 0, 1) * Math.PI) * 0.55) * scale;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = dotAlpha * anim.fade * (bi === 0 ? 0.94 : 0.68);
        drawLightningBlurredCircle(ctx, dotX, dotY, rad, bi === 0 ? color : palette.outer, 0.95, 0.24, '#ffffff');
        ctx.restore();
      }
    }
    const ring = computeLightningArcSparkState(anim.postU, seed, main.length - 1);
    if (ring.ringAlpha > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ring.ringAlpha * anim.fade * 0.85;
      drawGlowSprite(ctx, end.x, end.y, 26 * ring.ringScale * (1 + anim.returnStroke * 0.28) * scale, 'ring', palette.outer);
      const innerRingProg = clamp(anim.postU / 0.34, 0, 1);
      if (innerRingProg < 1) {
        ctx.globalAlpha = (1 - innerRingProg) * anim.fade * 0.92;
        drawGlowSprite(ctx, end.x, end.y, (10 + innerRingProg * 18) * scale, 'ring', '#ffffff');
      }
      ctx.restore();
    }
    const embers = simple ? [] : computeBoltEmbers(end.x, end.y, anim.postU, seed + 5.3, 6, 32 * scale);
    if (embers.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let ei = 0; ei < embers.length; ei++) {
        const em = embers[ei];
        ctx.globalAlpha = clamp(em.alpha * anim.fade * 0.95, 0, 1);
        drawLightningBlurredCircle(
          ctx,
          em.x,
          em.y,
          em.radius * 2.4,
          ei % 2 === 0 ? color : palette.light,
          0.95,
          0.22,
          '#ffffff',
        );
      }
      ctx.restore();
    }
    ctx.globalAlpha = anim.fade * 0.98;
    drawLightningBlurredCircle(ctx, end.x, end.y, 15 * (1 + anim.returnStroke * 0.52) * scale, palette.outer, 0.82, 0.22, '#ffffff');
    drawGlowSprite(ctx, end.x, end.y, 12.5 * (0.7 + 0.3 * anim.left + anim.returnStroke * 0.42) * scale, 'halo', color);
    if (anim.returnStroke > 0.06 || anim.left > 0.42) {
      drawElectricStar(
        ctx,
        end.x,
        end.y,
        (11 + anim.returnStroke * 8.5) * scale,
        timeSec * 5.8 + seed,
        '#ffffff',
        anim.fade * (0.5 + anim.returnStroke * 0.5),
      );
    }
  }
  ctx.restore();
}

export function drawNeedles(ctx: CanvasRenderingContext2D, bolt: LightningBoltState, timeSec: number): void {
  const anim = computeLightningAnimationState(bolt);
  const fade = Math.pow(anim.left, 0.65);
  if (!(fade > 0.08)) return;
  const palette = deriveBoltPalette(bolt, timeSec * 1e3);
  const { x, y } = bolt.points[bolt.points.length - 1];
  const size = bolt.needles * (1 + anim.returnStroke * 0.3);
  if (!(size > 0) || !Number.isFinite(x) || !Number.isFinite(y)) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const shake = Number.isFinite(bolt.shakeScale) ? Math.max(0, bolt.shakeScale) : LIGHTNING_SHAKE_SCALE;
  computeElectricDischargeNeedles(x, y, size * 0.48, 5, timeSec, bolt.seed, shake).forEach((nd, i) => {
    ctx.beginPath();
    ctx.moveTo(nd.p0.x, nd.p0.y);
    ctx.lineTo(nd.p1.x, nd.p1.y);
    ctx.lineTo(nd.p2.x, nd.p2.y);
    ctx.strokeStyle = palette.needles[Math.abs(bolt.index + i) % palette.needles.length];
    ctx.globalAlpha = fade * 0.84;
    ctx.lineWidth = Math.max(2, size * 0.044);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = fade * 0.94;
    ctx.lineWidth = Math.max(0.85, size * 0.017);
    ctx.stroke();
  });
  ctx.restore();
}

export class LightningBoltSystem {
  bolts: LightningBoltState[] = [];
  still: boolean;
  maxBolts = 12;
  /** Draws bolts with fewer layers on slow devices. */
  simple = false;

  constructor(options: LightningBoltSystemOptions = {}) {
    this.bolts = [];
    this.still =
      options.still ??
      (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  spawn(x1: number, y1: number, x2: number, y2: number, options: LightningBoltOptions = {}): LightningBoltState {
    const bolt = createLightningBolt(x1, y1, x2, y2, options);
    this.bolts.push(bolt);
    if (this.maxBolts > 0 && this.bolts.length > this.maxBolts) {
      this.bolts.shift();
    }
    return bolt;
  }

  strike(x: number, y: number, targets: LightningPoint[], options: LightningStrikeOptions = {}): void {
    const {
      tileSize = 56,
      flight = 0.5,
      hold = 1,
      hue = Math.random() * 360,
      seed = Math.random() * 1e3,
      onHit,
    } = options;
    targets.forEach((target, index) => {
      const tiles = Math.hypot(target.x - x, target.y - y) / tileSize;
      if (!(tiles > 0)) return;
      const delay = flight * (((index * 3) % 7) * 0.04);
      const flyDuration = Math.max(0.05, flight * (0.58 + 0.42 * Math.min(1, tiles / 6)) - delay);
      const bolt = this.spawn(x, y, target.x, target.y, {
        rainbow: true,
        hueOffset: hue + index * 52,
        seed: seed + index * 13.7,
        flyDuration,
        maxLife: flight + hold - delay,
        widthScale: clamp(tileSize / 56, 0.75, 1.4),
        delay,
        swell: true,
        index,
        needles: index < 8 ? tileSize : 0,
        onImpact: onHit ? () => onHit(target, index) : null,
      });
      bolt.delay = delay;
      bolt.swell = true;
      bolt.index = index;
      bolt.needles = index < 8 ? tileSize : 0;
    });
  }

  update(dtSeconds: number): number {
    const dt = Number.isFinite(dtSeconds) ? Math.max(0, dtSeconds) : 0;
    this.bolts = this.bolts.filter((bolt) => {
      syncLightningBoltAnchors(bolt);
      const step = Math.max(0, dt - (bolt.delay || 0));
      bolt.delay = Math.max(0, (bolt.delay || 0) - dt);
      bolt.life -= step;
      bolt.flyElapsed += step;
      if (!bolt.impacted && bolt.flyElapsed >= bolt.flyDuration) {
        bolt.impacted = true;
        if (bolt.onImpact) bolt.onImpact(bolt);
      }
      return bolt.life > 0;
    });
    return this.bolts.length;
  }

  render(
    ctx: CanvasRenderingContext2D,
    nowMs: number = typeof performance !== 'undefined' ? performance.now() : Date.now(),
  ): void {
    const now = this.still ? 0 : nowMs;
    for (const bolt of this.bolts) {
      if (bolt.delay > 0) continue;
      syncLightningBoltAnchors(bolt);
      const flight = clamp(bolt.flyElapsed / bolt.flyDuration, 0, 1);
      const swell = bolt.swell ? 0.65 + 0.35 * (1 - Math.pow(1 - flight, 1.8)) : 1;
      drawLightningBolt(ctx, { ...bolt, widthScale: bolt.widthScale * swell }, now, this.simple);
      if (bolt.needles && bolt.impacted) drawNeedles(ctx, bolt, now * 1e-3);
    }
  }

  getActiveCount(): number {
    return this.bolts.length;
  }

  clear(): void {
    this.bolts = [];
  }
}

// ============================================================================
// COMPATIBILITY HELPERS (preserved for Striped beams & existing unit tests)
// ============================================================================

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
  if (arcScale <= 1e-3) return pts;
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

export function computeLightningBoltDotState(uRaw: number): LightningBoltDotState {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  return {
    progress: clamp(u * 1.18, 0, 1),
    alpha: u < 0.12 ? u / 0.12 : Math.max(0, 1 - Math.pow((u - 0.12) / 0.88, 1.3)),
    radiusScale: 0.75 + Math.sin(u * Math.PI) * 0.55,
  };
}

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
