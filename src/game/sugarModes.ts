import { findSmartBestMove } from './bot';
import { findValidMoves, hasSolidBlocker } from './engine';
import type {
  GridCell,
  GridPos,
  LevelConfig,
  LevelObjective,
  ResolutionEffect,
  SugarGameMode,
  SugarModeStats,
} from './types';

export const BOSS_LEVEL_ID = -3;
export const DUEL_LEVEL_ID = -4;
export const ZEN_LEVEL_ID = -5;

export const BOSS_MAX_HP = 15000;
/** The King comes back this much stronger after each defeat, up to `BOSS_TOP_HP`. */
export const BOSS_HP_PER_WIN = 2000;
export const BOSS_TOP_HP = 21000;
/** Extra coins for beating each stronger King. */
export const BOSS_RANK_COINS = 10;
export const BOSS_ATTACK_INTERVAL = 3;
export const BOSS_CURSE_TILE_COUNT = 2;
export const BOSS_ENRAGE_HP_RATIO = 0.4;
export const BOSS_ENRAGED_CURSE_TILE_COUNT = 3;
export const BOSS_MATCH_DAMAGE_PER_CELL = 10;
/** Later cascade steps hit no harder than this multiple, or one lucky chain ends the fight. */
export const BOSS_MAX_CASCADE_MULT = 3;
export const BOSS_COMBO_BURST_DAMAGE = 600;
export const BOSS_ENRAGED_COMBO_BONUS_MULT = 1.25;
/** Hits this big get the heavy sound. */
export const BOSS_HEAVY_HIT_DAMAGE = 600;

export const DUEL_TURNS_EACH = 8;
export const DUEL_TOTAL_MOVES = DUEL_TURNS_EACH * 2;

/** The player's own turns left, from the shared count that both sides use up. */
export function duelTurnsLeft(movesLeft: number, playersTurn: boolean): number {
  return Math.max(0, playersTurn ? Math.ceil(movesLeft / 2) : Math.floor(movesLeft / 2));
}

export const DUEL_BOT_SMART_CHANCE = 0.72;

export const ZEN_INFINITE_MOVES = 999;

export type DuelTurnOwner = 'you' | 'bot';
export type DuelOutcome = 'win' | 'tie' | 'loss';

export interface SugarModeInfo {
  id: SugarGameMode;
  title: string;
  subtitle: string;
  badge: string;
  tagline: string;
}

export const SUGAR_MODE_METADATA: Record<SugarGameMode, SugarModeInfo> = {
  boss: {
    id: 'boss',
    title: 'Licorice King Boss',
    subtitle: `29 Moves • ${BOSS_MAX_HP.toLocaleString('en-US')}+ HP`,
    badge: 'BOSS FIGHT',
    tagline: `Smash matches and combos to drain his HP. Each time you beat him he returns stronger. Special combos stun him and hold off his Licorice Curse.`,
  },
  duel: {
    id: 'duel',
    title: 'VS Camila Duel',
    subtitle: '8 Turns Each • Turn-Based',
    badge: '1V1 DUEL',
    tagline: 'Trade swaps with Camila on a shared arena. Highest score after 16 moves wins!',
  },
  zen: {
    id: 'zen',
    title: 'Zen Sugar Garden',
    subtitle: '∞ Moves • Zero Stress',
    badge: 'RELAX',
    tagline: 'Endless cascading matches with infinite moves, soothing glazes, and auto-shuffle.',
  },
};

export function getBossMaxHp(wins: number): number {
  return Math.min(BOSS_TOP_HP, BOSS_MAX_HP + Math.max(0, Math.floor(wins)) * BOSS_HP_PER_WIN);
}

/** 0 for the first King, one more for each step up in health. */
export function getBossRank(maxHp: number): number {
  return Math.max(0, Math.round((maxHp - BOSS_MAX_HP) / BOSS_HP_PER_WIN));
}

export function getBossName(maxHp: number): string {
  const numeral = ['', ' II', ' III', ' IV'][getBossRank(maxHp)] ?? '';
  return `Licorice King${numeral}`;
}

