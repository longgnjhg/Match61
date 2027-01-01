import test from 'node:test';
import assert from 'node:assert/strict';
import { findSmartBestMove } from './bot';
import { getDailyChallengeLevel } from './dailyChallenge';
import {
  applyGravityAndRefill,
  areObjectivesComplete,
  calculateStars,
  computeFeverMultiplier,
  createBoard,
  detectCombo,
  findMatches,
  findValidMoves,
  resolveCombo,
  resolveDropTargets,
  resolveFishStrikes,
  resolveMatches,
  shuffleBoard,
  swapCandiesInPlace,
  type ResolutionResult,
} from './engine';
import { getLevelById } from './levels';
import { buildCustomLevelConfig, createDraftFromTemplate, STUDIO_TEMPLATES } from './levelStudio';
import { getCustomLevelStarThresholds } from './starTargets';
import type { LevelConfig } from './types';

function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plays one level the way Auto does and returns its stars, or null for a loss. */
function autoPlayStars(level: LevelConfig, seed: number): number | null {
  const rng = seededRandom(seed);
  const grid = createBoard(level, rng);
  const progress: Record<string, number> = {};
  const dispensed = {};
  let score = 0;
  let fever = 0;
  const add = (result: ResolutionResult, cascade: number) => {
    score += result.pointsEarned;
    fever = Math.min(100, fever + result.feverGain);
    // Like the canvas, fish land after the match that launched them and score on their own.
    const strikes = result.pendingFishStrikes;
    if (strikes?.length) {
      const mult = computeFeverMultiplier(fever);
      add(resolveFishStrikes(grid, strikes, level.objectives, progress, cascade, mult, rng, true), cascade);
    }
  };

  for (let movesLeft = level.moves - 1; movesLeft >= 0; movesLeft--) {
    const move = findSmartBestMove(grid, level.objectives, progress);
    if (!move) return null;
    const { from, to } = move;
    const fromCandy = grid[from.row][from.col].candy;
    const toCandy = grid[to.row][to.col].candy;
    if (detectCombo(fromCandy, toCandy)) {
      const mult = computeFeverMultiplier(fever);
      add(resolveCombo(grid, from, to, level.objectives, progress, 1, mult, rng, true), 1);
    } else {
      swapCandiesInPlace(grid, from, to);
      const matches = findMatches(grid, [from, to]);
      const mult = computeFeverMultiplier(fever);
      add(resolveMatches(grid, matches, level.objectives, progress, 1, mult, rng, true), 1);
    }
    for (let cascade = 1, step = 0; step < 100; step++) {
      applyGravityAndRefill(grid, level, rng, level.objectives, progress, dispensed);
      const mult = computeFeverMultiplier(fever);
      const drops = resolveDropTargets(grid, level.objectives, progress, cascade, mult, level.exitCols);
      add(drops, cascade);
      if (drops.clearedCount > 0) continue;
      const matches = findMatches(grid);
      if (matches.length === 0) break;
      cascade += 1;
      add(resolveMatches(grid, matches, level.objectives, progress, cascade, mult, rng, true), cascade);
    }
    if (areObjectivesComplete(level.objectives, progress, score)) {
      return Math.max(1, calculateStars(score + movesLeft * 250, level.starThresholds));
    }
    if (findValidMoves(grid).length === 0) shuffleBoard(grid, rng);
    // The meter drains 2.2/s between moves (about 3s here), but holds once full.
    if (fever < 100) fever = Math.max(0, fever - 6.6);
  }
  return null;
}

test('every level has rounded, rising star targets', () => {
  for (let id = 1; id <= 500; id++) {
    const [one, two, three] = getLevelById(id).starThresholds;
    assert.ok(one > 0 && one < two && two < three, `level ${id}: ${one}/${two}/${three}`);
    assert.ok([one, two, three].every((t) => t % 500 === 0), `level ${id} is not rounded`);
  }
});

test('3 stars takes a good run: reachable, but not handed out for every win', () => {
  // If this fails after a scoring or level change, the targets in starTargets.ts need re-measuring.
  const stars = [2, 12, 22, 40, 60, 75, 110, 170, 230, 340].flatMap((id) =>
    Array.from({ length: 12 }, (_, game) => autoPlayStars(getLevelById(id), id * 1000 + game)),
  );
  const wins = stars.filter((s) => s !== null);
  const share = (min: number) => wins.filter((s) => s >= min).length / wins.length;
  assert.ok(wins.length >= 50, `only ${wins.length} wins to judge by`);
  assert.ok(share(3) > 0.15 && share(3) < 0.6, `3 stars on ${Math.round(share(3) * 100)}% of wins`);
  assert.ok(share(2) > 0.5 && share(2) < 0.95, `2+ stars on ${Math.round(share(2) * 100)}% of wins`);
});

test('levels that used to be walls can be won without boosters', () => {
  // Careful play won 0-50% of these before move budgets came from simulated games. Budgets are
  // tight on purpose now (moveBudgets.ts), but no level may become a wall again.
  for (const id of [9, 29, 30, 38, 44, 65, 86, 121, 145, 186, 361]) {
    const wins = Array.from({ length: 40 }, (_, game) => autoPlayStars(getLevelById(id), id * 1000 + game)).filter((s) => s !== null);
    assert.ok(wins.length >= 16, `level ${id}: ${wins.length} of 40 won`);
  }
});

test('Peppermint Wings can be cleared within its move limit without boosters', () => {
  const template = STUDIO_TEMPLATES.find((tpl) => tpl.id === 'peppermint-wings');
  assert.ok(template);
  const level = buildCustomLevelConfig(createDraftFromTemplate(template));
  assert.deepEqual(Object.fromEntries(level.objectives.map((obj) => [obj.id, obj.target])), {
    'custom-jam': 16,
    'custom-icing': 5,
    'custom-peppermint': 2,
  });
  const wins = Array.from({ length: 20 }, (_, game) => autoPlayStars(level, 56700 + game))
    .filter((stars) => stars !== null);
  assert.ok(wins.length >= 13, `Peppermint Wings: ${wins.length} of 20 won`);
});

test('Daily star targets follow the board of the day', () => {
  const targets = Array.from({ length: 28 }, (_, day) =>
    getDailyChallengeLevel(`2026-02-${String(day + 1).padStart(2, '0')}`).starThresholds,
  );
  assert.ok(targets.every(([one, two, three]) => one > 0 && one < two && two < three));
  assert.ok(new Set(targets.map((t) => t[2])).size > 3, 'boards of different value share one target');
});

test('Workshop star targets grow with moves and obstacles', () => {
  const colors = getLevelById(1).colors;
  const open = getCustomLevelStarThresholds({ layout: ['....', '....'], colors, moves: 20 });
  const longer = getCustomLevelStarThresholds({ layout: ['....', '....'], colors, moves: 30 });
  const blocked = getCustomLevelStarThresholds({ layout: ['3333', '....'], colors, moves: 20 });
  assert.ok(open[0] < open[1] && open[1] < open[2]);
  assert.ok(longer[2] > open[2]);
  assert.ok(blocked[2] > open[2]);
});
