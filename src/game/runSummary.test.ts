import assert from 'node:assert/strict';
import test from 'node:test';
import { BOARD_DIM_LIFT_SECONDS, computeBoardDim } from './animation';
import { computeBoardMetrics, GameVfxState, lerpBoardMetrics, lessonPanelReserve } from './renderer';
import {
  applyCampaignLevelResult,
  computeOutcomeInsight,
  createDefaultProgress,
  EXTRA_MOVES_COST,
  getWinStreakTier,
  purchaseExtraMoves,
} from './rewards';
import { isNearMiss, summarizeGoals } from './runSummary';
import { musicSection, musicStartsOn, outputLevel, sfxTrimGain } from './sound';
import type { LevelObjective } from './types';

const objectives: LevelObjective[] = [
  { id: 'red', kind: { type: 'color', color: 'red' }, target: 20, label: 'Jelly Beans' },
  { id: 'pts', kind: { type: 'score' }, target: 5000, label: 'Points' },
] as LevelObjective[];

test('a finished run reports what was left of each goal', () => {
  const goals = summarizeGoals(objectives, { red: 17 }, 6200);
  assert.deepEqual(goals.map(g => [g.done, g.target, g.left]), [[17, 20, 3], [5000, 5000, 0]]);
  assert.equal(isNearMiss(goals), true);
  assert.equal(isNearMiss(summarizeGoals(objectives, { red: 6 }, 6200)), false);
  assert.equal(isNearMiss(summarizeGoals(objectives, { red: 19 }, 100)), false, 'two goals still open');
  assert.deepEqual(summarizeGoals(objectives, { red: Number.NaN }, 0).map(g => g.left), [20, 5000]);
});

test('the loss tip only says "so close" when it was', () => {
  const tip = (red: number) => computeOutcomeInsight({
    won: false, score: 6200, stars: 0, bestScore: 0, starThresholds: [1, 2, 3],
    objectivesCompleted: 1, objectivesTotal: 2, goals: summarizeGoals(objectives, { red }, 6200),
  });
  assert.equal(tip(18).badge, 'SO CLOSE!');
  assert.match(tip(18).message, /Jelly Beans: only 2 to go/);
  assert.equal(tip(4).badge, 'LAST GOAL');
  assert.match(tip(4).message, /Jelly Beans: 16 to go/);
});

test('win streaks pay bonus coins, and extra moves save a streak', () => {
  const win = { levelId: 1, won: true, score: 100, stars: 1 };
  let progress = { ...createDefaultProgress(), coins: 0, winStreak: 0 };
  const paid: number[] = [];
  for (let i = 0; i < 4; i++) {
    const next = applyCampaignLevelResult(progress, win);
    paid.push(next.coins - progress.coins);
    progress = next;
  }
  assert.deepEqual(paid, [80, 95, 110, 110]);
  assert.deepEqual([0, 1, 2, 3, 9].map(n => getWinStreakTier(n).bonusCoins), [0, 0, 15, 30, 30]);

  const lost = applyCampaignLevelResult({ ...progress, coins: EXTRA_MOVES_COST }, { ...win, won: false });
  assert.equal(lost.winStreak, 0);
  const saved = purchaseExtraMoves(lost, undefined, progress.winStreak);
  assert.equal(saved?.winStreak, 4);
  assert.equal(purchaseExtraMoves(lost)?.winStreak, 0);
  assert.equal(applyCampaignLevelResult(saved!, win).winStreak, 5);
});

test('the board dims from the top row and clears from the bottom', () => {
  assert.equal(computeBoardDim(0, -1, 0, 9), 0);
  assert.ok(computeBoardDim(0.25, -1, 0, 9) > 0.9 && computeBoardDim(0.25, -1, 8, 9) === 0);
  for (let row = 0; row < 9; row++) {
    assert.equal(computeBoardDim(5, -1, row, 9), 1);
    assert.equal(computeBoardDim(5, BOARD_DIM_LIFT_SECONDS, row, 9), 0);
  }
  assert.ok(computeBoardDim(5, 0.2, 8, 9) < computeBoardDim(5, 0.2, 0, 9));
  assert.equal(computeBoardDim(Number.NaN, -1, 0, 1), 0);

  const vfx = new GameVfxState();
  const metrics = computeBoardMetrics(390, 844, 9, 7);
  vfx.dimBoard();
  assert.equal(vfx.hasActiveAnimation(), true);
  vfx.liftBoardDim();
  for (let i = 0; i < 40; i++) vfx.step(0.016, metrics);
  assert.equal(vfx.boardDim, null);
});

