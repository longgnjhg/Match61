import assert from 'node:assert/strict';
import test from 'node:test';
import { computeTutorialSwipePhase, PRACTICE_DEMO_SECONDS, PRACTICE_RESET_SECONDS } from './animation';
import {
  applyGravityAndRefill, createBoard, findMatches, previewSwapOutcome, resolveMatches, swapCandiesInPlace,
} from './engine';
import { getLevelById } from './levels';
import {
  computePracticeCellPose,
  computePracticeDemo,
  computePracticeDenyGlow,
  computePracticeDenyShake,
  computePracticeWin,
  drawPracticeBlast,
  drawPracticeBurst,
  drawPracticeMatchLine,
  drawPracticeMerge,
  drawPracticeResultRays,
  findPracticeWinSpot,
  PRACTICE_WIN_SECONDS,
  practiceArrivalSquash,
  practiceBlastReach,
  practiceBlastScale,
  practiceMergePoint,
  practicePointerPose,
  practiceWinCallout,
} from './practiceGuide';
import { GameVfxState } from './renderer';
import { soundEngine } from './sound';
import {
  describeSpecialShot, findHighlightCellsForStep, findSpecialShot, getAllTutorialLessons, hasSpecialOnBoard,
} from './tutorial';

const metrics = {
  cellSize: 50, originX: 20, originY: 100, rows: 7, cols: 7, boardWidth: 350, boardHeight: 350,
};
const from = { row: 3, col: 2 };
const to = { row: 2, col: 2 };

test('practice swipe previews exactly one cell, then fades without a return flash', () => {
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const at = (fraction: number) => practicePointerPose(computeTutorialSwipePhase(fraction * 1.48), dx, dy);
    const press = at(0.16);
    const arrival = at(0.7);
    assert.ok(press.preview < 1e-6);
    assert.equal(arrival.preview, 1);
    assert.ok(Math.abs(arrival.x - press.x - dx) < 1e-6);
    assert.ok(Math.abs(arrival.y - press.y - dy) < 1e-6);
    let last = arrival;
    for (let n = 71; n <= 100; n++) {
      const pose = at(n / 100);
      assert.ok(pose.alpha <= last.alpha && pose.preview <= last.preview);
      last = pose;
    }
    assert.equal(last.alpha, 0);
    assert.equal(last.preview, 0);
  }
});

test('the demonstration swaps, clears, shows its result, then resets without a jump', () => {
  const start = computePracticeDemo(0);
  assert.deepEqual(start, {
    matchScale: 1, displacedScale: 1, resultScale: 0, burstU: 0,
    flashU: 0, mergeU: 0, arriveU: 0, cueAlpha: 1,
  });
  const cleared = computePracticeDemo(1.95);
  assert.equal(cleared.matchScale, 0);
  assert.equal(cleared.displacedScale, 1);
  assert.ok(cleared.resultScale > 0.95 && cleared.cueAlpha === 0);

  // Candies only jump home while nothing is drawn on the board.
  const before = PRACTICE_RESET_SECONDS - 0.001;
  assert.equal(computeTutorialSwipePhase(before).glideU, 1);
  assert.equal(computeTutorialSwipePhase(PRACTICE_RESET_SECONDS).glideU, 0);
  for (const t of [before, PRACTICE_RESET_SECONDS]) {
    const demo = computePracticeDemo(t);
    assert.ok(demo.matchScale < 0.02 && demo.displacedScale < 0.02 && demo.resultScale < 0.02);
  }

  let last = computePracticeDemo(0);
  for (let t = 0; t <= PRACTICE_DEMO_SECONDS * 2; t += 0.005) {
    const demo = computePracticeDemo(t);
    for (const key of ['matchScale', 'displacedScale', 'resultScale', 'cueAlpha'] as const) {
      assert.ok(demo[key] >= 0 && demo[key] <= 1.25, `${key} at ${t}`);
      assert.ok(Math.abs(demo[key] - last[key]) < 0.13, `${key} jumps at ${t}`);
    }
    last = demo;
  }
  assert.deepEqual(computePracticeDemo(Number.NaN), start);
});

