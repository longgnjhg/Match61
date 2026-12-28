import type { BoosterId, CareerStats, PlayerProgress } from './types';

export type AchievementMetric =
  | 'candiesCleared'
  | 'specialsCreated'
  | 'combosTriggered'
  | 'obstaclesCleared'
  | 'maxCascade'
  | 'totalStars'
  | 'wheelSpins'
  | 'dailyChallengesWon';

export interface CareerStatDelta {
  candiesCleared?: number;
  specialsCreated?: number;
  combosTriggered?: number;
  obstaclesCleared?: number;
  maxCascade?: number;
  levelsWon?: number;
  dailyChallengesWon?: number;
  wheelSpins?: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  metric: AchievementMetric;
  target: number;
  coins: number;
  booster: { id: BoosterId; amount: number; label: string };
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'sweet-beginnings',
    title: 'Sweet Beginnings',
    description: 'Clear 100 candies across your puzzle runs.',
    metric: 'candiesCleared',
    target: 100,
    coins: 200,
    booster: { id: 'hammer', amount: 1, label: '+1 Lollipop Hammer' },
  },
  {
    id: 'special-artisan',
    title: 'Special Artisan',
    description: 'Craft 10 Striped, Wrapped, Fish, or Color Bomb candies.',
    metric: 'specialsCreated',
    target: 10,
    coins: 250,
    booster: { id: 'stripeBrush', amount: 1, label: '+1 Stripe Brush' },
  },
  {
    id: 'combo-alchemist',
    title: 'Combo Alchemist',
    description: 'Swap two Special Candies together 5 times.',
    metric: 'combosTriggered',
    target: 5,
    coins: 350,
    booster: { id: 'colorBomb', amount: 1, label: '+1 Color Bomb' },
  },
  {
    id: 'obstacle-crusher',
    title: 'Obstacle Crusher',
    description: 'Break 40 ice, frosting, chocolate, jam, bubblegum, glaze, or soda tiles.',
    metric: 'obstaclesCleared',
    target: 40,
    coins: 250,
    booster: { id: 'shuffle', amount: 1, label: '+1 Board Shuffle' },
  },
  {
    id: 'cascade-legend',
    title: 'Cascade Legend',
    description: 'Trigger a 4× or higher cascade chain in a single move.',
    metric: 'maxCascade',
    target: 4,
    coins: 400,
    booster: { id: 'magicWand', amount: 1, label: '+1 Magic Wand' },
  },
  {
    id: 'star-collector',
    title: 'Star Collector',
    description: 'Earn 15 total stars across the Royal Crush campaign.',
    metric: 'totalStars',
    target: 15,
    coins: 450,
    booster: { id: 'colorBomb', amount: 1, label: '+1 Color Bomb' },
  },
  {
    id: 'lucky-spinner',
    title: 'Lucky Spinner',
    description: 'Spin the Lucky Sugar Wheel 3 times.',
    metric: 'wheelSpins',
    target: 3,
    coins: 300,
    booster: { id: 'hammer', amount: 2, label: '+2 Lollipop Hammers' },
  },
  {
    id: 'daily-champion',
    title: 'Daily Champion',
    description: 'Conquer Today’s Daily Blitz Challenge on the Level Map.',
    metric: 'dailyChallengesWon',
    target: 1,
    coins: 500,
    booster: { id: 'magicWand', amount: 1, label: '+1 Magic Wand' },
  },
];

export function createDefaultCareerStats(): CareerStats {
  return {
    candiesCleared: 0,
    specialsCreated: 0,
    combosTriggered: 0,
    obstaclesCleared: 0,
    maxCascade: 0,
    levelsWon: 0,
    dailyChallengesWon: 0,
    wheelSpins: 0,
  };
}

export function ensureCareerStats(stats: CareerStats | undefined): CareerStats {
  const def = createDefaultCareerStats();
  if (!stats) return def;
  return {
    candiesCleared: Math.max(0, Number(stats.candiesCleared) || 0),
    specialsCreated: Math.max(0, Number(stats.specialsCreated) || 0),
    combosTriggered: Math.max(0, Number(stats.combosTriggered) || 0),
    obstaclesCleared: Math.max(0, Number(stats.obstaclesCleared) || 0),
    maxCascade: Math.max(0, Number(stats.maxCascade) || 0),
    levelsWon: Math.max(0, Number(stats.levelsWon) || 0),
    dailyChallengesWon: Math.max(0, Number(stats.dailyChallengesWon) || 0),
    wheelSpins: Math.max(0, Number(stats.wheelSpins) || 0),
  };
}

export function getAchievementValue(
  achievement: AchievementDefinition,
  progress: PlayerProgress,
): number {
  const stats = ensureCareerStats(progress.careerStats);
  if (achievement.metric === 'totalStars') {
    return progress.totalStars;
  }
  return stats[achievement.metric];
}

