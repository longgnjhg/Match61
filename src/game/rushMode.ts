import type {
  CandyColor,
  ComboKind,
  GridCell,
  LevelConfig,
  PlayerProgress,
  RushModeStats,
  RushTumblingObstacleKind,
  SpecialType,
  WorldTheme,
} from './types';

export const RUSH_LEVEL_ID = -2;
export const RUSH_DURATION_SECONDS = 60;
export const RUSH_MAX_TIME_SECONDS = 99;
/**
 * Each wave's time bonuses are this share of the last one's. Bonuses must fade for a run to end:
 * a good player earns seconds faster than the clock spends them.
 */
export const RUSH_BONUS_DECAY = 0.84;
const RUSH_WAVE_CLEAR_SECONDS = 5;

/** A time bonus as paid on a wave, in half seconds. It fades to nothing. */
function fadeRushSeconds(seconds: number, wave: number): number {
  return Math.round(seconds * RUSH_BONUS_DECAY ** Math.max(0, wave - 1) * 2) / 2;
}

export const RUSH_CLUTCH_THRESHOLD_SECONDS = 15;

export interface RushRankTier {
  id: 'starter' | 'bronze' | 'silver' | 'gold' | 'prism';
  name: string;
  minScore: number;
  coins: number;
  badgeColor: string;
}

/** Set from simulated runs: a casual player usually earns Bronze or Silver, a strong one Prism. */
export const RUSH_RANK_TIERS: RushRankTier[] = [
  {
    id: 'starter',
    name: 'Sugar Spark',
    minScore: 0,
    coins: 30,
    badgeColor: '#94a3b8',
  },
  {
    id: 'bronze',
    name: 'Bronze Blitz',
    minScore: 25000,
    coins: 70,
    badgeColor: '#f59e0b',
  },
  {
    id: 'silver',
    name: 'Silver Surge',
    minScore: 80000,
    coins: 130,
    badgeColor: '#38bdf8',
  },
  {
    id: 'gold',
    name: 'Gold Supernova',
    minScore: 180000,
    coins: 200,
    badgeColor: '#facc15',
  },
  {
    id: 'prism',
    name: 'Prism Legend',
    minScore: 350000,
    coins: 320,
    badgeColor: '#e879f9',
  },
];

export interface RushWaveState {
  wave: number;
  title: string;
  scoreMultiplier: number;
  waveStartScore: number;
  nextWaveScore: number;
  progressPct: number;
  spawnChance: number;
  maxOnBoard: number;
  obstaclePool: RushTumblingObstacleKind[];
  waveClearBonusSec: number;
}

export interface RushTumbleSpawnConfig {
  spawnChance: number;
  maxOnBoard: number;
  obstaclePool: RushTumblingObstacleKind[];
}

const WAVE_TITLES = [
  'Frost Fall',
  'Frost Surge',
  'Caramel Lock',
  'Prism Gauntlet',
  'Hyper Cascade',
  'Nova Storm',
];

/**
 * Endless wave progression for Score-Attack Rush Mode.
 * Scales score multiplier, tumbling obstacle variety, density, and board cap infinitely.
 */
export function getRushWaveForScore(scoreRaw: number): RushWaveState {
  const score = Math.max(0, Math.floor(scoreRaw));
  const fixedThresholds = [0, 3500, 9000, 16500, 26000];
  let wave = 1;
  let waveStartScore = 0;
  let nextWaveScore = fixedThresholds[1];

  if (score < fixedThresholds[fixedThresholds.length - 1]) {
    for (let i = 0; i < fixedThresholds.length - 1; i++) {
      if (score >= fixedThresholds[i]) {
        wave = i + 1;
        waveStartScore = fixedThresholds[i];
        nextWaveScore = fixedThresholds[i + 1];
      }
    }
  } else {
    wave = fixedThresholds.length;
    waveStartScore = fixedThresholds[fixedThresholds.length - 1];
    let step = 11000;
    nextWaveScore = waveStartScore + step;
    while (score >= nextWaveScore) {
      wave += 1;
      waveStartScore = nextWaveScore;
      step += 2500;
      nextWaveScore = waveStartScore + step;
    }
  }

  const span = Math.max(1, nextWaveScore - waveStartScore);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((score - waveStartScore) / span) * 100)),
  );
  const scoreMultiplier = Math.round((1 + (wave - 1) * 0.2) * 10) / 10;
  const spawnChance = Math.min(0.26, Number((0.09 + (wave - 1) * 0.035).toFixed(3)));
  const maxOnBoard = Math.min(8, 4 + (wave - 1));
  const obstaclePool: RushTumblingObstacleKind[] =
    wave === 1
      ? ['frost']
      : ['frost', 'caramel'];
  const waveClearBonusSec = fadeRushSeconds(RUSH_WAVE_CLEAR_SECONDS, wave);
  const title =
    wave <= WAVE_TITLES.length ? WAVE_TITLES[wave - 1] : `Overdrive Wave ${wave}`;

  return {
    wave,
    title,
    scoreMultiplier,
    waveStartScore,
    nextWaveScore,
    progressPct,
    spawnChance,
    maxOnBoard,
    obstaclePool,
    waveClearBonusSec,
  };
}

