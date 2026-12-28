/** Solid blockers do not fall or scatter, so a blast next to one shows as a short knock. */

export const BLAST_JOLT_SECONDS = 0.42;
/** The shock needs this long to cross one cell, so farther blocks answer later. */
const SECONDS_PER_CELL = 0.035;
/** How far past the blast's own radius blocks still feel it, in cells. */
const REACH_BEYOND_BLAST = 1.6;
const MAX_SHIFT = 0.13;

export interface BlastJolt {
  row: number;
  col: number;
  radius: number;
  life: number;
}

export interface BlockShift {
  /** Offsets in cells, pointing away from the blast at first. */
  dx: number;
  dy: number;
  rot: number;
}

/** Adds up how far the current blasts push the block at (row, col), or null when it is at rest. */
export function computeBlockShift(
  jolts: readonly BlastJolt[],
  row: number,
  col: number,
): BlockShift | null {
  let dx = 0;
  let dy = 0;
  let rot = 0;
  let moved = false;
  for (const jolt of jolts) {
    const awayX = col - jolt.col;
    const awayY = row - jolt.row;
    const distance = Math.hypot(awayX, awayY);
    const reach = jolt.radius + REACH_BEYOND_BLAST;
    if (distance < 0.05 || distance >= reach) continue;
    const u = (jolt.life - distance * SECONDS_PER_CELL) / BLAST_JOLT_SECONDS;
    if (u <= 0 || u >= 1) continue;
    // Out, back past the slot, and settle.
    const push = MAX_SHIFT * (1 - distance / reach) * Math.sin(u * Math.PI * 3) * (1 - u) ** 1.6 * 1.7;
    dx += (awayX / distance) * push;
    dy += (awayY / distance) * push;
    rot += (awayX / distance) * push * 0.55;
    moved = true;
  }
  if (!moved) return null;
  const size = Math.hypot(dx, dy);
  const cap = size > MAX_SHIFT ? MAX_SHIFT / size : 1;
  return { dx: dx * cap, dy: dy * cap, rot: rot * cap };
}