test('the match lights up before it pops, and the comets land before the ring spreads', () => {
  const lit = computePracticeDemo(1.3);
  assert.ok(lit.flashU > 0 && lit.matchScale === 1 && lit.mergeU === 0);
  const flying = computePracticeDemo(1.55);
  assert.ok(flying.mergeU > 0 && flying.arriveU === 0 && flying.resultScale > 0);
  const landed = computePracticeDemo(1.9);
  assert.ok(landed.arriveU > 0 && landed.mergeU === 0 && landed.flashU === 0);
  for (const t of [0, PRACTICE_RESET_SECONDS, PRACTICE_DEMO_SECONDS - 0.001]) {
    const { flashU, mergeU, arriveU } = computePracticeDemo(t);
    assert.deepEqual([flashU, mergeU, arriveU], [0, 0, 0]);
  }
});

test('matched candies are pulled into the new special, or pop outward in order', () => {
  const toward = { dx: -2, dy: 0 };
  for (const [distance, pull] of [[2, toward], [2, null], [4, null]] as const) {
    let last = computePracticeCellPose(0, distance, pull);
    assert.deepEqual(last, { dx: 0, dy: 0, scaleX: 1, scaleY: 1 });
    for (let t = 0; t <= PRACTICE_DEMO_SECONDS * 2; t += 0.005) {
      const pose = computePracticeCellPose(t, distance, pull);
      assert.ok(Math.abs(pose.scaleX - last.scaleX) < 0.2, `scale jumps at ${t}`);
      // The candy goes home only while it is too small to see.
      if (pose.scaleX > 0 && last.scaleX > 0) assert.ok(Math.abs(pose.dx - last.dx) < 0.12, `moves at ${t}`);
      assert.ok(pose.scaleX >= 0 && pose.scaleY >= 0);
      last = pose;
    }
    assert.ok(computePracticeCellPose(PRACTICE_DEMO_SECONDS - 0.001, distance, pull).scaleX > 0.98);
  }
  const flying = computePracticeCellPose(1.58, 2, toward);
  assert.ok(flying.dx < -0.8 && flying.dx > -2 && flying.scaleX < 1);
  assert.ok(computePracticeCellPose(1.5, 1, null).scaleX < computePracticeCellPose(1.5, 3, null).scaleX);
  assert.deepEqual(computePracticeCellPose(Number.NaN, 1, toward).scaleX, 1);

  const end = practiceMergePoint(1, -2, 1);
  assert.ok(Math.abs(end.x + 2) < 1e-9 && Math.abs(end.y - 1) < 1e-9);
  assert.ok(Math.hypot(practiceMergePoint(0, -2, 1).x, practiceMergePoint(0, -2, 1).y) < 1e-9);
  for (const rest of [0, 1, Number.NaN]) assert.equal(practiceArrivalSquash(rest), 0);
});

