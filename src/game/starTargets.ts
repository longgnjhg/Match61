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
 * derived: the Auto player (`findSmartBestMove`) played each level 70 times (36 past level 100). Three quarters
 * of its wins reach 2 stars and about a third reach 3. Levels 1-10 are gentler (85% and half).
 * Changing a level's layout, moves or colors, or how points are scored, makes its entry stale.
 */
const STAR_TARGETS_K: ReadonlyArray<readonly [number, number]> = [
  [14, 18.5], [16, 19.5], [14, 18.5], [20.5, 28.5], [28, 40], [27.5, 35.5], [32, 43], [34.5, 46], [22, 28.5], [41.5, 51.5], // 1-10
  [23.5, 32], [31.5, 41.5], [31, 38.5], [35.5, 44.5], [42, 52.5], [33.5, 44], [38.5, 49.5], [36.5, 45.5], [42, 53.5], [53.5, 68], // 11-20
  [29.5, 35.5], [37, 45], [70, 94], [35, 41], [65, 94], [38.5, 47], [36, 42], [44, 56.5], [54.5, 71.5], [70, 85.5], // 21-30
  [41.5, 54], [109, 136], [43, 54], [42.5, 55.5], [38.5, 51.5], [56.5, 69.5], [54.5, 67.5], [63, 78], [60, 72.5], [45, 59], // 31-40
  [55.5, 73], [57, 66.5], [78.5, 102], [44, 51.5], [52.5, 64.5], [84.5, 100.5], [60, 71], [40.5, 52], [44.5, 54.5], [60, 71.5], // 41-50
  [68.5, 78], [92, 114], [52.5, 64], [47, 59], [87.5, 124.5], [52, 64.5], [48.5, 63], [57.5, 73.5], [44.5, 53.5], [57.5, 68.5], // 51-60
  [45, 52.5], [63.5, 79], [29, 37.5], [112.5, 153.5], [68, 79], [28.5, 35], [35.5, 40.5], [53.5, 64.5], [58.5, 67], [65.5, 82], // 61-70
  [40, 52], [55.5, 64], [116.5, 151.5], [29.5, 37.5], [65.5, 81], [110, 144], [45, 56.5], [51, 60], [88.5, 118], [67, 79], // 71-80
  [50.5, 63.5], [94, 108.5], [54, 65], [68, 81], [110, 134], [50, 58.5], [64.5, 82], [63.5, 75], [46, 57], [62.5, 74.5], // 81-90
  [109, 142], [91, 118], [54, 65], [105, 126], [75, 88], [40, 50], [75.5, 99], [44.5, 54.5], [54, 64.5], [66.5, 78.5], // 91-100
  [46, 55.5], [37.5, 46], [69.5, 86], [26.5, 36.5], [28, 33.5], [69, 83], [52, 57.5], [31, 41], [59, 73], [53, 60.5], // 101-110
  [62, 70], [65.5, 72.5], [54.5, 70], [18.5, 24.5], [55.5, 74], [43, 49.5], [34.5, 40], [60, 73], [33.5, 40.5], [70.5, 96], // 111-120
  [61.5, 75.5], [38, 49], [30.5, 37.5], [54, 64.5], [134.5, 166.5], [53, 64], [50, 62], [19, 27], [38, 45.5], [59.5, 77], // 121-130
  [49, 61.5], [26.5, 32.5], [58, 69.5], [61, 71.5], [83.5, 93], [52.5, 62], [28, 34.5], [18.5, 29], [78, 89], [79.5, 94], // 131-140
  [32.5, 39.5], [37.5, 48.5], [43.5, 56.5], [41.5, 51], [74, 92], [18.5, 31], [32, 39], [71.5, 87.5], [76, 97], [84, 96.5], // 141-150
  [46, 59], [43.5, 59.5], [56.5, 68.5], [42, 56.5], [43.5, 55.5], [28, 40.5], [74, 85], [43.5, 59.5], [37.5, 42.5], [56.5, 68.5], // 151-160
  [32.5, 39], [36.5, 43.5], [59.5, 71], [33.5, 40], [49, 63], [64, 73], [92, 111.5], [41.5, 60], [62, 78.5], [58, 69], // 161-170
  [49.5, 57], [44.5, 54], [49, 58.5], [24, 30.5], [83.5, 100.5], [74, 93], [73.5, 83], [60.5, 80], [37, 51], [54.5, 64.5], // 171-180
  [56, 69], [67, 83], [30, 36.5], [50, 62.5], [115.5, 141.5], [22, 26], [66.5, 79], [27.5, 37.5], [44.5, 55], [66.5, 84.5], // 181-190
  [69.5, 87], [24, 31], [55.5, 68], [50, 58], [63.5, 78], [70.5, 82], [38, 45.5], [40.5, 47.5], [48.5, 62], [82, 91], // 191-200
  [28.5, 35.5], [50.5, 67], [54.5, 62], [27.5, 36], [62.5, 76.5], [20, 28], [29.5, 38], [53.5, 66.5], [43, 53], [83.5, 94], // 201-210
  [63.5, 81], [43.5, 52.5], [48.5, 60], [44.5, 54.5], [92, 109.5], [19.5, 26], [47, 58], [53.5, 71], [42.5, 50], [67, 83.5], // 211-220
  [41, 52.5], [29.5, 37], [60.5, 69.5], [55, 78], [55.5, 63.5], [52, 62], [46.5, 60.5], [48, 56], [51, 67], [50.5, 67], // 221-230
  [42, 49.5], [41.5, 49.5], [42, 51], [50.5, 64.5], [69, 78], [45, 63], [39.5, 50.5], [85.5, 98], [85.5, 114.5], [55, 72.5], // 231-240
  [51.5, 63.5], [56.5, 81.5], [32.5, 41], [43.5, 53], [96.5, 121], [26, 31.5], [73.5, 89.5], [33, 44.5], [52.5, 66], [63, 72.5], // 241-250
  [32, 39], [56.5, 71.5], [51, 66.5], [72, 89.5], [78.5, 90], [67, 80.5], [83, 103.5], [52.5, 61], [66, 81.5], [72.5, 89], // 251-260
  [53, 62.5], [65, 79], [59, 71], [23, 31], [48.5, 59.5], [62, 69.5], [44.5, 57], [53.5, 69], [43, 60], [72.5, 86.5], // 261-270
  [68.5, 77.5], [55.5, 63.5], [36.5, 45], [62.5, 80.5], [108, 135.5], [40.5, 49], [64, 87.5], [63, 85], [31, 36.5], [83, 103], // 271-280
  [73, 88.5], [24, 29.5], [59, 70], [33.5, 43], [63, 77.5], [63, 78], [40.5, 49], [48.5, 56.5], [63.5, 84], [64.5, 71.5], // 281-290
  [31, 38], [46.5, 56.5], [48, 54.5], [51, 61], [83.5, 99], [33.5, 41], [35.5, 41], [63, 77], [52, 57], [59.5, 73], // 291-300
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
