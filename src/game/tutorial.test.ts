import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard } from './engine';
import { BASE_LEVEL_COUNT, getLevelById, LEVELS } from './levels';
import {
  createDefaultTutorialState,
  findHighlightCellsForStep,
  getAllTutorialLessons,
  getTutorialForLevel,
  isStepAllowedSwap,
  markLevelTutorialCompleted,
  MAX_TUTORIAL_LEVEL,
  resetTutorialProgress,
  shouldShowLevelTutorial,
  validateTutorialPresetBoard,
} from './tutorial';

test('tutorials are active only for levels 1 through 5 and disabled for levels 6+', () => {
  assert.equal(BASE_LEVEL_COUNT, 100);
  assert.equal(LEVELS.length, 100);
  assert.equal(MAX_TUTORIAL_LEVEL, 5);
  const lessons = getAllTutorialLessons();
  assert.equal(lessons.length, 5);

  for (let id = 1; id <= 5; id++) {
    const level = getLevelById(id);
    const lesson = getTutorialForLevel(id);
    assert.ok(lesson, `Level ${id} must have a tutorial lesson`);
    assert.equal(lesson.levelId, id);
    assert.ok(lesson.steps.length >= 1, `Lesson ${id} must have at least 1 step`);
    assert.equal(level.isBeginnerLevel, true, `Level ${id} should be marked as beginner level`);
    assert.ok(level.tutorialLessonTitle, `Level ${id} must specify tutorialLessonTitle`);
    assert.equal(lesson.chapter, 1, `Level ${id} should belong to chapter 1`);
  }

  for (let id = 6; id <= 101; id++) {
    assert.equal(getTutorialForLevel(id), null, `Level ${id} must not show a tutorial`);
  }
});

test('scripted tutorial boards on Levels 1-5 start cleanly and produce exact taught specials', () => {
  // Level 1: Match-3 Red
  const v1 = validateTutorialPresetBoard(getLevelById(1), getTutorialForLevel(1)!);
  assert.equal(v1.ok, true, v1.reason);
  assert.equal(v1.matchCount, 3, 'Level 1 guided swap should clear exactly 3 Red candies');

  // Level 2: Match-4 Yellow -> Striped Candy
  const v2 = validateTutorialPresetBoard(getLevelById(2), getTutorialForLevel(2)!);
  assert.equal(v2.ok, true, v2.reason);
  assert.ok(
    v2.createdSpecials.some((sp) => sp === 'striped-h' || sp === 'striped-v'),
    `Level 2 guided swap must forge a Striped Candy, got: ${v2.createdSpecials.join(',')}`,
  );

  // Level 3: T-shape Green -> Wrapped Candy
  const v3 = validateTutorialPresetBoard(getLevelById(3), getTutorialForLevel(3)!);
  assert.equal(v3.ok, true, v3.reason);
  assert.ok(
    v3.createdSpecials.includes('wrapped'),
    `Level 3 guided swap must forge a Wrapped Candy, got: ${v3.createdSpecials.join(',')}`,
  );

  // Level 4: 2x2 Blue -> Swedish Fish
  const v4 = validateTutorialPresetBoard(getLevelById(4), getTutorialForLevel(4)!);
  assert.equal(v4.ok, true, v4.reason);
  assert.ok(
    v4.createdSpecials.includes('fish'),
    `Level 4 guided swap must forge a Swedish Fish, got: ${v4.createdSpecials.join(',')}`,
  );

  // Level 5: Match-5 Yellow -> Color Bomb
  const v5 = validateTutorialPresetBoard(getLevelById(5), getTutorialForLevel(5)!);
  assert.equal(v5.ok, true, v5.reason);
  assert.ok(
    v5.createdSpecials.includes('color-bomb'),
    `Level 5 guided swap must forge a Color Bomb, got: ${v5.createdSpecials.join(',')}`,
  );
});

