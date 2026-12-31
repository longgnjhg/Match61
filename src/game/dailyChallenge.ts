import { MAX_LEVEL_OBJECTIVE_TARGET, OBSTACLE_META } from './levels';
import { getUtcDateKey } from './rewards';
import { getDailyStarThresholds } from './starTargets';
import type {
  BoosterId,
  CandyColor,
  DailyChallengeState,
  LevelConfig,
  LevelObjective,
  ObstacleType,
  PlayerProgress,
  SpecialType,
  WorldTheme,
} from './types';

export const DAILY_CHALLENGE_LEVEL_ID = 0;

/** Daily Challenge move budgets (+5 moves across all levels). */
const DAILY_MOVES = 19;
const DAILY_MOVES_WITH_CROWNS = 26;

export interface DailyTwist {
  id: string;
  title: string;
  summary: string;
  specials: SpecialType[];
}

export const DAILY_TWISTS: DailyTwist[] = [
  {
    id: 'prism-fiesta',
    title: 'Prism Fiesta',
    summary: 'Pure match-3 board — forge your own Color Bombs & Striped Combos',
    specials: [],
  },
  {
    id: 'blast-factory',
    title: 'Blast Factory',
    summary: 'Tight obstacle grid — craft L & T Wrapped blasts to break through',
    specials: [],
  },
  {
    id: 'laser-grid',
    title: 'Cross Laser Grid',
    summary: 'Precision lanes — build 4-in-a-row Striped sweeps on your own',
    specials: [],
  },
  {
    id: 'fish-frenzy',
    title: 'Swedish Fish Frenzy',
    summary: 'Tactical blockers — match 2×2 squares to launch targeted Fish',
    specials: [],
  },
];

export const DAILY_CHALLENGE_REWARD = {
  coins: 200,
  boosters: {
    magicWand: 1,
    colorBomb: 1,
  } as Partial<Record<BoosterId, number>>,
  summary: '+200 Coins · +1 Magic Wand · +1 Color Bomb',
};

const CHALLENGE_TITLES = [
  'Caramel Comet',
  'Prism Spire',
  'Frostberry Blitz',
  'Honey Cascade',
  'Sugar Eclipse',
  'Velvet Cyclone',
  'Starlight Truffle',
  'Citrus Supernova',
];

const CHALLENGE_WORLDS: Array<{ world: WorldTheme; title: string }> = [
  { world: 'sky-caramel', title: 'Sky Caramel Kingdom' },
  { world: 'lotus-honey', title: 'Lotus Honey Terrace' },
  { world: 'frost-berry', title: 'Frostberry Peaks' },
];

const CHALLENGE_MASKS: string[][] = [
  // Diamond Core Fortress (10×8, IMG_5332)
  [
    ' .OOOO. ',
    '.O....O.',
    '. .OO. .',
    'O.O..O.O',
    'O.OOOO.O',
    'O.OOOO.O',
    'O.O..O.O',
    '. .OO. .',
    '.O....O.',
    ' .OOOO. ',
  ],
  // Hourglass Chalice Pyramid (10×8, IMG_5325)
  [
    'OO....OO',
    'O......O',
    ' .O..O. ',
    '  OOOO  ',
    '  O..O  ',
    ' .OOOO. ',
    ' O.OO.O ',
    'OO.OO.OO',
    'O.OOOO.O',
    ' .OOOO. ',
  ],
  // Twin-Tower U-Castle (10×8, IMG_5319)
  [
    '..    ..',
    'O.    .O',
    'O.    .O',
    'O......O',
    'O..OO..O',
    'O.O..O.O',
    'O.OOOO.O',
    'OO.OO.OO',
    'O.OOOO.O',
    ' .OOOO. ',
  ],
  // Battlement Pillar Crown (10×8, IMG_5315)
  [
    '. .  . .',
    '. .... .',
    '........',
    '.O.OO.O.',
    'O..OO..O',
    'O.OOOO.O',
    'O..OO..O',
    'OO.OO.OO',
    ' OOOOOO ',
    '  OOOO  ',
  ],
];