/** `wins` is how often this player had beaten the King before the fight. */
export function createBossLevelConfig(wins = 0): LevelConfig {
  const maxHp = getBossMaxHp(wins);
  return {
    id: BOSS_LEVEL_ID,
    name: `${getBossName(maxHp)} Boss Fight`,
    world: 'frost-berry',
    worldTitle: 'Licorice Throne',
    sugarMode: 'boss',
    bossMaxHp: maxHp,
    difficulty: 'boss',
    bonusCoins: 140,
    rows: 9,
    cols: 7,
    moves: 29,
    colors: ['purple', 'orange', 'yellow', 'blue'],
    starThresholds: [7000, 14000, 22500],
    layout: [
      '.......',
      '..K.K..',
      '..2.2..',
      '.......',
      '.K...K.',
      '..1.1..',
      '.......',
      '.......',
      '.......',
    ],
    dispensers: [
      { col: 1, special: 'striped-v', interval: 4, maxOnBoard: 3 },
      { col: 3, special: 'fish', interval: 4, maxOnBoard: 2 },
      { col: 5, special: 'striped-v', interval: 4, maxOnBoard: 3 },
    ],
    objectives: [
      {
        id: 'boss-hp',
        kind: { type: 'score' },
        target: maxHp,
        label: 'Defeat Licorice King',
      },
    ],
  };
}

export function createDuelLevelConfig(): LevelConfig {
  return {
    id: DUEL_LEVEL_ID,
    name: 'VS Camila Duel',
    world: 'lotus-honey',
    worldTitle: 'Candy Arena',
    sugarMode: 'duel',
    duelTurnsEach: DUEL_TURNS_EACH,
    difficulty: 'hard',
    bonusCoins: 100,
    rows: 8,
    cols: 7,
    moves: DUEL_TOTAL_MOVES,
    colors: ['purple', 'orange', 'yellow', 'blue'],
    starThresholds: [28500, 57000, 77500],
    layout: [
      '.......',
      '.......',
      '..I.I..',
      '.......',
      '..I.I..',
      '.......',
      '.......',
      '.......',
    ],
    dispensers: [
      { col: 1, special: 'striped-v', interval: 4, maxOnBoard: 3 },
      { col: 3, special: 'fish', interval: 4, maxOnBoard: 2 },
      { col: 5, special: 'striped-v', interval: 4, maxOnBoard: 3 },
    ],
    objectives: [
      {
        id: 'duel-score',
        kind: { type: 'score' },
        target: 9999999,
        label: 'Outscore Camila',
      },
    ],
  };
}

export function createZenLevelConfig(): LevelConfig {
  return {
    id: ZEN_LEVEL_ID,
    name: 'Zen Sugar Garden',
    world: 'sky-caramel',
    worldTitle: 'Zen Sanctuary',
    sugarMode: 'zen',
    difficulty: 'easy',
    rows: 9,
    cols: 7,
    moves: ZEN_INFINITE_MOVES,
    colors: ['purple', 'orange', 'yellow', 'blue'],
    starThresholds: [5000, 12000, 25000],
    layout: [
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
      '.......',
    ],
    underlayLayout: [
      '.......',
      '.g...g.',
      '..JJJ..',
      '..J.J..',
      '..JJJ..',
      '.g...g.',
      '.......',
      '.......',
      '.......',
    ],
    dispensers: [
      { col: 0, special: 'striped-v', interval: 4, maxOnBoard: 3 },
      { col: 2, special: 'fish', interval: 4, maxOnBoard: 2 },
      { col: 4, special: 'fish', interval: 4, maxOnBoard: 2 },
      { col: 6, special: 'striped-v', interval: 4, maxOnBoard: 3 },
    ],
    objectives: [
      {
        id: 'zen-score',
        kind: { type: 'score' },
        target: 99999999,
        label: 'Relax & Match',
      },
    ],
  };
}

