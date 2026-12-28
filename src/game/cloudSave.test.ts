import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildDailyClaimFields, buildLeaderboardFields, buildProgressFields } from './cloudSave';
import { createBoard, findMatches, findValidMoves, shuffleBoard } from './engine';
import { getLevelById } from './levels';
import {
  applyCampaignLevelResult,
  createDefaultProgress,
  getClaimableStarChests,
  mergeRemotePlayerProfile,
  sanitizeSavedProgress,
} from './rewards';
import type { PlayerProgress } from './types';

const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');

/** Field names inside the nth `<fn>([...])` list that follows `anchor` in firestore.rules. */
function ruleKeys(anchor: string, fn: 'hasAll' | 'hasOnly', nth = 0): string[] {
  const start = rules.indexOf(anchor);
  assert.ok(start >= 0, `firestore.rules no longer contains "${anchor}"`);
  const lists = [...rules.slice(start).matchAll(new RegExp(`${fn}\\(\\[([^\\]]*)\\]`, 'g'))];
  return [...lists[nth][1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

const missing = (keys: string[], allowed: string[]) => keys.filter((k) => !allowed.includes(k));

test('every field the client saves is accepted by firestore.rules', () => {
  const progress = createDefaultProgress();
  const saved = buildProgressFields(progress);
  const daily = buildDailyClaimFields(progress);
  const created = [...Object.keys({ ...saved, ...daily }), 'userId', 'createdAt', 'updatedAt'];

  const profile = 'function isValidPlayerProfile';
  assert.deepEqual(missing(created, ruleKeys(profile, 'hasOnly')), []);
  assert.deepEqual(missing(ruleKeys(profile, 'hasAll'), created), []);

  assert.deepEqual(missing(Object.keys(saved), ruleKeys('// Action: Sync Progress', 'hasOnly')), []);
  assert.deepEqual(missing(Object.keys(daily), ruleKeys('// Action: Claim Daily', 'hasOnly')), []);

  const boosters = 'function isValidBoosters';
  assert.deepEqual(missing(Object.keys(saved.boosters), ruleKeys(boosters, 'hasOnly')), []);
  assert.deepEqual(missing(ruleKeys(boosters, 'hasAll'), Object.keys(saved.boosters)), []);
  assert.deepEqual(
    missing(Object.keys(saved.sugarModeStats), ruleKeys('function isValidSugarModeStats', 'hasOnly')),
    [],
  );

  const board = [...Object.keys(buildLeaderboardFields(progress)), 'playerId', 'createdAt', 'updatedAt'];
  const entry = 'function isValidLeaderboardEntry';
  assert.deepEqual(missing(board, ruleKeys(entry, 'hasOnly')), []);
  assert.deepEqual(missing(ruleKeys(entry, 'hasAll'), board), []);
});

test('saved numbers are clamped to the ranges the rules enforce', () => {
  const saved = buildProgressFields({
    ...createDefaultProgress(),
    coins: Number.NaN,
    highestLevel: 50_000,
    winStreak: 5000,
    displayName: '   ',
  });
  assert.equal(saved.coins, 0);
  assert.equal(saved.highestLevel, 9999);
  assert.equal(saved.winStreak, 999);
  assert.equal(saved.displayName, 'Sugar Explorer');
});

test('merging devices keeps each daily streak with its own claim date', () => {
  const local = { ...createDefaultProgress(), dailyStreak: 6, lastClaimDate: '2026-12-01' };
  const newer = mergeRemotePlayerProfile(local, { dailyStreak: 1, lastClaimDate: '2026-12-20' });
  assert.deepEqual([newer.dailyStreak, newer.lastClaimDate], [1, '2026-12-20']);

  const older = mergeRemotePlayerProfile(local, { dailyStreak: 7, lastClaimDate: '2026-11-01' });
  assert.deepEqual([older.dailyStreak, older.lastClaimDate], [6, '2026-12-01']);

  const same = mergeRemotePlayerProfile(local, { dailyStreak: 4, lastClaimDate: '2026-12-01' });
  assert.equal(same.dailyStreak, 6);
});

test('restoring on a new device neither re-offers claimed chests nor double counts scores', () => {
  const played: PlayerProgress = {
    ...createDefaultProgress(),
    totalStars: 6,
    totalScore: 9000,
    levelStars: { '1': 3, '2': 3 },
    levelBestScores: { '1': 5000, '2': 4000 },
    claimedStarChests: [5],
    claimedAchievements: ['a'],
  };
  const restored = mergeRemotePlayerProfile(createDefaultProgress(), buildProgressFields(played));
  assert.deepEqual(getClaimableStarChests(restored.totalStars, restored.claimedStarChests), []);
  assert.deepEqual(restored.claimedAchievements, ['a']);

  const replayed = applyCampaignLevelResult(restored, { levelId: 1, won: true, score: 5000, stars: 3 });
  assert.equal(replayed.totalScore, 9000);
});

test('a damaged local save is repaired instead of crashing the game', () => {
  const damaged = JSON.parse(
    '{"coins":null,"highestLevel":"x","totalStars":12,"boosters":{"hammer":null,"shuffle":9},"levelStars":{"1":3,"2":null},"displayName":7,"claimedStarChests":[5,"5",null]}',
  );
  const def = createDefaultProgress();
  const fixed = sanitizeSavedProgress(damaged);
  assert.equal(fixed.coins, def.coins);
  assert.equal(fixed.highestLevel, 1);
  assert.equal(fixed.totalStars, 12);
  assert.deepEqual(fixed.boosters, { ...def.boosters, shuffle: 9 });
  assert.deepEqual(fixed.levelStars, { '1': 3 });
  assert.deepEqual(fixed.claimedStarChests, [5]);
  assert.equal(fixed.displayName, def.displayName);

  const healthy = { ...def, coins: 0, winStreak: 3, levelStars: { '4': 2 } };
  assert.deepEqual(sanitizeSavedProgress(JSON.parse(JSON.stringify(healthy))), {
    ...healthy,
    lastWheelSpinDate: '',
    claimedAchievements: [],
  });
});

test('shuffling recolors the board when rearranging it cannot produce a move', () => {
  let seed = 7;
  const rng = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const grid = createBoard(
    { ...getLevelById(1), rows: 3, cols: 3, layout: ['...', '...', '...'], presetColors: undefined },
    rng,
  );
  // Two of each color can never line up three in a row, however they are arranged.
  const pairs = ['red', 'red', 'blue', 'blue', 'green', 'green', 'yellow', 'yellow', 'purple'] as const;
  grid.flat().forEach((cell, i) => {
    cell.candy!.color = pairs[i];
    cell.candy!.special = 'none';
  });
  assert.equal(findValidMoves(grid).length, 0);

  assert.equal(shuffleBoard(grid, rng), true);
  assert.ok(findValidMoves(grid).length > 0);
  assert.equal(findMatches(grid).length, 0);
});

test('heavily walled generated stages get the moves they need', () => {
  for (const id of [121, 145, 186, 199, 271]) {
    const { moves } = getLevelById(id);
    // Tightened by moveBudgets.ts (+5 global level moves), still well above the shortest levels.
    assert.ok(moves >= 20 && moves <= 51, `Level ${id} has ${moves} moves`);
  }
});
