import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE_LEVEL_COUNT, getEndlessLevels } from './levels';

const ids = (result: ReturnType<typeof getEndlessLevels>) => result.levels.map((level) => level.id);

test('the endless list shows the newest levels, oldest first, and says when there are more', () => {
  const first = BASE_LEVEL_COUNT + 1;
  assert.deepEqual(ids(getEndlessLevels(first, 3)), [first]);
  assert.equal(getEndlessLevels(first + 2, 3).hasEarlier, false);
  const page = getEndlessLevels(first + 9, 3);
  assert.deepEqual(ids(page), [first + 7, first + 8, first + 9]);
  assert.equal(page.hasEarlier, true);
});

test('a filter fills the page from further back, and only counts matches as earlier levels', () => {
  const first = BASE_LEVEL_COUNT + 1;
  const wanted = new Set([first, first + 4, first + 20]);
  const all = getEndlessLevels(first + 30, 3, (level) => wanted.has(level.id));
  assert.deepEqual(ids(all), [...wanted]);
  assert.equal(all.hasEarlier, false);
  assert.equal(getEndlessLevels(first + 30, 2, (level) => wanted.has(level.id)).hasEarlier, true);
});

test('the level being played is listed once, however old it is', () => {
  const first = BASE_LEVEL_COUNT + 1;
  const all = () => true;
  assert.deepEqual(ids(getEndlessLevels(first + 9, 2, all, first)), [first, first + 8, first + 9]);
  assert.deepEqual(ids(getEndlessLevels(first + 9, 2, all, first + 7)), [first + 7, first + 8, first + 9]);
  assert.deepEqual(ids(getEndlessLevels(first + 9, 2, all, first + 8)), [first + 8, first + 9]);
  assert.deepEqual(ids(getEndlessLevels(first + 9, 2, all, 5)), [first + 8, first + 9]);
});
