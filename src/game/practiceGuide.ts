import {
  PRACTICE_DEMO_SECONDS,
  PRACTICE_RESET_SECONDS,
  PRACTICE_SWIPE_SECONDS,
  type TutorialSwipePhase,
} from './animation';
import type { CandyColor, GridCell, GridPos, PracticeBlast, SpecialType } from './types';

type Paint = CanvasRenderingContext2D;

/** `#rrggbb` as a see-through color, for gradients that fade to nothing without turning gray. */
const fadeColor = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

/** Round glow, `alpha` at its center and nothing at its edge. */
function drawSoftGlow(ctx: Paint, x: number, y: number, radius: number, color: string, alpha: number) {
  if (!(radius > 0.5 && alpha > 0.01)) return;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, fadeColor(color, Math.min(1, alpha)));
  glow.addColorStop(0.45, fadeColor(color, Math.min(1, alpha) * 0.5));
  glow.addColorStop(1, fadeColor(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

// The fingertip is the local origin. The palm rocks independently so it never
// changes which candy the finger touches, even on a reversed or vertical swipe.
export function practicePointerPose(phase: TutorialSwipePhase, dx: number, dy: number) {
  const glide = phase.glideU;
  const lift = Math.sin(glide * Math.PI);
  const press = Math.sin(phase.pressRing * Math.PI);
  const release = phase.releaseRing;
  return {
    lift,
    x: dx * glide + 0.12 + 0.07 * lift + release * 0.12,
    y: dy * glide + 0.12 - 0.06 * lift + 0.06 * press + release * 0.08,
    scale: phase.pointerScale * (1 - 0.1 * press),
    angle: -0.45 + (dx * 0.18 - dy * 0.1) * lift + press * 0.1,
    alpha: phase.pointerAlpha * (1 - release * release),
    preview: Math.min(1, glide * 3) * (1 - release * release),
  };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** 0 -> 1 with a small overshoot, so candies pop into place instead of just growing. */
const springIn = (u: number) => {
  const k = clamp01(u) - 1;
  return 1 + 2.7 * k * k * k + 1.7 * k * k;
};

export interface PracticeDemoState {
  /** Scale of the matched candies: swell, vanish, then spring back in for the next loop. */
  matchScale: number;
  /** Scale of the candy that was swapped out of the way. */
  displacedScale: number;
  /** Scale of the special candy the match creates. */
  resultScale: number;
  /** 0-1 progress of the clearing burst; 0 when it is not playing. */
  burstU: number;
  /** 0-1 progress of the bright line joining the matched candies; 0 when it is not playing. */
  flashU: number;
  /** 0-1 progress of the matched candies streaming into the special they make. */
  mergeU: number;
  /** 0-1 progress of the ring thrown off as that stream arrives. */
  arriveU: number;
  /** The arrow and track step aside while the result is on screen. */
  cueAlpha: number;
}

const CLEAR_START = 1.3;
const CLEAR_END = 1.54;
const BURST_START = 1.4;
const BURST_END = 2.05;
const RESULT_START = 1.53;
const RESULT_OUT = 2.34;
const HOME_END = 2.78;
const FLASH_START = 1.14;
const FLASH_END = 1.62;
const MERGE_START = 1.34;
const MERGE_END = 1.64;
const ARRIVE_END = 2.08;

/** 0 outside the window, otherwise how far through it `t` is. */
const span = (t: number, start: number, end: number) =>
  t > start && t < end ? (t - start) / (end - start) : 0;

/** What follows the swipe: the match clears, its special candy appears, and the board resets. */
export function computePracticeDemo(timeRaw: number): PracticeDemoState {
  const time = Number.isFinite(timeRaw) ? timeRaw : 0;
  const t = ((time % PRACTICE_DEMO_SECONDS) + PRACTICE_DEMO_SECONDS) % PRACTICE_DEMO_SECONDS;
  const effects = {
    flashU: span(t, FLASH_START, FLASH_END),
    mergeU: span(t, MERGE_START, MERGE_END),
    arriveU: span(t, MERGE_END, ARRIVE_END),
  };
  if (t < CLEAR_START) {
    return { ...effects, matchScale: 1, displacedScale: 1, resultScale: 0, burstU: 0, cueAlpha: 1 };
  }
  const home = clamp01((t - PRACTICE_RESET_SECONDS) / (HOME_END - PRACTICE_RESET_SECONDS));
  if (t >= PRACTICE_RESET_SECONDS) {
    const scale = Math.max(0, springIn(home));
    return { ...effects, matchScale: scale, displacedScale: scale, resultScale: 0, burstU: 0, cueAlpha: home };
  }
  const clear = clamp01((t - CLEAR_START) / (CLEAR_END - CLEAR_START));
  const leave = clamp01((t - RESULT_OUT) / (PRACTICE_RESET_SECONDS - RESULT_OUT));
  const burst = (t - BURST_START) / (BURST_END - BURST_START);
  return {
    ...effects,
    matchScale: clear < 0.35 ? 1 + (clear / 0.35) * 0.2 : 1.2 * (1 - (clear - 0.35) / 0.65),
    displacedScale: 1 - leave,
    resultScale: Math.max(0, springIn((t - RESULT_START) / 0.3)) * (1 - leave),
    burstU: burst > 0 && burst < 1 ? burst : 0,
    cueAlpha: clamp01(1 - (t - CLEAR_START) / (PRACTICE_SWIPE_SECONDS - CLEAR_START)),
  };
}

/** Where a matched candy, and the comet it becomes, is on its way into the special. In cells. */
export function practiceMergePoint(uRaw: number, dx: number, dy: number): { x: number; y: number } {
  const u = clamp01(uRaw);
  // Hangs back, then snaps in, so it reads as being pulled.
  const eased = u * u * (2.2 - 1.2 * u);
  const length = Math.hypot(dx, dy) || 1;
  const bow = Math.sin(Math.PI * eased) * 0.28;
  return { x: dx * eased - (dy / length) * bow, y: dy * eased + (dx / length) * bow };
}

export interface PracticeCellPose {
  /** Offset from the candy's own cell, in cells. */
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
}

/**
 * One matched candy after the swipe. With `toward` (the offset to a new special) it is pulled in
 * along its comet's path; without it, it pops in place, in order of `distance` from the landing.
 * Either way it springs back in the same order for the next loop.
 */
export function computePracticeCellPose(
  timeRaw: number, distance: number, toward: { dx: number; dy: number } | null,
): PracticeCellPose {
  const time = Number.isFinite(timeRaw) ? timeRaw : 0;
  const t = ((time % PRACTICE_DEMO_SECONDS) + PRACTICE_DEMO_SECONDS) % PRACTICE_DEMO_SECONDS;
  const still = (scale: number): PracticeCellPose => ({ dx: 0, dy: 0, scaleX: scale, scaleY: scale });
  if (t >= PRACTICE_RESET_SECONDS) {
    const wait = Math.min(0.16, distance * 0.05);
    return still(Math.max(0, springIn((t - PRACTICE_RESET_SECONDS - wait) / 0.28)));
  }
  if (t < CLEAR_START) return still(1);
  if (toward) {
    const u = clamp01((t - MERGE_START) / (MERGE_END - MERGE_START));
    if (u >= 1) return still(0);
    const { x, y } = practiceMergePoint(u, toward.dx, toward.dy);
    const swell = 1 + 0.16 * Math.sin(Math.PI * clamp01((t - CLEAR_START) / 0.14));
    const scale = swell * (1 - 0.82 * u * u);
    const stretch = 0.22 * Math.sin(Math.PI * u) * (Math.abs(toward.dx) >= Math.abs(toward.dy) ? 1 : -1);
    return { dx: x, dy: y, scaleX: scale * (1 + stretch), scaleY: scale * (1 - stretch) };
  }
  const k = clamp01((t - CLEAR_START - Math.min(0.16, distance * 0.05)) / (CLEAR_END - CLEAR_START));
  const scale = k < 0.35 ? 1 + (k / 0.35) * 0.2 : 1.2 * (1 - (k - 0.35) / 0.65);
  const squash = 0.14 * Math.sin(Math.PI * Math.min(1, k / 0.5));
  return { dx: 0, dy: 0, scaleX: scale * (1 + squash), scaleY: scale * (1 - squash) };
}

/** Jelly wobble of the new special as the comets hit it. Added to its width, taken from its height. */
export function practiceArrivalSquash(arriveU: number): number {
  if (!(arriveU > 0 && arriveU < 1)) return 0;
  return 0.2 * Math.sin(arriveU * Math.PI * 4) * Math.pow(1 - arriveU, 1.6);
}

/** The player's own guided match, replayed with the light, comets and ring the demo showed. */
export interface PracticeWin {
  /** Where the match landed, and where a new special appears. */
  target: GridPos;
  cells: readonly GridPos[];
  edges: ReadonlyArray<{ a: GridPos; b: GridPos }>;
  color: CandyColor;
  /** The special the match made, if the lesson makes one. */
  special: SpecialType | null;
  life: number;
}

export const PRACTICE_WIN_SECONDS = 1.4;

/** Timeline of the player's own match. It overlaps the real pop, so nothing waits for it. */
export function computePracticeWin(lifeRaw: number) {
  const life = Number.isFinite(lifeRaw) ? lifeRaw : PRACTICE_WIN_SECONDS;
  const raysOut = clamp01((life - 1) / (PRACTICE_WIN_SECONDS - 1));
  return {
    // Starts partly lit, because the candies are already lined up, and is gone before new ones land.
    flashU: life >= 0 && life < 0.24 ? 0.25 + 0.75 * (life / 0.24) : 0,
    mergeU: span(life, 0.08, 0.46),
    arriveU: span(life, 0.46, 0.92),
    rays: Math.max(0, springIn((life - 0.36) / 0.3)) * (1 - raysOut),
  };
}

/** The new special can drop as the board settles, so its effects follow it down the column. */
export function findPracticeWinSpot(
  grid: GridCell[][], target: GridPos, special: SpecialType | null,
): GridPos {
  if (special) {
    for (let row = target.row; row < grid.length; row++) {
      const candy = grid[row]?.[target.col]?.candy;
      if (candy?.special === special) return { row: candy.y, col: candy.x };
    }
  }
  return target;
}

const WIN_CALLOUTS: Partial<Record<SpecialType, string>> = {
  'striped-h': 'STRIPED CANDY!',
  'striped-v': 'STRIPED CANDY!',
  wrapped: 'WRAPPED CANDY!',
  fish: 'SWEDISH FISH!',
  'color-bomb': 'COLOR BOMB!',
};

/** Names what the player just made. */
export const practiceWinCallout = (special: SpecialType | null) =>
  (special && WIN_CALLOUTS[special]) || 'GREAT SWIPE!';

const DENY_SECONDS = 0.5;

/** Quick sideways "no" for a candy the lesson did not ask for, in cells. */
export function computePracticeDenyShake(life: number): number {
  if (!(life >= 0 && life < DENY_SECONDS)) return 0;
  const left = 1 - life / DENY_SECONDS;
  return Math.sin(life * 41) * 0.19 * left;
}

/** How brightly a refused candy stands out from the dimmed board, fading as it settles. */
export function computePracticeDenyGlow(life: number): number {
  if (!(life >= 0 && life < DENY_SECONDS)) return 0;
  return Math.min(1, 1.6 * (1 - life / DENY_SECONDS));
}

/** One cleared candy: a flash, a thin snapping ring, and candy shards tumbling out under gravity. */
export function drawPracticeBurst(
  ctx: Paint, x: number, y: number, size: number, uRaw: number, color: string, seed: number,
) {
  const u = clamp01(uRaw);
  if (u <= 0 || u >= 1) return;
  const out = 1 - Math.pow(1 - u, 2.6);
  const fade = Math.pow(1 - u, 1.2);
  ctx.save();
  ctx.translate(x, y);

  const flash = clamp01(1 - u / 0.4);
  drawSoftGlow(ctx, 0, 0, size * (0.4 + out * 0.4), '#ffffff', flash * 0.9);

  ctx.globalAlpha = fade * 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, size * (0.2 + out * 0.42), 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, size * 0.11 * (1 - u) * (1 - u));
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(0.5, size * 0.045 * (1 - u) * (1 - u));
  ctx.stroke();

  for (let i = 0; i < 9; i++) {
    const angle = seed * 0.7 + (i * Math.PI * 2) / 9;
    // Uneven throws, so the pieces do not travel as one circle.
    const vary = 0.5 + 0.5 * Math.sin(seed * 2.3 + i * 4.1);
    const glint = i % 3 === 0;
    // They break off the ring's edge; starting at the center would look like a spoked wheel.
    const reach = size * (0.26 + out * (glint ? 0.5 : 0.22 + vary * 0.36));
    ctx.save();
    ctx.translate(Math.cos(angle) * reach, Math.sin(angle) * reach + size * 0.42 * u * u);
    ctx.globalAlpha = fade * Math.min(1, u * 6);
    if (glint) {
      ctx.rotate(angle + u * 2.4);
      drawFourPointGlint(ctx, size * 0.18 * (1 - u * 0.55), '#fde047');
      drawFourPointGlint(ctx, size * 0.11 * (1 - u * 0.55), '#ffffff');
    } else {
      const r = size * (0.07 + vary * 0.045) * (1 - u * 0.45);
      ctx.rotate(angle + u * (i % 2 === 0 ? 7 : -7));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.7);
      ctx.lineTo(r * 0.7, -r);
      ctx.lineTo(r, r * 0.6);
      ctx.lineTo(-r * 0.5, r);
      ctx.closePath();
      ctx.fill();
      // Lit top edge of the shard.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.7);
      ctx.lineTo(r * 0.7, -r);
      ctx.lineTo(-r * 0.1, -r * 0.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Light that races out from `origin` through the candies that lined up, so the match reads before
 * they pop. It stays see-through: the candies are the lesson.
 */
export function drawPracticeMatchLine(
  ctx: Paint, originX: number, originY: number, size: number,
  edges: ReadonlyArray<{ a: GridPos; b: GridPos }>, uRaw: number, color: string, origin: GridPos,
) {
  const u = clamp01(uRaw);
  if (u <= 0 || u >= 1 || edges.length === 0) return;
  const strength = Math.sin(Math.PI * u);
  const steps = (p: GridPos) => Math.abs(p.row - origin.row) + Math.abs(p.col - origin.col);
  let farthest = 1;
  for (const { a, b } of edges) farthest = Math.max(farthest, steps(a), steps(b));
  const front = (1 - Math.pow(1 - clamp01(u / 0.5), 2)) * farthest;

  const heads: Array<{ x: number; y: number }> = [];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const { a, b } of edges) {
    const [near, far] = steps(a) <= steps(b) ? [a, b] : [b, a];
    const lit = clamp01(front - steps(near));
    if (lit <= 0) continue;
    const x = originX + (near.col + 0.5) * size;
    const y = originY + (near.row + 0.5) * size;
    const hx = x + (far.col - near.col) * size * lit;
    const hy = y + (far.row - near.row) * size * lit;
    ctx.moveTo(x, y);
    ctx.lineTo(hx, hy);
    if (lit < 1) heads.push({ x: hx, y: hy });
  }
  // One path per layer, so joints do not stack into bright dots.
  for (const [width, stroke, alpha] of [
    [0.7, color, 0.16], [0.46, color, 0.24], [0.2, '#fff7cc', 0.5], [0.07, '#ffffff', 1],
  ] as const) {
    ctx.globalAlpha = alpha * strength;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = size * width * (0.5 + 0.5 * strength);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const { x, y } of heads) {
    drawSoftGlow(ctx, x, y, size * 0.4, '#ffffff', 0.85);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(u * 6);
    drawFourPointGlint(ctx, size * 0.3, '#ffffff');
    ctx.restore();
  }
  ctx.restore();
}

/** How far behind its head, in progress, a comet's tail ends. */
const COMET_TAIL = 0.42;
const COMET_JOINTS = 8;

/**
 * Comets from each matched cell into the cell where the special appears, then a flash, ring and
 * sparks as they land: this is what shows the player that the match is what made the special.
 */
export function drawPracticeMerge(
  ctx: Paint, originX: number, originY: number, size: number,
  cells: readonly GridPos[], target: GridPos, mergeU: number, arriveU: number, color: string,
) {
  const tx = originX + (target.col + 0.5) * size;
  const ty = originY + (target.row + 0.5) * size;
  ctx.save();
  const u = clamp01(mergeU);
  if (u > 0 && u < 1) {
    const show = Math.min(1, u * 5);
    for (const cell of cells) {
      if (cell.row === target.row && cell.col === target.col) continue;
      const sx = originX + (cell.col + 0.5) * size;
      const sy = originY + (cell.row + 0.5) * size;
      const joints = Array.from({ length: COMET_JOINTS + 1 }, (_, k) =>
        practiceMergePoint(u - (k / COMET_JOINTS) * COMET_TAIL, target.col - cell.col, target.row - cell.row));
      // A single tapered ribbon per layer, widest at the head and gone at the tail.
      for (const [width, fill, alpha] of [[0.17, color, 0.8], [0.08, '#ffffff', 0.95]] as const) {
        ctx.beginPath();
        const edge: Array<[number, number]> = [];
        for (let k = 0; k <= COMET_JOINTS; k++) {
          const ahead = joints[Math.max(0, k - 1)];
          const behind = joints[Math.min(COMET_JOINTS, k + 1)];
          const run = Math.hypot(ahead.x - behind.x, ahead.y - behind.y) || 1;
          const half = width * (1 - k / COMET_JOINTS);
          const nx = (-(ahead.y - behind.y) / run) * half;
          const ny = ((ahead.x - behind.x) / run) * half;
          ctx.lineTo(sx + (joints[k].x + nx) * size, sy + (joints[k].y + ny) * size);
          edge.push([sx + (joints[k].x - nx) * size, sy + (joints[k].y - ny) * size]);
        }
        for (let k = COMET_JOINTS; k >= 0; k--) ctx.lineTo(edge[k][0], edge[k][1]);
        ctx.closePath();
        ctx.globalAlpha = alpha * show;
        ctx.fillStyle = fill;
        ctx.fill();
      }
      const hx = sx + joints[0].x * size;
      const hy = sy + joints[0].y * size;
      ctx.globalAlpha = show;
      drawSoftGlow(ctx, hx, hy, size * 0.42, '#fff7cc', 0.8 * u);
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(u * 5);
      drawFourPointGlint(ctx, size * (0.14 + 0.16 * u), '#ffffff');
      ctx.restore();
    }
  }
  const ring = clamp01(arriveU);
  if (ring > 0 && ring < 1) {
    const out = 1 - Math.pow(1 - ring, 2.6);
    ctx.globalAlpha = 1;
    drawSoftGlow(ctx, tx, ty, size * (0.7 + out * 0.5), '#ffffff', clamp01(1 - ring / 0.35) * 0.95);
    ctx.globalAlpha = Math.pow(1 - ring, 1.3);
    ctx.beginPath();
    ctx.arc(tx, ty, size * (0.4 + 0.85 * out), 0, Math.PI * 2);
    for (const [width, stroke] of [[0.13, color], [0.05, '#ffffff']] as const) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(0.8, size * width * (1 - ring));
      ctx.stroke();
    }
    // Sparks thrown past the ring, thinning out as they slow down.
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 + 0.3;
      const reach = size * (0.45 + out * (i % 2 === 0 ? 1.1 : 0.8));
      ctx.save();
      ctx.translate(tx + Math.cos(angle) * reach, ty + Math.sin(angle) * reach + size * 0.2 * ring * ring);
      ctx.rotate(angle);
      ctx.scale(1 + 1.6 * (1 - ring), 1);
      drawFourPointGlint(ctx, size * 0.13 * (1 - ring * 0.6), i % 2 === 0 ? '#ffffff' : '#fde047');
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Soft sunburst behind the special a lesson teaches: two sets of rays turning against each other. */
export function drawPracticeResultRays(
  ctx: Paint, x: number, y: number, size: number, strength: number, time: number,
) {
  if (strength <= 0.02) return;
  const alpha = Math.min(1, strength);
  ctx.save();
  ctx.translate(x, y);
  drawSoftGlow(ctx, 0, 0, size * 0.95 * strength, '#fde047', 0.6 * alpha);
  for (const [count, reach, half, spin, tint, peak] of [
    [8, 1.3, 0.17, 0.7, '#fde047', 0.85], [8, 0.98, 0.1, -0.5, '#ffffff', 0.9],
  ] as const) {
    const far = size * reach * strength * (1 + 0.05 * Math.sin(time * 5 + count * spin));
    // Shared by the whole set, so a sunburst costs three gradients rather than one per ray.
    const light = ctx.createRadialGradient(0, 0, size * 0.2 * strength, 0, 0, far);
    light.addColorStop(0, fadeColor(tint, peak * alpha));
    light.addColorStop(0.5, fadeColor(tint, peak * alpha * 0.55));
    light.addColorStop(1, fadeColor(tint, 0));
    ctx.fillStyle = light;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = time * spin + (i * Math.PI * 2) / count;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - half) * far, Math.sin(angle - half) * far);
      ctx.lineTo(Math.cos(angle + half) * far, Math.sin(angle + half) * far);
      ctx.closePath();
    }
    ctx.fill();
  }
  ctx.restore();
}

/** After a wrong move, a ring closes in on the candy to use and flashes when it gets there. */
export function drawPracticeSpotlight(
  ctx: Paint, x: number, y: number, size: number, uRaw: number,
) {
  const u = clamp01(uRaw);
  if (u >= 1) return;
  const close = clamp01(u / 0.58);
  const eased = 1 - Math.pow(1 - close, 3);
  const flash = clamp01((u - 0.58) / 0.42);
  const radius = size * (0.6 + (1 - eased) * 2.1 + flash * 0.3);
  const alpha = close < 1 ? 0.35 + eased * 0.65 : 1 - flash;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = Math.max(4.5, size * 0.13);
  ctx.stroke();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = Math.max(3, size * 0.08);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.2, size * 0.028);
  ctx.stroke();
  ctx.restore();
}

/** Where a blast demo has reached, 0-1, for a cell `reach` (0-1) of the way out from its center. */
const blastArrival = (burstU: number, reach: number) => clamp01((burstU - clamp01(reach) * 0.42) / 0.58);

/** How far a cell is from the center of its blast, 0-1. */
export function practiceBlastReach(blast: PracticeBlast, row: number, col: number): number {
  let farthest = 1;
  for (const p of blast.cells) {
    farthest = Math.max(farthest, Math.hypot(p.row - blast.origin.row, p.col - blast.origin.col));
  }
  return Math.hypot(row - blast.origin.row, col - blast.origin.col) / farthest;
}

/** Candies in the blast shrink as it passes, then come back: it is a preview, not a move. */
export function practiceBlastScale(burstU: number, reach: number): number {
  if (!(burstU > 0 && burstU < 1)) return 1;
  return 1 - 0.62 * Math.sin(Math.PI * blastArrival(burstU, reach));
}

/**
 * Preview of what the guided swap sets off: a tint over every candy it will hit while the finger
 * is moving, then the beam, double shockwave or lightning itself.
 */
export function drawPracticeBlast(
  ctx: Paint, originX: number, originY: number, size: number, blast: PracticeBlast,
  tint: number, uRaw: number, color: string, colorOf: (row: number, col: number) => string,
  sparks: boolean, time: number,
) {
  const u = clamp01(uRaw);
  const cx = originX + (blast.origin.col + 0.5) * size;
  const cy = originY + (blast.origin.row + 0.5) * size;
  ctx.save();
  if (tint > 0.01) {
    const strength = Math.min(1, tint);
    ctx.strokeStyle = '#fde047';
    ctx.fillStyle = '#fff3b0';
    for (const p of blast.cells) {
      // Pulses travel out from the special, the way the blast will. The fill stays faint so the
      // candies keep their colors.
      const pulse = 0.5 + 0.5 * Math.sin(time * 7 - practiceBlastReach(blast, p.row, p.col) * 5);
      const inset = 2.5 - pulse;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(
          originX + p.col * size + inset, originY + p.row * size + inset,
          size - inset * 2, size - inset * 2, size * 0.2,
        );
      } else {
        ctx.rect(originX + p.col * size + inset, originY + p.row * size + inset, size - inset * 2, size - inset * 2);
      }
      ctx.globalAlpha = strength * (0.06 + pulse * 0.14);
      ctx.fill();
      ctx.globalAlpha = strength * (0.55 + pulse * 0.45);
      ctx.lineWidth = Math.max(1.4, size * (0.03 + pulse * 0.025));
      ctx.stroke();
    }
  }
  if (u <= 0 || u >= 1) {
    ctx.restore();
    return;
  }
  const out = 1 - Math.pow(1 - Math.min(1, u / 0.55), 3);
  const fade = u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (blast.special === 'striped-h' || blast.special === 'striped-v') {
    const across = blast.special === 'striped-h';
    const along = blast.cells.map((p) => (across ? p.col : p.row));
    const center = across ? cx : cy;
    const start = (across ? originX : originY) + Math.min(...along) * size;
    const end = (across ? originX : originY) + (Math.max(...along) + 1) * size;
    const a = center + (start - center) * out;
    const b = center + (end - center) * out;
    // Drawn along x, then turned for a column: a glow that fades sideways, a core that tapers
    // to a point at both ends, and a star riding each tip.
    ctx.save();
    ctx.translate(cx, cy);
    if (!across) ctx.rotate(Math.PI / 2);
    const from = a - center;
    const to = b - center;
    const half = size * 0.46 * (0.3 + 0.7 * fade);
    const glow = ctx.createLinearGradient(0, -half, 0, half);
    glow.addColorStop(0, fadeColor(color, 0));
    glow.addColorStop(0.5, fadeColor(color, 0.95));
    glow.addColorStop(1, fadeColor(color, 0));
    ctx.globalAlpha = fade;
    ctx.fillStyle = glow;
    ctx.fillRect(from, -half, to - from, half * 2);
    ctx.fillStyle = '#ffffff';
    const core = size * 0.13 * (0.2 + 0.8 * fade);
    ctx.beginPath();
    ctx.moveTo(from, 0);
    ctx.quadraticCurveTo(0, -core * 2, to, 0);
    ctx.quadraticCurveTo(0, core * 2, from, 0);
    ctx.fill();
    for (const tip of [from, to]) {
      drawSoftGlow(ctx, tip, 0, size * 0.5, '#ffffff', 0.8 * fade);
      ctx.save();
      ctx.translate(tip, 0);
      ctx.rotate(u * 8);
      drawFourPointGlint(ctx, size * 0.32 * fade, '#ffffff');
      ctx.restore();
    }
    ctx.restore();
  } else if (blast.special === 'wrapped') {
    // Two waves, because a wrapped candy goes off twice.
    for (const delay of [0, 0.3]) {
      const wave = clamp01((u - delay) / 0.7);
      if (wave <= 0 || wave >= 1) continue;
      const half = size * (0.35 + 1.15 * (1 - Math.pow(1 - wave, 2.4)));
      ctx.globalAlpha = 1;
      drawSoftGlow(ctx, cx, cy, half * 1.25, color, 0.75 * (1 - wave));
      drawSoftGlow(ctx, cx, cy, half * 0.8, '#ffffff', clamp01(1 - wave / 0.45) * 0.95);
      for (const [width, stroke] of [[0.2, color], [0.08, '#ffffff']] as const) {
        ctx.globalAlpha = 1 - wave;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = Math.max(1.5, size * width * (1 - wave * 0.6));
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(cx - half, cy - half, half * 2, half * 2, size * 0.34);
        } else {
          ctx.rect(cx - half, cy - half, half * 2, half * 2);
        }
        ctx.stroke();
      }
    }
  } else {
    // The bolts re-strike a dozen times on the way out instead of growing as one frozen shape.
    const strike = Math.floor(u * 12);
    for (const p of blast.cells) {
      const px = originX + (p.col + 0.5) * size;
      const py = originY + (p.row + 0.5) * size;
      const dx = px - cx;
      const dy = py - cy;
      const length = Math.hypot(dx, dy);
      if (length < size * 0.5) continue;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let k = 1; k <= 3; k++) {
        const t = (k / 4) * out;
        const jag = Math.sin((strike + 1) * 12.9 + k * 7.3 + p.row * 3.1 + p.col * 5.7);
        const side = ((k + strike + p.row + p.col) % 2 ? 1 : -1) * size * (0.1 + 0.12 * Math.abs(jag));
        ctx.lineTo(cx + dx * t - (dy / length) * side, cy + dy * t + (dx / length) * side);
      }
      ctx.lineTo(cx + dx * out, cy + dy * out);
      for (const [width, stroke, alpha] of [[0.12, color, 0.75], [0.045, '#ffffff', 1]] as const) {
        ctx.globalAlpha = alpha * fade;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = Math.max(1.2, size * width);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    drawSoftGlow(ctx, cx, cy, size * (0.7 + 0.12 * Math.sin(u * 40)), color, 0.9 * fade);
    drawSoftGlow(ctx, cx, cy, size * 0.42, '#ffffff', fade);
  }
  ctx.restore();
  if (!sparks) return;
  for (const p of blast.cells) {
    drawPracticeBurst(
      ctx, originX + (p.col + 0.5) * size, originY + (p.row + 0.5) * size, size * 0.82,
      blastArrival(u, practiceBlastReach(blast, p.row, p.col)), colorOf(p.row, p.col), p.row * 3 + p.col,
    );
  }
}

