import { isNearMiss, type GoalResult } from './runSummary';
import { mergeSugarModeStats } from './sugarModes';
import type { DailyRewardDay, LeaderboardEntry, PlayerProgress } from './types';

export const DAILY_REWARDS: DailyRewardDay[] = [
  {
    day: 1,
    title: 'Sweet Welcome',
    coins: 100,
    booster: { id: 'hammer', amount: 2, label: '2× Lollipop Hammer' },
  },
  {
    day: 2,
    title: 'Prism Spark',
    coins: 150,
    booster: { id: 'stripeBrush', amount: 2, label: '2× Stripe Brush' },
  },
  {
    day: 3,
    title: 'Shuffle Rush',
    coins: 200,
    booster: { id: 'shuffle', amount: 2, label: '2× Board Shuffle' },
  },
  {
    day: 4,
    title: 'Rainbow Core',
    coins: 250,
    booster: { id: 'colorBomb', amount: 2, label: '2× Color Bomb' },
  },
  {
    day: 5,
    title: 'Starlight Wand',
    coins: 300,
    booster: { id: 'magicWand', amount: 2, label: '2× Magic Wand' },
  },
  {
    day: 6,
    title: 'Sugar Surge',
    coins: 400,
    booster: { id: 'colorBomb', amount: 3, label: '3× Color Bomb' },
  },
  {
    day: 7,
    title: 'Grand Crest Chest',
    coins: 1000,
    booster: { id: 'magicWand', amount: 4, label: '4× Magic Wand + Full Pack' },
    grand: true,
  },
];

export function getUtcDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayUtcKey(date: Date = new Date()): string {
  const prev = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  return getUtcDateKey(prev);
}

export interface DailyStatus {
  canClaim: boolean;
  nextRewardDay: number; // 1..7
  effectiveStreak: number; // current active streak before claiming today
  claimedToday: boolean;
}

export function evaluateDailyStatus(
  lastClaimDate: string,
  dailyStreak: number,
  now: Date = new Date(),
): DailyStatus {
  const today = getUtcDateKey(now);
  const yesterday = getYesterdayUtcKey(now);

  if (lastClaimDate === today) {
    const clampedStreak = Math.max(1, Math.min(7, dailyStreak));
    return {
      canClaim: false,
      nextRewardDay: clampedStreak,
      effectiveStreak: clampedStreak,
      claimedToday: true,
    };
  }

  if (lastClaimDate === yesterday && dailyStreak > 0) {
    const nextDay = dailyStreak >= 7 ? 1 : dailyStreak + 1;
    return {
      canClaim: true,
      nextRewardDay: nextDay,
      effectiveStreak: dailyStreak,
      claimedToday: false,
    };
  }

  return {
    canClaim: true,
    nextRewardDay: 1,
    effectiveStreak: 0,
    claimedToday: false,
  };
}

export function applyDailyRewardClaim(
  progress: PlayerProgress,
  now: Date = new Date(),
): { updated: PlayerProgress; reward: DailyRewardDay } | null {
  const status = evaluateDailyStatus(progress.lastClaimDate, progress.dailyStreak, now);
  if (!status.canClaim) return null;

  const reward = DAILY_REWARDS[status.nextRewardDay - 1] ?? DAILY_REWARDS[0];
  const nextBoosters = { ...progress.boosters };

  if (reward.booster) {
    nextBoosters[reward.booster.id] = Math.min(
      999,
      nextBoosters[reward.booster.id] + reward.booster.amount,
    );
  }
  if (reward.grand) {
    nextBoosters.hammer = Math.min(999, nextBoosters.hammer + 2);
    nextBoosters.colorBomb = Math.min(999, nextBoosters.colorBomb + 2);
    nextBoosters.stripeBrush = Math.min(999, nextBoosters.stripeBrush + 2);
    nextBoosters.shuffle = Math.min(999, nextBoosters.shuffle + 2);
    nextBoosters.candyUfo = Math.min(999, nextBoosters.candyUfo + 2);
  }

  const updated: PlayerProgress = {
    ...progress,
    coins: progress.coins + reward.coins,
    dailyStreak: status.nextRewardDay,
    lastClaimDate: getUtcDateKey(now),
    boosters: nextBoosters,
  };

  return { updated, reward };
}

