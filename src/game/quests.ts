import { getUtcDateKey } from './rewards';
import type {
  BoosterId,
  DailyQuestState,
  PlayerProgress,
} from './types';

export type QuestMetric =
  | 'candiesCleared'
  | 'specialsCreated'
  | 'combosTriggered'
  | 'obstaclesCleared'
  | 'highCascades'
  | 'levelsWon';

export interface GameplayQuestDelta {
  candiesCleared?: number;
  specialsCreated?: number;
  combosTriggered?: number;
  obstaclesCleared?: number;
  highCascades?: number;
  maxCascade?: number;
  levelsWon?: number;
}

export interface DailyQuestDefinition {
  id: string;
  metric: QuestMetric;
  title: string;
  description: string;
  target: number;
  coins: number;
  booster: { id: BoosterId; amount: number; label: string };
}

export const QUEST_POOL: DailyQuestDefinition[] = [
  {
    id: 'candy-collector',
    metric: 'candiesCleared',
    title: 'Candy Collector',
    description: 'Match and clear 60 candies across any levels.',
    target: 60,
    coins: 200,
    booster: { id: 'hammer', amount: 1, label: '+1 Lollipop Hammer' },
  },
  {
    id: 'special-crafter',
    metric: 'specialsCreated',
    title: 'Special Crafter',
    description: 'Craft 5 Striped, Wrapped, Fish, or Color Bomb candies.',
    target: 5,
    coins: 250,
    booster: { id: 'stripeBrush', amount: 1, label: '+1 Stripe Brush' },
  },
  {
    id: 'obstacle-breaker',
    metric: 'obstaclesCleared',
    title: 'Obstacle Breaker',
    description: 'Break 15 ice, frosting, chocolate, jam, bubblegum, or soda blockers.',
    target: 15,
    coins: 225,
    booster: { id: 'shuffle', amount: 1, label: '+1 Board Shuffle' },
  },
  {
    id: 'combo-maestro',
    metric: 'combosTriggered',
    title: 'Combo Maestro',
    description: 'Swap two Special Candies together 2 times.',
    target: 2,
    coins: 300,
    booster: { id: 'colorBomb', amount: 1, label: '+1 Color Bomb' },
  },
  {
    id: 'cascade-chaser',
    metric: 'highCascades',
    title: 'Cascade Chaser',
    description: 'Trigger a 3× or higher cascade chain 3 times.',
    target: 3,
    coins: 275,
    booster: { id: 'magicWand', amount: 1, label: '+1 Magic Wand' },
  },
  {
    id: 'level-victor',
    metric: 'levelsWon',
    title: 'Level Victor',
    description: 'Complete and win 2 puzzle levels.',
    target: 2,
    coins: 350,
    booster: { id: 'colorBomb', amount: 1, label: '+1 Color Bomb' },
  },
];

export const MASTER_QUEST_CHEST = {
  title: 'Daily Master Chest',
  coins: 500,
  boosters: {
    hammer: 1,
    colorBomb: 1,
    stripeBrush: 1,
    shuffle: 1,
    magicWand: 1,
    candyUfo: 1,
  } as Record<BoosterId, number>,
  summary: '+500 Coins · +1 of Every Booster',
};

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministically picks 3 complementary quests for any UTC day.
 * Always includes at least one fast-progress board quest (candies or obstacles)
 * so players see immediate progress on their very first move.
 */
export function getDailyQuestsForDate(dateKey: string): DailyQuestDefinition[] {
  const seed = hashDateKey(dateKey);
  const fastQuests = [QUEST_POOL[0], QUEST_POOL[2]];
  const first = fastQuests[seed % fastQuests.length];
  const rest = QUEST_POOL.filter((q) => q.id !== first.id);
  const idxA = (seed >> 3) % rest.length;
  const second = rest[idxA];
  const remaining = rest.filter((q) => q.id !== second.id);
  const idxB = (seed >> 6) % remaining.length;
  const third = remaining[idxB];
  return [first, second, third];
}

export function createDailyQuestState(dateKey: string = getUtcDateKey()): DailyQuestState {
  return {
    dateKey,
    progress: {},
    claimedIds: [],
    masterClaimed: false,
  };
}

export function ensureCurrentQuestState(
  state: DailyQuestState | undefined,
  now: Date = new Date(),
): DailyQuestState {
  const today = getUtcDateKey(now);
  if (!state || state.dateKey !== today) {
    return createDailyQuestState(today);
  }
  return {
    dateKey: today,
    progress: { ...(state.progress ?? {}) },
    claimedIds: Array.isArray(state.claimedIds) ? [...state.claimedIds] : [],
    masterClaimed: Boolean(state.masterClaimed),
  };
}

