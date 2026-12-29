import type { VisualThemeId, WorldTheme } from './types';

export type ClassicBackdropScene =
  | 'candy-sky'
  | 'candy-lake-lotus'
  | 'candy-lake-frost'
  | 'art-image';

/**
 * Selects which curated static scenic renderer draws the world backdrop.
 * Every Classic world has a dedicated crisp vector landscape so Boss Fight
 * (`frost-berry`), Lotus Honey, and Candy Meadow never fall back to a washed-out blur.
 */
export function resolveClassicBackdropScene(
  visualTheme: VisualThemeId,
  worldTheme: WorldTheme,
): ClassicBackdropScene {
  if (visualTheme !== 'classic') return 'art-image';
  if (worldTheme === 'lotus-honey') return 'candy-lake-lotus';
  if (worldTheme === 'frost-berry') return 'candy-lake-frost';
  return 'candy-sky';
}

/**
 * Formats the HUD next-star target delta so wide multi-objective levels never
 * clip digits with an ugly ellipsis (e.g. `1★ +29...`).
 */
export function formatNextStarDelta(
  nextStarIndex: number | null,
  pointsToNextStar: number,
): string {
  if (nextStarIndex === null) return '3★ Max';
  const remaining = Math.max(0, Math.round(pointsToNextStar));
  if (remaining >= 1_000_000) {
    const millions = (remaining / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `${nextStarIndex}★ +${millions}M`;
  }
  if (remaining >= 100_000) {
    const thousands = Math.round(remaining / 1_000);
    return `${nextStarIndex}★ +${thousands}k`;
  }
  return `${nextStarIndex}★ +${remaining.toLocaleString('en-US')}`;
}

/**
 * Formats the Sugar Rush next rank tier delta for the HUD score cluster.
 */
export function formatRushNextRankDelta(
  nextTierName: string | null,
  remainingPoints: number,
): string {
  if (!nextTierName) return 'Prism Max';
  const shortLabel = nextTierName.trim().split(/\s+/)[0] || 'Next';
  const remaining = Math.max(0, Math.round(remainingPoints));
  if (remaining >= 100_000) {
    return `${shortLabel} +${Math.round(remaining / 1_000)}k`;
  }
  return `${shortLabel} +${remaining.toLocaleString('en-US')}`;
}
