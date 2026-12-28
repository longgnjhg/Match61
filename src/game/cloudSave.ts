import { mergeSugarModeStats } from './sugarModes';
import type { PlayerProgress } from './types';

/**
 * Pure builders for the documents written to Firestore. They live apart from `firebase.ts` so
 * tests can check them against `firestore.rules`: the rules reject any field they do not list,
 * so a field added here must also be added there (and the rules deployed) or every save fails.
 */

const MAX_SCORE = 100_000_000;
const MAX_LEVEL = 9999;

export function sanitizeDisplayName(name: string): string {
  const trimmed = name.trim().slice(0, 32);
  return trimmed.length > 0 ? trimmed : 'Sugar Explorer';
}

export function sanitizeHexColor(hex: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#ec4899';
}

export function clampInt(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(Number.isFinite(val) ? val : min)));
}

function resolveName(progress: PlayerProgress, authName?: string | null): string {
  return sanitizeDisplayName(progress.displayName || authName || 'Sugar Explorer');
}

function buildBoosters(progress: PlayerProgress) {
  return {
    hammer: clampInt(progress.boosters.hammer, 0, 999),
    colorBomb: clampInt(progress.boosters.colorBomb, 0, 999),
    stripeBrush: clampInt(progress.boosters.stripeBrush, 0, 999),
    shuffle: clampInt(progress.boosters.shuffle, 0, 999),
    magicWand: clampInt(progress.boosters.magicWand, 0, 999),
    candyUfo: clampInt(progress.boosters.candyUfo, 0, 999),
  };
}

export function buildLeaderboardFields(progress: PlayerProgress, authName?: string | null) {
  return {
    displayName: resolveName(progress, authName),
    avatarColor: sanitizeHexColor(progress.avatarColor),
    totalScore: clampInt(progress.totalScore, 0, MAX_SCORE),
    totalStars: clampInt(progress.totalStars, 0, 30000),
    highestLevel: clampInt(progress.highestLevel, 1, MAX_LEVEL),
    winStreak: clampInt(progress.winStreak, 0, 999),
    isPublic: true,
  };
}

/** Fields written when a daily reward is claimed. */
export function buildDailyClaimFields(progress: PlayerProgress) {
  return {
    coins: clampInt(progress.coins, 0, 10_000_000),
    dailyStreak: clampInt(progress.dailyStreak, 0, 7),
    lastClaimDate: String(progress.lastClaimDate ?? '').slice(0, 16),
    boosters: buildBoosters(progress),
  };
}

/** Fields written after a run, purchase or reward claim. */
export function buildProgressFields(progress: PlayerProgress, authName?: string | null) {
  const stats = mergeSugarModeStats(progress.sugarModeStats, undefined);
  return {
    displayName: resolveName(progress, authName),
    coins: clampInt(progress.coins, 0, 10_000_000),
    highestLevel: clampInt(progress.highestLevel, 1, MAX_LEVEL),
    totalScore: clampInt(progress.totalScore, 0, MAX_SCORE),
    totalStars: clampInt(progress.totalStars, 0, 30000),
    winStreak: clampInt(progress.winStreak, 0, 999),
    boosters: buildBoosters(progress),
    levelStars: progress.levelStars ?? {},
    levelBestScores: progress.levelBestScores ?? {},
    claimedStarChests: progress.claimedStarChests ?? [],
    claimedAchievements: progress.claimedAchievements ?? [],
    sugarModeStats: {
      bossWins: clampInt(stats.bossWins, 0, 99999),
      bossGamesPlayed: clampInt(stats.bossGamesPlayed, 0, 99999),
      bossBestScore: clampInt(stats.bossBestScore, 0, MAX_SCORE),
      duelWins: clampInt(stats.duelWins, 0, 99999),
      duelGamesPlayed: clampInt(stats.duelGamesPlayed, 0, 99999),
      duelBestScore: clampInt(stats.duelBestScore, 0, MAX_SCORE),
      zenBestScore: clampInt(stats.zenBestScore, 0, MAX_SCORE),
    },
  };
}
