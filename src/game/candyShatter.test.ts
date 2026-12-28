import assert from 'node:assert/strict';
import test from 'node:test';
import { POP_RELEASE } from './animation';
import { CandyShatter, MAX_WEDGES } from './candyShatter';
import { GameVfxState } from './renderer';

const metrics = {
  cellSize: 50, originX: 20, originY: 100, rows: 7, cols: 7, boardWidth: 350, boardHeight: 350,
};
const still = { x: 0, y: 0 };

test('a candy that cannot break in full is turned away, and wedges clean up after themselves', () => {
  const shatter = new CandyShatter<string>();
  let refused = 0;
  for (let i = 0; i < 60; i++) if (!shatter.spawn('red', 50, 100, 100, true, '#fff', 0)) refused++;
  assert.ok(refused > 0 && shatter.wedges.length <= MAX_WEDGES);
  for (let i = 0; i < 60; i++) shatter.step(1 / 60);
  assert.equal(shatter.wedges.length, 0);
});

test('wedges wait for the break, then fly apart along the push', () => {
  const shatter = new CandyShatter<string>();
  shatter.spawn('red', 50, 100, 100, true, '#fff', 0.1, { x: 30, y: 0 });
  const start = shatter.wedges.map((w) => w.x);
  shatter.step(0.09);
  assert.deepEqual(shatter.wedges.map((w) => w.x), start);
  shatter.step(0.11);
  assert.ok(shatter.wedges.every((w, i) => w.x > start[i]));
});

test('cleared candies shatter at peak swell, but only with particles and motion on', () => {
  const wedgesFor = (level: GameVfxState['particleLevel'], reducedMotion: boolean) => {
    const vfx = new GameVfxState();
    vfx.particleLevel = level;
    vfx.reducedMotion = reducedMotion;
    vfx.spawnPoppingCandy(95, 225, 50, 'red', 'none');
    assert.equal(vfx.poppingCandies[0].shatters, vfx.shatter.wedges.length > 0);
    return vfx;
  };
  const vfx = wedgesFor('full', false);
  assert.equal(vfx.shatter.wedges.length, 6);
  assert.ok(vfx.shatter.wedges.every((w) => w.life === -POP_RELEASE));
  assert.ok(wedgesFor('reduced', false).shatter.wedges.length < 6);
  assert.equal(wedgesFor('off', false).shatter.wedges.length, 0);
  assert.equal(wedgesFor('full', true).shatter.wedges.length, 0);

  // A candy being drawn into a new special gathers there instead of breaking
  const forge = new GameVfxState();
  forge.spawnPoppingCandy(95, 225, 50, 'red', 'none', 145, 225);
  assert.equal(forge.shatter.wedges.length, 0);

  for (let i = 0; i < 60; i++) vfx.step(1 / 60, metrics);
  assert.equal(vfx.shatter.wedges.length, 0);
  vfx.spawnPoppingCandy(95, 225, 50, 'red', 'none', undefined, undefined, 0, still);
  vfx.clearDynamic();
  assert.equal(vfx.shatter.wedges.length, 0);
});