export function applyGameplayQuestDelta(
  progress: PlayerProgress,
  delta: GameplayQuestDelta,
  now: Date = new Date(),
): { updated: PlayerProgress; newlyCompleted: DailyQuestDefinition[] } {
  const state = ensureCurrentQuestState(progress.dailyQuests, now);
  const quests = getDailyQuestsForDate(state.dateKey);
  const nextProgressMap = { ...state.progress };
  const newlyCompleted: DailyQuestDefinition[] = [];
  let changed = state.dateKey !== progress.dailyQuests?.dateKey;

  for (const quest of quests) {
    const inc = delta[quest.metric] ?? 0;
    if (inc <= 0) continue;
    const prevVal = nextProgressMap[quest.id] ?? 0;
    const nextVal = Math.min(quest.target, prevVal + inc);
    if (nextVal !== prevVal) {
      nextProgressMap[quest.id] = nextVal;
      changed = true;
      if (prevVal < quest.target && nextVal >= quest.target && !state.claimedIds.includes(quest.id)) {
        newlyCompleted.push(quest);
      }
    }
  }

  if (!changed) {
    return { updated: progress, newlyCompleted: [] };
  }

  return {
    newlyCompleted,
    updated: {
      ...progress,
      dailyQuests: {
        ...state,
        progress: nextProgressMap,
      },
    },
  };
}

export function getClaimableDailyQuestCount(
  state: DailyQuestState | undefined,
  now: Date = new Date(),
): number {
  const cur = ensureCurrentQuestState(state, now);
  const quests = getDailyQuestsForDate(cur.dateKey);
  let count = 0;
  for (const q of quests) {
    if ((cur.progress[q.id] ?? 0) >= q.target && !cur.claimedIds.includes(q.id)) {
      count += 1;
    }
  }
  const allClaimed = quests.every((q) => cur.claimedIds.includes(q.id));
  if (allClaimed && !cur.masterClaimed) {
    count += 1;
  }
  return count;
}

export function claimDailyQuest(
  progress: PlayerProgress,
  questId: string,
  now: Date = new Date(),
): { updated: PlayerProgress; quest: DailyQuestDefinition } | null {
  const cur = ensureCurrentQuestState(progress.dailyQuests, now);
  const quests = getDailyQuestsForDate(cur.dateKey);
  const quest = quests.find((q) => q.id === questId);
  if (!quest) return null;
  if ((cur.progress[quest.id] ?? 0) < quest.target || cur.claimedIds.includes(quest.id)) {
    return null;
  }

  const nextBoosters = { ...progress.boosters };
  nextBoosters[quest.booster.id] = Math.min(
    999,
    nextBoosters[quest.booster.id] + quest.booster.amount,
  );

  return {
    quest,
    updated: {
      ...progress,
      coins: progress.coins + quest.coins,
      boosters: nextBoosters,
      dailyQuests: {
        ...cur,
        claimedIds: [...cur.claimedIds, quest.id],
      },
    },
  };
}

/**
 * Atomically claims every completed, unclaimed daily quest for the active UTC day.
 */
export function claimAllDailyQuests(
  progress: PlayerProgress,
  now: Date = new Date(),
): { updated: PlayerProgress; claimed: DailyQuestDefinition[]; totalCoins: number } {
  const cur = ensureCurrentQuestState(progress.dailyQuests, now);
  const quests = getDailyQuestsForDate(cur.dateKey);
  let current = progress;
  const claimed: DailyQuestDefinition[] = [];
  let totalCoins = 0;

  for (const q of quests) {
    const res = claimDailyQuest(current, q.id, now);
    if (res) {
      current = res.updated;
      claimed.push(res.quest);
      totalCoins += res.quest.coins;
    }
  }

  return { updated: current, claimed, totalCoins };
}

/**
 * Orders daily quests so ready-to-claim quests float to the top, followed by
 * in-progress quests sorted by highest completion percentage, then claimed quests last.
 */
export function sortDailyQuestsForDisplay(
  quests: readonly DailyQuestDefinition[],
  state: DailyQuestState,
): DailyQuestDefinition[] {
  return quests
    .map((quest, index) => {
      const current = Math.min(quest.target, state.progress[quest.id] ?? 0);
      const ratio = quest.target > 0 ? current / quest.target : 0;
      const isClaimed = state.claimedIds.includes(quest.id);
      const isReady = !isClaimed && current >= quest.target;
      const bucket = isReady ? 0 : !isClaimed ? 1 : 2;
      return { quest, index, bucket, ratio };
    })
    .sort((a, b) => {
      if (a.bucket !== b.bucket) return a.bucket - b.bucket;
      if (a.bucket === 1 && b.ratio !== a.ratio) return b.ratio - a.ratio;
      return a.index - b.index;
    })
    .map((item) => item.quest);
}

/**
 * Formats a concise countdown string until the next 00:00 UTC daily reset.
 */
export function formatUtcResetCountdown(now: Date = new Date()): string {
  const nextMidnightUtcMs = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  );
  const remainingMs = Math.max(0, nextMidnightUtcMs - now.getTime());
  const totalMins = Math.floor(remainingMs / 60000);
  if (totalMins <= 0) return 'Resets in <1m';
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours <= 0) return `Resets in ${mins}m`;
  return `Resets in ${hours}h ${mins}m`;
}

