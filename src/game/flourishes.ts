import { computeFishSplashDroplets } from './vfxPolish';
import { drawSkyGlow, drawSkyStar, drawSkyStreak, drawSkyTrail } from './skyVfx';

/**
 * Light shows for the moments that are not blasts: a goal met, a dragon freed, two specials combined.
 * - `burst`: turning sunrays, with comets that fly out and leave twinkling stars.
 * - `fountain`: comets thrown up from `y` that arc over and fall.
 * - `swirl`: comets sweeping round the centre in spiral arms.
 * - `fuse`: light drawn into the centre, which then bursts.
 * - `splash`: curling water and ripples where a fish touches down.
 * - `dart`: comets leaving in both directions along `angle`.
 */
export type FlourishKind = 'burst' | 'fountain' | 'swirl' | 'fuse' | 'dart' | 'splash';

export interface Flourish {
  kind: FlourishKind;
  x: number;
  y: number;
  /** How far the light reaches. */
  r: number;
  colors: readonly string[];
  /** Comets at full particles. Lighter settings draw half. */
  count: number;
  angle?: number;
  /** Negative while waiting to start. */
  life: number;
  maxLife: number;
}

export const MAX_FLOURISHES = 10;

const TAU = Math.PI * 2;
/** Fainter than this, a wide layer costs drawing time and is barely seen. */
const FAINT = 0.07;
/** Share of a `fuse` spent drawing light in. */
const GATHER = 0.32;
type Paint = CanvasRenderingContext2D;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number, power: number) => 1 - Math.pow(1 - clamp01(t), power);
/** Repeatable scatter from 0 to 1, so every frame agrees on where a comet is going. */
const scatter = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function drawBurst(c: Paint, f: Flourish, u: number, alpha: number, count: number, full: boolean): void {
  const { x, y, r, colors } = f;
  const open = easeOut(u, 2.6);
  c.globalAlpha = alpha * (1 - u) ** 2 * 0.36;
  if (c.globalAlpha > FAINT) drawSkyGlow(c, x, y, r * (0.4 + open * 0.35), colors[0]);

  const rays = full ? 10 : 6;
  for (let i = 0; i < rays; i++) {
    const long = i % 2 === 0;
    c.globalAlpha = alpha * (1 - u) ** 1.5 * (long ? 0.6 : 0.4);
    if (c.globalAlpha < FAINT) break;
    drawSkyStreak(
      c, x, y, (i / rays) * TAU + u * 0.5, r * (0.1 + open * 0.2), r * (long ? 0.95 : 0.68) * (0.4 + open * 0.6),
      r * 0.05 * (1 - u * 0.4), colors[i % colors.length],
    );
  }

  for (let i = 0; i < count; i++) {
    const ang = ((i + (scatter(i, 1) - 0.5) * 0.7) / count) * TAU;
    const reach = r * (0.62 + scatter(i, 2) * 0.42);
    const color = colors[i % colors.length];
    const at = reach * easeOut(u * 1.25, 3);
    // Pieces sink a little once they have lost their speed
    const px = x + Math.cos(ang) * at;
    const py = y + Math.sin(ang) * at + r * 0.22 * u * u;
    const speed = Math.max(0, 1 - u * 1.25);
    if (speed > 0.05) {
      c.globalAlpha = alpha * Math.min(1, speed * 1.8);
      drawSkyTrail(c, px, py, ang, reach * 0.6 * speed, r * 0.05 * (0.6 + speed * 0.4), color);
    }
    const twinkle = 0.7 + 0.3 * Math.sin(u * 26 + i * 2.3);
    c.globalAlpha = alpha * clamp01((1 - u) * 2.2) * twinkle;
    drawSkyStar(c, px, py, r * (0.1 + scatter(i, 3) * 0.07) * Math.min(1, u * 5), ang + u * 2, color);
  }
  // Crisp expanding inner ignition halo & central star sparkle on burst
  if (u < 0.55) {
    const core = 1 - u / 0.55;
    c.globalAlpha = alpha * core * 0.9;
    drawSkyStar(c, x, y, r * (0.28 + open * 0.22) * core, u * 1.4, '#ffffff');
  }
}