export function createSugarModeLevel(mode: SugarGameMode, bossWins = 0): LevelConfig {
  if (mode === 'boss') return createBossLevelConfig(bossWins);
  if (mode === 'duel') return createDuelLevelConfig();
  return createZenLevelConfig();
}

export function computeBossMatchDamage(matchedCells: number, cascade: number): number {
  if (matchedCells <= 0) return 0;
  return Math.round(
    matchedCells * BOSS_MATCH_DAMAGE_PER_CELL * Math.min(BOSS_MAX_CASCADE_MULT, Math.max(1, cascade)),
  );
}

export function isBossEnraged(bossHp: number, bossMaxHp: number = BOSS_MAX_HP): boolean {
  const safeMax = Math.max(1, bossMaxHp);
  return bossHp > 0 && bossHp / safeMax <= BOSS_ENRAGE_HP_RATIO;
}

export function getBossCurseCount(bossHp: number, bossMaxHp: number = BOSS_MAX_HP): number {
  return isBossEnraged(bossHp, bossMaxHp)
    ? BOSS_ENRAGED_CURSE_TILE_COUNT
    : BOSS_CURSE_TILE_COUNT;
}

export function computeBossComboBurstDamage(enraged: boolean): number {
  return enraged
    ? Math.round(BOSS_COMBO_BURST_DAMAGE * BOSS_ENRAGED_COMBO_BONUS_MULT)
    : BOSS_COMBO_BURST_DAMAGE;
}

/** Moves left until the next curse, once a move is over. A combo stuns the King: he starts over. */
export function nextBossCurseCounter(counter: number, stunned: boolean): number {
  return stunned ? BOSS_ATTACK_INTERVAL : counter - 1;
}

/** The candies of a clear that fly up and hit the King: a few, spread over the whole clear. */
export function pickBossThrows(effects: readonly ResolutionEffect[], max = 5): ResolutionEffect[] {
  const cleared = effects.filter((ef) => ef.type === 'clear' && ef.color);
  const count = Math.min(max, cleared.length);
  return Array.from({ length: count }, (_, i) => {
    const { row, col, color } = cleared[Math.floor((i * cleared.length) / count)];
    return { type: 'objective-fly', row, col, color, objectiveId: 'boss-hp' };
  });
}

export function selectBossCurseTargets(
  grid: GridCell[][],
  count: number = BOSS_CURSE_TILE_COUNT,
  rng: () => number = Math.random,
): GridPos[] {
  if (count <= 0) return [];
  const primary: GridPos[] = [];
  const fallbackRowZero: GridPos[] = [];

  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      if (!cell || !cell.active || !cell.candy) continue;
      if (cell.candy.special !== 'none') continue;
      if (hasSolidBlocker(cell)) continue;
      if (cell.obstacle.cage > 0) continue;
      if (r >= 1) {
        primary.push({ row: r, col: c });
      } else {
        fallbackRowZero.push({ row: r, col: c });
      }
    }
  }

  const pool = primary.length > 0 ? [...primary] : [...fallbackRowZero];
  const picked: GridPos[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const clampedIdx = Math.max(0, Math.min(pool.length - 1, idx));
    picked.push(pool.splice(clampedIdx, 1)[0]);
  }
  return picked;
}

/**
 * Licorice King counter-attack: curses up to `count` normal non-special candies
 * with a Licorice Lock Cage (1 HP) so the player must clear them with matches or specials.
 */
export function applyBossLicoriceCurse(
  grid: GridCell[][],
  count: number = BOSS_CURSE_TILE_COUNT,
  rng: () => number = Math.random,
): GridPos[] {
  const targets = selectBossCurseTargets(grid, count, rng);
  for (const pos of targets) {
    const cell = grid[pos.row]?.[pos.col];
    if (cell && cell.active && cell.candy) {
      cell.obstacle.cage = Math.max(1, cell.obstacle.cage);
    }
  }
  return targets;
}