const OBSTACLE_TOKENS: Array<{ type: ObstacleType; char: string }> = [
  { type: 'ice', char: 'I' },
  { type: 'chocolate', char: 'C' },
  { type: 'jam', char: 'J' },
  { type: 'bubblegum', char: 'G' },
  { type: 'soda', char: 'S' },
  { type: 'glaze', char: 'g' },
  { type: 'icing', char: '1' },
];

const COLOR_LABELS: Record<CandyColor, string> = {
  red: 'Cherry Hearts',
  orange: 'Tangerine Drops',
  yellow: 'Lemon Drops',
  green: 'Mint Leaves',
  blue: 'Berry Gems',
  purple: 'Grape Stars',
};

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getPreviousUtcDateKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return getUtcDateKey(dt);
}

/**
 * Deterministically generates today's global Daily Blitz Challenge board for any UTC dateKey.
 */
export function getDailyChallengeLevel(dateKey: string = getUtcDateKey()): LevelConfig {
  const seed = hashDateKey(`daily-blitz-${dateKey}`);
  const title = CHALLENGE_TITLES[seed % CHALLENGE_TITLES.length];
  const worldMeta = CHALLENGE_WORLDS[(seed >> 3) % CHALLENGE_WORLDS.length];
  const twist = DAILY_TWISTS[(seed >> 5) % DAILY_TWISTS.length];
  const mask = CHALLENGE_MASKS[(seed >> 7) % CHALLENGE_MASKS.length];
  const primaryObs = OBSTACLE_TOKENS[(seed >> 9) % OBSTACLE_TOKENS.length];
  const secondaryObs =
    OBSTACLE_TOKENS[((seed >> 9) + 1 + ((seed >> 13) % (OBSTACLE_TOKENS.length - 1))) % OBSTACLE_TOKENS.length];
  const includeCrowns = (seed & 3) === 0;

  let primaryCount = 0;
  let secondaryCount = 0;
  let crownCount = 0;
  let obsSlotIdx = 0;

  const layout = mask.map((rowStr, r) => {
    let out = '';
    for (let c = 0; c < rowStr.length; c++) {
      const ch = rowStr[c];
      if (ch === 'O') {
        if (obsSlotIdx % 3 === 0) {
          out += secondaryObs.char;
          secondaryCount += 1;
        } else {
          out += primaryObs.char;
          primaryCount += 1;
        }
        obsSlotIdx += 1;
      } else if (includeCrowns && r === 0 && (c === 1 || c === rowStr.length - 2) && ch === '.') {
        out += 'D';
        crownCount += 1;
      } else {
        out += ch;
      }
    }
    return out;
  });

  // Four colors would clear most of these boards in about 6 moves.
  const allColors: CandyColor[] = ['red', 'yellow', 'green', 'blue', 'purple'];
  const collectColor = allColors[(seed >> 11) % allColors.length];

  const objectives: LevelObjective[] = [
    {
      id: `daily-${primaryObs.type}`,
      kind:
        primaryObs.type === 'ice'
          ? { type: 'ice' }
          : { type: 'obstacle', obstacle: primaryObs.type },
      target: Math.min(MAX_LEVEL_OBJECTIVE_TARGET, Math.max(4, Math.min(primaryCount, 14))),
      label: OBSTACLE_META[primaryObs.type].label,
    },
  ];

  if (includeCrowns && crownCount > 0) {
    objectives.push({
      id: 'daily-drop',
      kind: { type: 'drop' },
      target: Math.min(MAX_LEVEL_OBJECTIVE_TARGET, crownCount),
      label: 'Sugar Crowns',
    });
  } else {
    objectives.push({
      id: `daily-${secondaryObs.type}`,
      kind:
        secondaryObs.type === 'ice'
          ? { type: 'ice' }
          : { type: 'obstacle', obstacle: secondaryObs.type },
      target: Math.min(MAX_LEVEL_OBJECTIVE_TARGET, Math.max(3, Math.min(secondaryCount, 10))),
      label: OBSTACLE_META[secondaryObs.type].label,
    });
  }

  objectives.push({
    id: `daily-${collectColor}`,
    kind: { type: 'candy', color: collectColor },
    target: MAX_LEVEL_OBJECTIVE_TARGET,
    label: COLOR_LABELS[collectColor],
  });

  return {
    id: DAILY_CHALLENGE_LEVEL_ID,
    name: title,
    world: worldMeta.world,
    worldTitle: worldMeta.title,
    isGenerated: true,
    isDailyChallenge: true,
    dailyDateKey: dateKey,
    dailyTwist: twist,
    rows: layout.length,
    cols: layout[0].length,
    moves: crownCount > 0 ? DAILY_MOVES_WITH_CROWNS : DAILY_MOVES,
    colors: allColors,
    starThresholds: getDailyStarThresholds({ layout }),
    layout,
    exitCols:
      includeCrowns && crownCount > 0
        ? Array.from({ length: layout[0].length }, (_, c) => c)
        : undefined,
    objectives,
  };
}