test('a lesson panel never overlaps the board on phones, and closing it glides back', () => {
  for (const [w, h] of [[360, 640], [375, 667], [390, 844], [768, 1024]]) {
    for (const rows of [7, 8, 9]) {
      const board = computeBoardMetrics(w, h, rows, 7, lessonPanelReserve(w));
      const dock = w < 640 ? 86 : 106;
      assert.ok(board.originY + board.boardHeight <= h - dock - 104 + 1, `${w}x${h}, ${rows} rows`);
      assert.ok(board.cellSize >= 34);
    }
  }
  assert.equal(lessonPanelReserve(1280), 0);
  const from = computeBoardMetrics(360, 640, 8, 7, 104);
  const to = computeBoardMetrics(360, 640, 8, 7);
  assert.deepEqual(lerpBoardMetrics(from, to, 0), from);
  assert.equal(lerpBoardMetrics(from, to, 1), to);
  let last = from.cellSize;
  for (let u = 0; u <= 1; u += 0.05) {
    const m = lerpBoardMetrics(from, to, u);
    assert.ok(m.cellSize >= last && m.cellSize <= to.cellSize);
    last = m.cellSize;
  }
});

test('everyday sounds are lifted and blasts are not', () => {
  for (const kind of ['swap', 'candy-land', 'low-moves-tick', 'objective-collect']) {
    assert.ok(sfxTrimGain(kind) > 2 && sfxTrimGain(kind) < 6, kind);
  }
  assert.ok(sfxTrimGain('explosion') < 1);
  assert.equal(sfxTrimGain('reward'), 1);
});

test('the output gets louder without ever clipping', () => {
  assert.equal(outputLevel(0), 0);
  let last = -1;
  for (let x = -1; x <= 1; x += 0.01) {
    const y = outputLevel(x);
    assert.ok(y >= last && Math.abs(y) < 1);
    assert.ok(Math.abs(y + outputLevel(-x)) < 1e-9);
    last = y;
  }
  assert.ok(outputLevel(0.1) > 0.25);
});

test('the music changes on each round and always has something carrying the tune', () => {
  for (let round = 0; round < 8; round++) {
    const now = musicSection(round);
    assert.ok(now.melody + now.counter >= 1);
    assert.notDeepEqual(now, musicSection(round + 1));
    assert.deepEqual(now, musicSection(round + 4));
  }
  assert.deepEqual(musicSection(Number.NaN), musicSection(0));
});

test('a lesson on a sideways phone sits beside the board, not under it', () => {
  for (const [w, h] of [[667, 375], [740, 360], [844, 390], [932, 430]]) {
    const plain = computeBoardMetrics(w, h, 9, 7);
    const lesson = computeBoardMetrics(w, h, 9, 7, lessonPanelReserve(w));
    assert.ok(lesson.cellSize >= plain.cellSize * 0.6, `${w}x${h}: ${lesson.cellSize} vs ${plain.cellSize}`);
    assert.ok(lesson.originX + lesson.boardWidth <= w - 124 - 156, `${w}x${h}: board runs under the lesson`);
  }
});

test('a phone held sideways gets a full-height board between the HUD and the dock', () => {
  for (const [w, h] of [[568, 320], [667, 375], [844, 390], [932, 430]]) {
    for (const [rows, cols] of [[9, 7], [10, 8]]) {
      const board = computeBoardMetrics(w, h, rows, cols);
      assert.ok(board.originX >= 208 && board.originX + board.boardWidth <= w - 124, `${w}x${h}`);
      assert.ok(board.originY >= 0 && board.originY + board.boardHeight <= h, `${w}x${h}`);
      assert.ok(board.cellSize >= 28, `${w}x${h}: ${board.cellSize}px cells`);
    }
  }
});

test('a loss with several goals open names the one that was closest', () => {
  const tip = computeOutcomeInsight({
    won: false,
    score: 7000,
    stars: 0,
    bestScore: 7000,
    starThresholds: [36000, 50000, 60000],
    objectivesCompleted: 0,
    objectivesTotal: 3,
    goals: [
      { id: 'drop', label: 'Gummi Dragons', done: 0, target: 4, left: 4 },
      { id: 'glaze', label: 'Galaxy Glaze', done: 5, target: 10, left: 5 },
      { id: 'special', label: 'Forge Specials', done: 1, target: 4, left: 3 },
    ],
  });
  assert.equal(tip.badge, 'NEXT TRY');
  assert.match(tip.message, /^Galaxy Glaze was closest: 5 to go/);
});

test('music starts on for new players only', () => {
  assert.equal(musicStartsOn(undefined, false), true);
  assert.equal(musicStartsOn(undefined, true), false);
  assert.equal(musicStartsOn(false, false), false);
  assert.equal(musicStartsOn(true, true), true);
});