function drawFountain(c: Paint, f: Flourish, u: number, alpha: number, count: number): void {
  const { x, y, r, colors } = f;
  c.globalAlpha = alpha * (1 - u) ** 1.5 * 0.72;
  drawSkyGlow(c, x, y, r * 0.52, colors[0]);
  drawSkyStreak(c, x, y, -Math.PI / 2, 0, r * (0.35 + easeOut(u * 1.5, 2) * 0.9), r * 0.11 * (1 - u * 0.55), colors[0]);
  drawSkyStar(c, x, y, r * 0.24 * Math.max(0.1, 1 - u * 1.3), u * 2.1, '#ffffff');
  for (let i = 0; i < count; i++) {
    // Leaves in a quick fan stream
    const start = (i / count) * 0.28;
    const t = (u - start) / (1 - start);
    if (t <= 0) continue;
    // Wide even parabolic fan from side to side
    const side = ((((i * (count % 7 ? 7 : 5)) % count) + scatter(i, 1)) / count - 0.5) * 2;
    const drift = side * r * 1.18;
    const rise = r * (0.82 + scatter(i, 2) * 0.34) * (1 - side * side * 0.22);
    // Highest at t = 0.52
    const px = x + drift * t;
    const py = y - rise * (1 - ((t - 0.52) / 0.52) ** 2);
    const vx = drift;
    const vy = (2 * rise * (t - 0.52)) / 0.52 ** 2;
    const color = colors[i % colors.length];
    c.globalAlpha = alpha * clamp01((1 - t) * 2.2);
    drawSkyTrail(c, px, py, Math.atan2(vy, vx), Math.max(r * 0.18, Math.hypot(vx, vy) * 0.14), r * 0.062, color);
    drawSkyStar(c, px, py, r * (0.14 + (i % 2) * 0.04) * (0.72 + 0.28 * Math.sin(u * 24 + i)), u * 5 + i, i % 2 === 0 ? '#ffffff' : color);
  }
}

/** The surface stays at the landing point as the fish springs away. */
function drawSplash(c: Paint, f: Flourish, u: number, alpha: number, count: number, full: boolean): void {
  const { x, y, r, colors } = f;
  const radius = 0.18 + 0.84 * easeOut(u, 2.4);
  const fade = alpha * (1 - u * u);
  c.translate(x, y);
  c.scale(r, r);
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    // A low outer ripple and a smaller delayed reflection.
    for (let ring = 0; ring < (full ? 2 : 1); ring++) {
      const width = radius - ring * 0.22;
      if (width <= 0) continue;
      c.globalAlpha = fade * (ring ? 0.6 : 1);
      c.beginPath();
      c.ellipse(0, 0, width, width * 0.24, 0, -0.88 + u * 0.65, 1.44 - u * 0.4);
      c.lineWidth = (ring ? 0.035 : 0.066) * (1 - u * 0.7);
      c.strokeStyle = colors[0];
      c.stroke();
      c.lineWidth *= 0.48;
      c.strokeStyle = '#dfffff';
      c.stroke();
    }

    // Curl up, then fall back into the ripple, leaving the middle clear.
    const t = clamp01(u / 0.68);
    if (t < 1) {
      const crest = 4 * t * (1 - t);
      const tip = 0.28 + t * 0.54;
      const h = crest * (side > 0 ? 0.48 : 0.39);
      c.globalAlpha = fade * crest;
      c.beginPath();
      c.moveTo(0.1 + 0.3 * t, 0.04);
      c.quadraticCurveTo(tip - 0.1, -h * 0.18, tip, -h);
      c.quadraticCurveTo(tip + 0.08, -h * 0.6, tip + 0.02, -h * 0.28);
      c.quadraticCurveTo(tip + 0.14, -h * 0.58, tip + 0.22, -h * 0.53);
      c.quadraticCurveTo(tip + 0.1, -h * 0.24, tip + 0.07, 0.02);
      c.quadraticCurveTo(tip - 0.06, 0.14, 0.1 + 0.3 * t, 0.04);
      c.fillStyle = colors[0];
      c.fill();
      c.strokeStyle = colors[1];
      c.lineWidth = 0.035;
      c.stroke();
      c.beginPath();
      c.moveTo(0.16 + t * 0.3, 0.02);
      c.quadraticCurveTo(tip - 0.06, -h * 0.2, tip, -h * 0.88);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 0.023;
      c.stroke();
    }
    c.restore();
  }
  // Fine bright beads separate from the two crests, plus a soft central splash ripple shimmer.
  const drops = computeFishSplashDroplets(u, x * 0.07 + y * 0.05, count);
  for (const d of drops) {
    const dx = Math.sign(d.dxRatio) * 0.23 + d.dxRatio * 1.45;
    const dy = d.dyRatio * 3.1;
    c.globalAlpha = alpha * d.alpha;
    c.beginPath();
    c.arc(dx, dy, d.radiusRatio * 1.15, 0, TAU);
    c.fillStyle = d.isHighlight ? '#ffffff' : colors[1];
    c.fill();
  }
  c.globalAlpha = fade * 0.6;
  c.beginPath();
  c.ellipse(0, 0, radius * 0.58, radius * 0.13, 0, 0, TAU);
  c.strokeStyle = '#ffffff';
  c.lineWidth = 0.025 * (1 - u * 0.5);
  c.stroke();
}