export interface PracticeSwipeVisualState {
  pressAlpha: number;
  pressRadius: number;
  releaseAlpha: number;
  releaseRadius: number;
  trailProgress: number;
  trailAlpha: number;
  chevronWave: number;
}

/**
 * Pure, NaN-safe visual kinematics for the practice swipe guide:
 * fingertip press/release rings, trailing drag beads, and seam arrow pulse.
 */
export function computePracticeSwipeVisualState(
  phase: TutorialSwipePhase,
  holding: boolean,
): PracticeSwipeVisualState {
  const safeGlide = Number.isFinite(phase.glideU) ? Math.max(0, Math.min(1, phase.glideU)) : 0;
  const safePress = Number.isFinite(phase.pressRing) ? Math.max(0, Math.min(1, phase.pressRing)) : 0;
  const safeRelease = Number.isFinite(phase.releaseRing) ? Math.max(0, Math.min(1, phase.releaseRing)) : 0;
  const pressWave = Math.sin(safePress * Math.PI);
  const releaseFade = safeRelease > 0 && safeRelease < 1 ? Math.pow(1 - safeRelease, 1.35) : 0;
  return {
    pressAlpha: holding ? 0 : Math.max(0, pressWave * 0.92),
    pressRadius: 0.16 + safePress * 0.34,
    releaseAlpha: holding ? 0 : Math.max(0, releaseFade * 0.95),
    releaseRadius: 0.14 + safeRelease * 0.42,
    trailProgress: holding ? 1 : safeGlide,
    trailAlpha: holding ? 0.52 : Math.max(0, Math.min(1, safeGlide * 2.2) * (1 - safeRelease * 0.85)),
    chevronWave: Math.sin(safeGlide * Math.PI),
  };
}