export type ShopItemId =
  | 'hammer'
  | 'colorBomb'
  | 'stripeBrush'
  | 'shuffle'
  | 'magicWand'
  | 'candyUfo'
  | 'royalBundle';

export interface ShopItem {
  id: ShopItemId;
  name: string;
  description: string;
  price: number;
  grants: Partial<Record<keyof PlayerProgress['boosters'], number>>;
  badge?: string;
}

export const EXTRA_MOVES_COST = 400;
export const EXTRA_MOVES_AMOUNT = 5;

export function calculateCampaignCoins(won: boolean, stars: number): number {
  // Kept low on purpose: extra moves cost several wins, which is where coin packs come in.
  if (!won) return 10;
  const clampedStars = Math.max(0, Math.min(3, Math.floor(stars)));
  return 60 + clampedStars * 20;
}

export function calculateTotalCampaignCoins(
  won: boolean,
  stars: number,
  milestoneBonusCoins: number = 0,
  streakBonusCoins: number = 0,
): number {
  const base = calculateCampaignCoins(won, stars);
  if (!won) return base;
  return base + Math.max(0, Math.floor(milestoneBonusCoins)) + Math.max(0, Math.floor(streakBonusCoins));
}

export function applyCampaignLevelResult(
  prev: PlayerProgress,
  params: {
    levelId: number;
    won: boolean;
    score: number;
    stars: number;
    milestoneBonusCoins?: number;
  },
): PlayerProgress {
  const { levelId, won, score, stars, milestoneBonusCoins = 0 } = params;
  const lvlKey = String(levelId);
  const prevStars = prev.levelStars[lvlKey] ?? 0;
  const prevBest = prev.levelBestScores[lvlKey] ?? 0;
  const nextStars = won ? Math.max(prevStars, stars) : prevStars;
  const nextBest = Math.max(prevBest, Math.max(0, Math.round(score)));
  const nextLevelStars = { ...prev.levelStars, [lvlKey]: nextStars };
  const nextLevelBestScores = { ...prev.levelBestScores, [lvlKey]: nextBest };

  const recalcStars = Object.values(nextLevelStars).reduce((a, b) => a + b, 0);
  const recalcScore = Object.values(nextLevelBestScores).reduce((a, b) => a + b, 0);
  const totalStars = Math.max(
    recalcStars,
    prev.totalStars + Math.max(0, nextStars - prevStars),
  );
  const totalScore = Math.max(
    recalcScore,
    prev.totalScore + Math.max(0, nextBest - prevBest),
  );
  const highestLevel = won ? Math.max(prev.highestLevel, levelId + 1) : prev.highestLevel;
  const winStreak = won ? prev.winStreak + 1 : 0;

  return {
    ...prev,
    coins:
      prev.coins +
      calculateTotalCampaignCoins(won, stars, milestoneBonusCoins, getWinStreakTier(winStreak).bonusCoins),
    highestLevel,
    totalScore,
    totalStars,
    winStreak,
    levelStars: nextLevelStars,
    levelBestScores: nextLevelBestScores,
  };
}

function mergeUnique<T extends number | string>(
  local: T[] | undefined,
  remote: unknown,
  type: 'number' | 'string',
): T[] {
  const extra = Array.isArray(remote) ? remote.filter((v): v is T => typeof v === type) : [];
  return [...new Set([...(local ?? []), ...extra])];
}

