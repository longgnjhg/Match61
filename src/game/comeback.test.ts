import assert from 'node:assert/strict';
import test from 'node:test';
import { comebackSpecials, extendLosingStreak, undoLastLoss } from './comeback';
import { getDailyChallengeLevel } from './dailyChallenge';
import { createBoard } from './engine';
import { getLevelById } from './levels';
import { LEVEL_EXTRA_MOVES } from './moveBudgets';
import { createBossLevelConfig, createDuelLevelConfig, createZenLevelConfig } from './sugarModes';

test('losing streak tracks losses per level without generating starting specials', () => {
  const one = extendLosingStreak(null, 30);
  const two = extendLosingStreak(one, 30);
  const three = extendLosingStreak(two, 30);
  assert.deepEqual(comebackSpecials(null, 30), []);
  assert.deepEqual(comebackSpecials(one, 30), []);
  assert.deepEqual(comebackSpecials(two, 30), []);
  assert.deepEqual(comebackSpecials(three, 30), []);
  assert.deepEqual(comebackSpecials(extendLosingStreak(three, 30), 30), []);
  assert.deepEqual(comebackSpecials(three, 31), []);
  assert.deepEqual(extendLosingStreak(three, 31), { levelId: 31, losses: 1 });
});

test('buying extra moves takes the loss back', () => {
  const two = { levelId: 30, losses: 2 };
  assert.deepEqual(undoLastLoss(two), { levelId: 30, losses: 1 });
  assert.deepEqual(extendLosingStreak(undoLastLoss(two), 30), two);
  assert.equal(undoLastLoss({ levelId: 30, losses: 1 }), null);
  assert.equal(undoLastLoss(null), null);
});

test('guided lessons never start with extra specials', () => {
  assert.deepEqual(comebackSpecials({ levelId: 3, losses: 5 }, 3), []);
});

test('all levels include +5 moves and start without generated special items', () => {
  assert.equal(LEVEL_EXTRA_MOVES, 5);
  assert.equal(getLevelById(1).moves, 23);
  assert.equal(getLevelById(6).moves, 18);
  assert.equal(getLevelById(20).moves, 31);
  assert.equal(getLevelById(100).moves, 30);
  assert.equal(getLevelById(480).moves, 33);
  assert.equal(getLevelById(481).moves, 40);
  assert.equal(createBossLevelConfig().moves, 29);

  const daily = getDailyChallengeLevel('2026-12-23');
  assert.ok(daily.moves === 19 || daily.moves === 26, `unexpected daily moves: ${daily.moves}`);

  const checkNoStartingSpecials = (levelId: string, grid: ReturnType<typeof createBoard>) => {
    for (const row of grid) {
      for (const cell of row) {
        const sp = cell.candy?.special;
        if (!sp || sp === 'none' || sp === 'drop-target') continue;
        assert.fail(`${levelId} started with special item ${sp} at (${cell.row},${cell.col})`);
      }
    }
  };

  for (let id = 1; id <= 120; id++) {
    const level = getLevelById(id);
    checkNoStartingSpecials(`Level ${id}`, createBoard(level, () => 0.37));
  }
  checkNoStartingSpecials('Daily', createBoard(daily, () => 0.37));
  checkNoStartingSpecials('Boss', createBoard(createBossLevelConfig(), () => 0.37));
  checkNoStartingSpecials('Duel', createBoard(createDuelLevelConfig(), () => 0.37));
  checkNoStartingSpecials('Zen', createBoard(createZenLevelConfig(), () => 0.37));

  // Even a synthetic layout containing special chars must not spawn starting specials
  const synthetic = { ...getLevelById(1), rows: 4, cols: 6, layout: ['-VP*FM', '......', '......', '......'] };
  checkNoStartingSpecials('Synthetic', createBoard(synthetic, () => 0.37));
});
