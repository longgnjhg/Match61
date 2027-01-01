import assert from 'node:assert/strict';
import test from 'node:test';
import { createBoard, resolveMatches } from './engine';
import { getLevelById, LEVELS } from './levels';
import type { GridCell, MatchGroup, ObstacleType } from './types';

/** A 3x3 board whose middle square holds a blocker on its last layer, beside a match in the top row. */
function boardWith(obstacle: ObstacleType): { grid: GridCell[][]; hit: () => Record<string, number>; fever: () => number } {
  const level = { ...getLevelById(6), rows: 3, cols: 3, layout: ['...', '...', '...'], objectives: [],
    presetColors: undefined, underlayLayout: undefined, glassLayout: undefined, portals: undefined };
  const grid = createBoard(level, () => 0.4);
  grid[1][1].candy = null;
  grid[1][1].obstacle[obstacle] = 1;
  const match = {
    cells: [0, 1, 2].map((col) => ({ row: 0, col })),
    color: 'red', spawnSpecial: 'none', spawnPos: { row: 0, col: 1 },
  } as unknown as MatchGroup;
  const progress: Record<string, number> = {};
  const goal = { id: 'goal', kind: { type: 'obstacle' as const, obstacle }, target: 1, label: '' };
  const resolve = () => resolveMatches(grid, [match], [goal], progress, 1, 1, () => 0.4);
  return { grid, hit: () => (resolve(), progress), fever: () => resolve().feverGain };
}

test('broken cupcakes, peppermints and meringues leave a special candy', () => {
  for (const [obstacle, special] of [['cupcake', /^wrapped$/], ['peppermint', /^striped-/], ['meringue', /^fish$/]] as const) {
    const { grid, hit } = boardWith(obstacle);
    assert.equal(hit().goal, 1);
    assert.equal(grid[1][1].obstacle[obstacle], 0);
    assert.match(grid[1][1].candy?.special ?? 'nothing', special);
  }
});

test('a cupcake keeps its candy until the last hit', () => {
  const { grid, hit } = boardWith('cupcake');
  grid[1][1].obstacle.cupcake = 2;
  hit();
  assert.equal(grid[1][1].obstacle.cupcake, 1);
  assert.equal(grid[1][1].candy, null);
});

test('Rock Candy shatters into the four squares around it', () => {
  const { grid, hit } = boardWith('crystal');
  grid[2][1].candy = null;
  grid[2][1].obstacle.nougat = 2;
  hit();
  assert.equal(grid[2][1].obstacle.nougat, 1, 'the shards chip a blocker below');
  assert.equal(grid[1][0].candy, null, 'and clear the candies beside it');
  assert.ok(grid[2][0].candy, 'but reach no further');
});

test('a Gold Truffle charges Fever when it breaks', () => {
  assert.equal(boardWith('truffle').fever(), boardWith('nougat').fever() + 8);
});

test('a broken piece of nougat cracks the nougat touching it, and nothing else', () => {
  const { grid, hit } = boardWith('nougat');
  for (const [row, col, obstacle] of [[1, 0, 'nougat'], [2, 1, 'nougat'], [1, 2, 'icing'], [2, 0, 'nougat']] as const) {
    grid[row][col].candy = null;
    grid[row][col].obstacle[obstacle] = 3;
  }
  // The match above the row reaches its blockers once. Only the square below is out of its reach.
  hit();
  assert.equal(grid[1][1].obstacle.nougat, 0);
  assert.equal(grid[2][1].obstacle.nougat, 2, 'the piece below cracks');
  assert.equal(grid[2][0].obstacle.nougat, 3, 'but not the one behind it');
  assert.equal(grid[1][2].obstacle.icing, 2, 'the frosting beside took only the hit from the match');
});

test('other blockers leave an empty square', () => {
  const { grid, hit } = boardWith('nougat');
  hit();
  assert.equal(grid[1][1].candy, null);
});

test('no level asks for more of an obstacle than its board holds', () => {
  for (const level of LEVELS) {
    const cells = createBoard(level, () => 0.37).flat();
    for (const { kind, target, id } of level.objectives) {
      if (kind.type !== 'obstacle' && kind.type !== 'ice') continue;
      const obstacle = kind.type === 'ice' ? 'ice' : kind.obstacle;
      const held = cells.filter((cell) => cell.active && cell.obstacle[obstacle] > 0).length;
      assert.ok(target <= held, `level ${level.id}: ${id} asks for ${target} of ${held}`);
    }
  }
});