export function mergeRemotePlayerProfile(
  local: PlayerProgress,
  remote: Partial<PlayerProgress> | null | undefined,
  authDisplayName?: string | null,
): PlayerProgress {
  const cleanAuthName = authDisplayName?.trim().slice(0, 32) ?? '';
  const cleanRemoteName = remote?.displayName?.trim().slice(0, 32) ?? '';
  const resolvedDisplayName =
    local.displayName && local.displayName !== 'Sugar Explorer'
      ? local.displayName
      : cleanRemoteName || cleanAuthName || local.displayName || 'Sugar Explorer';

  if (!remote) {
    return {
      ...local,
      displayName: resolvedDisplayName,
    };
  }

  const mergedBoosters = { ...local.boosters };
  if (remote.boosters) {
    for (const key of Object.keys(mergedBoosters) as Array<keyof PlayerProgress['boosters']>) {
      const remoteVal = remote.boosters[key];
      if (typeof remoteVal === 'number' && Number.isFinite(remoteVal)) {
        mergedBoosters[key] = Math.max(mergedBoosters[key], Math.min(999, Math.floor(remoteVal)));
      }
    }
  }

  const mergedLevelStars: Record<string, number> = { ...local.levelStars };
  if (remote.levelStars) {
    for (const [lvlKey, starVal] of Object.entries(remote.levelStars)) {
      if (typeof starVal === 'number' && Number.isFinite(starVal)) {
        mergedLevelStars[lvlKey] = Math.max(mergedLevelStars[lvlKey] ?? 0, Math.max(0, Math.min(3, Math.floor(starVal))));
      }
    }
  }

  const mergedLevelBestScores: Record<string, number> = { ...local.levelBestScores };
  if (remote.levelBestScores) {
    for (const [lvlKey, scoreVal] of Object.entries(remote.levelBestScores)) {
      if (typeof scoreVal === 'number' && Number.isFinite(scoreVal)) {
        mergedLevelBestScores[lvlKey] = Math.max(
          mergedLevelBestScores[lvlKey] ?? 0,
          Math.max(0, Math.floor(scoreVal)),
        );
      }
    }
  }

  const mergedSugarModeStats =
    local.sugarModeStats || remote.sugarModeStats
      ? mergeSugarModeStats(local.sugarModeStats, remote.sugarModeStats)
      : undefined;

  const summedLevelStars = Object.values(mergedLevelStars).reduce((a, b) => a + b, 0);
  const remoteLastClaim = typeof remote.lastClaimDate === 'string' ? remote.lastClaimDate : '';
  const remoteStreak = remote.dailyStreak ?? 0;
  // A streak only means something together with its own claim date: pairing an old, long streak
  // with a newer claim date from the other device would hand out a streak nobody earned.
  const dailyStreak =
    remoteLastClaim === local.lastClaimDate
      ? Math.max(local.dailyStreak, remoteStreak)
      : remoteLastClaim > local.lastClaimDate
        ? remoteStreak
        : local.dailyStreak;

  return {
    ...local,
    displayName: resolvedDisplayName,
    coins: Math.max(local.coins, remote.coins ?? 0),
    highestLevel: Math.max(local.highestLevel, remote.highestLevel ?? 1),
    totalScore: Math.max(local.totalScore, remote.totalScore ?? 0),
    totalStars: Math.max(local.totalStars, remote.totalStars ?? 0, summedLevelStars),
    winStreak: Math.max(local.winStreak, remote.winStreak ?? 0),
    dailyStreak,
    lastClaimDate: remoteLastClaim > local.lastClaimDate ? remoteLastClaim : local.lastClaimDate,
    boosters: mergedBoosters,
    levelStars: mergedLevelStars,
    levelBestScores: mergedLevelBestScores,
    claimedStarChests: mergeUnique(local.claimedStarChests, remote.claimedStarChests, 'number').sort(
      (a, b) => a - b,
    ),
    claimedAchievements: mergeUnique(local.claimedAchievements, remote.claimedAchievements, 'string'),
    ...(mergedSugarModeStats ? { sugarModeStats: mergedSugarModeStats } : {}),
  };
}

export interface OutcomeInsight {
  tone: 'gold' | 'emerald' | 'amber' | 'sky';
  badge: string;
  message: string;
}

/**
 * Produces motivating, actionable post-run insight copy for OutcomeModal:
 * - On 1–2★ wins, shows the exact point delta needed for the next star.
 * - On 3★ wins, celebrates perfection or a new personal best.
 * - On defeats, highlights how close the player came to clearing all objectives.
 */