/**
 * Picks a legal swap for Gummi Bot during its turn in VS Duel mode:
 * 72% smart tactical move via `findSmartBestMove`, 28% playful random legal swap.
 */
export function pickDuelBotMove(
  grid: GridCell[][],
  objectives: LevelObjective[],
  progress: Record<string, number>,
  rng: () => number = Math.random,
): { from: GridPos; to: GridPos } | null {
  const allValid = findValidMoves(grid);
  if (allValid.length === 0) return null;

  if (rng() < DUEL_BOT_SMART_CHANCE) {
    const smart = findSmartBestMove(grid, objectives, progress);
    if (smart) {
      return { from: smart.from, to: smart.to };
    }
  }

  const idx = Math.max(0, Math.min(allValid.length - 1, Math.floor(rng() * allValid.length)));
  const mv = allValid[idx];
  return { from: mv.from, to: mv.to };
}

export function evaluateDuelOutcome(youScore: number, botScore: number): DuelOutcome {
  if (youScore > botScore) return 'win';
  if (youScore < botScore) return 'loss';
  return 'tie';
}

export interface DuelLeadMetrics {
  youSharePct: number;
  botSharePct: number;
  leadDelta: number;
  status: 'leading' | 'trailing' | 'tied';
}

export function computeDuelLeadMetrics(youScore: number, botScore: number): DuelLeadMetrics {
  const safeYou = Math.max(0, Math.round(youScore));
  const safeBot = Math.max(0, Math.round(botScore));
  const total = safeYou + safeBot;
  const leadDelta = safeYou - safeBot;
  const status: DuelLeadMetrics['status'] =
    leadDelta > 0 ? 'leading' : leadDelta < 0 ? 'trailing' : 'tied';
  if (total <= 0) {
    return { youSharePct: 50, botSharePct: 50, leadDelta: 0, status: 'tied' };
  }
  const rawYouPct = (safeYou / total) * 100;
  const youSharePct = Math.round(Math.max(12, Math.min(88, rawYouPct)));
  return {
    youSharePct,
    botSharePct: 100 - youSharePct,
    leadDelta,
    status,
  };
}

export interface ZenHarmonyTier {
  name: string;
  tierIndex: number;
  nextThreshold: number | null;
  nextName: string | null;
  pointsToNext: number;
}

const ZEN_HARMONY_TIERS: Array<{ minScore: number; name: string }> = [
  { minScore: 0, name: 'Petal Breeze' },
  { minScore: 2500, name: 'Honey Dew' },
  { minScore: 7000, name: 'Lotus Bloom' },
  { minScore: 15000, name: 'Starlight Drift' },
  { minScore: 28000, name: 'Crystal Nirvana' },
];

export function getZenHarmonyTier(score: number): ZenHarmonyTier {
  const safeScore = Math.max(0, Math.floor(score));
  let idx = 0;
  for (let i = ZEN_HARMONY_TIERS.length - 1; i >= 0; i--) {
    if (safeScore >= ZEN_HARMONY_TIERS[i].minScore) {
      idx = i;
      break;
    }
  }
  const next = ZEN_HARMONY_TIERS[idx + 1] ?? null;
  return {
    name: ZEN_HARMONY_TIERS[idx].name,
    tierIndex: idx + 1,
    nextThreshold: next ? next.minScore : null,
    nextName: next ? next.name : null,
    pointsToNext: next ? Math.max(0, next.minScore - safeScore) : 0,
  };
}

export function createDefaultSugarModeStats(): SugarModeStats {
  return {
    bossWins: 0,
    bossGamesPlayed: 0,
    bossBestScore: 0,
    duelWins: 0,
    duelGamesPlayed: 0,
    duelBestScore: 0,
    zenBestScore: 0,
  };
}

