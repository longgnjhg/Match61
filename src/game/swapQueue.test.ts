import assert from 'node:assert/strict';
import test from 'node:test';
import { createBoard, shuffleBoard, swapCandiesInPlace } from './engine';
import { getLevelById } from './levels';
import {
  canQueueSwap, findCandy, findCandyAtPoint, locateQueuedSwap, QUEUED_SWAP_HURRY, queueSwap, stepHurry,
} from './swapQueue';

const board = () => {
  let seed = 7;
  const grid = createBoard(getLevelById(1), () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  // A new board is drawn above the frame, ready to drop in. Let it land.
  for (const row of grid) for (const { candy } of row) if (candy) candy.y = candy.row;
  return grid;
};
const a = { row: 5, col: 2 };
const b = { row: 5, col: 3 };

test('a queued swap follows its two candies, not the squares they were in', () => {
  const grid = board();
  const queued = queueSwap(grid, a, b);
  assert.deepEqual(locateQueuedSwap(grid, queued), { from: a, to: b });

  // Both drop a row: the swap goes with them.
  for (const { col } of [a, b]) swapCandiesInPlace(grid, { row: 5, col }, { row: 6, col });
  assert.deepEqual(locateQueuedSwap(grid, queued), { from: { row: 6, col: 2 }, to: { row: 6, col: 3 } });

  // Only one of them drops further: other candies sit side by side now, and must be left alone.
  swapCandiesInPlace(grid, { row: 6, col: 3 }, { row: 7, col: 3 });
  assert.equal(locateQueuedSwap(grid, queued), null);
});

test('a queued swap is dropped when a candy is cleared or shuffled into another color', () => {
  const cleared = board();
  const queued = queueSwap(cleared, a, b);
  cleared[b.row][b.col].candy = null;
  assert.equal(locateQueuedSwap(cleared, queued), null);
  assert.equal(locateQueuedSwap(cleared, null), null);

  const shuffled = board();
  const before = queueSwap(shuffled, a, b)!;
  for (let i = 0; i < 20; i++) {
    shuffleBoard(shuffled);
    const same = [a, b].every((p, n) =>
      shuffled[p.row][p.col].candy!.color === (n === 0 ? before.from : before.to).color);
    assert.equal(locateQueuedSwap(shuffled, before) !== null, same);
  }
});

test('only neighboring candies can be queued', () => {
  const grid = board();
  assert.equal(queueSwap(grid, a, a), null);
  assert.equal(queueSwap(grid, a, { row: 6, col: 3 }), null);
  assert.equal(queueSwap(grid, a, { row: 5, col: 4 }), null);
  assert.equal(queueSwap(grid, { row: 0, col: 0 }, { row: -1, col: 0 }), null);
  grid[b.row][b.col].candy = null;
  assert.equal(queueSwap(grid, a, b), null);
});

test('swaps queue through every busy phase, but not when there is no next move', () => {
  const normal = { duel: false, limitedMoves: true, movesLeft: 3 };
  for (const phase of ['falling', 'fish-flight', 'lightning-charge', 'explosion-telegraph', 'ufo-flight']) {
    assert.ok(canQueueSwap(phase, normal), phase);
    assert.equal(canQueueSwap(phase, { ...normal, movesLeft: 0 }), false);
    assert.ok(canQueueSwap(phase, { ...normal, limitedMoves: false, movesLeft: 0 }));
    assert.equal(canQueueSwap(phase, { ...normal, duel: true }), false);
  }
  for (const phase of ['idle', 'winning', 'losing', 'ended', 'sugar-crush']) {
    assert.equal(canQueueSwap(phase, normal), false, phase);
  }
});

test('touching a falling candy picks the one that is drawn there', () => {
  const grid = board();
  const candy = grid[a.row][a.col].candy!;
  assert.deepEqual(findCandyAtPoint(grid, a.col + 0.5, a.row + 0.5), a);
  // Everything in the column is drawn two rows above where it will land.
  for (const row of grid) if (row[a.col].candy) row[a.col].candy!.y -= 2;
  assert.deepEqual(findCandyAtPoint(grid, a.col + 0.5, a.row - 2 + 0.5), a);
  assert.deepEqual(findCandy(grid, candy.id), a);
  assert.equal(findCandyAtPoint(grid, -5, -5), null);
});

test('the board speeds up smoothly for a queued swap and settles back', () => {
  let hurry = 1;
  for (let i = 0; i < 60; i++) {
    const next = stepHurry(hurry, true, 1 / 60);
    assert.ok(next >= hurry && next - hurry < 0.15);
    hurry = next;
  }
  assert.equal(hurry, QUEUED_SWAP_HURRY);
  for (let i = 0; i < 60; i++) hurry = stepHurry(hurry, false, 1 / 60);
  assert.equal(hurry, 1);
});