test('practice effects draw only finite shapes and leave the canvas as they found it', () => {
  let depth = 0;
  let calls = 0;
  const check = (args: unknown[]) => {
    calls++;
    for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), 'finite argument');
  };
  const gradient = (...args: number[]) => {
    check(args);
    for (const r of args.length === 6 ? [args[2], args[5]] : []) assert.ok(r >= 0, 'radius');
    return {
      addColorStop: (stop: number, color: string) => {
        assert.ok(stop >= 0 && stop <= 1);
        assert.match(color, /^rgba\(\d+, \d+, \d+, [\d.e-]+\)$/);
      },
    };
  };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_target, key) => {
      if (key === 'save') return () => { depth++; };
      if (key === 'restore') return () => { depth--; assert.ok(depth >= 0); };
      if (key === 'createRadialGradient' || key === 'createLinearGradient') return gradient;
      return (...args: unknown[]) => {
        check(args);
        if (key === 'arc') assert.ok((args[2] as number) >= 0, 'radius');
      };
    },
    set: (_target, key, value) => {
      if (key === 'globalAlpha') assert.ok(value >= 0 && value <= 1, `alpha ${value}`);
      if (key === 'lineWidth') assert.ok(value > 0, `line width ${value}`);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  const cells = [{ row: 2, col: 0 }, { row: 2, col: 1 }, to, { row: 2, col: 3 }];
  const edges = [0, 1, 2].map((i) => ({ a: cells[i], b: cells[i + 1] }));
  for (const u of [0, 0.01, 0.2, 0.36, 0.5, 0.75, 0.99, 1]) {
    drawPracticeBurst(ctx, 50, 50, 50, u, '#f59e0b', 3);
    drawPracticeMatchLine(ctx, 0, 0, 50, edges, u, '#f59e0b', to);
    drawPracticeMerge(ctx, 0, 0, 50, cells, to, u, 0, '#f59e0b');
    drawPracticeMerge(ctx, 0, 0, 50, cells, to, 0, u, '#f59e0b');
    drawPracticeResultRays(ctx, 50, 50, 50, u, 1.7);
    for (const special of ['striped-h', 'striped-v', 'wrapped', 'color-bomb'] as const) {
      const blast = { special, origin: to, color: 'red' as const, cells };
      drawPracticeBlast(ctx, 0, 0, 50, blast, 1 - u, u, '#ef4444', () => '#0ea5e9', true, 1.7);
    }
    assert.equal(depth, 0);
  }
  assert.ok(calls > 500);
});

test('each lesson demonstrates exactly what the guided swap does on the real board', () => {
  let swaps = 0;
  for (const lesson of getAllTutorialLessons()) {
    const step = lesson.steps[0];
    const grid = createBoard(getLevelById(lesson.levelId));
    const highlight = findHighlightCellsForStep(step, grid);
    assert.ok(highlight?.swapFrom && highlight.swapTo);
    const outcome = previewSwapOutcome(grid, highlight.swapFrom, highlight.swapTo);
    assert.equal(highlight.resultSpecial ?? 'none', outcome.spawnSpecial, `Level ${lesson.levelId} result`);
    if (highlight.resultSpecial) assert.deepEqual(outcome.spawnPos, highlight.swapTo);
    const key = (cell: { row: number; col: number }) => `${cell.row},${cell.col}`;
    const cleared = highlight.focusCells.map(key).filter(k => k !== key(highlight.swapFrom!)).sort();
    assert.deepEqual(cleared, outcome.matchedCells.map(key).sort(), `Level ${lesson.levelId} cells`);
    swaps++;
  }
  assert.equal(swaps, 5);
});

/** Plays a lesson's guided swap and lets the board settle, with repeatable refills. */
function boardAfterFirstStep(levelId: number, seed: number) {
  let state = seed * 7919 + levelId;
  const rng = () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
  const level = getLevelById(levelId);
  const [first] = getAllTutorialLessons().find((lesson) => lesson.levelId === levelId)!.steps;
  const grid = createBoard(level, rng);
  const progress: Record<string, number> = {};
  swapCandiesInPlace(grid, first.swapFrom!, first.swapTo!);
  let matches = findMatches(grid, [first.swapFrom!, first.swapTo!]);
  while (matches.length > 0) {
    resolveMatches(grid, matches, level.objectives, progress, 1, 1, rng, false);
    applyGravityAndRefill(grid, level, rng, level.objectives, progress, {});
    matches = findMatches(grid);
  }
  return grid;
}