function drawFourPointGlint(ctx: Paint, r: number, color: string) {
  if (!Number.isFinite(r) || r <= 0.4) return;
  const inner = r * 0.25;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawGlove(ctx: Paint, lift = 0) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 19);
  ctx.lineTo(-5, 5);
  ctx.bezierCurveTo(-5, -2, 5, -2, 5, 5);
  ctx.lineTo(5, 15);
  ctx.bezierCurveTo(6, 11, 13, 12, 14, 16);
  ctx.bezierCurveTo(16, 13, 22, 15, 22, 19);
  ctx.bezierCurveTo(26, 17, 30, 20, 30, 25);
  ctx.bezierCurveTo(30, 34, 26, 36, 24, 41);
  ctx.lineTo(3, 41);
  ctx.bezierCurveTo(1, 36, -9, 33, -14, 23);
  ctx.bezierCurveTo(-17, 17, -12, 14, -8, 17);
  ctx.lineTo(-5, 20);
  ctx.closePath();
  ctx.strokeStyle = '#431b52';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#d2c7fa';
  ctx.fill();

  ctx.fillStyle = '#fffefa';
  ctx.beginPath();
  ctx.moveTo(-5, 20);
  ctx.lineTo(-5, 5);
  ctx.bezierCurveTo(-5, -2, 4, -2, 4, 5);
  ctx.lineTo(4, 18);
  ctx.bezierCurveTo(7, 10, 12, 12, 14, 17);
  ctx.bezierCurveTo(17, 14, 21, 16, 22, 21);
  ctx.bezierCurveTo(27, 17, 31, 25, 23, 32);
  ctx.bezierCurveTo(15, 40, 0, 36, -13, 22);
  ctx.bezierCurveTo(-16, 18, -11, 14, -5, 20);
  ctx.fill();

  // Subtle top fingertip sheen to read crisply against dark and pastel boards
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.ellipse(-1.2, 6.2, 1.8, 3.8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#a499da';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, 19);
  ctx.quadraticCurveTo(-1, 21, 0, 26);
  ctx.moveTo(5, 14);
  ctx.lineTo(5, 20);
  ctx.moveTo(14, 16);
  ctx.lineTo(14, 21);
  ctx.moveTo(22, 19);
  ctx.lineTo(22, 23);
  ctx.stroke();

  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(0, 38, 27, 10, 4);
  } else {
    ctx.rect(0, 38, 27, 10);
  }
  ctx.fillStyle = '#ffb323';
  ctx.strokeStyle = '#431b52';
  ctx.lineWidth = 2.5;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff4a3';
  ctx.fillRect(3, 40, 21, 2);
  ctx.beginPath();
  ctx.arc(13.5, 43, 4.6, 0, 2 * Math.PI);
  ctx.fillStyle = '#eb276c';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fff7b9';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(12, 41.5, 1.25, 0, 2 * Math.PI);
  ctx.fill();
  if (lift > 0.25) {
    ctx.save();
    ctx.translate(13.5, 43);
    ctx.globalAlpha = Math.min(1, (lift - 0.25) * 1.2);
    drawFourPointGlint(ctx, 5.2 + lift * 2.2, '#fff9db');
    ctx.restore();
  }
}

