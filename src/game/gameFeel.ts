import type { BoosterId, GridCell, GridPos } from './types';

export type ImpactHitstopKind =
  | 'color-bomb-combo'
  | 'wrapped-combo'
  | 'special-combo'
  | 'color-bomb-spawn'
  | 'cascade-high'
  | 'special-spawn'
  | 'explosion';

const IMPACT_HITSTOP_SECONDS: Record<ImpactHitstopKind, number> = {
  'color-bomb-combo': 0.052,
  'wrapped-combo': 0.046,
  'special-combo': 0.042,
  'color-bomb-spawn': 0.044,
  'cascade-high': 0.032,
  'special-spawn': 0.022,
  explosion: 0.034,
};

/**
 * Calibrated tactile micro-hitstop duration (seconds) for high-energy match-3 impacts.
 * Respects reduced-motion preferences by returning 0 when reducedMotion is active.
 */
export function computeImpactHitstop(
  kind: ImpactHitstopKind,
  reducedMotion = false,
): number {
  if (reducedMotion) return 0;
  return IMPACT_HITSTOP_SECONDS[kind];
}

/**
 * Smart adaptive frame-pacing delay (ms) that preserves full 60fps (`0ms`) on fast hardware,
 * respects 30fps caps and resting/modal idle states, and yields proportional compositor
 * breathing room when software or mobile Canvas2D frames exceed 48ms.
 */
export function computeSmartFrameDelayMs(
  frameMs: number,
  targetFps: number,
  isResting: boolean,
  isModalOpen = false,
): number {
  if (isModalOpen) return 120;
  const safeFrameMs = Number.isFinite(frameMs) ? Math.max(0, frameMs) : 0;
  const safeTargetFps = Number.isFinite(targetFps) && targetFps > 0 ? targetFps : 60;
  if (isResting) {
    return Math.max(60, Math.min(120, Math.round(safeFrameMs * 1.5)));
  }
  if (safeTargetFps <= 30) {
    // Wake a little early: a timer that ends right on the screen's refresh misses it half the time.
    return Math.max(4, Math.round(27.3 - safeFrameMs));
  }
  if (safeFrameMs > 48) {
    return Math.min(72, Math.max(16, Math.round(safeFrameMs * 0.45)));
  }
  return 0;
}

export type DockHoverTarget =
  | {
      kind: 'booster';
      id: BoosterId;
      name: string;
      effect: string;
      keyHint: string;
      count: number;
    }
  | {
      kind: 'map';
      claimableChests: number;
    }
  | {
      kind: 'leaderboard';
      claimableTrophies: number;
    };

export interface DockHoverPreview {
  badge: string;
  title: string;
  detail: string;
  tone: 'booster' | 'restock' | 'map' | 'leaderboard';
}

/**
 * Resolves the concise hover/focus preview banner displayed above the bottom gameplay dock.
 */
export function resolveDockHoverPreview(target: DockHoverTarget | null): DockHoverPreview | null {
  if (!target) return null;
  if (target.kind === 'map') {
    return {
      badge: 'MAP',
      title: 'Kingdom Level Map',
      detail:
        target.claimableChests > 0
          ? `${target.claimableChests} star chest${target.claimableChests > 1 ? 's' : ''} ready to claim`
          : 'Browse all 100 levels & star chests',
      tone: 'map',
    };
  }
  if (target.kind === 'leaderboard') {
    return {
      badge: 'RANK',
      title: 'Leaderboard & Trophies',
      detail:
        target.claimableTrophies > 0
          ? `${target.claimableTrophies} troph${target.claimableTrophies > 1 ? 'ies' : 'y'} ready to claim`
          : 'View scores, ranks & achievements',
      tone: 'leaderboard',
    };
  }
  if (target.count <= 0) {
    return {
      badge: 'SHOP',
      title: `${target.name} (0 left)`,
      detail: 'Click to restock in Booster Shop',
      tone: 'restock',
    };
  }
  return {
    badge: `[${target.keyHint}]`,
    title: target.name,
    detail: target.effect,
    tone: 'booster',
  };
}

/**
 * Computes the next active board cell when navigating with Arrow/WASD keys,
 * gracefully skipping inactive void corners on shaped levels.
 */
export function computeKeyboardCursorStep(
  grid: readonly (readonly Pick<GridCell, 'active'>[])[],
  current: GridPos | null,
  dr: number,
  dc: number,
): GridPos | null {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return null;

  if (!current) {
    const centerR = Math.floor(rows / 2);
    const centerC = Math.floor(cols / 2);
    if (grid[centerR]?.[centerC]?.active) {
      return { row: centerR, col: centerC };
    }
    let best: GridPos | null = null;
    let bestDist = Infinity;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!grid[r]?.[c]?.active) continue;
        const dist = Math.hypot(r - centerR, c - centerC);
        if (dist < bestDist) {
          bestDist = dist;
          best = { row: r, col: c };
        }
      }
    }
    return best;
  }

  let nr = current.row + dr;
  let nc = current.col + dc;
  while (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !grid[nr]?.[nc]?.active) {
    nr += dr;
    nc += dc;
  }
  if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || !grid[nr]?.[nc]?.active) {
    return null;
  }
  return { row: nr, col: nc };
}