export function computeOutcomeInsight(params: {
  won: boolean;
  score: number;
  stars: number;
  bestScore: number;
  starThresholds: [number, number, number];
  objectivesCompleted: number;
  objectivesTotal: number;
  isRushMode?: boolean;
  goals?: readonly GoalResult[];
}): OutcomeInsight {
  const {
    won,
    score,
    stars,
    bestScore,
    starThresholds,
    objectivesCompleted,
    objectivesTotal,
    isRushMode = false,
    goals = [],
  } = params;

  const isNewBest = score > 0 && score > bestScore && bestScore > 0;

  if (isRushMode) {
    if (isNewBest) {
      return {
        tone: 'gold',
        badge: 'NEW RECORD',
        message: `Beat your previous best by +${(score - bestScore).toLocaleString()} pts!`,
      };
    }
    const nextThreshold = starThresholds.find((t) => score < t);
    if (nextThreshold) {
      return {
        tone: 'sky',
        badge: 'NEXT TIER',
        message: `Only +${(nextThreshold - score).toLocaleString()} pts away from the next star tier!`,
      };
    }
    return {
      tone: 'gold',
      badge: 'MAX TIER',
      message: 'Blazing 3★ Sugar Rush mastery!',
    };
  }

  if (won) {
    if (stars >= 3) {
      return {
        tone: 'gold',
        badge: isNewBest ? 'NEW BEST · 3★' : 'PERFECT 3★',
        message: isNewBest
          ? `New personal record (+${(score - bestScore).toLocaleString()} pts)!`
          : 'Masterful clear — all 3 stars earned!',
      };
    }
    const nextStarNum = Math.min(3, Math.max(1, stars + 1));
    const targetScore = starThresholds[nextStarNum - 1] ?? starThresholds[2];
    const gap = Math.max(1, targetScore - score);
    return {
      tone: 'emerald',
      badge: `${nextStarNum}★ GOAL`,
      message: `+${gap.toLocaleString()} pts more for ${nextStarNum}★ — chain specials for huge combos!`,
    };
  }

  const remaining = Math.max(0, objectivesTotal - objectivesCompleted);
  const openGoals = goals.filter((goal) => goal.left > 0);
  if (openGoals.length === 1) {
    const [goal] = openGoals;
    const left = `${goal.left.toLocaleString()} to go`;
    return isNearMiss(goals)
      ? { tone: 'amber', badge: 'SO CLOSE!', message: `${goal.label}: only ${left} — you almost had it!` }
      : { tone: 'sky', badge: 'LAST GOAL', message: `${goal.label}: ${left}. Tap a goal during play to see the best move for it.` };
  }
  if (openGoals.length > 1) {
    const [closest] = [...openGoals].sort((a, b) => a.left / a.target - b.left / b.target);
    return {
      tone: 'sky',
      badge: objectivesCompleted > 0 ? `${objectivesCompleted}/${objectivesTotal} CLEARED` : 'NEXT TRY',
      message: `${closest.label} was closest: ${closest.left.toLocaleString()} to go. Tap a goal to see its best move.`,
    };
  }
  if (objectivesTotal > 0 && remaining === 1) {
    return {
      tone: 'amber',
      badge: 'SO CLOSE!',
      message: 'Only 1 objective left — grab +5 Moves or spark a Color Bomb combo!',
    };
  }
  if (objectivesCompleted > 0 && objectivesTotal > 0) {
    return {
      tone: 'sky',
      badge: `${objectivesCompleted}/${objectivesTotal} CLEARED`,
      message: `${remaining} targets left — aim Striped & Wrapped combos at remaining goals!`,
    };
  }
  return {
    tone: 'sky',
    badge: 'PRO TIP',
    message: 'Match 4+ candies near the bottom to trigger cascading power-ups!',
  };
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'hammer',
    name: 'Lollipop Hammer',
    description: 'Smash any candy or 1 layer of ice without spending a move.',
    price: 200,
    grants: { hammer: 1 },
  },
  {
    id: 'stripeBrush',
    name: 'Stripe Brush',
    description: 'Paint any candy into a row/column Striped Candy.',
    price: 240,
    grants: { stripeBrush: 1 },
  },
  {
    id: 'shuffle',
    name: 'Board Shuffle',
    description: 'Reshuffle all candies immediately for fresh combos.',
    price: 180,
    grants: { shuffle: 1 },
  },
  {
    id: 'colorBomb',
    name: 'Color Bomb',
    description: 'Transform any candy into a rainbow Color Bomb.',
    price: 320,
    grants: { colorBomb: 1 },
  },
  {
    id: 'magicWand',
    name: 'Magic Wand',
    description: 'Zap 3 high-priority objective tiles with chained lightning.',
    price: 360,
    grants: { magicWand: 1 },
  },
  {
    id: 'candyUfo',
    name: 'Candy UFO',
    description: 'Swoops in to drop & detonate 3 Wrapped Candy Bombs across the board!',
    price: 420,
    grants: { candyUfo: 1 },
    badge: 'EPIC',
  },
  {
    id: 'royalBundle',
    name: 'Royal Crest Bundle',
    description: 'Restock +1 of every single booster for far less than buying them one by one.',
    price: 975,
    grants: {
      hammer: 1,
      colorBomb: 1,
      stripeBrush: 1,
      shuffle: 1,
      magicWand: 1,
      candyUfo: 1,
    },
  },
];

