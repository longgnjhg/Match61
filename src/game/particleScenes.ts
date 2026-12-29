import { applyBooster, createBoard, findMatches, resolveCombo, resolveMatches } from './engine';
import { getLevelById } from './levels';
import type { BoardMetrics, GameVfxState } from './renderer';
import type { CandyColor, GridCell, LevelConfig, SpecialType } from './types';

/** Short scenes for the Particle Studio, played by the game's own rules and effects. */
export const PARTICLE_SCENES = {
  match: 'Match',
  striped: 'Striped blast',
  wrapped: 'Wrapped blast',
  bomb: 'Color Bomb',
  ice: 'Ice breaking',
  title: 'Candy tap',
  confetti: 'Win confetti',
} as const;

export type ParticleSceneId = keyof typeof PARTICLE_SCENES;

const SIZE = 6;
const COLORS: readonly CandyColor[] = ['red', 'blue', 'green', 'yellow'];
const MIDDLE = { row: 3, col: 2 };

export const SCENE_LEVEL: LevelConfig = {
  ...getLevelById(1),
  rows: SIZE,
  cols: SIZE,
  colors: [...COLORS],
  layout: Array.from({ length: SIZE }, () => '.'.repeat(SIZE)),
  objectives: [],
};

/** A board at rest, with whatever the scene is about to set off already in place. */
export function buildScene(scene: ParticleSceneId): GridCell[][] {
  const grid = createBoard(SCENE_LEVEL);
  for (const { candy, row, col } of grid.flat()) {
    if (!candy) continue;
    candy.color = COLORS[(col + row * 2) % COLORS.length];
    candy.special = 'none';
    candy.x = col;
    candy.y = row;
  }
  const put = (row: number, col: number, color: CandyColor, special: SpecialType = 'none') => {
    const { candy } = grid[row][col];
    if (candy) Object.assign(candy, { color, special });
  };
  if (scene === 'match') for (let col = 1; col <= 3; col++) put(3, col, 'red');
  if (scene === 'striped') put(MIDDLE.row, MIDDLE.col, 'blue', 'striped-h');
  if (scene === 'wrapped') put(MIDDLE.row, MIDDLE.col, 'green', 'wrapped');
  if (scene === 'bomb') put(MIDDLE.row, MIDDLE.col, 'yellow', 'color-bomb');
  if (scene === 'ice') grid[MIDDLE.row][MIDDLE.col].obstacle.ice = 1;
  return grid;
}

export function playScene(scene: ParticleSceneId, grid: GridCell[][], vfx: GameVfxState, metrics: BoardMetrics): void {
  const x = metrics.originX + (MIDDLE.col + 0.5) * metrics.cellSize;
  const y = metrics.originY + (MIDDLE.row + 0.5) * metrics.cellSize;
  if (scene === 'title') return vfx.spawnTitlePop(x, y, 'red');
  if (scene === 'confetti') {
    return vfx.spawnVictoryConfetti(metrics.boardWidth + metrics.originX * 2, metrics.boardHeight + metrics.originY * 2);
  }
  const before = new Map(
    grid.flat().flatMap(({ row, col, candy }) =>
      candy ? [[`${row},${col}`, { color: candy.color, special: candy.special }] as const] : []),
  );
  const { effects } = scene === 'match'
    ? resolveMatches(grid, findMatches(grid), [], {}, 1, 1)
    : scene === 'bomb'
      ? resolveCombo(grid, MIDDLE, { row: MIDDLE.row, col: MIDDLE.col + 1 }, [], {}, 1, 1)
      : applyBooster(grid, 'hammer', MIDDLE, [], {}, 1).result;
  // Points and banners would only cover what is being looked at
  vfx.ingestEffects(effects.filter(({ type }) => type !== 'popup' && type !== 'callout'), metrics, 0, before);
}