export function ensureSugarModeStats(stats?: Partial<SugarModeStats>): SugarModeStats {
  return {
    bossWins: Math.max(0, Math.floor(stats?.bossWins ?? 0)),
    bossGamesPlayed: Math.max(0, Math.floor(stats?.bossGamesPlayed ?? 0)),
    bossBestScore: Math.max(0, Math.floor(stats?.bossBestScore ?? 0)),
    duelWins: Math.max(0, Math.floor(stats?.duelWins ?? 0)),
    duelGamesPlayed: Math.max(0, Math.floor(stats?.duelGamesPlayed ?? 0)),
    duelBestScore: Math.max(0, Math.floor(stats?.duelBestScore ?? 0)),
    zenBestScore: Math.max(0, Math.floor(stats?.zenBestScore ?? 0)),
  };
}

export function mergeSugarModeStats(
  local?: Partial<SugarModeStats>,
  remote?: Partial<SugarModeStats>,
): SugarModeStats {
  const a = ensureSugarModeStats(local);
  const b = ensureSugarModeStats(remote);
  return {
    bossWins: Math.max(a.bossWins, b.bossWins),
    bossGamesPlayed: Math.max(a.bossGamesPlayed, b.bossGamesPlayed),
    bossBestScore: Math.max(a.bossBestScore, b.bossBestScore),
    duelWins: Math.max(a.duelWins, b.duelWins),
    duelGamesPlayed: Math.max(a.duelGamesPlayed, b.duelGamesPlayed),
    duelBestScore: Math.max(a.duelBestScore, b.duelBestScore),
    zenBestScore: Math.max(a.zenBestScore, b.zenBestScore),
  };
}

export function recordBossRun(
  existing: SugarModeStats | undefined,
  input: { won: boolean; score: number },
): { stats: SugarModeStats; coinsEarned: number; isNewBest: boolean } {
  const prev = ensureSugarModeStats(existing);
  const safeScore = Math.max(0, Math.floor(input.score));
  const isNewBest = safeScore > prev.bossBestScore;
  const coinsEarned = input.won
    ? 70 +
      getBossRank(getBossMaxHp(prev.bossWins)) * BOSS_RANK_COINS +
      Math.min(60, Math.floor(safeScore / 440)) +
      (isNewBest ? 20 : 0)
    : Math.min(25, Math.floor(safeScore / 700));

  return {
    stats: {
      ...prev,
      bossWins: prev.bossWins + (input.won ? 1 : 0),
      bossGamesPlayed: prev.bossGamesPlayed + 1,
      bossBestScore: Math.max(prev.bossBestScore, safeScore),
    },
    coinsEarned,
    isNewBest,
  };
}

export function recordDuelRun(
  existing: SugarModeStats | undefined,
  input: { result: DuelOutcome; youScore: number },
): { stats: SugarModeStats; coinsEarned: number; isNewBest: boolean } {
  const prev = ensureSugarModeStats(existing);
  const safeScore = Math.max(0, Math.floor(input.youScore));
  const isNewBest = safeScore > prev.duelBestScore;
  const baseCoins = input.result === 'win' ? 50 : input.result === 'tie' ? 25 : 10;
  const coinsEarned = baseCoins + Math.min(45, Math.floor(safeScore / 480)) + (isNewBest ? 15 : 0);

  return {
    stats: {
      ...prev,
      duelWins: prev.duelWins + (input.result === 'win' ? 1 : 0),
      duelGamesPlayed: prev.duelGamesPlayed + 1,
      duelBestScore: Math.max(prev.duelBestScore, safeScore),
    },
    coinsEarned,
    isNewBest,
  };
}

export function recordZenScore(
  existing: SugarModeStats | undefined,
  score: number,
): { stats: SugarModeStats; coinsEarned: number; isNewBest: boolean } {
  const prev = ensureSugarModeStats(existing);
  const safeScore = Math.max(0, Math.floor(score));
  const isNewBest = safeScore > prev.zenBestScore && safeScore > 0;
  const coinsEarned = safeScore >= 500 ? Math.min(50, Math.floor(safeScore / 600)) : 0;

  return {
    stats: {
      ...prev,
      zenBestScore: Math.max(prev.zenBestScore, safeScore),
    },
    coinsEarned,
    isNewBest,
  };
}