export function createDefaultDailyChallengeState(): DailyChallengeState {
  return {
    lastCompletedDate: '',
    streak: 0,
    totalCompleted: 0,
    bestScores: {},
  };
}

export function ensureDailyChallengeState(
  state: DailyChallengeState | undefined,
): DailyChallengeState {
  if (!state) return createDefaultDailyChallengeState();
  return {
    lastCompletedDate: typeof state.lastCompletedDate === 'string' ? state.lastCompletedDate : '',
    streak: typeof state.streak === 'number' && state.streak >= 0 ? state.streak : 0,
    totalCompleted:
      typeof state.totalCompleted === 'number' && state.totalCompleted >= 0
        ? state.totalCompleted
        : 0,
    bestScores:
      state.bestScores && typeof state.bestScores === 'object' ? { ...state.bestScores } : {},
  };
}

export function isDailyChallengeCompletedToday(
  state: DailyChallengeState | undefined,
  now: Date = new Date(),
): boolean {
  const cur = ensureDailyChallengeState(state);
  return cur.lastCompletedDate === getUtcDateKey(now);
}

/** The streak still alive: a missed day ends it, though the stored count only resets on the next clear. */
export function getActiveDailyChallengeStreak(
  state: DailyChallengeState | undefined,
  now: Date = new Date(),
): number {
  const cur = ensureDailyChallengeState(state);
  const today = getUtcDateKey(now);
  return cur.lastCompletedDate === today || cur.lastCompletedDate === getPreviousUtcDateKey(today)
    ? cur.streak
    : 0;
}

export function recordDailyChallengeCompletion(
  progress: PlayerProgress,
  score: number,
  dateKey: string = getUtcDateKey(),
): { updated: PlayerProgress; firstClearBonus: boolean } {
  const cur = ensureDailyChallengeState(progress.dailyChallenge);
  const alreadyCompleted = cur.lastCompletedDate === dateKey;
  const prevBest = cur.bestScores[dateKey] ?? 0;
  const nextBestScores = {
    ...cur.bestScores,
    [dateKey]: Math.max(prevBest, score),
  };

  if (alreadyCompleted) {
    return {
      firstClearBonus: false,
      updated: {
        ...progress,
        dailyChallenge: {
          ...cur,
          bestScores: nextBestScores,
        },
      },
    };
  }

  const yesterday = getPreviousUtcDateKey(dateKey);
  const nextStreak = cur.lastCompletedDate === yesterday ? cur.streak + 1 : 1;
  const nextBoosters = { ...progress.boosters };
  for (const [id, amount] of Object.entries(DAILY_CHALLENGE_REWARD.boosters) as Array<
    [BoosterId, number]
  >) {
    nextBoosters[id] = Math.min(999, nextBoosters[id] + amount);
  }

  return {
    firstClearBonus: true,
    updated: {
      ...progress,
      coins: progress.coins + DAILY_CHALLENGE_REWARD.coins,
      boosters: nextBoosters,
      dailyChallenge: {
        lastCompletedDate: dateKey,
        streak: nextStreak,
        totalCompleted: cur.totalCompleted + 1,
        bestScores: nextBestScores,
      },
    },
  };
}
