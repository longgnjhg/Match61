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
 * derived: the Auto player (`findSmartBestMove`) played each level 80 times (40 past level 100). Three quarters
 * of its wins reach 2 stars and about a third reach 3. Levels 1-10 are gentler (85% and half).
 * Changing a level's layout, moves or colors, or how points are scored, makes its entry stale.
 */
const STAR_TARGETS_K: ReadonlyArray<readonly [number, number]> = [
  [14, 18.5], [16, 19.5], [14, 18.5], [20.5, 27.5], [28, 38], [25.5, 36.5], [31.5, 42], [34.5, 46], [25.5, 32.5], [41, 50.5], // 1-10
  [24, 32], [31, 41.5], [31, 38.5], [35.5, 44.5], [42, 53], [33.5, 44], [37.5, 49.5], [36.5, 45.5], [44, 57.5], [59.5, 76.5], // 11-20
  [29.5, 36], [37, 45.5], [71, 94.5], [33, 40.5], [69, 95.5], [38.5, 46], [35.5, 41.5], [44.5, 56.5], [61.5, 75], [73, 84.5], // 21-30
  [54.5, 76], [109, 137], [43, 55], [42.5, 55.5], [38.5, 51.5], [56.5, 69.5], [54, 67], [62.5, 78], [60, 72], [44.5, 59], // 31-40
  [55.5, 74.5], [69, 92], [78, 102], [47.5, 54.5], [52.5, 64.5], [78, 99.5], [60, 71], [39.5, 50], [61.5, 83.5], [62.5, 73.5], // 41-50
  [69.5, 78.5], [92, 114], [52.5, 65], [47, 59], [87.5, 126], [52, 64], [48.5, 62], [57, 73], [44.5, 53.5], [57.5, 68.5], // 51-60
  [53.5, 67.5], [78, 97], [29, 37.5], [113.5, 155.5], [71, 82], [29, 35], [45, 64], [53.5, 64.5], [68, 77.5], [65.5, 82], // 61-70
  [39.5, 51.5], [67.5, 90], [116, 151.5], [29.5, 38], [66.5, 80.5], [111, 144], [44.5, 56.5], [49.5, 60], [88.5, 118], [66.5, 79.5], // 71-80
  [50.5, 63], [101.5, 124], [54, 66.5], [68, 81.5], [111, 134], [50, 59.5], [64.5, 80.5], [63.5, 77], [46, 56.5], [64, 75], // 81-90
  [126.5, 148], [90.5, 116.5], [54, 65], [105, 126], [76.5, 90.5], [39.5, 50], [74.5, 99], [45, 54], [54, 63.5], [68.5, 79.5], // 91-100
  [62.5, 87], [37.5, 43.5], [70.5, 83.5], [26.5, 34], [28, 33.5], [75.5, 88.5], [56.5, 69], [30.5, 41], [56.5, 73], [52, 61], // 101-110
  [67.5, 76], [69.5, 83.5], [68, 92], [18.5, 24], [55.5, 74], [49.5, 63], [34.5, 40], [60.5, 73.5], [33.5, 40.5], [70.5, 92], // 111-120
  [60, 75], [50, 66.5], [30.5, 39], [52.5, 63], [131, 166.5], [56.5, 65.5], [47.5, 60], [19.5, 27.5], [38, 45], [59.5, 79], // 121-130
  [51.5, 64.5], [26, 32.5], [58, 71], [72, 87.5], [87, 101.5], [47, 60.5], [28, 34.5], [18.5, 29], [86, 100.5], [81, 93], // 131-140
  [32.5, 40], [37, 48.5], [43.5, 56], [41, 50], [75, 91], [18.5, 31], [32, 39], [79, 99.5], [79.5, 109], [84, 96.5], // 141-150
  [45.5, 58], [44, 56], [60.5, 69.5], [43.5, 56.5], [61.5, 84], [29, 41], [74, 84.5], [76.5, 89], [37.5, 42.5], [56, 67], // 151-160
  [33.5, 40], [36.5, 44], [56, 69.5], [31, 40], [50.5, 63], [65, 73], [92, 113.5], [41, 60], [62.5, 76.5], [58, 70], // 161-170
  [47.5, 57], [51.5, 64], [68, 98], [24.5, 30.5], [83, 104], [84, 108.5], [72.5, 83], [60.5, 80.5], [37, 48], [55, 65], // 171-180
  [61, 78.5], [91.5, 116], [30, 36.5], [47.5, 60], [115.5, 146], [22, 27.5], [66.5, 79], [36.5, 50.5], [44.5, 54.5], [66.5, 80], // 181-190
  [92, 147], [24.5, 31], [55.5, 66], [66.5, 90], [74.5, 91], [72, 82], [43, 52.5], [42, 48], [48.5, 63], [82, 91], // 191-200
  [28.5, 35.5], [50.5, 65], [62, 83.5], [27, 35], [64.5, 77], [28.5, 38], [30, 37.5], [53.5, 66.5], [49.5, 71], [84, 94], // 201-210
  [65.5, 79.5], [55.5, 80], [48.5, 60], [44, 54], [92, 109], [19.5, 27], [48.5, 58], [56, 74.5], [42.5, 50], [67, 83.5], // 211-220
  [52, 67.5], [29, 36], [67, 79], [56, 78], [55.5, 64], [51.5, 62], [63, 86], [49, 57], [51, 67], [50.5, 67], // 221-230
  [42, 49.5], [43.5, 56], [45.5, 58.5], [51, 65], [69.5, 78], [44.5, 63], [38.5, 50], [83, 98], [85.5, 114.5], [55, 72.5], // 231-240
  [53.5, 64], [56.5, 82], [32.5, 41], [43.5, 51], [97, 121.5], [23, 31], [72, 89.5], [45.5, 77], [52, 68.5], [63, 72.5], // 241-250
  [32, 43.5], [59.5, 69.5], [51, 64], [101.5, 135], [92, 103.5], [66.5, 81], [83.5, 101.5], [52.5, 61], [69.5, 90.5], [84, 95.5], // 251-260
  [53, 60.5], [66, 77.5], [80, 103], [23, 31], [62, 74.5], [79, 108.5], [44, 56.5], [52, 68.5], [42.5, 59], [74, 86.5], // 261-270
  [69, 77.5], [71.5, 104], [34, 42.5], [64, 80.5], [102.5, 138], [40.5, 48], [68.5, 89], [71.5, 85.5], [30.5, 35], [82, 103], // 271-280
  [93, 122.5], [27, 34.5], [59, 72], [40.5, 59.5], [62, 79], [63, 78], [45, 60], [57, 65], [63.5, 84], [63.5, 71], // 281-290
  [31, 39], [46.5, 56.5], [53, 68.5], [51.5, 63], [84, 98.5], [40.5, 55], [34.5, 40.5], [65, 77], [54.5, 73], [59.5, 72.5], // 291-300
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
