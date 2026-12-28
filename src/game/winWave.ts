/** The beat between a winning last move and the result screen. */
export const WIN_WAVE_SECONDS = 1.25;
/** Cells per second the wave travels out from the middle of the board. */
const WAVE_SPEED = 13;
const HOP_SECONDS = 0.44;

export interface WinHop {
  /** Upward offset in cells; 0 at rest. */
  lift: number;
  scaleX: number;
  scaleY: number;
  /** 0-1 strength of the gold light on the tile. */
  glow: number;
}

const REST: WinHop = { lift: 0, scaleX: 1, scaleY: 1, glow: 0 };

/** Candies hop one after another as the wave passes, stretching up and squashing as they land. */
export function computeWinHop(life: number, distance: number): WinHop {
  const t = life - Math.max(0, distance) / WAVE_SPEED;
  if (!(t > 0)) return REST;
  const glow = t < 0.09 ? t / 0.09 : Math.max(0, 1 - (t - 0.09) / 0.5);
  const u = t / HOP_SECONDS;
  if (u < 1) {
    const stretch = Math.sin(u * Math.PI * 2) * 0.1;
    return { lift: Math.sin(u * Math.PI) * 0.3, scaleX: 1 - stretch, scaleY: 1 + stretch, glow };
  }
  // Landing squash; starts and ends at rest, so the candy never jumps in size.
  const land = (t - HOP_SECONDS) / 0.2;
  const squash = land < 1 ? Math.sin(land * Math.PI) * 0.09 : 0;
  return { lift: 0, scaleX: 1 + squash, scaleY: 1 - squash, glow };
}
