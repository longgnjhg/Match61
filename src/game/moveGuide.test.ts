import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createBoard, findMatches, findValidMoves, isValidSwap, resolveMatches, swapCandiesInPlace,
} from './engine';
import { getLevelById, getLevelLayoutPreview } from './levels';
import { buildMoveGuide, focusedMove } from './moveGuide';
import { getTutorialForLevel, guidedSwap, isStepAllowedSwap } from './tutorial';
import { matchPhrase } from './sound';

function seededRandom(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test('each opening works across random fills and makes progress without forcing a move', () => {
  for (const [id, special, objective] of [
    [7, 'striped-v', 'glaze'], [8, 'fish', 'jam'], [9, 'color-bomb', 'soda'], [10, 'wrapped', 'ice'],
  ] as const) {
    const level = getLevelById(id);
    const { from, to } = level.openingMove!;
    for (let seed = 1; seed <= 24; seed++) {
      const random = seededRandom(seed * 983);
      const grid = createBoard(level, random);
      assert.equal(findMatches(grid).length, 0);
      assert.ok(findValidMoves(grid).length > 1);
      const before = structuredClone(grid);
      const hint = buildMoveGuide(grid, from, 0, to);
      assert.equal(hint.options.length, 1);
      assert.equal(focusedMove(hint, null)?.spawnSpecial, special);
      assert.deepEqual(grid, before);
      swapCandiesInPlace(grid, from, to);
      const matches = findMatches(grid, [to, from]);
      const result = resolveMatches(grid, matches, level.objectives, {}, 1, 1, random);
      assert.ok(result.objectiveDelta[objective] > 0);
    }
  }
});

test('selected directions agree with the game even on a shaped board with blockers', () => {
  for (const id of [1, 6, 9, 10, 11]) {
    const grid = createBoard(getLevelById(id), seededRandom(111));
    for (const row of grid) {
      for (const cell of row) {
        const from = { row: cell.row, col: cell.col };
        const guide = buildMoveGuide(grid, from, 2);
        for (const [dr, dc] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
          const to = { row: from.row + dr, col: from.col + dc };
          assert.equal(Boolean(focusedMove(guide, to)), isValidSwap(grid, from, to));
        }
      }
    }
  }
});

test('a caramel-locked Rush piece never gets a move arrow', () => {
  const level = getLevelById(7);
  const grid = createBoard(level, seededRandom(55));
  const { from, to } = level.openingMove!;
  grid[to.row][to.col].candy!.rushObstacle = 'caramel';
  assert.equal(focusedMove(buildMoveGuide(grid, from, 0), to), undefined);
  assert.equal(buildMoveGuide(grid, to, 0).options.length, 0);
});

test('guided hints always agree with the locked lesson in either direction', () => {
  for (let id = 1; id <= 5; id++) {
    const [lesson, followup] = getTutorialForLevel(id)!.steps;
    const { from, to } = guidedSwap(lesson)!;
    assert.ok(isStepAllowedSwap(lesson, from, to));
    assert.ok(isStepAllowedSwap(lesson, to, from));
    assert.equal(guidedSwap(followup), null);
    assert.equal(guidedSwap({ ...lesson, lockOtherMoves: false }), null);
  }
});

test('map previews distinguish the preplaced specials from glaze obstacles', () => {
  const level = getLevelById(10);
  const sample = { ...level, rows: 1, cols: 7, layout: ['-VP*FMg'] };
  const preview = getLevelLayoutPreview(sample);
  assert.deepEqual(preview.cells, [...Array(6).fill('special'), 'obstacle']);
  assert.equal(preview.obstacleTileCount, 1);
});

test('the musical answer grows with clear size and stays in the four-note chord', () => {
  const simple = matchPhrase(1, 3);
  const special = matchPhrase(1, 4);
  const cascade = matchPhrase(3, 3);
  assert.ok(simple.length < special.length && special.length < cascade.length);
  assert.deepEqual(matchPhrase(1, 10), cascade);
  for (const phrase of [simple, special, cascade]) {
    assert.ok(phrase.every(degree => Number.isInteger(degree) && degree >= -1 && degree <= 3));
    assert.ok(phrase.includes(-1));
  }
});
