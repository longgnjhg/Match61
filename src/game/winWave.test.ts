import assert from 'node:assert/strict';
import test from 'node:test';
import { GameVfxState } from './renderer';
import { computeWinHop, WIN_WAVE_SECONDS } from './winWave';

test('the win wave rolls outward, moves smoothly and is over before the result screen', () => {
  assert.ok(computeWinHop(0.2, 0).lift > 0);
  assert.equal(computeWinHop(0.2, 6).lift, 0);
  // Farthest corner of the largest board, 10x8.
  const farthest = Math.hypot(4.5, 3.5);
  for (const distance of [0, 2.5, farthest]) {
    let last = computeWinHop(0, distance);
    for (let t = 0; t <= WIN_WAVE_SECONDS; t += 0.004) {
      const hop = computeWinHop(t, distance);
      assert.ok(hop.lift >= 0 && hop.lift <= 0.3 && hop.glow >= 0 && hop.glow <= 1);
      assert.ok(Math.abs(hop.lift - last.lift) < 0.02 && Math.abs(hop.scaleY - last.scaleY) < 0.02);
      last = hop;
    }
    assert.ok(last.lift === 0 && Math.abs(last.scaleY - 1) < 0.01 && last.glow < 0.01);
  }
  assert.equal(computeWinHop(Number.NaN, 0).lift, 0);
});

test('the wave keeps the board drawing until it ends, and stays off without motion', () => {
  const metrics = { cellSize: 50, originX: 0, originY: 0, rows: 9, cols: 7, boardWidth: 350, boardHeight: 450 };
  const vfx = new GameVfxState();
  vfx.startWinWave(metrics);
  assert.equal(vfx.winWave?.life, 0);
  assert.ok(vfx.hasActiveAnimation() && vfx.activeParticleCount > 0);
  vfx.clearDynamic();
  assert.equal(vfx.winWave, null);
  vfx.startWinWave(metrics);
  for (let t = 0; t < WIN_WAVE_SECONDS + 0.1; t += 0.05) vfx.step(0.05, metrics);
  assert.equal(vfx.winWave, null);
  vfx.reducedMotion = true;
  vfx.startWinWave(metrics);
  assert.equal(vfx.winWave, null);
});
