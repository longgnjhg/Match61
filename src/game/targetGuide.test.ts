import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyGravityAndRefill, createBoard, findMatches, findObjectiveMatchingCells,
  findValidMoves, isValidSwap, previewSwapOutcome, resolveCombo,
  resolveMatches, swapCandiesInPlace,
} from './engine';
import { findSmartBestMove } from './bot';
import { goalNote } from './sound';
import { sodaFlight, splitLockPose } from './obstacleMotion';
import { getLevelById, getLevelObstaclesSummary } from './levels';
import { buildTargetGuide, directImpacts } from './targetGuide';

function seededRandom(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test('the map counts both obstacles on a stacked tile and the actual depth of each type', () => {
  const summary = getLevelObstaclesSummary({
    ...getLevelById(8), rows: 1, cols: 3, layout: ['2JX'], objectives: [],
  });
  assert.deepEqual(Object.fromEntries(summary.map(item => [item.obstacle, [item.count, item.maxLayers]])), {
    icing: [1, 2], jam: [1, 1], ice: [1, 2],
  });
});

test('the fish opening forecasts exactly the jam it clears', () => {
  const random = seededRandom(731);
  const level = getLevelById(8);
  const grid = createBoard(level, random);
  const { from, to } = level.openingMove!;
  const impacts = directImpacts(grid, previewSwapOutcome(grid, from, to));
  assert.deepEqual(impacts, [
    { row: 2, col: 1, layers: 1 }, { row: 3, col: 1, layers: 1 }, { row: 3, col: 2, layers: 1 },
  ]);
  swapCandiesInPlace(grid, from, to);
  const result = resolveMatches(grid, findMatches(grid, [to, from]), level.objectives, {}, 1, 1, random);
  assert.deepEqual(result.objectiveDelta, { jam: 3 });
});

test('goal suggestions leave the board untouched and predict real hits for the chosen goal', () => {
  for (const id of [7, 8, 9, 10]) {
    const level = getLevelById(id);
    for (const objective of level.objectives) {
      if (objective.kind.type === 'drop') continue;
      const random = seededRandom(731);
      const grid = createBoard(level, random);
      const before = structuredClone(grid);
      const guide = buildTargetGuide(grid, objective);
      assert.deepEqual(grid, before);
      assert.ok(guide.choices[0], objective.id);
      const { from, to } = guide.choices[0];
      const impacts = directImpacts(grid, previewSwapOutcome(grid, from, to));
      assert.ok(impacts.some(tile => guide.cells.some(c => c.row === tile.row && c.col === tile.col)));
      swapCandiesInPlace(grid, from, to);
      const result = resolveMatches(grid, findMatches(grid, [to, from]), level.objectives, {}, 1, 1, random);
      for (const tile of impacts) {
        assert.ok(result.effects.some(e => e.type === 'obstacle-hit' && e.row === tile.row &&
          e.col === tile.col && e.remainingLayers === tile.layers - 1));
      }
    }
  }
});

test('combo and special goals distinguish the wrapped candy from the adjacent stripe', () => {
  const level = getLevelById(6);
  const grid = createBoard(level, seededRandom(731));
  grid[4][2].candy!.special = 'striped-h';
  grid[4][3].candy!.special = 'wrapped';
  const combo = level.objectives.find(obj => obj.id === 'combo')!;
  const guide = buildTargetGuide(grid, combo);
  const { from, to } = guide.choices[0];
  assert.deepEqual({ from, to }, { from: { row: 4, col: 2 }, to: { row: 4, col: 3 } });
  assert.deepEqual(findObjectiveMatchingCells(grid, {
    ...combo, kind: { type: 'special', special: 'wrapped' },
  }), [{ row: 4, col: 3 }]);
  assert.equal(buildTargetGuide(grid, { ...combo, kind: { type: 'obstacle', obstacle: 'nougat' } }).choices.length, 0);
});

test('dragon hints clear at least one candy below a dragon', () => {
  const level = getLevelById(10);
  const grid = createBoard(level, seededRandom(731));
  const guide = buildTargetGuide(grid, level.objectives.find(obj => obj.kind.type === 'drop')!);
  assert.ok(guide.choices[0]);
  const preview = previewSwapOutcome(grid, guide.choices[0].from, guide.choices[0].to);
  assert.ok(preview.matchedCells.some(p => guide.cells.some(d => d.col === p.col && d.row < p.row)));
});

test('chapter three openings stay optional and teach a distinct obstacle interaction', () => {
  for (const [id, special, cells, obstacle] of [
    [11, 'none', 3, 'cage'], [12, 'none', 3, 'nougat'], [13, 'color-bomb', 5, 'chocolate'],
    [14, 'wrapped', 5, 'ice'], [15, 'striped-v', 4, 'nougat'],
  ] as const) {
    const level = getLevelById(id);
    const { from, to } = level.openingMove!;
    for (let seed = 1; seed <= 24; seed++) {
      const random = seededRandom(983 * seed + 101);
      const grid = createBoard(level, random);
      assert.equal(findMatches(grid).length, 0);
      assert.ok(findValidMoves(grid).length >= 2);
      const preview = previewSwapOutcome(grid, from, to);
      assert.equal(preview.spawnSpecial, special);
      assert.equal(preview.matchedCells.length, cells);
      swapCandiesInPlace(grid, from, to);
      const result = resolveMatches(grid, findMatches(grid, [to, from]), level.objectives, {}, 1, 1, random);
      assert.ok(result.effects.some(e => e.type === 'obstacle-hit' && e.damagedObstacle === obstacle));
    }
  }
});

test('the padlock can be opened from either side', () => {
  const level = getLevelById(11);
  for (const col of [3, 4]) {
    const random = seededRandom(137);
    const grid = createBoard(level, random);
    const from = { row: 3, col };
    const to = { row: 4, col };
    assert.ok(isValidSwap(grid, from, to));
    swapCandiesInPlace(grid, from, to);
    const result = resolveMatches(grid, findMatches(grid, [from, to]), level.objectives, {}, 1, 1, random);
    assert.equal(result.objectiveDelta.cage, 2);
  }
});

test('Royal Prism Court openings create the promised specials and hit their targets', () => {
  for (const [id, specials, obstacle, hits] of [
    [16, ['striped-v'], 'peppermint', 6],
    [17, ['fish'], 'cupcake', 4],
    [18, ['color-bomb'], 'cage', 3],
    [19, ['wrapped'], 'glaze', 3],
    [20, ['striped-v', 'striped-v'], 'ice', 4],
  ] as const) {
    const level = getLevelById(id);
    const { from, to } = level.openingMove!;
    for (let seed = 1; seed <= 24; seed++) {
      const random = seededRandom(seed * 983 + 101);
      const grid = createBoard(level, random);
      assert.equal(findMatches(grid).length, 0, level.name);
      assert.ok(findValidMoves(grid).length >= 2, level.name);
      assert.ok(isValidSwap(grid, from, to), level.name);
      swapCandiesInPlace(grid, from, to);
      const matches = findMatches(grid, [from, to]);
      assert.deepEqual(matches.map(match => match.spawnSpecial), specials, level.name);
      const result = resolveMatches(grid, matches, level.objectives, {}, 1, 1, random);
      const damaged = result.effects.filter(e => e.type === 'obstacle-hit' && e.damagedObstacle === obstacle);
      assert.equal(damaged.length, hits, level.name);
      if (id === 20) {
        applyGravityAndRefill(grid, level, random);
        assert.equal(previewSwapOutcome(grid, from, to).combo, 'striped-striped');
      }
    }
  }
});

test('the ice guide and Auto aim the same cross in its more productive direction', () => {
  const level = getLevelById(6);
  const grid = createBoard(level, seededRandom(731));
  grid[4][2].candy!.special = 'striped-h';
  grid[4][3].candy!.special = 'wrapped';
  const objective = level.objectives[0];
  const before = structuredClone(grid);
  const { choices } = buildTargetGuide(grid, objective);
  assert.deepEqual(grid, before);
  const { from, to, description } = choices[0];
  assert.equal(description, 'Clear 6 · Chip 2');
  assert.equal(to.col, 2);
  const smart = findSmartBestMove(grid, level.objectives, {})!;
  assert.deepEqual([smart.from, smart.to], [from, to]);
  assert.ok(choices.length > 1);
  const pairs = new Set<string>();
  for (const choice of choices) {
    assert.ok(isValidSwap(grid, choice.from, choice.to));
    pairs.add([choice.from, choice.to].map(p => p.row * 10 + p.col).sort().join('/'));
  }
  assert.equal(pairs.size, choices.length);
  swapCandiesInPlace(grid, from, to);
  const result = resolveCombo(grid, from, to, level.objectives, {}, 1, 1);
  assert.equal(result.objectiveDelta.ice, 6);
});

test('soda forecast accounts for the extra hit at the exact splash destination', () => {
  const level = getLevelById(15);
  const grid = createBoard(level, seededRandom(217));
  const { from, to } = level.openingMove!;
  const hit = directImpacts(grid, previewSwapOutcome(grid, from, to)).find(p => p.doubleHit)!;
  assert.deepEqual(hit, { row: 4, col: 1, layers: 2, splashFrom: { row: 4, col: 2 }, doubleHit: true });
  swapCandiesInPlace(grid, from, to);
  const result = resolveMatches(grid, findMatches(grid, [to, from]), level.objectives, {}, 1, 1);
  assert.equal(result.objectiveDelta.nougat, 2);
  assert.equal(result.objectiveDelta.soda, 4);
  assert.deepEqual(result.effects.find(e => e.splashFrom)?.splashFrom, hit.splashFrom);
});

test('the two lock pieces diverge and a jet lands at the adjacent tile center', () => {
  const from = { row: 4, col: 1 };
  for (const to of [{ row: 4, col: 0 }, { row: 5, col: 1 }]) {
    const start = sodaFlight(from, to, 0);
    const end = sodaFlight(from, to, 1);
    assert.equal(start.x, from.col + 0.5);
    assert.equal(start.y, from.row + 0.5);
    assert.equal(end.x, to.col + 0.5);
    assert.equal(end.y, to.row + 0.5);
    assert.ok(sodaFlight(from, to, 0.5).y < (start.y + end.y) / 2);
  }
  assert.equal(splitLockPose(-1, 0.3).x, -splitLockPose(1, 0.3).x);
  assert.ok(splitLockPose(1, 0.3).y < 0 && splitLockPose(1, 1).y > 0);
  assert.equal(splitLockPose(1, 1).alpha, 0);
});

test('each soundtrack adds chord tones in stages and rests before the first goal gain', () => {
  const rhythms = new Set<string>();
  for (const track of ['sky-caramel', 'lotus-honey', 'frost-berry', 'candy-rush', 'starlight-lofi'] as const) {
    const bar = (progress: number) => Array.from({ length: 32 }, (_, i) => goalNote(track, i, progress));
    assert.ok(bar(0).every(n => n === null));
    assert.ok(bar(0.2).filter(Boolean).length < bar(0.5).filter(Boolean).length);
    assert.ok(bar(0.5).filter(Boolean).length < bar(0.9).filter(Boolean).length);
    assert.ok(bar(1).every(n => !n || n.degree >= 0 && n.degree < 4 && Math.abs(n.pan) <= 1));
    rhythms.add(bar(1).map(n => n ? 'x' : '-').join(''));
  }
  assert.equal(rhythms.size, 5);
});
