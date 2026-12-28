import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { allocatePieceId, reservePieceIds } from './engine';
import {
  clearKeptRun, HELD_RUN_TTL_MS, KEPT_RUN_TTL_MS, saveHeldRun, saveKeptRun, takeHeldRun, takeKeptRun, type HeldRun,
} from './heldRun';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  } as Storage;
});

const run = { savedAt: 1000, levelId: 8, board: { grid: [], movesLeft: 0 } } as unknown as HeldRun;

test('a held run comes back once, and only while the checkout could still be open', () => {
  saveHeldRun(run);
  assert.deepEqual(takeHeldRun(2000), run);
  assert.equal(takeHeldRun(2000), null);
  saveHeldRun(run);
  assert.equal(takeHeldRun(1000 + HELD_RUN_TTL_MS), null);
  store.set('royal_crush_held_run', '{broken');
  assert.equal(takeHeldRun(2000), null);
});

test('candies made after a restore do not reuse a restored id', () => {
  reservePieceIds(5000);
  assert.ok(allocatePieceId() > 5000);
});

test('a level cut short outlasts a checkout and never overwrites one', () => {
  saveHeldRun(run);
  saveKeptRun({ ...run, levelId: 9 });
  assert.equal(takeKeptRun(1000 + HELD_RUN_TTL_MS)?.levelId, 9);
  assert.equal(takeKeptRun(2000), null);
  assert.equal(takeHeldRun(2000)?.levelId, 8);
  saveKeptRun(run);
  assert.equal(takeKeptRun(1000 + KEPT_RUN_TTL_MS), null);
  saveKeptRun(run);
  clearKeptRun();
  assert.equal(takeKeptRun(2000), null);
});