export function drawPracticeGuide(
  ctx: Paint, x: number, y: number, size: number,
  from: GridPos, to: GridPos, pose: ReturnType<typeof practicePointerPose>,
  selected: GridPos | null, aligned: boolean, retry: boolean,
  phase?: TutorialSwipePhase, cueAlpha = 1,
) {
  const dx = to.col - from.col;
  const dy = to.row - from.row;
  const reverse = selected?.row === to.row && selected.col === to.col;
  const holding = reverse || (selected?.row === from.row && selected.col === from.col);
  const angle = Math.atan2(dy, dx) + (reverse ? Math.PI : 0);
  const distPx = Math.hypot(dx, dy) * size;
  const accentMain = aligned ? '#10b981' : retry ? '#f59e0b' : '#f43f5e';
  const accentDark = aligned ? '#065f46' : retry ? '#92400e' : '#881337';
  const accentLight = aligned ? '#a7f3d0' : retry ? '#fef08a' : '#ffe4e6';
  const vis = phase ? computePracticeSwipeVisualState(phase, holding) : null;

  // 1. Soft rounded swipe corridor pill & progressive drag trail beads linking from -> to
  if (distPx > 8) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.lineCap = 'round';
    ctx.globalAlpha = cueAlpha;

    // Under-track groove for immediate readability on both pastel and dark themes
    ctx.strokeStyle = aligned
      ? 'rgba(6, 95, 70, 0.24)'
      : retry
        ? 'rgba(146, 64, 14, 0.24)'
        : 'rgba(136, 19, 55, 0.18)';
    ctx.lineWidth = Math.max(6, size * 0.18);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(distPx, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = Math.max(3, size * 0.08);
    ctx.stroke();

    // Progressive energized trail beads behind the gliding fingertip
    const tEnd = vis ? vis.trailProgress : (holding ? 1 : pose.preview);
    const tAlpha = vis ? vis.trailAlpha : (holding ? 0.5 : pose.preview);
    if (tAlpha > 0.04 && tEnd > 0.04) {
      const trailStart = Math.max(0, tEnd - 0.65);
      ctx.globalAlpha = tAlpha * 0.85 * cueAlpha;
      ctx.strokeStyle = accentMain;
      ctx.lineWidth = Math.max(5, size * 0.13);
      ctx.beginPath();
      ctx.moveTo(distPx * trailStart, 0);
      ctx.lineTo(distPx * tEnd, 0);
      ctx.stroke();

      ctx.strokeStyle = accentLight;
      ctx.lineWidth = Math.max(2, size * 0.055);
      ctx.stroke();

      for (let bi = 1; bi <= 3; bi++) {
        const bp = tEnd - bi * 0.16;
        if (bp <= 0.02) continue;
        const beadR = Math.max(2.0, size * (0.068 - bi * 0.012));
        ctx.globalAlpha = tAlpha * (0.95 - bi * 0.2) * cueAlpha;
        ctx.fillStyle = accentLight;
        ctx.beginPath();
        ctx.arc(distPx * bp, 0, beadR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 2. Fingertip press ripple at source and arrival burst ring + star glint at destination
  if (vis && !holding) {
    if (vis.pressAlpha > 0.03) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = accentMain;
      ctx.globalAlpha = vis.pressAlpha * 0.88;
      ctx.lineWidth = Math.max(2.2, size * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, size * vis.pressRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = vis.pressAlpha * 0.94;
      ctx.lineWidth = Math.max(1.2, size * 0.028);
      ctx.beginPath();
      ctx.arc(0, 0, size * (vis.pressRadius * 0.72), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (vis.releaseAlpha > 0.03) {
      const tx = x + dx * size;
      const ty = y + dy * size;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.strokeStyle = accentMain;
      ctx.globalAlpha = vis.releaseAlpha * 0.9;
      ctx.lineWidth = Math.max(2.4, size * 0.064);
      ctx.beginPath();
      ctx.arc(0, 0, size * vis.releaseRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = accentLight;
      ctx.globalAlpha = vis.releaseAlpha * 0.95;
      ctx.lineWidth = Math.max(1.2, size * 0.03);
      ctx.beginPath();
      ctx.arc(0, 0, size * (vis.releaseRadius * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(vis.releaseRadius * 2.5);
      drawFourPointGlint(ctx, size * 0.22 * vis.releaseAlpha, '#ffffff');
      ctx.restore();
    }
  }

  // 3. Upgraded twin-layer directional gem arrow cue in the seam
  ctx.save();
  ctx.translate(x + dx * size * 0.5, y + dy * size * 0.5);
  ctx.rotate(angle);
  const pulse = holding ? 1.04 : 0.9 + 0.2 * pose.lift;
  const unit = size * pulse / 52;
  ctx.scale(unit, unit);
  ctx.globalAlpha = cueAlpha;

  // Trailing echo chevron for unmistakable motion direction
  if (!holding) {
    ctx.save();
    ctx.translate(-11 + pose.lift * 4, 0);
    ctx.globalAlpha = (0.42 + 0.34 * pose.lift) * cueAlpha;
    ctx.strokeStyle = accentLight;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -7.5);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(-4, 7.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(-9, -3.5);
  ctx.lineTo(-2, -3.5);
  ctx.lineTo(-2, -9);
  ctx.lineTo(9, 0);
  ctx.lineTo(-2, 9);
  ctx.lineTo(-2, 3.5);
  ctx.lineTo(-9, 3.5);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6.2;
  ctx.strokeStyle = accentDark;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = accentMain;
  ctx.fill();
  // Crisp top highlight facet on the arrow tip
  ctx.fillStyle = accentLight;
  ctx.globalAlpha = 0.72 * cueAlpha;
  ctx.beginPath();
  ctx.moveTo(-7, -1.8);
  ctx.lineTo(0, -1.8);
  ctx.lineTo(0, -5.2);
  ctx.lineTo(5.6, -0.4);
  ctx.lineTo(-7, -0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (holding || pose.alpha < 0.01) return;
  const scale = size * pose.scale / 53;

  // 4. Soft grounded drop shadow separating below the glove as it lifts
  ctx.save();
  ctx.translate(x + size * pose.x + size * (0.06 + pose.lift * 0.07), y + size * pose.y + size * (0.08 + pose.lift * 0.14));
  ctx.rotate(pose.angle);
  ctx.scale(scale * (1 - pose.lift * 0.12), scale * (1 - pose.lift * 0.12));
  ctx.globalAlpha = pose.alpha * (0.28 - pose.lift * 0.08);
  ctx.fillStyle = '#2e1042';
  ctx.beginPath();
  ctx.ellipse(9, 22, 19, 14, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Crisp Royal glove pointer
  ctx.save();
  ctx.translate(x + size * pose.x, y + size * pose.y);
  ctx.rotate(pose.angle);
  ctx.scale(scale, scale);
  ctx.globalAlpha = pose.alpha;
  drawGlove(ctx, pose.lift);
  ctx.restore();
}