export function isAchievementUnlocked(
  achievement: AchievementDefinition,
  progress: PlayerProgress,
): boolean {
  return getAchievementValue(achievement, progress) >= achievement.target;
}

export function getClaimableAchievementCount(progress: PlayerProgress): number {
  const claimed = new Set(progress.claimedAchievements ?? []);
  let count = 0;
  for (const ach of ACHIEVEMENTS) {
    if (!claimed.has(ach.id) && isAchievementUnlocked(ach, progress)) {
      count += 1;
    }
  }
  return count;
}

export function applyCareerStatDelta(
  progress: PlayerProgress,
  delta: CareerStatDelta,
): { updated: PlayerProgress; newlyUnlocked: AchievementDefinition[] } {
  const prevStats = ensureCareerStats(progress.careerStats);
  const nextStats: CareerStats = {
    candiesCleared: prevStats.candiesCleared + Math.max(0, delta.candiesCleared ?? 0),
    specialsCreated: prevStats.specialsCreated + Math.max(0, delta.specialsCreated ?? 0),
    combosTriggered: prevStats.combosTriggered + Math.max(0, delta.combosTriggered ?? 0),
    obstaclesCleared: prevStats.obstaclesCleared + Math.max(0, delta.obstaclesCleared ?? 0),
    maxCascade: Math.max(prevStats.maxCascade, delta.maxCascade ?? 0),
    levelsWon: prevStats.levelsWon + Math.max(0, delta.levelsWon ?? 0),
    dailyChallengesWon: prevStats.dailyChallengesWon + Math.max(0, delta.dailyChallengesWon ?? 0),
    wheelSpins: prevStats.wheelSpins + Math.max(0, delta.wheelSpins ?? 0),
  };

  const claimed = new Set(progress.claimedAchievements ?? []);
  const updated: PlayerProgress = {
    ...progress,
    careerStats: nextStats,
  };

  const newlyUnlocked: AchievementDefinition[] = [];
  for (const ach of ACHIEVEMENTS) {
    if (claimed.has(ach.id)) continue;
    const wasUnlocked = getAchievementValue(ach, progress) >= ach.target;
    const nowUnlocked = getAchievementValue(ach, updated) >= ach.target;
    if (!wasUnlocked && nowUnlocked) {
      newlyUnlocked.push(ach);
    }
  }

  return { updated, newlyUnlocked };
}

export function claimAchievement(
  progress: PlayerProgress,
  achievementId: string,
): { updated: PlayerProgress; achievement: AchievementDefinition } | null {
  const achievement = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!achievement) return null;
  const claimed = progress.claimedAchievements ?? [];
  if (claimed.includes(achievement.id)) return null;
  if (!isAchievementUnlocked(achievement, progress)) return null;

  const nextBoosters = { ...progress.boosters };
  nextBoosters[achievement.booster.id] = Math.min(
    999,
    nextBoosters[achievement.booster.id] + achievement.booster.amount,
  );

  return {
    achievement,
    updated: {
      ...progress,
      coins: progress.coins + achievement.coins,
      boosters: nextBoosters,
      claimedAchievements: [...claimed, achievement.id],
    },
  };
}

/**
 * Atomically claims every currently unlocked, unclaimed achievement so batch-claiming
 * preserves every coin reward, booster reward, and claimed trophy ID.
 */
export function claimAllAchievements(
  progress: PlayerProgress,
): { updated: PlayerProgress; claimed: AchievementDefinition[]; totalCoins: number } {
  let current = progress;
  const claimed: AchievementDefinition[] = [];
  let totalCoins = 0;

  for (const ach of ACHIEVEMENTS) {
    const res = claimAchievement(current, ach.id);
    if (res) {
      current = res.updated;
      claimed.push(res.achievement);
      totalCoins += res.achievement.coins;
    }
  }

  return { updated: current, claimed, totalCoins };
}

/**
 * Sorts trophies for the Hall of Fame Trophy Room:
 * 1) Ready to claim first
 * 2) In progress (highest completion ratio descending)
 * 3) Already claimed last
 * Ties preserve the original definition order.
 */
export function sortAchievementsForDisplay(
  achievements: readonly AchievementDefinition[],
  progress: PlayerProgress,
): AchievementDefinition[] {
  const claimed = new Set(progress.claimedAchievements ?? []);
  return achievements
    .map((ach, index) => {
      const val = Math.min(ach.target, getAchievementValue(ach, progress));
      const ratio = ach.target > 0 ? val / ach.target : 0;
      const isClaimed = claimed.has(ach.id);
      const isReady = !isClaimed && val >= ach.target;
      const bucket = isReady ? 0 : !isClaimed ? 1 : 2;
      return { ach, index, bucket, ratio };
    })
    .sort((a, b) => {
      if (a.bucket !== b.bucket) return a.bucket - b.bucket;
      if (a.bucket === 1 && b.ratio !== a.ratio) return b.ratio - a.ratio;
      return a.index - b.index;
    })
    .map((item) => item.ach);
}