/** Percent saved on a bundle against buying its boosters singly. Rounded down, 0 for single items. */
export function bundleSaving(item: ShopItem): number {
  const singly = Object.entries(item.grants).reduce((sum, [id, qty]) => {
    const single = SHOP_ITEMS.find((entry) => entry.id === id);
    return sum + (single?.price ?? 0) * qty;
  }, 0);
  return singly > item.price ? Math.floor((1 - item.price / singly) * 100) : 0;
}

export function purchaseShopItem(
  progress: PlayerProgress,
  itemId: ShopItemId,
): { updated: PlayerProgress; item: ShopItem } | null {
  const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
  if (!item || progress.coins < item.price) return null;

  const nextBoosters = { ...progress.boosters };
  for (const [boosterKey, qty] of Object.entries(item.grants) as Array<
    [keyof PlayerProgress['boosters'], number]
  >) {
    nextBoosters[boosterKey] = Math.min(999, nextBoosters[boosterKey] + qty);
  }

  return {
    item,
    updated: {
      ...progress,
      coins: progress.coins - item.price,
      boosters: nextBoosters,
    },
  };
}

/** Extra moves carry on the same run, so the streak that the loss had just ended comes back. */
export function purchaseExtraMoves(
  progress: PlayerProgress,
  cost: number = EXTRA_MOVES_COST,
  streakBeforeLoss = 0,
): PlayerProgress | null {
  if (progress.coins < cost) return null;
  return {
    ...progress,
    coins: progress.coins - cost,
    winStreak: Math.max(progress.winStreak, streakBeforeLoss),
  };
}

export interface WinStreakTier {
  tier: 0 | 1 | 2 | 3;
  name: string;
  specials: Array<'striped-h' | 'striped-v' | 'wrapped' | 'color-bomb'>;
  /** Extra coins for a campaign win at this streak. */
  bonusCoins: number;
  summary: string;
}

export function getWinStreakTier(winStreak: number): WinStreakTier {
  const s = Math.max(0, Math.floor(winStreak));
  if (s >= 3) {
    return {
      tier: 3,
      name: 'Golden Crown',
      specials: [],
      bonusCoins: 30,
      summary: '+30 bonus coins for every level win while it lasts',
    };
  }
  if (s === 2) {
    return {
      tier: 2,
      name: 'Silver Crown',
      specials: [],
      bonusCoins: 15,
      summary: '+15 bonus coins — win the next level for +30',
    };
  }
  if (s === 1) {
    return {
      tier: 1,
      name: 'Bronze Crown',
      specials: [],
      bonusCoins: 0,
      summary: 'Win the next level for +15 bonus coins',
    };
  }
  return {
    tier: 0,
    name: 'No Streak',
    specials: [],
    bonusCoins: 0,
    summary: 'Win levels in a row to earn bonus coins',
  };
}