test('after making a special, the board nearly always has the swap that fires it', () => {
  for (const levelId of [2, 3, 5]) {
    const [, second] = getAllTutorialLessons().find((lesson) => lesson.levelId === levelId)!.steps;
    const wanted = second.focusSpecial!;
    let ready = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const grid = boardAfterFirstStep(levelId, seed);
      const shot = findSpecialShot(grid, wanted);
      if (!shot) continue;
      ready++;
      const highlight = findHighlightCellsForStep(second, grid)!;
      assert.deepEqual([highlight.swapFrom, highlight.swapTo], [shot.from, shot.to]);
      assert.ok(shot.blast.cells.length >= 4);

      // The preview must be true: make the swap and check that the special really goes off.
      const { outcome, special } = {
        outcome: previewSwapOutcome(grid, shot.from, shot.to), special: shot.blast.origin,
      };
      assert.ok(outcome.valid);
      assert.ok(outcome.matchedCells.some((p) => p.row === special.row && p.col === special.col));
      if (!outcome.isCombo) {
        assert.ok(outcome.matchedCells.some((p) => p.row === shot.to.row && p.col === shot.to.col));
        assert.equal(grid[shot.from.row][shot.from.col].candy?.color, shot.blast.color);
      }
    }
    assert.ok(ready >= 55, `Level ${levelId}: ready on ${ready} of 60 boards`);
  }
});

test('the coach explains the swap on the board, or how to get one', () => {
  const grid = boardAfterFirstStep(5, 3);
  assert.match(
    describeSpecialShot(findSpecialShot(grid, 'color-bomb'), 'color-bomb'),
    /^Swipe the color bomb (up|down|left|right) to clear every \w+ candy\.$/,
  );
  assert.match(describeSpecialShot(null, 'striped-v'), /two more of its color/);
  assert.equal(hasSpecialOnBoard(createBoard(getLevelById(5)), 'color-bomb'), false);
  const step = getAllTutorialLessons()[4].steps[1];
  assert.equal(findHighlightCellsForStep(step, createBoard(getLevelById(5))), null);
});

test('a blast preview spreads outward and leaves every candy as it was', () => {
  const blast = {
    special: 'striped-h' as const, origin: { row: 2, col: 1 }, color: 'red' as const,
    cells: [0, 1, 2, 3, 4].map((col) => ({ row: 2, col })),
  };
  assert.equal(practiceBlastReach(blast, 2, 1), 0);
  assert.equal(practiceBlastReach(blast, 2, 4), 1);
  assert.ok(practiceBlastScale(0.2, 0) < practiceBlastScale(0.2, 1), 'the center goes first');
  for (const reach of [0, 0.5, 1]) {
    assert.equal(practiceBlastScale(0, reach), 1);
    assert.equal(practiceBlastScale(1, reach), 1);
    for (let u = 0; u <= 1; u += 0.05) assert.ok(practiceBlastScale(u, reach) >= 0.37);
  }
});

test('a blocked candy shakes its head briefly and stops at rest', () => {
  const peak = Math.max(...Array.from({ length: 50 }, (_, i) => Math.abs(computePracticeDenyShake(i / 100))));
  assert.ok(peak > 0.12 && peak < 0.2);
  assert.equal(computePracticeDenyShake(0), 0);
  for (const over of [0.5, 5, -1, Number.NaN]) {
    assert.equal(computePracticeDenyShake(over), 0);
    assert.equal(computePracticeDenyGlow(over), 0);
  }
  assert.equal(computePracticeDenyGlow(0), 1);
  const vfx = new GameVfxState();
  const denied = [{ row: 5, col: 5 }, { row: 5, col: 6 }];
  vfx.triggerPracticeNudge(from, to, metrics, denied);
  assert.deepEqual(vfx.practiceNudge?.denied, denied);
});

test('a retry restarts the glove and reduced motion keeps the result text without bursts', () => {
  const vfx = new GameVfxState();
  vfx.time = 23.2;
  vfx.reducedMotion = true;
  vfx.triggerPracticeNudge(from, to, metrics);
  assert.equal(vfx.practiceStartTime, vfx.time);
  assert.equal(vfx.practiceNudge?.life, 0);
  vfx.spawnPracticeStepCelebration(to, [to], metrics, 'GREAT SWIPE!');
  assert.equal(vfx.popups[0].text, 'GREAT SWIPE!');
  assert.equal(vfx.activeParticleCount, 0);
});

