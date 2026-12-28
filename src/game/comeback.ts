import { MAX_TUTORIAL_LEVEL } from './tutorial';

export type ComebackSpecial = 'striped-h' | 'wrapped' | 'color-bomb';

/** Losses in a row on one campaign level. Any win, or a loss on another level, starts it over. */
export interface LosingStreak {
  levelId: number;
  losses: number;
}

export function extendLosingStreak(streak: LosingStreak | null, levelId: number): LosingStreak {
  return { levelId, losses: streak?.levelId === levelId ? streak.losses + 1 : 1 };
}

/** Extra moves carry the lost run on, so that loss has not happened yet. */
export function undoLastLoss(streak: LosingStreak | null): LosingStreak | null {
  return streak && streak.losses > 1 ? { ...streak, losses: streak.losses - 1 } : null;
}

/**
 * Levels start without automatically generated comeback specials.
 */
export function comebackSpecials(_streak: LosingStreak | null, _levelId: number): ComebackSpecial[] {
  void MAX_TUTORIAL_LEVEL;
  return [];
}
