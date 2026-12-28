import assert from 'node:assert/strict';
import test from 'node:test';
import { computeBoardMetrics, isShortLandscape } from './renderer';
import {
  computeHudInsetsFromGeometry,
  mapClientPointToCell,
  needsCanvasResize,
  resolveCanvasViewportBox,
} from './viewport';

test('resolveCanvasViewportBox prefers live canvas layout rect over stale window dimensions during rotation', () => {
  const box = resolveCanvasViewportBox(
    { width: 844, height: 390, left: 0, top: 0 },
    390,
    844,
  );
  assert.deepEqual(box, { width: 844, height: 390, left: 0, top: 0 });
});

test('resolveCanvasViewportBox falls back to window dimensions when layout rect is zero', () => {
  const box = resolveCanvasViewportBox(
    { width: 0, height: 0, left: 0, top: 0 },
    390,
    844,
  );
  assert.deepEqual(box, { width: 390, height: 844, left: 0, top: 0 });
});

test('needsCanvasResize ignores transient 0x0 viewport states and detects portrait-to-landscape swaps', () => {
  assert.equal(
    needsCanvasResize(390, 844, 2, { width: 0, height: 0, left: 0, top: 0 }, 2),
    false,
  );
  assert.equal(
    needsCanvasResize(390, 844, 2, { width: 844, height: 390, left: 0, top: 0 }, 2),
    true,
  );
  assert.equal(
    needsCanvasResize(844, 390, 2, { width: 844, height: 390, left: 0, top: 0 }, 2),
    false,
  );
  assert.equal(
    needsCanvasResize(844, 390, 2, { width: 844, height: 390, left: 0, top: 0 }, 1.5),
    true,
  );
});

test('mapClientPointToCell hits the exact touched cell after rotating between portrait and short landscape', () => {
  const rows = 9;
  const cols = 7;

  const portrait = computeBoardMetrics(390, 844, rows, cols);
  assert.equal(isShortLandscape(390, 844), false);
  const portraitCenterX = portrait.originX + 3.5 * portrait.cellSize;
  const portraitCenterY = portrait.originY + 4.5 * portrait.cellSize;
  assert.deepEqual(
    mapClientPointToCell(portraitCenterX, portraitCenterY, 0, 0, portrait, () => true),
    { row: 4, col: 3 },
  );

  // Rotate to landscape (844x390)
  const landscape = computeBoardMetrics(844, 390, rows, cols);
  assert.equal(isShortLandscape(844, 390), true);
  const landscapeTapX = landscape.originX + 5.5 * landscape.cellSize;
  const landscapeTapY = landscape.originY + 2.5 * landscape.cellSize;

  // Stale portrait metrics would miss the rotated tap completely
  assert.equal(
    mapClientPointToCell(landscapeTapX, landscapeTapY, 0, 0, portrait, () => true),
    null,
  );

  // Synced landscape metrics hit the exact target cell
  assert.deepEqual(
    mapClientPointToCell(landscapeTapX, landscapeTapY, 0, 0, landscape, () => true),
    { row: 2, col: 5 },
  );

  // Respects non-zero canvas offset and inactive cells
  assert.deepEqual(
    mapClientPointToCell(landscapeTapX + 12, landscapeTapY + 8, 12, 8, landscape, () => true),
    { row: 2, col: 5 },
  );
  assert.equal(
    mapClientPointToCell(landscapeTapX, landscapeTapY, 0, 0, landscape, () => false),
    null,
  );
});

test('computeBoardMetrics keeps tall 10x8 levels centered cleanly between notched Top HUD and Bottom Dock', () => {
  // iPhone with Dynamic Island (59px top safe-area + 120px 2-row top HUD = 179px top, 34px bottom pad + 64px dock = 98px bottom)
  const insets = computeHudInsetsFromGeometry(59, 120, 1, 34, 64);
  assert.deepEqual(insets, { top: 179, bottom: 98 });

  const metrics = computeBoardMetrics(393, 852, 10, 8, 0, insets);
  const topGap = metrics.originY - insets!.top!;
  const bottomGap = 852 - insets!.bottom! - (metrics.originY + metrics.boardHeight);

  assert.ok(topGap >= 10, `Board should clear notched Top HUD by >= 10px, got ${topGap}px`);
  assert.ok(bottomGap >= 10, `Board should clear Bottom Dock by >= 10px, got ${bottomGap}px`);
  assert.ok(
    Math.abs(topGap - bottomGap) <= 2,
    `Board should sit vertically centered between HUD bars (topGap=${topGap}, bottomGap=${bottomGap})`,
  );

  // Shorter viewport (e.g. 393x793) with 10x8 board scales cleanly without colliding with Top HUD
  const compactMetrics = computeBoardMetrics(393, 793, 10, 8, 0, insets);
  assert.ok(compactMetrics.originY >= insets!.top! + 10);
  assert.ok(compactMetrics.originY + compactMetrics.boardHeight <= 793 - insets!.bottom! - 10);

  // Narrow <360px phone applies CSS zoom factor on top rail cleanly and ignores NaN safely
  const zoomed = computeHudInsetsFromGeometry(44, 130, 0.86, 32, 60);
  assert.deepEqual(zoomed, { top: 156, bottom: 92 });
  assert.equal(computeHudInsetsFromGeometry(Number.NaN, 0, Number.NaN, Number.NaN, 0), undefined);
});