function drawSwirl(c: Paint, f: Flourish, u: number, alpha: number, count: number): void {
  const { x, y, r, colors } = f;
  const fade = Math.min(1, u * 6) * clamp01((1 - u) * 2.1);
  const arms = Math.min(colors.length, 6);
  const turn = easeOut(u, 1.65) * TAU * 0.72;
  const open = 0.42 + easeOut(u, 1.9) * 0.62;

  // Soft luminous central swirl bloom + twinkling center star
  c.globalAlpha = alpha * fade * 0.48;
  drawSkyGlow(c, x, y, r * 0.46, colors[0]);
  c.globalAlpha = alpha * fade * 0.88;
  drawSkyStar(c, x, y, r * 0.24 * (0.8 + 0.2 * Math.sin(u * 20)), -u * 3.2, '#ffffff');

  // Sweeping luminous spiral ribbon arms + star-tipped comet heads
  c.lineCap = 'round';
  for (let arm = 0; arm < arms; arm++) {
    const color = colors[arm % colors.length];
    const baseAng = (arm / arms) * TAU + turn;
    c.globalAlpha = alpha * fade * 0.82;
    c.strokeStyle = color;
    c.lineWidth = Math.max(1.8, r * 0.056 * (1 - u * 0.35));
    c.beginPath();
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const fAlong = s / steps;
      const dist = r * (0.14 + fAlong * 0.86) * open;
      const ang = baseAng - fAlong * 1.35;
      const px = x + Math.cos(ang) * dist;
      const py = y + Math.sin(ang) * dist;
      if (s === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();

    // Inner bright specular filament on the outer half of each arm
    const tipDist = r * open;
    const tipAng = baseAng - 1.35;
    const tx = x + Math.cos(tipAng) * tipDist;
    const ty = y + Math.sin(tipAng) * tipDist;
    c.globalAlpha = alpha * fade;
    drawSkyTrail(c, tx, ty, tipAng + Math.PI / 2 - 0.55, r * 0.46 * (1 - u * 0.25), r * 0.068, color);
    drawSkyStar(c, tx, ty, r * 0.16 * (0.78 + 0.22 * Math.sin(u * 22 + arm)), u * 4 + arm, arm % 2 === 0 ? '#ffffff' : color);
  }

  // Orbiting micro spark motes matching requested count
  for (let i = 0; i < count; i++) {
    const arm = i % arms;
    const along = 0.35 + scatter(i, 4) * 0.62;
    const dist = r * along * open;
    const ang = (arm / arms) * TAU + turn - along * 1.35 + (scatter(i, 7) - 0.5) * 0.24;
    c.globalAlpha = alpha * fade * 0.76;
    drawSkyStar(c, x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, r * 0.08, ang, '#ffffff');
  }
}

function drawGather(c: Paint, f: Flourish, t: number, alpha: number, count: number): void {
  const { x, y, r, colors } = f;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * TAU + t * 1.6;
    const dist = r * 0.8 * (1 - t * t);
    c.globalAlpha = alpha * Math.min(1, t * 5);
    drawSkyTrail(
      c, x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, ang + Math.PI * 0.82, r * 0.32, r * 0.04, colors[i % colors.length],
    );
  }
  c.globalAlpha = alpha * t;
  drawSkyGlow(c, x, y, r * (0.2 + t * 0.25), colors[0]);
}

function drawDart(c: Paint, f: Flourish, u: number, alpha: number, count: number): void {
  const { x, y, r, colors, angle = 0 } = f;
  const at = easeOut(u, 2.8);
  c.globalAlpha = alpha * (1 - u) ** 1.4 * 0.85;
  drawSkyStreak(c, x, y, angle, -r * at, r * at, r * 0.09 * (1 - u * 0.6), colors[0]);
  for (let i = 0; i < count; i++) {
    const heading = angle + (i % 2) * Math.PI;
    const lane = (scatter(i, 1) - 0.5) * r * 0.34;
    const reach = r * (0.55 + scatter(i, 2) * 0.5) * at;
    const px = x + Math.cos(heading) * reach - Math.sin(angle) * lane;
    const py = y + Math.sin(heading) * reach + Math.cos(angle) * lane;
    c.globalAlpha = alpha * clamp01((1 - u) * 1.8);
    drawSkyTrail(c, px, py, heading, r * 0.42 * (1 - u), r * 0.055 * (1 - u * 0.4), colors[i % colors.length]);
    drawSkyStar(c, px, py, r * 0.13 * (1 - u * 0.5), u * 3 + i, colors[i % colors.length]);
  }
  c.globalAlpha = alpha * clamp01(1 - u * 1.8);
  drawSkyStar(c, x, y, r * 0.5, u, colors[0]);
}

export function drawFlourish(c: Paint, f: Flourish, full: boolean): void {
  const u = f.life / f.maxLife;
  if (!(u >= 0 && u < 1) || !(f.r > 0)) return;
  const count = full ? f.count : Math.ceil(f.count / 2);
  const alpha = c.globalAlpha;
  c.save();
  switch (f.kind) {
    case 'burst': drawBurst(c, f, u, alpha, count, full); break;
    case 'fountain': drawFountain(c, f, u, alpha, count); break;
    case 'swirl': drawSwirl(c, f, u, alpha, count); break;
    case 'splash': drawSplash(c, f, u, alpha, count, full); break;
    case 'dart': drawDart(c, f, u, alpha, count); break;
    case 'fuse':
      if (u < GATHER) drawGather(c, f, u / GATHER, alpha, count);
      else drawBurst(c, f, (u - GATHER) / (1 - GATHER), alpha, count, full);
  }
  c.restore();
}
