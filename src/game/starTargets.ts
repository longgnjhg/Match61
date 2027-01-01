import type { LevelConfig } from './types';

type StarThresholds = LevelConfig['starThresholds'];

/** Hits needed to clear each layout character, used to estimate how much a board can score. */
export const OBSTACLE_HP_EST: Record<string, number> = {
  '1': 1, '2': 2, '3': 3, Q: 2, U: 1, A: 2, N: 2, E: 3,
  O: 2, T: 2, Y: 3, d: 2, p: 2, k: 3, b: 2, c: 3, o: 2,
  K: 1, L: 1, '#': 1, H: 1, I: 1, X: 2, C: 1, W: 2, J: 1, G: 1, S: 1,
  R: 1, m: 1, f: 2, s: 2, g: 1,
};
export const DROP_HP_EST = 3;

/**
 * [2-star, 3-star] targets in thousands of points for levels 1-300.
 *
 * Winning scores differ more than tenfold between levels, so these were measured rather than
 * derived: the Auto player (`findSmartBestMove`) played each level 60 times (30 past level 100). Three quarters
 * of its wins reach 2 stars and about a third reach 3. Levels 1-10 are gentler (85% and half).
 * Changing a level's layout, moves or colors, or how points are scored, makes its entry stale.
 */
const STAR_TARGETS_K: ReadonlyArray<readonly [number, number]> = [
  [14, 18], [17, 20], [14.5, 18], [21, 28], [27.5, 39.5], [28, 41.5], [17, 23.5], [29, 39.5], [18.5, 21.5], [41, 50], // 1-10
  [20, 27.5], [22.5, 30], [32.5, 44.5], [31, 37], [25, 33.5], [31.5, 42], [50.5, 65], [36.5, 45.5], [22, 32.5], [50, 63], // 11-20
  [37, 48.5], [19.5, 24.5], [47, 56.5], [21.5, 24.5], [31, 37.5], [47, 56.5], [26.5, 34.5], [28, 35], [20, 23.5], [48, 62.5], // 21-30
  [38.5, 50.5], [28, 35.5], [31, 43], [20, 28], [34, 41.5], [26, 34.5], [19, 26], [48.5, 60.5], [36, 44], [58, 70.5], // 31-40
  [37.5, 48.5], [75, 99.5], [37, 47.5], [77, 99.5], [40.5, 52.5], [46, 61.5], [41, 51.5], [52, 64], [46, 61.5], [59, 69], // 41-50
  [22, 29.5], [29.5, 40], [49.5, 58], [14, 20], [45.5, 57], [40.5, 63.5], [44, 55.5], [20, 28], [30.5, 41], [50, 64], // 51-60
  [28.5, 35.5], [40, 50.5], [41, 51.5], [42.5, 55], [69.5, 84.5], [30.5, 40.5], [30.5, 38], [78, 93], [38.5, 47.5], [43, 52.5], // 61-70
  [29, 37.5], [33, 44.5], [47, 60], [33.5, 43.5], [30.5, 36], [20.5, 29.5], [37.5, 47.5], [33, 41.5], [52, 65], [53.5, 70.5], // 71-80
  [38, 49.5], [52.5, 63], [39.5, 50.5], [28, 36], [65, 85.5], [32.5, 43.5], [54, 73], [50.5, 63.5], [42, 49.5], [56.5, 66], // 81-90
  [38, 48], [35.5, 43.5], [19.5, 27.5], [39.5, 49], [41, 52.5], [47.5, 56.5], [55.5, 69.5], [65.5, 75], [33.5, 42.5], [66.5, 83.5], // 91-100
  [45.5, 54], [36, 44], [68, 80.5], [26.5, 36.5], [31, 39.5], [66, 78.5], [52.5, 61], [28.5, 34], [56, 68.5], [54, 59], // 101-110
  [63.5, 72], [68.5, 83.5], [52, 61.5], [19, 23.5], [57.5, 73.5], [41, 46.5], [35, 42.5], [56, 69], [31.5, 39.5], [79.5, 98], // 111-120
  [78, 89.5], [35, 50], [34, 38], [52.5, 64.5], [146.5, 169.5], [48, 57.5], [49.5, 56.5], [17.5, 27], [38.5, 42], [63, 75.5], // 121-130
  [46, 64], [30.5, 36.5], [55.5, 67.5], [56, 67.5], [86, 101.5], [43.5, 53.5], [25.5, 34.5], [22, 27.5], [83, 95], [89, 103.5], // 131-140
  [32.5, 41.5], [37.5, 43.5], [39.5, 49], [42.5, 54.5], [69, 90], [18, 28], [31, 37.5], [72.5, 84], [76, 100], [84.5, 93.5], // 141-150
  [42, 54], [45.5, 58.5], [52.5, 59.5], [42.5, 51.5], [51.5, 59], [30.5, 39], [90, 110], [44, 51.5], [38, 45.5], [59.5, 66.5], // 151-160
  [31.5, 41], [37, 46], [55, 63.5], [26.5, 39], [49, 67.5], [67, 86], [90, 121], [40.5, 51], [56, 76.5], [60, 71.5], // 161-170
  [49, 53], [60.5, 73.5], [51, 66], [25, 33], [82.5, 95.5], [69, 82], [69, 79], [56.5, 70.5], [41.5, 57], [55.5, 67.5], // 171-180
  [75, 86], [71, 84], [33.5, 41], [49.5, 61], [106, 122.5], [24, 28.5], [62.5, 74], [28, 35.5], [43, 53], [69.5, 81.5], // 181-190
  [73.5, 86.5], [24, 35], [56, 65], [47.5, 58.5], [60, 70.5], [68, 80], [38.5, 43.5], [34.5, 45.5], [57.5, 67.5], [84.5, 96], // 191-200
  [26.5, 32], [49.5, 60], [52, 58.5], [29.5, 36.5], [63.5, 77.5], [22.5, 27], [31.5, 44.5], [62, 74.5], [42.5, 51], [83.5, 106], // 201-210
  [64.5, 77], [47.5, 55], [54, 64], [45, 55], [86, 115], [19.5, 26], [46.5, 59.5], [53.5, 72.5], [43.5, 49], [71.5, 82], // 211-220
  [40, 48], [28.5, 36.5], [62, 68], [63, 71], [55, 68], [47, 54], [40, 50], [51, 60], [50, 65.5], [60, 71.5], // 221-230
  [42, 48.5], [43, 56], [40, 45.5], [48, 59], [70.5, 86.5], [43.5, 61.5], [40, 46.5], [75.5, 93.5], [98, 108], [53.5, 60], // 231-240
  [49, 61.5], [57.5, 69.5], [33.5, 41.5], [45.5, 54], [100, 130], [25.5, 29.5], [85.5, 106.5], [35, 45.5], [54.5, 62.5], [60, 75], // 241-250
  [32.5, 42], [57.5, 71], [51, 61.5], [69.5, 88.5], [76, 92], [69.5, 94], [60, 94.5], [48, 63.5], [70.5, 88], [69.5, 79], // 251-260
  [54.5, 63.5], [60.5, 65], [59, 72.5], [24, 30], [54, 64.5], [62, 70.5], [45.5, 54.5], [47.5, 61], [37.5, 48.5], [71.5, 88], // 261-270
  [66.5, 77], [50.5, 67], [34.5, 42], [66, 84.5], [99, 127.5], [40.5, 46.5], [61.5, 77], [66.5, 79], [28.5, 39], [81.5, 100], // 271-280
  [70.5, 84.5], [23, 29.5], [59, 78], [32.5, 43], [57, 77.5], [71, 80], [40.5, 48], [45.5, 55], [76, 90.5], [68, 79.5], // 281-290
  [34, 40], [45, 55.5], [44, 60.5], [50.5, 57.5], [82, 106], [32, 38], [38.5, 44], [68, 83.5], [44, 56], [59, 67], // 291-300
];

