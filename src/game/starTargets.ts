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
 * derived: the Auto player (`findSmartBestMove`) played each level about 150-190 times. Three quarters
 * of its wins reach 2 stars and about a third reach 3. Levels 1-10 are gentler (85% and half).
 * Changing a level's layout, moves or colors, or how points are scored, makes its entry stale.
 */
const STAR_TARGETS_K: ReadonlyArray<readonly [number, number]> = [
  [10.5, 15], [14.5, 19.5], [13, 17], [21, 28], [27.5, 36.5], [24, 35.5], [31.5, 42.5], [30, 43.5], [24, 29.5], [40, 50.5], // 1-10
  [24, 31.5], [35.5, 44.5], [34, 43.5], [39, 49], [42, 54], [39, 48.5], [39, 50.5], [37, 47.5], [43, 55], [59, 72], // 11-20
  [30, 35.5], [37, 46], [69, 104.5], [39.5, 47], [71.5, 98.5], [43, 53], [38, 45.5], [42.5, 53.5], [52.5, 69], [62, 75.5], // 21-30
  [57.5, 81.5], [122, 153], [44, 55], [42.5, 58.5], [43, 55.5], [56, 73], [60.5, 82], [62.5, 74], [63.5, 77], [44, 56.5], // 31-40
  [58.5, 75.5], [73, 92.5], [82, 108], [47.5, 58], [55, 65], [87.5, 108], [62, 74], [41, 50], [70.5, 91.5], [62.5, 82], // 41-50
  [59.5, 71], [90.5, 114.5], [55, 68.5], [51, 61], [100, 135], [48.5, 58.5], [50.5, 61.5], [57.5, 71], [40.5, 48.5], [55, 68], // 51-60
  [61, 77.5], [84.5, 108], [33, 42.5], [122, 155], [70.5, 83.5], [32, 40], [47.5, 63], [51.5, 63.5], [59.5, 75], [62.5, 77.5], // 61-70
  [33.5, 45.5], [68, 92.5], [141.5, 188.5], [33, 40.5], [78, 96], [124.5, 155.5], [45.5, 57.5], [49, 61.5], [100, 134.5], [61, 72], // 71-80
  [55, 68.5], [113, 140.5], [49.5, 62.5], [69.5, 84], [137.5, 179.5], [48, 57.5], [66.5, 81.5], [65, 85.5], [50, 64.5], [67.5, 82.5], // 81-90
  [129.5, 161], [93.5, 125], [51.5, 61], [103, 133], [73, 90], [44.5, 56], [68, 88], [46, 56], [57.5, 70], [62, 75], // 91-100
  [64.5, 88.5], [37, 47], [70.5, 85.5], [24.5, 35.5], [31, 40], [75, 97], [55, 70.5], [29.5, 39], [60.5, 74.5], [54, 66], // 101-110
  [62, 74.5], [65.5, 79], [78.5, 106], [20, 27.5], [65, 79], [47.5, 59], [36, 44], [56, 77], [32, 41], [84.5, 104.5], // 111-120
  [60.5, 72.5], [49.5, 71], [32.5, 40.5], [52.5, 65.5], [158.5, 195], [51, 64.5], [49.5, 61.5], [22, 31.5], [38, 46.5], [64, 81], // 121-130
  [49, 69.5], [29.5, 39], [60.5, 73.5], [70.5, 89.5], [89.5, 103.5], [45, 57.5], [27, 35.5], [22, 29], [86.5, 103.5], [90.5, 106.5], // 131-140
  [34, 41], [38.5, 50.5], [49, 64.5], [38.5, 52], [79, 95.5], [24, 33], [30.5, 38], [81, 100], [83, 106], [82.5, 98], // 141-150
  [43.5, 54.5], [48, 62], [61.5, 78], [47.5, 58.5], [70, 94.5], [32.5, 41], [74, 97.5], [72, 97], [38.5, 47], [62, 75], // 151-160
  [34.5, 44.5], [35.5, 44.5], [53.5, 67.5], [28, 40], [52.5, 64.5], [65.5, 79], [96.5, 135], [47, 58.5], [60, 78], [62, 75.5], // 161-170
  [42.5, 52], [51.5, 63], [81.5, 107.5], [28.5, 37], [86.5, 104.5], [77.5, 103], [62.5, 76], [62, 77], [43, 54.5], [60, 72.5], // 171-180
  [62.5, 77.5], [82, 107.5], [31.5, 38], [50.5, 60.5], [134, 166], [27.5, 32.5], [64.5, 80.5], [37.5, 50], [41.5, 49], [70, 84.5], // 181-190
  [102, 135], [27.5, 34.5], [53, 63.5], [64.5, 91.5], [72.5, 87], [69.5, 83], [45.5, 60.5], [39, 48], [54, 66], [91, 107.5], // 191-200
  [27.5, 33.5], [53.5, 68.5], [61.5, 86], [31, 41], [69.5, 83], [31, 44.5], [31.5, 38], [52.5, 65.5], [52, 68.5], [86, 104.5], // 201-210
  [65, 78], [53, 73.5], [51, 61], [47, 57], [92, 123.5], [21.5, 29.5], [47, 58.5], [63.5, 81.5], [38.5, 45], [75, 91.5], // 211-220
  [56, 76.5], [32.5, 42.5], [66.5, 80], [58.5, 72], [54.5, 68], [50.5, 62.5], [68, 93], [47, 56], [52, 65], [59.5, 73], // 221-230
  [38.5, 47], [47, 58.5], [44, 55], [57, 72.5], [75, 93.5], [48, 67.5], [39, 48.5], [80.5, 96.5], [94, 120.5], [59, 75], // 231-240
  [51, 62], [61.5, 80.5], [32.5, 40.5], [41, 50.5], [109.5, 147], [28, 34], [75.5, 95], [55, 83], [49, 58], [65, 78], // 241-250
  [36.5, 49], [58, 69.5], [56.5, 71], [90, 119], [86, 101], [64, 82.5], [80.5, 111.5], [46, 59.5], [72.5, 89.5], [82, 98.5], // 251-260
  [47, 56], [68, 84.5], [77, 112.5], [25.5, 33], [61, 75.5], [72.5, 96.5], [46.5, 57], [54.5, 71.5], [48.5, 60.5], [81.5, 98], // 261-270
  [64.5, 81.5], [72, 97], [33, 39], [66, 81], [117.5, 149], [43, 53.5], [64, 83], [70, 89.5], [31.5, 38.5], [85.5, 104], // 271-280
  [97.5, 130.5], [28, 36], [57, 72.5], [47.5, 65.5], [61.5, 73], [65.5, 85], [45.5, 57], [57, 72], [65.5, 83.5], [67, 83], // 281-290
  [32, 39.5], [47.5, 59.5], [53, 73.5], [52.5, 64], [100.5, 121], [41, 55.5], [37.5, 44], [63.5, 76.5], [68, 88.5], [64.5, 78.5], // 291-300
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
