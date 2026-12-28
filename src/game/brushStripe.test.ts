import assert from 'node:assert/strict';
import test from 'node:test';
import { applyBooster, chooseBrushStripe, createBoard } from './engine';
import { getLevelById } from './levels';
import type { LevelObjective } from './types';

const iceGoal: LevelObjective[] = [{ id: 'ice', kind: { type: 'ice' }, target: 5, label: 'Crystal Ice' }];
const target = { row: 4, col: 3 };

function boardWithIce(cells: Array<[number, number]>) {
  const grid = createBoard(getLevelById(1), () => 0.37);
  for (const [row, col] of cells) grid[row][col].obstacle.ice = 1;
  return grid;
}

test('the Stripe Brush paints toward the pieces the level still needs', () => {
  const inRow = boardWithIce([[4, 0], [4, 6]]);
  const inColumn = boardWithIce([[2, 3], [7, 3]]);
  assert.equal(chooseBrushStripe(inRow, target, iceGoal, {}), 'striped-h');
  assert.equal(chooseBrushStripe(inColumn, target, iceGoal, {}), 'striped-v');
});

test('the Stripe Brush paints what its preview showed, whatever the dice say', () => {
  for (const roll of [0, 0.99]) {
    const grid = boardWithIce([[2, 3], [7, 3]]);
    const { applied } = applyBooster(grid, 'stripeBrush', target, iceGoal, {}, 1, () => roll);
    assert.ok(applied);
    assert.equal(grid[4][3].candy?.special, 'striped-v');
  }
});

test('a dragon pulls the stripe into its column, never its row', () => {
  const dragonGoal: LevelObjective[] = [{ id: 'drop', kind: { type: 'drop' }, target: 1, label: 'Gummi Dragons' }];
  const above = boardWithIce([]);
  above[1][3].candy!.special = 'drop-target';
  assert.equal(chooseBrushStripe(above, target, dragonGoal, {}), 'striped-v');
  const beside = boardWithIce([]);
  beside[4][0].candy!.special = 'drop-target';
  assert.equal(chooseBrushStripe(beside, target, dragonGoal, {}), 'striped-v');
});