export function pickRushTumblingObstacle(
  waveState: Pick<RushWaveState, 'obstaclePool'>,
  rng: () => number = Math.random,
): RushTumblingObstacleKind {
  const pool = waveState.obstaclePool;
  if (pool.length <= 1) return pool[0] ?? 'frost';
  return rng() < 0.6 ? pool[0] : pool[1];
}

export function countRushTumblingObstacles(grid: GridCell[][]): number {
  let count = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (!cell.active) continue;
      if (cell.candy?.rushObstacle) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Seeds 2 inviting Frost-Shell tumbling obstacle candies into upper rows at Rush start
 * so the player sees and clears tumbling hazards from the opening moves.
 */
export function seedInitialRushTumblingObstacles(
  grid: GridCell[][],
  rng: () => number = Math.random,
): number {
  const candidates: GridCell[] = [];
  const maxRow = Math.min(2, grid.length - 1);
  for (let r = 0; r <= maxRow; r++) {
    for (let c = 0; c < (grid[r]?.length ?? 0); c++) {
      const cell = grid[r][c];
      if (
        cell.active &&
        cell.candy &&
        cell.candy.special === 'none' &&
        !cell.candy.rushObstacle
      ) {
        candidates.push(cell);
      }
    }
  }
  let seeded = 0;
  const target = Math.min(2, candidates.length);
  while (seeded < target && candidates.length > 0) {
    const idx = Math.floor(rng() * candidates.length);
    const chosen = candidates.splice(idx, 1)[0];
    if (chosen.candy) {
      chosen.candy.rushObstacle = 'frost';
      seeded += 1;
    }
  }
  return seeded;
}

export const COMBO_PREVIEW_META: Record<
  ComboKind,
  { title: string; detail: string; accent: string }
> = {
  'color-color': {
    title: 'PRISM STORM',
    detail: 'Wipes every candy on the entire board!',
    accent: 'from-fuchsia-600 via-purple-600 to-cyan-500',
  },
  'color-striped': {
    title: 'RAINBOW LASERS',
    detail: 'Turns an entire color into Striped Lasers!',
    accent: 'from-cyan-500 via-sky-500 to-indigo-600',
  },
  'color-wrapped': {
    title: 'MEGA BOMB WAVE',
    detail: 'Turns an entire color into Wrapped Bombs!',
    accent: 'from-amber-500 via-orange-500 to-rose-600',
  },
  'color-fish': {
    title: 'SWEDISH FISH SWARM',
    detail: 'Launches an army of objective-seeking Fish!',
    accent: 'from-emerald-500 via-teal-500 to-cyan-500',
  },
  'color-normal': {
    title: 'COLOR BLAST',
    detail: 'Zaps every candy of that color with lightning!',
    accent: 'from-violet-600 via-fuchsia-600 to-pink-500',
  },
  'striped-striped': {
    title: 'CROSS LASER',
    detail: 'Sweeps the entire row & column at once!',
    accent: 'from-sky-500 to-blue-600',
  },
  'striped-wrapped': {
    title: 'MEGA 3×3 CROSS',
    detail: 'Fires 3-wide horizontal & vertical lasers!',
    accent: 'from-amber-500 to-rose-600',
  },
  'wrapped-wrapped': {
    title: 'SUPER SHOCKWAVE',
    detail: 'Detonates a massive 5×5 double blast!',
    accent: 'from-orange-500 to-red-600',
  },
  'fish-striped': {
    title: 'LASER FISH',
    detail: 'Swims to a target & fires a full line laser!',
    accent: 'from-teal-500 to-sky-600',
  },
  'fish-wrapped': {
    title: 'BOMB FISH',
    detail: 'Swims to a target & explodes 3×3!',
    accent: 'from-emerald-500 to-amber-500',
  },
  'fish-fish': {
    title: 'TRIPLE FISH FRENZY',
    detail: 'Launches 3 Swedish Fish across the board!',
    accent: 'from-emerald-500 to-cyan-500',
  },
};

export type ForgeableSpecialType =
  | 'striped-h'
  | 'striped-v'
  | 'wrapped'
  | 'fish'
  | 'color-bomb';

export interface SpecialForgePreviewMeta {
  title: string;
  detail: string;
  accent: string;
}

export const SPECIAL_FORGE_PREVIEW_META: Record<
  ForgeableSpecialType,
  SpecialForgePreviewMeta
> = {
  'color-bomb': {
    title: 'FORGE COLOR BOMB',
    detail: '5-in-a-row creates an all-color lightning bomb!',
    accent: 'from-fuchsia-600 via-purple-600 to-amber-500',
  },
  wrapped: {
    title: 'FORGE WRAPPED BOMB',
    detail: 'L/T-match forges a double 3×3 explosive candy!',
    accent: 'from-amber-500 via-orange-500 to-rose-600',
  },
  'striped-h': {
    title: 'FORGE STRIPED LASER',
    detail: '4-in-a-row forges a full-row line blaster!',
    accent: 'from-sky-500 via-cyan-500 to-indigo-600',
  },
  'striped-v': {
    title: 'FORGE STRIPED LASER',
    detail: '4-in-a-row forges a full-column line blaster!',
    accent: 'from-sky-500 via-cyan-500 to-indigo-600',
  },
  fish: {
    title: 'FORGE SWEDISH FISH',
    detail: '2×2 square forges an objective-seeking Fish!',
    accent: 'from-emerald-500 via-teal-500 to-cyan-500',
  },
};

export function getSpecialForgePreviewMeta(
  special: SpecialType | null | undefined,
): SpecialForgePreviewMeta | null {
  if (
    special === 'color-bomb' ||
    special === 'wrapped' ||
    special === 'striped-h' ||
    special === 'striped-v' ||
    special === 'fish'
  ) {
    return SPECIAL_FORGE_PREVIEW_META[special];
  }
  return null;
}

export interface RushArenaDefinition {
  name: string;
  tagline: string;
  world: WorldTheme;
  worldTitle: string;
  layout: string[];
}

export const RUSH_ARENAS: RushArenaDefinition[] = [
  {
    name: 'Neon Hyperdrive',
    tagline: 'Open 7×7 speedway',
    world: 'sky-caramel',
    worldTitle: 'Endless Score-Attack Rush',
    layout: [
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
    ],
  },
  {
    name: 'Prism Diamond Blitz',
    tagline: 'Chamfered crystal corners',
    world: 'frost-berry',
    worldTitle: 'Endless Score-Attack Rush',
    layout: [
      ' ..... ',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      ' ..... ',
    ],
  },
  {
    name: 'Honeycomb Turbo',
    tagline: 'Golden honey cross-grid',
    world: 'lotus-honey',
    worldTitle: 'Endless Score-Attack Rush',
    layout: [
      '.......',
      '.H...H.',
      '.......',
      '...H...',
      '.......',
      '.H...H.',
      '.......',
    ],
  },
  {
    name: 'Starlight Octagon',
    tagline: 'Compact faceted cascade hub',
    world: 'frost-berry',
    worldTitle: 'Endless Score-Attack Rush',
    layout: [
      '  ...  ',
      ' ..... ',
      '.......',
      '.......',
      '.......',
      ' ..... ',
      '  ...  ',
    ],
  },
  {
    name: 'Royal Crown',
    tagline: 'Crowned 7×7 honey arch',
    world: 'sky-caramel',
    worldTitle: 'Endless Score-Attack Rush',
    layout: [
      ' ..... ',
      '.......',
      '..H.H..',
      '.......',
      '.H...H.',
      '.......',
      '.......',
    ],
  },
];

const RUSH_COLORS: CandyColor[] = ['red', 'yellow', 'green', 'blue', 'purple'];

export function createRushLevelConfig(variantIndex = 0): LevelConfig {
  const arena = RUSH_ARENAS[Math.abs(variantIndex) % RUSH_ARENAS.length];
  return {
    id: RUSH_LEVEL_ID,
    name: arena.name,
    world: arena.world,
    worldTitle: arena.worldTitle,
    isRushMode: true,
    rushDurationSeconds: RUSH_DURATION_SECONDS,
    rows: 7,
    cols: 7,
    moves: 999,
    colors: RUSH_COLORS,
    starThresholds: [RUSH_RANK_TIERS[1].minScore, RUSH_RANK_TIERS[2].minScore, RUSH_RANK_TIERS[3].minScore],
    layout: arena.layout,
    objectives: [
      {
        id: 'rush-score',
        kind: { type: 'score' },
        target: RUSH_RANK_TIERS[4].minScore,
        label: 'Prism Rush',
      },
    ],
  };
}

export interface RushTimeBonusInput {
  isCombo?: boolean;
  spawnedSpecials?: SpecialType[];
  cascade?: number;
  feverOverdrive?: boolean;
  tumblingObstaclesCleared?: number;
  timeLeftSeconds?: number;
  wave?: number;
  waveUpBonusSec?: number;
}

export interface DynamicRushTimeBonusResult {
  seconds: number;
  reason: string;
  isClutch: boolean;
  tier: 'minor' | 'major' | 'surge';
}

/**
 * Evaluates dynamic Rush Mode time bonuses with tumbling-obstacle refunds,
 * Clutch Surge amplification (<= 15s left), fading bonuses on later waves,
 * and dedicated Wave Clear surges.
 */
export function evaluateDynamicRushTimeBonus(
  input: RushTimeBonusInput,
): DynamicRushTimeBonusResult {
  let bonus = 0;
  let primaryReason = '';

  if ((input.waveUpBonusSec ?? 0) > 0) {
    const waveSec = Math.min(6, Math.round((input.waveUpBonusSec ?? 0) * 2) / 2);
    return {
      seconds: waveSec,
      reason: `WAVE ${Math.max(2, input.wave ?? 2)}!`,
      isClutch:
        typeof input.timeLeftSeconds === 'number' &&
        input.timeLeftSeconds <= RUSH_CLUTCH_THRESHOLD_SECONDS,
      tier: 'surge',
    };
  }

  if (input.isCombo) {
    bonus += 3;
    primaryReason = 'COMBO';
  }
  if (input.spawnedSpecials && input.spawnedSpecials.length > 0) {
    if (input.spawnedSpecials.includes('color-bomb')) {
      bonus += 2.5;
      if (!primaryReason) primaryReason = 'COLOR BOMB';
    } else {
      bonus += 1;
      if (!primaryReason) primaryReason = 'SPECIAL';
    }
  }
  if ((input.cascade ?? 0) >= 3) {
    bonus += Math.min(3, 1 + ((input.cascade ?? 3) - 2));
    if (!primaryReason) primaryReason = `${input.cascade}× CHAIN`;
  }
  if (input.feverOverdrive) {
    bonus += 4;
    primaryReason = 'FEVER!';
  }
  const obsCleared = Math.max(0, Math.floor(input.tumblingObstaclesCleared ?? 0));
  if (obsCleared > 0) {
    bonus += Math.min(3, obsCleared * 0.75);
    if (!primaryReason) {
      primaryReason = obsCleared > 1 ? `${obsCleared} HAZARDS` : 'HAZARD';
    }
  }

  if (bonus <= 0) {
    return { seconds: 0, reason: '', isClutch: false, tier: 'minor' };
  }

  // Dynamic Clutch Surge: below 15s remaining, skillful plays grant +35% extra seconds!
  const isClutch =
    typeof input.timeLeftSeconds === 'number' &&
    input.timeLeftSeconds > 0 &&
    input.timeLeftSeconds <= RUSH_CLUTCH_THRESHOLD_SECONDS;
  if (isClutch) {
    bonus *= 1.35;
  }

  const maxCap = isClutch ? 7 : 6;
  const rounded = fadeRushSeconds(Math.min(maxCap, bonus), input.wave ?? 1);
  if (rounded <= 0) return { seconds: 0, reason: '', isClutch: false, tier: 'minor' };
  const tier: DynamicRushTimeBonusResult['tier'] =
    rounded >= 3.5 || isClutch ? 'surge' : rounded >= 2 ? 'major' : 'minor';
  const reason = isClutch && primaryReason ? `CLUTCH ${primaryReason}` : primaryReason;

  return {
    seconds: rounded,
    reason,
    isClutch,
    tier,
  };
}

/**
 * Calculates extra arcade seconds awarded for skillful combos, special births,
 * cascades, Fever Overdrive, cleared tumbling obstacles, and clutch urgency.
 */
export function computeRushTimeBonus(input: RushTimeBonusInput): number {
  return evaluateDynamicRushTimeBonus(input).seconds;
}

export function getRushRankTier(score: number): {
  current: RushRankTier;
  next: RushRankTier | null;
} {
  let current = RUSH_RANK_TIERS[0];
  let next: RushRankTier | null = RUSH_RANK_TIERS[1] ?? null;
  for (let i = 0; i < RUSH_RANK_TIERS.length; i++) {
    if (score >= RUSH_RANK_TIERS[i].minScore) {
      current = RUSH_RANK_TIERS[i];
      next = RUSH_RANK_TIERS[i + 1] ?? null;
    }
  }
  return { current, next };
}

export function createDefaultRushStats(): RushModeStats {
  return {
    bestScore: 0,
    gamesPlayed: 0,
    bestCascade: 0,
    totalBonusSeconds: 0,
    bestWave: 1,
    totalObstaclesCleared: 0,
  };
}

export function ensureRushStats(stats: RushModeStats | undefined): RushModeStats {
  if (!stats) return createDefaultRushStats();
  return {
    bestScore: Math.max(0, Number(stats.bestScore) || 0),
    gamesPlayed: Math.max(0, Number(stats.gamesPlayed) || 0),
    bestCascade: Math.max(0, Number(stats.bestCascade) || 0),
    totalBonusSeconds: Math.max(0, Number(stats.totalBonusSeconds) || 0),
    bestWave: Math.max(1, Math.floor(Number(stats.bestWave) || 1)),
    totalObstaclesCleared: Math.max(0, Math.floor(Number(stats.totalObstaclesCleared) || 0)),
  };
}

/** What a move made by Auto earns, next to one made by hand. */
export const RUSH_AUTO_COIN_SHARE = 0.25;

export function recordRushRun(
  progress: PlayerProgress,
  score: number,
  maxCascade: number,
  bonusSeconds: number,
  maxWave = 1,
  obstaclesCleared = 0,
  /** The part of the run's moves that Auto made, 0..1. */
  autoShare = 0,
): {
  updated: PlayerProgress;
  tier: RushRankTier;
  coinsEarned: number;
  isNewBest: boolean;
} {
  const prev = ensureRushStats(progress.rushStats);
  const { current: tier } = getRushRankTier(score);
  const isNewBest = score > prev.bestScore && score > 0;
  const waveBonusCoins = Math.max(0, Math.floor(maxWave) - 1) * 8;
  const fullCoins = tier.coins + waveBonusCoins + (isNewBest ? 25 : 0);
  const safeAutoShare = Math.max(0, Math.min(1, autoShare));
  const coinsEarned = Math.round(fullCoins * (1 - safeAutoShare * (1 - RUSH_AUTO_COIN_SHARE)));

  const nextStats: RushModeStats = {
    bestScore: Math.max(prev.bestScore, score),
    gamesPlayed: prev.gamesPlayed + 1,
    bestCascade: Math.max(prev.bestCascade, maxCascade),
    totalBonusSeconds: Math.round((prev.totalBonusSeconds + Math.max(0, bonusSeconds)) * 10) / 10,
    bestWave: Math.max(prev.bestWave ?? 1, Math.max(1, Math.floor(maxWave))),
    totalObstaclesCleared: (prev.totalObstaclesCleared ?? 0) + Math.max(0, Math.floor(obstaclesCleared)),
  };

  return {
    tier,
    coinsEarned,
    isNewBest,
    updated: {
      ...progress,
      coins: progress.coins + coinsEarned,
      rushStats: nextStats,
    },
  };
}
