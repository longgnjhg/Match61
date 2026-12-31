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
  [14, 18.5], [16.5, 19.5], [14, 18.5], [20.5, 27.5], [28, 40], [26.5, 36.5], [33.5, 41], [33.5, 43], [20.5, 26], [43.5, 54], // 1-10
  [23.5, 31], [33.5, 41.5], [32.5, 41.5], [33, 42.5], [39.5, 50.5], [34, 41.5], [38, 47.5], [39.5, 48], [41.5, 51], [58.5, 70], // 11-20
  [29.5, 36], [36.5, 45], [72, 99], [35.5, 43.5], [74.5, 101], [40, 49.5], [33.5, 40.5], [41.5, 51.5], [59, 71], [98, 118.5], // 21-30
  [43, 55], [109.5, 141.5], [44, 55], [42.5, 56], [41, 52], [53.5, 69], [55.5, 71.5], [63, 74], [63, 76], [46.5, 56], // 31-40
  [60, 73], [60, 69.5], [78, 102.5], [47.5, 53.5], [55, 63], [87, 116.5], [57.5, 66], [36, 44], [46, 55.5], [60.5, 73], // 41-50
  [64, 76], [85, 112.5], [50.5, 62.5], [45.5, 60], [85, 117.5], [51, 60.5], [51, 59.5], [59, 69], [40, 49.5], [56.5, 65.5], // 51-60
  [46, 55], [63.5, 76.5], [29.5, 39.5], [120.5, 150], [67, 76], [32.5, 38], [34, 43], [52.5, 63.5], [60.5, 70], [70, 82.5], // 61-70
  [40.5, 50.5], [53.5, 61], [126.5, 162], [28, 37.5], [64.5, 84], [118, 148.5], [45, 56.5], [51.5, 62], [80, 109.5], [66.5, 80.5], // 71-80
  [51.5, 61], [90.5, 112], [53, 63.5], [66.5, 77], [109, 135], [50, 56], [66.5, 78.5], [63, 79], [45, 55.5], [67.5, 78.5], // 81-90
  [114.5, 141.5], [81, 107], [51, 61], [102, 126.5], [72, 85], [39.5, 50], [80.5, 103.5], [50.5, 59], [54.5, 66.5], [68, 83], // 91-100
  [46, 58.5], [37.5, 43.5], [73.5, 87], [26.5, 37], [29, 34.5], [73.5, 80.5], [50.5, 58.5], [26.5, 33.5], [60.5, 73], [51.5, 58], // 101-110
  [59, 67], [71, 84.5], [58, 66.5], [18, 22], [67, 76.5], [42.5, 52], [34.5, 45], [51, 62], [33.5, 40.5], [81, 101.5], // 111-120
  [69, 80.5], [35, 45.5], [32, 37], [52.5, 63], [137, 173.5], [52.5, 60], [50, 60.5], [19, 26.5], [37.5, 44], [59.5, 71.5], // 121-130
  [51, 67.5], [26.5, 33], [57.5, 68], [57, 76.5], [84, 94.5], [44.5, 52], [27.5, 34.5], [20, 30], [84.5, 96], [87.5, 97.5], // 131-140
  [32.5, 39.5], [37.5, 45.5], [42, 50.5], [42, 47], [76, 92.5], [18.5, 31], [30, 39.5], [73.5, 88], [69.5, 95], [84, 95.5], // 141-150
  [46, 59.5], [47.5, 59.5], [55, 59], [47, 57.5], [43.5, 55.5], [28, 37.5], [73.5, 97], [42.5, 57.5], [36, 43], [55, 62.5], // 151-160
  [31.5, 35], [39, 46], [53.5, 63.5], [30, 40.5], [51.5, 63.5], [69.5, 82], [82, 107.5], [45, 49], [62, 76], [58, 69.5], // 161-170
  [46.5, 53.5], [56, 67.5], [53, 60.5], [26, 34], [79, 95], [70.5, 91], [71.5, 82.5], [60, 69.5], [37, 52.5], [55, 65], // 171-180
  [70.5, 87.5], [70, 79.5], [31, 37.5], [49.5, 62], [117.5, 139.5], [23, 27], [62, 84.5], [28.5, 34.5], [42, 50], [74.5, 92], // 181-190
  [73, 89], [24.5, 31], [55.5, 66], [52, 65.5], [66, 76.5], [70.5, 79], [37, 44.5], [35.5, 42], [62, 73], [79.5, 93.5], // 191-200
  [28, 36], [47.5, 60.5], [53.5, 59.5], [30.5, 38], [69.5, 81.5], [21.5, 28], [30.5, 36], [67, 81], [42, 50], [85, 99.5], // 201-210
  [63.5, 81], [42, 52], [54, 63.5], [50, 58.5], [90.5, 106.5], [20.5, 27.5], [44.5, 58], [59.5, 75], [42, 49.5], [70.5, 82], // 211-220
  [43.5, 51.5], [30.5, 43], [58, 70], [61, 82], [55.5, 60.5], [53, 62.5], [49, 60.5], [48.5, 58], [58, 67.5], [50, 67], // 221-230
  [39, 48.5], [41.5, 49], [41.5, 49], [52, 59], [66, 80.5], [50, 68.5], [39.5, 44.5], [79.5, 99.5], [101.5, 124], [55.5, 74], // 231-240
  [50.5, 61], [59, 76], [33.5, 39.5], [42.5, 50.5], [105.5, 130.5], [25, 30], [90.5, 107.5], [34, 45.5], [51.5, 64], [62, 73], // 241-250
  [31.5, 35], [56, 69], [51.5, 57.5], [71.5, 89], [81.5, 92.5], [73.5, 84.5], [72.5, 91], [49, 58], [70.5, 80], [73, 79.5], // 251-260
  [55, 63], [63.5, 80.5], [56.5, 68], [21.5, 32], [49.5, 57.5], [58, 73], [44, 52], [55.5, 66], [46.5, 57], [74, 83.5], // 261-270
  [62.5, 76.5], [49.5, 61], [39, 43.5], [68, 80], [105, 135.5], [41.5, 49.5], [64, 76.5], [66.5, 79.5], [31.5, 36], [83, 99.5], // 271-280
  [69.5, 83.5], [23.5, 32], [65, 81.5], [32, 40], [56.5, 72], [69, 88], [41.5, 49], [47.5, 53.5], [78, 97.5], [64.5, 77], // 281-290
  [32, 39], [47, 54.5], [46, 53.5], [52.5, 62.5], [84, 99.5], [32.5, 38], [31, 41], [67.5, 83], [49, 56], [59.5, 71.5], // 291-300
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