test('the player\'s own match replays the demo light, then ends by itself', () => {
  const vfx = new GameVfxState();
  const cells = [{ row: 2, col: 1 }, to, { row: 2, col: 3 }];
  vfx.startPracticeWin(to, cells, 'red', 'striped-h');
  assert.equal(vfx.practiceWin?.edges.length, 2);
  assert.ok(vfx.hasActiveAnimation());
  assert.ok(computePracticeWin(0).flashU > 0);
  const end = computePracticeWin(PRACTICE_WIN_SECONDS);
  assert.deepEqual(end, { flashU: 0, mergeU: 0, arriveU: 0, rays: 0 });
  assert.deepEqual(computePracticeWin(Number.NaN), end);
  for (let t = 0; t < PRACTICE_WIN_SECONDS + 0.1; t += 0.05) vfx.step(0.05, metrics);
  assert.equal(vfx.practiceWin, null);

  vfx.reducedMotion = true;
  vfx.startPracticeWin(to, cells, 'red', null);
  assert.equal(vfx.practiceWin, null);
  vfx.reducedMotion = false;
  vfx.particleLevel = 'off';
  vfx.startPracticeWin(to, cells, 'red', null);
  assert.equal(vfx.practiceWin, null);
});

test('the win effects follow the new special as it falls, and name it', () => {
  const grid = createBoard(getLevelById(1));
  for (const row of grid) for (const cell of row) if (cell.candy) cell.candy.special = 'none';
  assert.deepEqual(findPracticeWinSpot(grid, to, 'wrapped'), to);
  const candy = grid[4][to.col].candy;
  assert.ok(candy);
  candy.special = 'wrapped';
  candy.y = 3.4;
  assert.deepEqual(findPracticeWinSpot(grid, to, 'wrapped'), { row: 3.4, col: candy.x });
  assert.deepEqual(findPracticeWinSpot(grid, to, null), to);
  assert.equal(practiceWinCallout('wrapped'), 'WRAPPED CANDY!');
  assert.equal(practiceWinCallout(null), 'GREAT SWIPE!');
});

test('practice landing emits a pair of anchor rings and one ring per unique partner', () => {
  const vfx = new GameVfxState();
  const left = { row: 2, col: 1 };
  vfx.spawnPracticeStepCelebration(to, [to, left, left, { row: 2, col: 3 }], metrics);
  const rings = vfx.particles.filter(p => p.active && p.kind === 'shockwave-ring');
  assert.deepEqual(rings.map(p => p.x).sort((a, b) => a - b), [95, 145, 145, 195]);
});

test('practice cues use the correct mixer channels and respect the click and swap toggle', () => {
  const categories: string[] = [];
  const tones: { hz: number; start: number; pan: number }[] = [];
  // Capture scheduled notes without opening a browser audio device or changing user settings.
  const engine = Object.create(soundEngine);
  engine.beginSfxEffect = (_kind: string, _ms: number, _priority: number, category: string) => {
    categories.push(category);
    return { ctx: { currentTime: 1 } };
  };
  engine.playBubblePop = () => {};
  engine.playAcousticChime = (
    _ctx: unknown, _bus: unknown, _reverb: unknown, hz: number, start: number,
    _duration: number, _volume: number, { pan }: { pan: number },
  ) => tones.push({ hz, start, pan });
  engine.clickSwapSfxEnabled = false;
  engine.playPracticeCue('pickup', 0);
  engine.playPracticeCue('retry', 0);
  assert.equal(categories.length, 0);
  engine.clickSwapSfxEnabled = true;
  engine.playPracticeCue('retry', 0.6, -0.2);
  assert.ok(tones[0].hz > tones[1].hz && tones[0].start < tones[1].start);
  assert.deepEqual(tones.map(t => t.pan), [0.6, -0.2]);
  engine.playPracticeCue('pickup', 0);
  engine.playPracticeCue('land', 0);
  tones.length = 0;
  engine.playPracticeStepComplete();
  const stepNotes = tones.length;
  tones.length = 0;
  engine.playPracticeStepComplete(true);
  assert.ok(tones.length > stepNotes);
  assert.deepEqual(categories, ['ui', 'ui', 'matches', 'fanfares', 'fanfares']);
});