export interface StarChestMilestone {
  id: number;
  starsRequired: number;
  title: string;
  coins: number;
  boosters: Partial<PlayerProgress['boosters']>;
  summary: string;
  grand?: boolean;
}

export const STAR_CHESTS: StarChestMilestone[] = [
  {
    id: 5,
    starsRequired: 5,
    title: 'Honeycomb Pouch',
    coins: 300,
    boosters: { hammer: 1 },
    summary: '+300 Coins · +1 Hammer',
  },
  {
    id: 12,
    starsRequired: 12,
    title: 'Prism Satchel',
    coins: 450,
    boosters: { stripeBrush: 1, shuffle: 1 },
    summary: '+450 Coins · +1 Brush · +1 Shuffle',
  },
  {
    id: 20,
    starsRequired: 20,
    title: 'Crystal Vault',
    coins: 650,
    boosters: { colorBomb: 1, hammer: 1 },
    summary: '+650 Coins · +1 Color Bomb · +1 Hammer',
  },
  {
    id: 32,
    starsRequired: 32,
    title: 'Starlight Coffer',
    coins: 900,
    boosters: { magicWand: 2 },
    summary: '+900 Coins · +2 Magic Wands',
  },
  {
    id: 45,
    starsRequired: 45,
    title: 'Neon Arcade Chest',
    coins: 1200,
    boosters: { colorBomb: 2, stripeBrush: 2 },
    summary: '+1,200 Coins · +2 Color Bombs · +2 Brushes',
  },
  {
    id: 60,
    starsRequired: 60,
    title: 'Sovereign Crown Chest',
    coins: 2500,
    boosters: {
      hammer: 2,
      colorBomb: 2,
      stripeBrush: 2,
      shuffle: 2,
      magicWand: 2,
      candyUfo: 2,
    },
    summary: '+2,500 Coins · +2 of Every Booster',
    grand: true,
  },
];

export function getClaimableStarChests(
  totalStars: number,
  claimedIds: number[] = [],
): StarChestMilestone[] {
  const claimedSet = new Set(claimedIds);
  return STAR_CHESTS.filter(
    (chest) => totalStars >= chest.starsRequired && !claimedSet.has(chest.id),
  );
}

export function claimStarChest(
  progress: PlayerProgress,
  chestId: number,
): { updated: PlayerProgress; chest: StarChestMilestone } | null {
  const chest = STAR_CHESTS.find((c) => c.id === chestId);
  if (!chest) return null;
  const claimed = progress.claimedStarChests ?? [];
  if (progress.totalStars < chest.starsRequired || claimed.includes(chest.id)) {
    return null;
  }

  const nextBoosters = { ...progress.boosters };
  for (const [key, qty] of Object.entries(chest.boosters) as Array<
    [keyof PlayerProgress['boosters'], number]
  >) {
    nextBoosters[key] = Math.min(999, nextBoosters[key] + qty);
  }

  return {
    chest,
    updated: {
      ...progress,
      coins: progress.coins + chest.coins,
      boosters: nextBoosters,
      claimedStarChests: [...claimed, chest.id].sort((a, b) => a - b),
    },
  };
}

export function createDefaultProgress(): PlayerProgress {
  return {
    displayName: 'Sugar Explorer',
    avatarColor: '#ec4899',
    coins: 500,
    highestLevel: 1,
    totalScore: 0,
    totalStars: 0,
    winStreak: 0,
    dailyStreak: 0,
    lastClaimDate: '',
    boosters: {
      hammer: 3,
      colorBomb: 2,
      stripeBrush: 2,
      shuffle: 2,
      magicWand: 3,
      candyUfo: 2,
    },
    levelStars: {},
    levelBestScores: {},
    claimedStarChests: [],
  };
}

function finiteOr(value: unknown, fallback: number, min = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, value) : fallback;
}