export function claimMasterQuestChest(
  progress: PlayerProgress,
  now: Date = new Date(),
): { updated: PlayerProgress } | null {
  const cur = ensureCurrentQuestState(progress.dailyQuests, now);
  const quests = getDailyQuestsForDate(cur.dateKey);
  const allClaimed = quests.every((q) => cur.claimedIds.includes(q.id));
  if (!allClaimed || cur.masterClaimed) return null;

  const nextBoosters = { ...progress.boosters };
  for (const [key, qty] of Object.entries(MASTER_QUEST_CHEST.boosters) as Array<[BoosterId, number]>) {
    nextBoosters[key] = Math.min(999, nextBoosters[key] + qty);
  }

  return {
    updated: {
      ...progress,
      coins: progress.coins + MASTER_QUEST_CHEST.coins,
      boosters: nextBoosters,
      dailyQuests: {
        ...cur,
        masterClaimed: true,
      },
    },
  };
}

// ============================================================
// LUCKY SUGAR WHEEL (1 Free Daily Spin + Paid Sugar Coin Spins)
// ============================================================

export interface WheelSlice {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  accent: string;
  weight: number;
  coins?: number;
  booster?: { id: BoosterId; amount: number };
  jackpot?: boolean;
}

export const WHEEL_SPIN_COST = 250;

export const WHEEL_SLICES: WheelSlice[] = [
  {
    id: 'coins-150',
    label: '150 Sugar Coins',
    shortLabel: '150',
    color: '#fbbf24',
    accent: '#92400e',
    weight: 18,
    coins: 150,
  },
  {
    id: 'hammer-1',
    label: '1× Lollipop Hammer',
    shortLabel: 'Hammer',
    color: '#10b981',
    accent: '#064e3b',
    weight: 14,
    booster: { id: 'hammer', amount: 1 },
  },
  {
    id: 'coins-300',
    label: '300 Sugar Coins',
    shortLabel: '300',
    color: '#f97316',
    accent: '#7c2d12',
    weight: 14,
    coins: 300,
  },
  {
    id: 'stripe-1',
    label: '1× Stripe Brush',
    shortLabel: 'Brush',
    color: '#0ea5e9',
    accent: '#0c4a6e',
    weight: 13,
    booster: { id: 'stripeBrush', amount: 1 },
  },
  {
    id: 'shuffle-1',
    label: '1× Board Shuffle',
    shortLabel: 'Shuffle',
    color: '#84cc16',
    accent: '#365314',
    weight: 14,
    booster: { id: 'shuffle', amount: 1 },
  },
  {
    id: 'colorbomb-1',
    label: '1× Color Bomb',
    shortLabel: 'Bomb',
    color: '#ec4899',
    accent: '#831843',
    weight: 11,
    booster: { id: 'colorBomb', amount: 1 },
  },
  {
    id: 'wand-1',
    label: '1× Magic Wand',
    shortLabel: 'Wand',
    color: '#8b5cf6',
    accent: '#4c1d95',
    weight: 10,
    booster: { id: 'magicWand', amount: 1 },
  },
  {
    id: 'jackpot-600',
    label: '600 Coins Jackpot!',
    shortLabel: '600★',
    color: '#e11d48',
    accent: '#fff1f2',
    weight: 6,
    coins: 600,
    jackpot: true,
  },
];

export function canClaimFreeWheelSpin(
  lastWheelSpinDate: string | undefined,
  now: Date = new Date(),
): boolean {
  return (lastWheelSpinDate ?? '') !== getUtcDateKey(now);
}

export function pickWeightedWheelSlice(rng: () => number = Math.random): {
  slice: WheelSlice;
  index: number;
} {
  const totalWeight = WHEEL_SLICES.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.max(0, Math.min(0.999999, rng())) * totalWeight;
  for (let i = 0; i < WHEEL_SLICES.length; i++) {
    roll -= WHEEL_SLICES[i].weight;
    if (roll <= 0) {
      return { slice: WHEEL_SLICES[i], index: i };
    }
  }
  const lastIdx = WHEEL_SLICES.length - 1;
  return { slice: WHEEL_SLICES[lastIdx], index: lastIdx };
}

export function executeWheelSpin(
  progress: PlayerProgress,
  rng: () => number = Math.random,
  now: Date = new Date(),
): { updated: PlayerProgress; slice: WheelSlice; index: number; wasFree: boolean } | null {
  const wasFree = canClaimFreeWheelSpin(progress.lastWheelSpinDate, now);
  if (!wasFree && progress.coins < WHEEL_SPIN_COST) {
    return null;
  }

  const { slice, index } = pickWeightedWheelSlice(rng);
  const nextBoosters = { ...progress.boosters };
  if (slice.booster) {
    nextBoosters[slice.booster.id] = Math.min(
      999,
      nextBoosters[slice.booster.id] + slice.booster.amount,
    );
  }
  const coinCost = wasFree ? 0 : WHEEL_SPIN_COST;
  const coinReward = slice.coins ?? 0;

  return {
    slice,
    index,
    wasFree,
    updated: {
      ...progress,
      coins: progress.coins - coinCost + coinReward,
      boosters: nextBoosters,
      lastWheelSpinDate: wasFree ? getUtcDateKey(now) : progress.lastWheelSpinDate,
    },
  };
}
