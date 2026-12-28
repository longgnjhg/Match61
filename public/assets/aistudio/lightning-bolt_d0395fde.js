/**
 * Standalone Jumping Neon Lightning Bolt VFX Engine
 * Zero external dependencies — drop into any HTML5 Canvas 2D, React, Vue, or Vanilla JS app.
 *
 * Quick start:
 *   import { LightningBoltSystem } from './lightning-bolt.js';
 *   const bolts = new LightningBoltSystem();
 *   bolts.spawn(80, 220, 420, 140, { color: '#00f5ff', flyDuration: 0.3 });
 *   // Inside requestAnimationFrame:
 *   bolts.update(dtSeconds);
 *   bolts.render(ctx, performance.now());
 */

const BLUR_CIRCLE_CACHE = new Map();
const BLUR_RING_CACHE = new Map();
const HALO_DOT_CACHE = new Map();

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function createOffscreen(width, height) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

/**
 * Parse hex (#rgb / #rrggbb), rgb()/rgba(), or hsl()/hsla() into rgba/hsla with scaled alpha.
 */
export function colorWithAlpha(color, alpha) {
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

function drawBlurredCircle(ctx, x, y, radius, color, peakAlpha = 0.9, coreStop = 0.22, innerHighlight = null) {
  if (!Number.isFinite(radius) || radius <= 0.05) return;
  const qAlpha = Math.round(clamp(peakAlpha, 0, 1) * 20) / 20;
  const qCore = Math.round(clamp(coreStop, 0.05, 0.5) * 20) / 20;
  const key = `${color}|${qAlpha}|${qCore}|${innerHighlight || ''}`;
  let sprite = BLUR_CIRCLE_CACHE.get(key);
  if (!sprite && typeof document !== 'undefined') {
    const dim = 128;
    const off = createOffscreen(dim, dim);
    const octx = off ? off.getContext('2d') : null;
    if (octx) {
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

function drawBlurredRing(ctx, x, y, radius, lineWidth, blur, color) {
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
    if (octx) {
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

function drawHaloDot(ctx, radius, color) {
  if (!Number.isFinite(radius) || radius <= 0.4) return;
  const col = color || '#ffffff';
  const key = `halo|${col}`;
  let sprite = HALO_DOT_CACHE.get(key);
  if (!sprite && typeof document !== 'undefined') {
    const dim = 64;
    const off = createOffscreen(dim, dim);
    const octx = off ? off.getContext('2d') : null;
    if (octx) {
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

function boltNoiseHash(seed, step) {
  const n = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453123;
  return (n - Math.floor(n)) * 2 - 1;
}

/**
 * Generate a Chaikin-smoothed fractal electric plasma bolt + 2 tapered fork branches.
 */
export function buildElectricBoltPath(fromX, fromY, toX, toY, timeSec, radiusScale, seed, jitterScale = 1) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.max(8, Math.hypot(dx, dy));
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;
  const segCount = clamp(Math.round(dist / Math.max(24, radiusScale * 0.52)), 7, 16);
  const maxAmp = clamp(dist * 0.062, 5, radiusScale * 0.42) * jitterScale;
  const phase = seed * 2.37 + timeSec * 10.5;
  const coarse = [{ x: fromX, y: fromY }];
  for (let i = 1; i < segCount; i++) {
    const t = i / segCount;
    const envelope = Math.sin(t * Math.PI);
    const wave1 = Math.sin(t * Math.PI * 2.5 + phase) * 0.68;
    const wave2 = Math.sin(t * Math.PI * 5.0 - phase * 0.72 + seed * 1.3) * 0.24;
    const micro = boltNoiseHash(seed * 1.3, i * 2.1 + Math.floor(timeSec * 10) * 0.15) * 0.08;
    const perpOffset = (wave1 + wave2 + micro) * maxAmp * envelope;
    coarse.push({
      x: fromX + dx * t + px * perpOffset,
      y: fromY + dy * t + py * perpOffset,
    });
  }
  coarse.push({ x: toX, y: toY });

  const smoothOnce = (pts) => {
    const out = [pts[0]];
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

  const branches = [];
  if (coarse.length >= 6) {
    const anchors = [
      Math.max(2, Math.floor(coarse.length * 0.34)),
      Math.max(3, Math.floor(coarse.length * 0.64)),
    ];
    for (let bi = 0; bi < anchors.length; bi++) {
      const origin = coarse[anchors[bi]];
      const side = bi === 0 ? 1 : -1;
      const baseAngle = Math.atan2(dy, dx) + side * (0.34 + 0.16 * Math.abs(Math.sin(seed + bi * 2.4)));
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

function traceSmoothCurve(ctx, pts) {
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
 * 3-layer additive neon bolt stroke (wide outer aura, luminous mid tube, razor white core).
 */
export function strokeElectricBolt(ctx, pts, color, lightColor, timeSec, baseWidth, alpha, boltPhase = 0) {
  if (!pts || pts.length < 2 || alpha <= 0.01) return;
  const shimmer = 0.9 + 0.1 * Math.sin(timeSec * 24 + boltPhase * 4.2);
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

export function computeLightningBoltHeadProgress(elapsedRaw, flyDurationRaw = 0.3) {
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

export function computeLightningJumpOffset(progressRaw, distRaw = 160, seed = 1, arcScaleRaw = 1) {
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

export function computeLightningJumpTip(startPt, endPt, progressRaw, seed = 1, arcScaleRaw = 1) {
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

export function applyJumpArcToPolyline(pts, startPt, endPt, seed = 1, arcScaleRaw = 1) {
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

export function slicePolylineToProgress(pts, progressRaw) {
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

function computeLightningBoltDotState(uRaw) {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  return {
    progress: clamp(u * 1.18, 0, 1),
    alpha: u < 0.12 ? u / 0.12 : Math.max(0, 1 - Math.pow((u - 0.12) / 0.88, 1.3)),
    radiusScale: 0.75 + Math.sin(u * Math.PI) * 0.55,
  };
}

function computeLightningArcSparkState(uRaw, targetIndexRaw, segCountRaw) {
  const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
  const segCount = Math.max(4, Math.trunc(segCountRaw || 4));
  const nodeIndex = Math.max(1, Math.min(segCount - 1, Math.floor(u * segCount + Math.abs(targetIndexRaw || 0)) % segCount));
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
 * Create a single lightning bolt state object ready for update + drawLightningBolt().
 */
export function createLightningBolt(x1, y1, x2, y2, options = {}) {
  const flyDuration = Math.max(0.05, Number.isFinite(options.flyDuration) ? options.flyDuration : 0.3);
  const requestedDuration = Number.isFinite(options.duration) ? options.duration : 0.88;
  const totalDuration = Math.max(requestedDuration, flyDuration + 0.36);
  const jumpArcScale = clamp(Number.isFinite(options.jumpArcScale) ? options.jumpArcScale : 1, 0, 2);
  const widthScale = clamp(Number.isFinite(options.widthScale) ? options.widthScale : 1, 0.4, 2.5);
  return {
    points: [
      { x: x1, y: y1 },
      { x: x2, y: y2 },
    ],
    color: options.color || '#00f5ff',
    rainbow: Boolean(options.rainbow),
    hueOffset: Number.isFinite(options.hueOffset) ? options.hueOffset : 0,
    seed: Number.isFinite(options.seed) ? options.seed : Math.random() * 100,
    flyDuration,
    flyElapsed: 0,
    jumpArcScale,
    widthScale,
    impacted: false,
    onImpact: typeof options.onImpact === 'function' ? options.onImpact : null,
    life: totalDuration,
    maxLife: totalDuration,
  };
}

/**
 * Render one jumping branched neon lightning bolt onto any Canvas 2D context.
 */
export function drawLightningBolt(ctx, bolt, now = 0) {
  if (!ctx || !bolt || !bolt.points || bolt.points.length < 2) return;
  const rawAlpha = Math.max(0, bolt.life / Math.max(0.001, bolt.maxLife));
  const flyDuration = bolt.flyDuration !== undefined ? Math.max(0.05, bolt.flyDuration) : 0.3;
  const elapsed =
    bolt.flyElapsed !== undefined
      ? Math.max(0, bolt.flyElapsed)
      : Math.max(0, bolt.maxLife - bolt.life);
  const head = computeLightningBoltHeadProgress(elapsed, flyDuration);
  const postFade = head.arrived
    ? Math.pow(rawAlpha, 0.62)
    : Math.min(1, 0.86 + head.t * 0.14);
  const fade = clamp(postFade, 0, 1);
  if (fade <= 0.01) return;

  const boltColor = bolt.rainbow
    ? `hsl(${(now * 0.45 + (bolt.hueOffset || 0)) % 360}, 100%, 66%)`
    : bolt.color || '#ffe44d';
  const lightColor = bolt.rainbow
    ? `hsl(${(now * 0.45 + (bolt.hueOffset || 0) + 25) % 360}, 100%, 82%)`
    : colorWithAlpha(boltColor, 0.95);
  const timeSec = now * 0.001;
  const startPt = bolt.points[0];
  const endPt = bolt.points[bolt.points.length - 1];
  const dist = Math.max(12, Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y));
  const boltSeed = bolt.seed || 1;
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
    head.arrived ? 1.0 : 0.85
  );
  const impactU = head.arrived
    ? clamp((elapsed - flyDuration) / Math.max(0.18, bolt.maxLife - flyDuration), 0, 1)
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
    bolt.seed || 0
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
      (bolt.seed || 0) + bi * 2.1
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
  constructor() {
    this.bolts = [];
  }

  spawn(x1, y1, x2, y2, options = {}) {
    const bolt = createLightningBolt(x1, y1, x2, y2, options);
    this.bolts.push(bolt);
    return bolt;
  }

  update(dtSeconds) {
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

  render(ctx, nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now()) {
    for (let i = 0; i < this.bolts.length; i++) {
      drawLightningBolt(ctx, this.bolts[i], nowMs);
    }
  }

  getActiveCount() {
    return this.bolts.length;
  }

  clear() {
    this.bolts.length = 0;
  }
}

/**
 * Generate a ready-to-paste integration snippet for any external JavaScript / React / Canvas app.
 */
export function generateLightningUsageSnippet(options = {}) {
  const color = options.color || '#00f5ff';
  const rainbow = Boolean(options.rainbow);
  const flyDuration = Number.isFinite(options.flyDuration) ? options.flyDuration : 0.3;
  const jumpArcScale = Number.isFinite(options.jumpArcScale) ? options.jumpArcScale : 1;
  const duration = Number.isFinite(options.duration) ? options.duration : 0.88;
  return `import { LightningBoltSystem } from './lightning-bolt.js';

const canvas = document.getElementById('fx-canvas');
const ctx = canvas.getContext('2d');
const bolts = new LightningBoltSystem();

// Fire a jumping neon lightning bolt from (x1, y1) to (x2, y2)
function fireBolt(x1, y1, x2, y2) {
  bolts.spawn(x1, y1, x2, y2, {
    color: '${color}',
    rainbow: ${rainbow},
    flyDuration: ${flyDuration},
    jumpArcScale: ${jumpArcScale},
    duration: ${duration},
    onImpact: () => {
      // Trigger hit spark, damage, or sound right as the bolt strikes
    },
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  bolts.update(dt);
  bolts.render(ctx, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);`;
}

/**
 * Package the standalone ES module source into a single zero-dependency runnable HTML demo file.
 */
export function generateLightningStandaloneHtml(moduleSource, options = {}) {
  const color = options.color || '#00f5ff';
  const rainbow = Boolean(options.rainbow);
  const flyDuration = Number.isFinite(options.flyDuration) ? options.flyDuration : 0.3;
  const jumpArcScale = Number.isFinite(options.jumpArcScale) ? options.jumpArcScale : 1;
  const duration = Number.isFinite(options.duration) ? options.duration : 0.88;
  const safeModule = String(moduleSource || '')
    .replace(/<\/script>/gi, '<\\/script>')
    .replace(/^export\s+/gm, '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lightning Bolt VFX — Standalone Export</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #090617; color: #f4f7ff; font-family: system-ui, sans-serif; overflow: hidden; }
    canvas { display: block; width: 100vw; height: 100vh; cursor: crosshair; }
    .hint { position: fixed; left: 16px; bottom: 16px; padding: 8px 14px; border-radius: 10px; background: rgba(18, 14, 42, 0.8); border: 1px solid rgba(120, 220, 255, 0.3); font-size: 13px; pointer-events: none; }
  </style>
</head>
<body>
  <canvas id="fx"></canvas>
  <div class="hint">Click or tap anywhere to fire a jumping neon lightning bolt</div>
  <script type="module">
${safeModule}

const canvas = document.getElementById('fx');
const ctx = canvas.getContext('2d');
const bolts = new LightningBoltSystem();

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

canvas.addEventListener('pointerdown', (e) => {
  bolts.spawn(window.innerWidth * 0.5, window.innerHeight * 0.5, e.clientX, e.clientY, {
    color: '${color}',
    rainbow: ${rainbow},
    flyDuration: ${flyDuration},
    jumpArcScale: ${jumpArcScale},
    duration: ${duration},
  });
});

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ctx.fillStyle = '#090617';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  bolts.update(dt);
  bolts.render(ctx, now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
  </script>
</body>
</html>
`;
}