function numericRecord(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === 'number' && Number.isFinite(entry[1]),
    ),
  );
}

/**
 * Rebuilds the core save fields from untrusted JSON. A single bad value (NaN is stored as null)
 * would otherwise crash rendering on every launch, with no way back into the game.
 */
export function sanitizeSavedProgress(saved: Partial<PlayerProgress>): PlayerProgress {
  const def = createDefaultProgress();
  const boosters = { ...def.boosters };
  for (const id of Object.keys(boosters) as Array<keyof typeof boosters>) {
    boosters[id] = finiteOr(saved.boosters?.[id], def.boosters[id]);
  }
  return {
    ...def,
    ...saved,
    displayName:
      typeof saved.displayName === 'string' && saved.displayName.trim()
        ? saved.displayName
        : def.displayName,
    avatarColor: typeof saved.avatarColor === 'string' ? saved.avatarColor : def.avatarColor,
    coins: finiteOr(saved.coins, def.coins),
    highestLevel: Math.floor(finiteOr(saved.highestLevel, def.highestLevel, 1)),
    totalScore: finiteOr(saved.totalScore, def.totalScore),
    totalStars: finiteOr(saved.totalStars, def.totalStars),
    winStreak: finiteOr(saved.winStreak, def.winStreak),
    dailyStreak: finiteOr(saved.dailyStreak, def.dailyStreak),
    lastClaimDate: typeof saved.lastClaimDate === 'string' ? saved.lastClaimDate : '',
    lastWheelSpinDate: typeof saved.lastWheelSpinDate === 'string' ? saved.lastWheelSpinDate : '',
    boosters,
    levelStars: numericRecord(saved.levelStars),
    levelBestScores: numericRecord(saved.levelBestScores),
    claimedStarChests: mergeUnique<number>([], saved.claimedStarChests, 'number'),
    claimedAchievements: mergeUnique<string>([], saved.claimedAchievements, 'string'),
  };
}

export const SEEDED_GLOBAL_CHALLENGERS: LeaderboardEntry[] = [
  {
    playerId: 'rival-aria-sugar',
    displayName: 'Aria Glaze',
    avatarColor: '#e11d48',
    totalScore: 318450,
    totalStars: 36,
    highestLevel: 12,
    winStreak: 19,
  },
  {
    playerId: 'rival-kenji-lotus',
    displayName: 'Kenji Nectar',
    avatarColor: '#f59e0b',
    totalScore: 284900,
    totalStars: 34,
    highestLevel: 12,
    winStreak: 14,
  },
  {
    playerId: 'rival-clara-frost',
    displayName: 'Clara Frost',
    avatarColor: '#0284c7',
    totalScore: 249620,
    totalStars: 31,
    highestLevel: 11,
    winStreak: 11,
  },
  {
    playerId: 'rival-mateo-berry',
    displayName: 'Mateo Swirl',
    avatarColor: '#7c3aed',
    totalScore: 204180,
    totalStars: 27,
    highestLevel: 10,
    winStreak: 9,
  },
  {
    playerId: 'rival-hana-honey',
    displayName: 'Hana Bloom',
    avatarColor: '#10b981',
    totalScore: 162740,
    totalStars: 23,
    highestLevel: 9,
    winStreak: 7,
  },
  {
    playerId: 'rival-lucas-mint',
    displayName: 'Lucas Crisp',
    avatarColor: '#0ea5e9',
    totalScore: 118500,
    totalStars: 18,
    highestLevel: 7,
    winStreak: 5,
  },
  {
    playerId: 'rival-sofia-drop',
    displayName: 'Sofia Citrus',
    avatarColor: '#f97316',
    totalScore: 76320,
    totalStars: 13,
    highestLevel: 5,
    winStreak: 4,
  },
  {
    playerId: 'rival-noah-bean',
    displayName: 'Noah Jelly',
    avatarColor: '#ec4899',
    totalScore: 41200,
    totalStars: 8,
    highestLevel: 3,
    winStreak: 2,
  },
];