/** A win always earns 1 star, so this only decides when the first star lights up mid-level. */
const FIRST_STAR_SHARE = 0.5;
/** 2-star target as a share of the 3-star target, where only the latter is estimated. */
const SECOND_STAR_SHARE = 0.8;
/** Boards with only four colors cascade far more. */
const FOUR_COLOR_BOOST = 1.5;

const roundTo500 = (points: number) => Math.round(points / 500) * 500;

function toThresholds(twoStar: number, threeStar: number): StarThresholds {
  return [roundTo500(twoStar * FIRST_STAR_SHARE), roundTo500(twoStar), roundTo500(threeStar)];
}

function measureLayout(layout: string[]) {
  let hp = 0;
  let activeCells = 0;
  let drops = 0;
  for (const row of layout) {
    for (const ch of row) {
      if (ch === ' ') continue;
      activeCells += 1;
      if (ch === 'D') drops += 1;
      hp += ch === 'D' ? DROP_HP_EST : (OBSTACLE_HP_EST[ch] ?? 0);
    }
  }
  return { hp, activeCells, drops };
}

/** Star targets for a campaign or endless level: measured up to 300, estimated beyond. */
export function getLevelStarThresholds(
  level: Pick<LevelConfig, 'id' | 'layout' | 'colors' | 'moves'>,
): StarThresholds {
  const measured = STAR_TARGETS_K[level.id - 1];
  if (measured) return toThresholds(measured[0] * 1000, measured[1] * 1000);

  // Fitted to simulated wins on endless stages 301-480, with the move budgets those get.
  const { hp, activeCells, drops } = measureLayout(level.layout);
  const threeStar =
    33000 *
    Math.exp(hp * 0.0107) *
    Math.pow(activeCells / 65, 0.88) *
    Math.pow(level.moves / 20, 0.4) *
    (drops > 0 ? 1.23 : 1) *
    (level.colors.length <= 4 ? 1.85 : 1);
  return toThresholds(threeStar * SECOND_STAR_SHARE, threeStar);
}

/** Star targets for a Daily Challenge, fitted to simulated wins on 60 days. */
export function getDailyStarThresholds(level: Pick<LevelConfig, 'layout'>): StarThresholds {
  const { hp, activeCells, drops } = measureLayout(level.layout);
  const threeStar =
    14350 *
    Math.exp(hp * 0.0287) *
    Math.pow(activeCells / 65, 0.64) *
    (drops > 0 ? 1.33 : 1);
  return toThresholds(threeStar * SECOND_STAR_SHARE, threeStar);
}

/** Star targets for a Workshop level, fitted to simulated wins on the built-in templates. */
export function getCustomLevelStarThresholds(
  level: Pick<LevelConfig, 'layout' | 'colors' | 'moves'>,
): StarThresholds {
  const { hp } = measureLayout(level.layout);
  const threeStar =
    (1300 + hp * 18) * level.moves * (level.colors.length <= 4 ? FOUR_COLOR_BOOST : 1);
  return toThresholds(threeStar * SECOND_STAR_SHARE, threeStar);
}