test('tutorial progress state handles completion, disabling, force-replay, and reset cleanly', () => {
  let state = createDefaultTutorialState();
  assert.equal(state.enabled, true);
  assert.deepEqual(state.completedLevels, []);
  assert.equal(shouldShowLevelTutorial(1, state), true);
  assert.equal(shouldShowLevelTutorial(5, state), true);
  assert.equal(shouldShowLevelTutorial(6, state), false);
  assert.equal(shouldShowLevelTutorial(6, state, true), false);
  assert.equal(shouldShowLevelTutorial(21, state), false);

  // Completing Level 1 prevents auto-show, unless forceReplay=true
  state = markLevelTutorialCompleted(state, 1);
  assert.deepEqual(state.completedLevels, [1]);
  assert.equal(shouldShowLevelTutorial(1, state), false);
  assert.equal(shouldShowLevelTutorial(1, state, true), true);
  assert.equal(shouldShowLevelTutorial(2, state), true);

  // Levels 6+ are ignored in completion state
  state = markLevelTutorialCompleted(state, 6);
  assert.deepEqual(state.completedLevels, [1]);

  // Duplicate completion stays deduplicated
  state = markLevelTutorialCompleted(state, 1);
  assert.deepEqual(state.completedLevels, [1]);

  // Disabling tutorials suppresses uncompleted levels unless forceReplay=true
  const disabled = { ...state, enabled: false };
  assert.equal(shouldShowLevelTutorial(2, disabled), false);
  assert.equal(shouldShowLevelTutorial(2, disabled, true), true);

  // Reset re-enables and clears completed levels
  const reset = resetTutorialProgress(disabled);
  assert.equal(reset.enabled, true);
  assert.deepEqual(reset.completedLevels, []);
  assert.equal(shouldShowLevelTutorial(1, reset), true);
});

test('isStepAllowedSwap enforces locked guided swaps symmetrically and allows free play on unlocked steps', () => {
  const lv1Step0 = getTutorialForLevel(1)!.steps[0];
  assert.equal(lv1Step0.lockOtherMoves, true);

  // Both directions of the guided swap are allowed
  assert.equal(isStepAllowedSwap(lv1Step0, { row: 4, col: 2 }, { row: 3, col: 2 }), true);
  assert.equal(isStepAllowedSwap(lv1Step0, { row: 3, col: 2 }, { row: 4, col: 2 }), true);

  // Unrelated swaps are blocked while locked
  assert.equal(isStepAllowedSwap(lv1Step0, { row: 0, col: 0 }, { row: 0, col: 1 }), false);

  // Unlocked acknowledge step allows any swap
  const lv1Step1 = getTutorialForLevel(1)!.steps[1];
  assert.equal(isStepAllowedSwap(lv1Step1, { row: 0, col: 0 }, { row: 0, col: 1 }), true);
  assert.equal(isStepAllowedSwap(null, { row: 0, col: 0 }, { row: 0, col: 1 }), true);
});

test('findHighlightCellsForStep resolves obstacle, special, and swap spotlight cells accurately on Levels 1-5', () => {
  // Level 1: Guided swap spotlight
  const lv1 = getLevelById(1);
  const g1 = createBoard(lv1, () => 0.3);
  const h1 = findHighlightCellsForStep(getTutorialForLevel(1)!.steps[0], g1);
  assert.ok(h1);
  assert.equal(h1.actionKind, 'swap');
  assert.equal(h1.dimNonFocus, true);
  assert.deepEqual(h1.swapFrom, { row: 4, col: 2 });
  assert.deepEqual(h1.swapTo, { row: 3, col: 2 });

  // Level 4: Golden Honey spotlight on step 1
  const lv4 = getLevelById(4);
  const g4 = createBoard(lv4, () => 0.3);
  const h4 = findHighlightCellsForStep(getTutorialForLevel(4)!.steps[1], g4);
  assert.ok(h4);
  assert.equal(h4.actionKind, 'inspect');
  assert.ok(h4.focusCells.length > 0, 'Level 4 step 1 should spotlight Honey tiles');

  // Level 5: Color Bomb spotlight on step 1
  const lv5 = getLevelById(5);
  const g5 = createBoard(lv5, () => 0.3);
  const h5 = findHighlightCellsForStep(getTutorialForLevel(5)!.steps[0], g5);
  assert.ok(h5);
  assert.equal(h5.focusCells.length, 6, 'Level 5 step 0 should spotlight the 5-in-a-row Color Bomb setup');
});
