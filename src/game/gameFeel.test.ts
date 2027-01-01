import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeImpactHitstop,
  computeKeyboardCursorStep,
  computeSmartFrameDelayMs,
  resolveDockHoverPreview,
} from './gameFeel';
import { VISUAL_THEMES } from './themes';
import { getNeonPopupTokens } from '../components/PopupShell';

test('computeSmartFrameDelayMs preserves 60fps, paces 30fps, and yields proportional breathing room on heavy software frames', () => {
  assert.equal(computeSmartFrameDelayMs(10, 60, false, false), 0);
  assert.equal(computeSmartFrameDelayMs(48, 60, false, false), 0);
  assert.equal(computeSmartFrameDelayMs(55, 60, false, false), 25);
  assert.equal(computeSmartFrameDelayMs(120, 60, false, false), 54);
  assert.equal(computeSmartFrameDelayMs(240, 60, false, false), 72);
  assert.equal(computeSmartFrameDelayMs(10, 30, false, false), 17);
  assert.equal(computeSmartFrameDelayMs(40, 30, false, false), 4);
  assert.equal(computeSmartFrameDelayMs(10, 60, true, false), 60);
  assert.equal(computeSmartFrameDelayMs(100, 60, true, false), 120);
  assert.equal(computeSmartFrameDelayMs(5, 60, false, true), 120);
  assert.equal(computeSmartFrameDelayMs(Number.NaN, 60, false, false), 0);
});

test('computeImpactHitstop scales impact weight and honors reducedMotion', () => {
  const cb = computeImpactHitstop('color-bomb-combo', false);
  const ww = computeImpactHitstop('wrapped-combo', false);
  const sc = computeImpactHitstop('special-combo', false);
  const sp = computeImpactHitstop('special-spawn', false);
  assert.ok(cb > ww && ww > sc && sc > sp && sp > 0);
  assert.equal(computeImpactHitstop('color-bomb-combo', true), 0);
  assert.equal(computeImpactHitstop('explosion', true), 0);
});

test('resolveDockHoverPreview formats booster, restock, map, and leaderboard tooltips clearly', () => {
  assert.equal(resolveDockHoverPreview(null), null);

  const inStock = resolveDockHoverPreview({
    kind: 'booster',
    id: 'hammer',
    name: 'Lollipop Hammer',
    effect: 'Smash any candy or ice tile',
    keyHint: '1',
    count: 3,
  });
  assert.deepEqual(inStock, {
    badge: '[1]',
    title: 'Lollipop Hammer',
    detail: 'Smash any candy or ice tile',
    tone: 'booster',
  });

  const outOfStock = resolveDockHoverPreview({
    kind: 'booster',
    id: 'candyUfo',
    name: 'Candy UFO',
    effect: 'Drop & detonate 3 Wrapped Candy Bombs',
    keyHint: '6',
    count: 0,
  });
  assert.equal(outOfStock?.badge, 'SHOP');
  assert.equal(outOfStock?.tone, 'restock');
  assert.match(outOfStock?.detail ?? '', /restock/i);

  const mapReady = resolveDockHoverPreview({ kind: 'map', claimableChests: 2 });
  assert.equal(mapReady?.badge, 'MAP');
  assert.match(mapReady?.detail ?? '', /2 star chests ready/);

  const lbReady = resolveDockHoverPreview({ kind: 'leaderboard', claimableTrophies: 1 });
  assert.equal(lbReady?.badge, 'RANK');
  assert.match(lbReady?.detail ?? '', /1 trophy ready/);
});

test('computeKeyboardCursorStep handles center startup, shaped void gaps, and edge bounds', () => {
  const shaped = [
    [{ active: false }, { active: true }, { active: false }],
    [{ active: true }, { active: false }, { active: true }],
    [{ active: false }, { active: true }, { active: false }],
  ];
  // Center (1,1) is inactive, so initial spawn picks nearest active cell
  const start = computeKeyboardCursorStep(shaped, null, 0, 1);
  assert.ok(start !== null && shaped[start.row][start.col].active);

  // Moving right from (1,0) jumps over inactive (1,1) to (1,2)
  assert.deepEqual(computeKeyboardCursorStep(shaped, { row: 1, col: 0 }, 0, 1), {
    row: 1,
    col: 2,
  });

  // Moving further right hits boundary and returns null
  assert.equal(computeKeyboardCursorStep(shaped, { row: 1, col: 2 }, 0, 1), null);
});

test('all visual themes contain zero user-facing plasma wording and map royal vs neon popup tokens cleanly', () => {
  for (const theme of VISUAL_THEMES) {
    assert.ok(
      !`${theme.name} ${theme.shortName} ${theme.tagline}`.toLowerCase().includes('plasma'),
      `Theme "${theme.id}" should not contain plasma wording`,
    );
    const tokens = getNeonPopupTokens(theme.id, 'cyan');
    assert.equal(tokens.isRoyal, !theme.isDark);
  }
});
