import { areAdjacent, isSwappableCell } from './engine';
import type { CandyPiece, GridCell, GridPos } from './types';

/**
 * A swap made while the board was still moving. It names two candies, not two squares: by the time
 * the board settles other candies may have fallen into those squares, and swapping them would
 * spend a move the player did not ask for.
 */
export interface QueuedSwap {
  from: QueuedCandy;
  to: QueuedCandy;
}

interface QueuedCandy {
  id: number;
  /** A shuffle recolors candies in place, which makes this a different candy to the player. */
  color: CandyPiece['color'];
}

/** Board phases after which play can go on, so a swap made in them is worth keeping. */
const QUEUE_PHASES: ReadonlySet<string> = new Set([
  'swapping', 'reverting', 'falling', 'resolving',
  'fish-flight', 'ufo-flight', 'lightning-charge', 'explosion-telegraph',
]);

export function canQueueSwap(
  phase: string,
  { duel, limitedMoves, movesLeft }: { duel: boolean; limitedMoves: boolean; movesLeft: number },
): boolean {
  // In a duel the rival moves next, and without moves left there is no next swap.
  return QUEUE_PHASES.has(phase) && !duel && !(limitedMoves && movesLeft <= 0);
}

const named = ({ id, color }: CandyPiece): QueuedCandy => ({ id, color });

export function queueSwap(grid: GridCell[][], from: GridPos, to: GridPos): QueuedSwap | null {
  if (!areAdjacent(from, to)) return null;
  const a = grid[from.row]?.[from.col];
  const b = grid[to.row]?.[to.col];
  if (!isSwappableCell(a) || !isSwappableCell(b) || !a?.candy || !b?.candy) return null;
  return { from: named(a.candy), to: named(b.candy) };
}

/** Where both candies are now, or null once either is gone or they are no longer neighbors. */
export function locateQueuedSwap(
  grid: GridCell[][], queued: QueuedSwap | null,
): { from: GridPos; to: GridPos } | null {
  if (!queued) return null;
  const from = findCandy(grid, queued.from.id);
  const to = findCandy(grid, queued.to.id);
  if (!from || !to || !areAdjacent(from, to)) return null;
  if (grid[from.row][from.col].candy?.color !== queued.from.color) return null;
  if (grid[to.row][to.col].candy?.color !== queued.to.color) return null;
  return { from, to };
}

export function findCandy(grid: GridCell[][], id: number): GridPos | null {
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (grid[row][col].candy?.id === id) return { row, col };
    }
  }
  return null;
}

/**
 * The square of the candy drawn under a point, given in cells from the board's top left. While
 * candies fall they are drawn above the squares they already belong to.
 */
export function findCandyAtPoint(grid: GridCell[][], x: number, y: number): GridPos | null {
  let best: GridPos | null = null;
  let bestDistance = 0.6;
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      const candy = grid[row][col].candy;
      if (!candy) continue;
      const distance = Math.hypot(candy.x + 0.5 - x, candy.y + 0.5 - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { row, col };
      }
    }
  }
  return best;
}

/** How much faster the board settles once the player has shown they are ready to go on. */
export const QUEUED_SWAP_HURRY = 1.6;

/** Eases the speed-up in and out, so the board never lurches. */
export function stepHurry(current: number, queued: boolean, dt: number): number {
  const target = queued ? QUEUED_SWAP_HURRY : 1;
  const next = current + (target - current) * Math.min(1, Math.max(0, dt) * 12);
  return Math.abs(next - target) < 0.005 ? target : next;
}
