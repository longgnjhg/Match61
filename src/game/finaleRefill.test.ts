import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBoard, findMatches, refillFinishedBoard } from './engine';
import { getLevelById } from './levels';

test('after the finale the board falls full again, and new candies do not line up', () => {
  for (let id = 1; id <= 60; id++) {
    let seed = id;
    const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const level = getLevelById(id);
    const grid = createBoard(level, rng);
    // One row and one column blasted away, as the finale leaves them
    const row = Math.floor(level.rows / 2);
    const col = Math.floor(level.cols / 2);
    for (const cell of grid.flat()) {
      if ((cell.row === row || cell.col === col) && cell.candy?.special === 'none') cell.candy = null;
    }
    const holes = grid.flat().filter((cell) => cell.active && !cell.candy).length;
    const old = new Set(grid.flat().flatMap((cell) => (cell.candy ? [cell.candy.id] : [])));
    refillFinishedBoard(grid, level, rng);
    const left = grid.flat().filter((cell) => cell.active && !cell.candy).length;
    assert.ok(left < holes || holes === 0, `level ${id}: ${left} of ${holes} holes left`);
    for (const match of findMatches(grid)) {
      assert.ok(match.cells.every((c) => old.has(grid[c.row][c.col].candy!.id)), `level ${id}`);
    }
  }
});
